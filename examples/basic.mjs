#!/usr/bin/env node
/**
 * Stor Files S3 API — Basic Operations (Node.js)
 *
 * Demonstrates: PutObject, HeadObject, GetObject, DeleteObject
 *
 * Usage:
 *   export STOR_S3_ACCESS_KEY="your-access-key"
 *   export STOR_S3_SECRET_KEY="your-secret-key"
 *   node examples/basic.mjs
 */
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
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

// ── Upload a file ──
const content = Buffer.from("Hello from Stor Files S3 API!");
console.log("1. PutObject...");
await s3.send(
  new PutObjectCommand({
    Bucket: BUCKET,
    Key: "example/hello.txt",
    Body: content,
    ContentType: "text/plain",
  })
);
console.log("   Uploaded example/hello.txt");

// ── Check file metadata ──
console.log("\n2. HeadObject...");
const head = await s3.send(
  new HeadObjectCommand({ Bucket: BUCKET, Key: "example/hello.txt" })
);
console.log(`   Size: ${head.ContentLength} bytes`);
console.log(`   Type: ${head.ContentType}`);
console.log(`   ETag: ${head.ETag}`);

// ── Download the file ──
console.log("\n3. GetObject...");
const get = await s3.send(
  new GetObjectCommand({ Bucket: BUCKET, Key: "example/hello.txt" })
);
const body = await streamToBuffer(get.Body);
console.log(`   Content: ${body.toString()}`);
console.log(`   Match: ${Buffer.compare(body, content) === 0}`);

// ── Delete the file ──
console.log("\n4. DeleteObject...");
await s3.send(
  new DeleteObjectCommand({ Bucket: BUCKET, Key: "example/hello.txt" })
);
console.log("   Deleted example/hello.txt");

console.log("\nAll basic operations completed successfully!");
