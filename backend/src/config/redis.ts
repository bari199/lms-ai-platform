import Redis from "ioredis";
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.resolve(process.cwd(), "../.env"),
  override: false,
});

const redisUrl = process.env.REDIS_URL;

const createRedisClient = (maxRetriesPerRequest: number | null) => {
  if (redisUrl) {
    return new Redis(redisUrl, {
      maxRetriesPerRequest,
    });
  }

  return new Redis({
    host: process.env.REDIS_HOST || "localhost",
    port: Number(process.env.REDIS_PORT) || 6379,
    maxRetriesPerRequest,
  });
};

export const redis = redisUrl
  ? new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
    })
  : new Redis({
      host: process.env.REDIS_HOST || "localhost",
      port: Number(process.env.REDIS_PORT) || 6379,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
    });

export const checkRedisConnection = async (): Promise<void> => {
  await redis.connect();

  const result = await redis.ping();

  if (result !== "PONG") {
    throw new Error("Redis health check failed");
  }

  console.log("Redis connected:", result);
};

export const createQueueRedisConnection = (): Redis => createRedisClient(null);
