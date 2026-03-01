#!/usr/bin/env node
/**
 * Stor Files S3 API — Multipart Upload (Node.js)
 *
 * Demonstrates uploading large files using multipart upload (>5MB).
 * Parts must be at least 5MB (except the last part).
 *
 * Usage:
 *   export STOR_S3_ACCESS_KEY="your-access-key"
 *   export STOR_S3_SECRET_KEY="your-secret-key"
 *   node examples/multipart.mjs
 */
import {
  S3Client,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { randomBytes } from "crypto";

const ENDPOINT = process.env.STOR_S3_ENDPOINT || "https://upload.stor.co.id";
const BUCKET = process.env.STOR_S3_BUCKET || "files";
const ACCESS_KEY = process.env.STOR_S3_ACCESS_KEY || "";
const SECRET_KEY = process.env.STOR_S3_SECRET_KEY || "";

if (!ACCESS_KEY || !SECRET_KEY) {
  console.error("Set STOR_S3_ACCESS_KEY and STOR_S3_SECRET_KEY env vars");
  process.exit(1);
}

const s3 = new S3Client({
  endpoint: ENDPOINT,
  region: "auto",
  credentials: { accessKeyId: ACCESS_KEY, secretAccessKey: SECRET_KEY },
  forcePathStyle: true,
});

const KEY = "example/multipart-test.bin";
const PART_SIZE = 5 * 1024 * 1024; // 5MB minimum
const TOTAL_SIZE = 11 * 1024 * 1024; // 11MB (3 parts: 5+5+1)

console.log(`Uploading ${TOTAL_SIZE / 1024 / 1024}MB file in parts...\n`);

// Generate random data
const data = randomBytes(TOTAL_SIZE);

// 1. Create multipart upload
console.log("1. CreateMultipartUpload...");
const create = await s3.send(
  new CreateMultipartUploadCommand({
    Bucket: BUCKET,
    Key: KEY,
    ContentType: "application/octet-stream",
  })
);
const uploadId = create.UploadId;
console.log(`   UploadId: ${uploadId}`);

// 2. Upload parts
console.log("\n2. Uploading parts...");
const parts = [];
for (let i = 0; i * PART_SIZE < TOTAL_SIZE; i++) {
  const start = i * PART_SIZE;
  const end = Math.min(start + PART_SIZE, TOTAL_SIZE);
  const partData = data.subarray(start, end);

  const result = await s3.send(
    new UploadPartCommand({
      Bucket: BUCKET,
      Key: KEY,
      UploadId: uploadId,
      PartNumber: i + 1,
      Body: partData,
    })
  );

  parts.push({ ETag: result.ETag, PartNumber: i + 1 });
  console.log(
    `   Part ${i + 1}: ${(end - start) / 1024 / 1024}MB, ETag: ${result.ETag}`
  );
}

// 3. Complete multipart upload
console.log("\n3. CompleteMultipartUpload...");
await s3.send(
  new CompleteMultipartUploadCommand({
    Bucket: BUCKET,
    Key: KEY,
    UploadId: uploadId,
    MultipartUpload: { Parts: parts },
  })
);

// 4. Verify
const head = await s3.send(
  new HeadObjectCommand({ Bucket: BUCKET, Key: KEY })
);
console.log(`   Final size: ${head.ContentLength} bytes`);
console.log(`   Match: ${head.ContentLength === TOTAL_SIZE}`);

// 5. Cleanup
await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: KEY }));
console.log("\n4. Cleaned up test file");
console.log("\nMultipart upload completed successfully!");
