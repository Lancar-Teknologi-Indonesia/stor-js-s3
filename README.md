# stor-js-s3

Node.js examples for the [Stor Files](https://stor.co.id) S3-compatible API using AWS SDK v3.

## Setup

```bash
npm install
```

Set your credentials as environment variables:

```bash
export STOR_S3_ACCESS_KEY="your-access-key"
export STOR_S3_SECRET_KEY="your-secret-key"
```

You can generate S3 keys from your [Stor Files dashboard](https://stor.co.id/s3-keys).

## Examples

| File | Description |
|------|-------------|
| `examples/basic.mjs` | PutObject, GetObject, HeadObject, DeleteObject |
| `examples/multipart.mjs` | Multipart upload for large files (>5MB) |
| `examples/range-request.mjs` | Streaming with Range requests (video/audio) |
| `examples/full-test.mjs` | Full test suite — all operations |

## Run

```bash
# Basic operations
npm test

# Multipart upload
npm run test:multipart

# Full test suite
npm run test:all
```

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `STOR_S3_ACCESS_KEY` | — | Your S3 access key (starts with `STOR`) |
| `STOR_S3_SECRET_KEY` | — | Your S3 secret key |
| `STOR_S3_ENDPOINT` | `https://upload.stor.co.id` | S3 endpoint URL |
| `STOR_S3_BUCKET` | `files` | Bucket name |

## Documentation

Full S3 API documentation: [stor.co.id/docs/s3-api](https://stor.co.id/docs/s3-api)

## License

MIT
