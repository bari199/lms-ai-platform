import { Queue } from "bullmq";
import { createQueueRedisConnection } from "../config/redis.js";

export type TranscriptionJobData = {
  lectureId: string;
  videoKey: string;
};

export const transcriptionQueue = new Queue<TranscriptionJobData>(
  "lecture-transcription",
  {
    connection: createQueueRedisConnection(),
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 5000,
      },
      removeOnComplete: {
        age: 86400,
        count: 1000,
      },
      removeOnFail: false,
    },
  },
);
