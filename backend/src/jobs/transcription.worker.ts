import { Worker } from "bullmq";
import { createQueueRedisConnection } from "../config/redis.js";
import { getLectureVideoUrl } from "../modules/courses/courses.storage.js";

type TranscriptionJobData = {
  lectureId: string;
  videoKey: string;
};

type TranscriptionResponse = {
  lecture_id: string;
  transcript: string;
  status: string;
};

export const transcriptionWorker = new Worker<TranscriptionJobData>(
  "lecture-transcription",
  async (job) => {
    if (job.name !== "transcribe-lecture") {
      throw new Error(`Unsupported transcription job: ${job.name}`);
    }

    const { lectureId, videoKey } = job.data;

    if (!lectureId || !videoKey?.startsWith(`lectures/${lectureId}/`)) {
      throw new Error("Invalid transcription job data");
    }

    const baseUrl = process.env.AI_SERVICE_URL;
    const internalToken = process.env.AI_SERVICE_INTERNAL_TOKEN;

    if (!baseUrl || !internalToken) {
      throw new Error("AI_CONFIGURATION_MISSING");
    }

    // Generate a fresh signed URL for every retry.
    const videoUrl = await getLectureVideoUrl(videoKey);

    const response = await fetch(
      new URL(
        `/internal/lectures/${encodeURIComponent(lectureId)}/transcribe`,
        baseUrl,
      ),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Internal-Token": internalToken,
        },
        body: JSON.stringify({ video_url: videoUrl }),
        signal: AbortSignal.timeout(600_000),
      },
    );

    if (!response.ok) {
      const errorBody = await response.text();

      throw new Error(
        `TRANSCRIPTION_SERVICE_FAILED: ${response.status} ${errorBody}`,
      );
    }

    const data = (await response.json()) as TranscriptionResponse;

    if (
      data.lecture_id !== lectureId ||
      typeof data.transcript !== "string" ||
      !data.transcript.trim()
    ) {
      throw new Error("INVALID_TRANSCRIPTION_RESPONSE");
    }

    console.log(`Lecture transcription completed: ${lectureId}`);

    return {
      lectureId,
      status: data.status,
      transcriptLength: data.transcript.length,
    };
  },
  {
    connection: createQueueRedisConnection(),
    concurrency: 2,
  },
);

transcriptionWorker.on("completed", (job) => {
  console.log(`Transcription job completed: ${job.id}`);
});

transcriptionWorker.on("failed", (job, error) => {
  console.error(`Transcription job failed: ${job?.id}`, error);
});
