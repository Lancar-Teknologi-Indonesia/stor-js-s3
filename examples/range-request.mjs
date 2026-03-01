#!/usr/bin/env node
/**
 * Stor Files S3 API — Range Requests (Node.js)
 *
 * Demonstrates streaming partial content with Range headers.
 * Useful for video/audio streaming or resumable downloads.
 *
 * Usage:
 *   export STOR_S3_ACCESS_KEY="your-access-key"
 *   export STOR_S3_SECRET_KEY="your-secret-key"
 *   node examples/range-request.mjs
 */
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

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

async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

const KEY = "example/range-test.txt";
const content = Buffer.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789");

// Upload test file
console.log("1. Upload test file...");
await s3.send(
  new PutObjectCommand({
    Bucket: BUCKET,
    Key: KEY,
    Body: content,
    ContentType: "text/plain",
  })
);
console.log(`   Uploaded ${content.length} bytes`);

// Range: first 10 bytes
console.log("\n2. Range: bytes=0-9 (first 10 bytes)...");
const r1 = await s3.send(
  new GetObjectCommand({ Bucket: BUCKET, Key: KEY, Range: "bytes=0-9" })
);
const p1 = await streamToBuffer(r1.Body);
console.log(`   Status: ${r1.$metadata.httpStatusCode}`);
console.log(`   Content-Range: ${r1.ContentRange}`);
console.log(`   Data: ${p1.toString()}`);

// Range: last 10 bytes
console.log("\n3. Range: bytes=-10 (last 10 bytes)...");
const r2 = await s3.send(
  new GetObjectCommand({ Bucket: BUCKET, Key: KEY, Range: "bytes=-10" })
);
const p2 = await streamToBuffer(r2.Body);
console.log(`   Data: ${p2.toString()}`);

// Range: middle chunk
console.log("\n4. Range: bytes=10-19 (middle 10 bytes)...");
const r3 = await s3.send(
  new GetObjectCommand({ Bucket: BUCKET, Key: KEY, Range: "bytes=10-19" })
);
const p3 = await streamToBuffer(r3.Body);
console.log(`   Data: ${p3.toString()}`);

// Cleanup
await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: KEY }));
console.log("\n5. Cleaned up");
console.log("\nRange request examples completed!");
