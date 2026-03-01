#!/usr/bin/env node
/**
 * Stor Files S3 API — Full Test Suite (Node.js)
 *
 * Tests all S3 operations: Put, Head, Get, Range, Copy, List, Multipart, Delete
 *
 * Usage:
 *   export STOR_S3_ACCESS_KEY="your-access-key"
 *   export STOR_S3_SECRET_KEY="your-secret-key"
 *   node examples/full-test.mjs
 */
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  CopyObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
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

let passed = 0;
let failed = 0;

function ok(name) {
  passed++;
  console.log(`  [PASS] ${name}`);
}
function fail(name, err) {
  failed++;
  console.log(`  [FAIL] ${name}: ${err}`);
}

async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

const TEST_KEY = "test/sdk-test.txt";
const COPY_KEY = "test/sdk-copy.txt";
const CONTENT = Buffer.concat([
  Buffer.from("Hello from full test! "),
  randomBytes(64),
]);

// 1. PutObject
console.log("\n1. PutObject");
try {
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: TEST_KEY,
      Body: CONTENT,
      ContentType: "text/plain",
    })
  );
  ok("PutObject");
} catch (e) {
  fail("PutObject", e.message);
}

// 2. HeadObject
console.log("\n2. HeadObject");
try {
  const head = await s3.send(
    new HeadObjectCommand({ Bucket: BUCKET, Key: TEST_KEY })
  );
  if (head.ContentLength === CONTENT.length) {
    ok(`HeadObject (size=${head.ContentLength})`);
  } else {
    fail("HeadObject", `size ${head.ContentLength} != ${CONTENT.length}`);
  }
} catch (e) {
  fail("HeadObject", e.message);
}

// 3. GetObject
console.log("\n3. GetObject");
try {
  const get = await s3.send(
    new GetObjectCommand({ Bucket: BUCKET, Key: TEST_KEY })
  );
  const body = await streamToBuffer(get.Body);
  if (Buffer.compare(body, CONTENT) === 0) {
    ok("GetObject content matches");
  } else {
    fail("GetObject", `content mismatch (${body.length} bytes)`);
  }
} catch (e) {
  fail("GetObject", e.message);
}

// 4. Range request
console.log("\n4. GetObject (Range)");
try {
  const get = await s3.send(
    new GetObjectCommand({
      Bucket: BUCKET,
      Key: TEST_KEY,
      Range: "bytes=0-9",
    })
  );
  const partial = await streamToBuffer(get.Body);
  if (Buffer.compare(partial, CONTENT.subarray(0, 10)) === 0) {
    ok(`Range request (${partial.length} bytes)`);
  } else {
    fail("Range request", "content mismatch");
  }
} catch (e) {
  fail("Range request", e.message);
}

// 5. CopyObject
console.log("\n5. CopyObject");
try {
  await s3.send(
    new CopyObjectCommand({
      Bucket: BUCKET,
      CopySource: `${BUCKET}/${TEST_KEY}`,
      Key: COPY_KEY,
    })
  );
  const head = await s3.send(
    new HeadObjectCommand({ Bucket: BUCKET, Key: COPY_KEY })
  );
  if (head.ContentLength === CONTENT.length) {
    ok("CopyObject");
  } else {
    fail("CopyObject", "size mismatch");
  }
} catch (e) {
  fail("CopyObject", e.message);
}

// 6. ListObjectsV2
console.log("\n6. ListObjectsV2");
try {
  const list = await s3.send(
    new ListObjectsV2Command({
      Bucket: BUCKET,
      Prefix: "test/",
      MaxKeys: 10,
    })
  );
  const keys = (list.Contents || []).map((o) => o.Key);
  if (keys.includes(TEST_KEY)) {
    ok(`ListObjectsV2 (${keys.length} objects)`);
  } else {
    fail("ListObjectsV2", `${TEST_KEY} not in results`);
  }
} catch (e) {
  fail("ListObjectsV2", e.message);
}

// 7. Multipart upload
console.log("\n7. Multipart Upload");
const MULTI_KEY = "test/sdk-multipart.bin";
try {
  const partSize = 5 * 1024 * 1024;
  const totalSize = 11 * 1024 * 1024;
  const multiData = randomBytes(totalSize);

  const create = await s3.send(
    new CreateMultipartUploadCommand({
      Bucket: BUCKET,
      Key: MULTI_KEY,
      ContentType: "application/octet-stream",
    })
  );

  const parts = [];
  for (let i = 0; i * partSize < totalSize; i++) {
    const start = i * partSize;
    const end = Math.min(start + partSize, totalSize);
    const result = await s3.send(
      new UploadPartCommand({
        Bucket: BUCKET,
        Key: MULTI_KEY,
        UploadId: create.UploadId,
        PartNumber: i + 1,
        Body: multiData.subarray(start, end),
      })
    );
    parts.push({ ETag: result.ETag, PartNumber: i + 1 });
  }

  await s3.send(
    new CompleteMultipartUploadCommand({
      Bucket: BUCKET,
      Key: MULTI_KEY,
      UploadId: create.UploadId,
      MultipartUpload: { Parts: parts },
    })
  );

  const head = await s3.send(
    new HeadObjectCommand({ Bucket: BUCKET, Key: MULTI_KEY })
  );
  if (head.ContentLength === totalSize) {
    ok(`Multipart (${totalSize / 1024 / 1024}MB, ${parts.length} parts)`);
  } else {
    fail("Multipart", `size ${head.ContentLength} != ${totalSize}`);
  }

  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: MULTI_KEY }));
} catch (e) {
  fail("Multipart", e.message);
}

// 8. Cleanup
console.log("\n8. DeleteObject (cleanup)");
for (const key of [TEST_KEY, COPY_KEY]) {
  try {
    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
    ok(`Deleted ${key}`);
  } catch (e) {
    fail(`Delete ${key}`, e.message);
  }
}

// Summary
console.log(`\n${"=".repeat(40)}`);
console.log(`  PASSED: ${passed}`);
console.log(`  FAILED: ${failed}`);
console.log(`${"=".repeat(40)}`);
process.exit(failed > 0 ? 1 : 0);
