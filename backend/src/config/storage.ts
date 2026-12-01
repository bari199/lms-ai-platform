import { S3Client } from "@aws-sdk/client-s3";
import dotenv from "dotenv";

import path from "node:path";

dotenv.config({
  path: path.resolve(process.cwd(), "../.env"),
  override: false,
});

const endpoint = process.env.B2_ENDPOINT;
const region = process.env.B2_REGION;
const bucketName = process.env.B2_BUCKET_NAME;
const accessKeyId = process.env.B2_APPLICATION_KEY_ID;
const secretAccessKey = process.env.B2_APPLICATION_KEY;

if (!endpoint || !region || !bucketName || !accessKeyId || !secretAccessKey) {
  throw new Error("Backblaze B2 configuration is missing");
}

export const videoBucket = bucketName;

export const s3Client = new S3Client({
  endpoint,
  region,
  forcePathStyle: true,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});
