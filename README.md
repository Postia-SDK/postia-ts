# Postia TypeScript SDK (`postia`)

[![Official Postia SDK](https://img.shields.io/badge/Postia-Official%20SDK-000000?style=flat-square)](https://developers.postia.app/)

Official TypeScript / Node.js SDK for the [Postia API](https://pub.postia.app). Zero runtime dependencies — uses native `fetch` and Web Crypto (`Node >= 18`, Deno, Bun, Cloudflare Workers, and modern browsers).

## Installation

```bash
npm install postia
```

## Quick Start

```ts
import { PostiaClient, PostiaError } from 'postia';

const postia = new PostiaClient({
  apiKey: process.env.POSTIA_API_KEY!,
  // baseUrl: 'https://pub.postia.app', // default
});

// 1. Check account, scopes, and credits
const me = await postia.getMe();
console.log(`Credits remaining: ${me.credits}`);

// 2. List connected channels
const { data: channels } = await postia.listChannels();

// 3. Create & schedule a post (with optional Idempotency-Key)
const post = await postia.createPost(
  {
    text: 'Hello from the Postia TypeScript SDK!',
    channel_ids: channels.map((c) => c.channel_id),
    schedule_at: '2026-12-24T09:00:00Z',
  },
  { idempotencyKey: 'welcome-post-2026-12-24' },
);
```

## Error Handling (`application/problem+json`)

All non-2xx responses are parsed into a typed `PostiaError`:

```ts
try {
  await postia.createPost({ text: 'Hello' });
} catch (err) {
  if (err instanceof PostiaError) {
    console.error({
      status: err.status,
      code: err.code,         // e.g. 'validation_failed', 'credits_exhausted', 'rate_limited'
      title: err.title,
      detail: err.detail,
      errors: err.errors,     // [{ field, message }]
      requestId: err.requestId,
      retryAfter: err.retryAfter,
    });
  }
}
```

## Endpoints Covered

| Group | Methods |
| --- | --- |
| Account | `getMe()`, `listChannels()` |
| Posts | `listPosts()`, `paginatePosts()`, `createPost()`, `getPost()`, `updatePost()`, `deletePost()`, `publishPost()`, `schedulePost()` |
| Media | `startUpload()`, `completeUpload()`, `uploadMedia()`, `addMediaFromUrl()` |
| Analytics | `getAnalytics()` |
| Webhooks | `listWebhooks()`, `createWebhook()`, `getWebhook()`, `updateWebhook()`, `deleteWebhook()`, `rotateWebhookSecret()`, `testWebhook()`, `listWebhookDeliveries()`, `redeliverWebhook()` |

## Media Upload Helper

```ts
import { readFile } from 'node:fs/promises';

const draft = await postia.createPost({
  text: 'Check out this photo!',
  channel_ids: [channelId],
});

const bytes = await readFile('./photo.jpg');
const updated = await postia.uploadMedia({
  post_id: draft.post_id,
  file_name: 'photo.jpg',
  data: bytes,
  contentType: 'image/jpeg',
  alt: 'A sunny landscape',
});

await postia.publishPost(updated.post_id);
```

## Webhook Signature Verification

```ts
import { verifyWebhookSignature } from 'postia';

const isValid = await verifyWebhookSignature({
  payload: rawRequestBody,
  signatureHeader: req.headers['postia-signature'],
  secret: process.env.POSTIA_WEBHOOK_SECRET!,
});
```

## License

MIT
