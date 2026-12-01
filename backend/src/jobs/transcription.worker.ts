import { Worker } from "bullmq";
import { createQueueRedisConnection } from "../config/redis.js";
import { pool } from "../config/db.js";
import { getLectureVideoUrl } from "../modules/courses/courses.storage.js";
import { indexCourseTranscripts } from "../modules/ai/ai.service.js";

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

    // 1. Generate a fresh signed URL for every retry.
    const videoUrl = await getLectureVideoUrl(videoKey);

    // 2. Request transcription from AI Service.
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

    // 3. Get the course and instructor associated with this lecture.
    const lectureResult = await pool.query<{
      course_id: string;
      instructor_id: string;
    }>(
      `
        SELECT
          m.course_id,
          c.instructor_id
        FROM lectures l
        JOIN modules m ON m.id = l.module_id
        JOIN courses c ON c.id = m.course_id
        WHERE l.id = $1
      `,
      [lectureId],
    );

    const lecture = lectureResult.rows[0];

    if (!lecture) {
      throw new Error("LECTURE_OR_COURSE_NOT_FOUND");
    }

    // 4. Automatically index all course transcripts.
    const indexingResult = await indexCourseTranscripts(
      lecture.course_id,
      lecture.instructor_id,
    );

    if (
      indexingResult.status !== "indexed" ||
      indexingResult.chunks_created < 1
    ) {
      throw new Error(`COURSE_INDEXING_INCOMPLETE: ${indexingResult.status}`);
    }

    console.log(`Course indexing completed: ${lecture.course_id}`, {
      lecturesFound: indexingResult.lectures_found,
      chunksCreated: indexingResult.chunks_created,
    });

    return {
      lectureId,
      transcriptionStatus: data.status,
      transcriptLength: data.transcript.length,
      courseId: lecture.course_id,
      indexingStatus: indexingResult.status,
      chunksCreated: indexingResult.chunks_created,
    };
  },
  {
    connection: createQueueRedisConnection(),

    // Prevent concurrent indexing jobs from racing within this worker.
    concurrency: 1,
  },
);

transcriptionWorker.on("completed", (job) => {
  console.log(`Transcription and indexing job completed: ${job.id}`);
});

transcriptionWorker.on("failed", (job, error) => {
  console.error(`Transcription or indexing job failed: ${job?.id}`, error);
});
