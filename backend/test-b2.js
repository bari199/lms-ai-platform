import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

const client = new S3Client({
  endpoint: process.env.B2_ENDPOINT,
  region: process.env.B2_REGION,
  credentials: {
    accessKeyId: process.env.B2_APPLICATION_KEY_ID,
    secretAccessKey: process.env.B2_APPLICATION_KEY,
  },
});

const bucket = process.env.B2_BUCKET_NAME;
const key = "connection-test/b2-test.txt";

try {
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: "Backblaze B2 connection successful",
    }),
  );
  console.log("1. Upload: SUCCESS");

  await client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
  console.log("2. Read: SUCCESS");

  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
  console.log("3. Delete: SUCCESS");
} catch (error) {
  console.error("B2 TEST FAILED:", error.message);
} finally {
  client.destroy();
}
