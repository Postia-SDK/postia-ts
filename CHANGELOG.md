# Changelog

All notable changes to the Postia TypeScript SDK (`postia`) will be documented in this file.

## [1.0.0] - 2026-12-03

### Added

- Initial release of the official zero-dependency TypeScript / Node.js SDK for the Postia API (`https://pub.postia.app`), built on native `fetch` and Web Crypto (`Node >= 18`, Deno, Bun, Cloudflare Workers, and modern browsers).
- Full coverage of all 22 OpenAPI 3.1 endpoints:
  - **Account**: `getMe()`, `listChannels()`
  - **Posts**: `listPosts()`, `paginatePosts()`, `createPost()`, `getPost()`, `updatePost()`, `deletePost()`, `publishPost()`, `schedulePost()`
  - **Media**: `startUpload()`, `completeUpload()`, `uploadMedia()`, `addMediaFromUrl()`
  - **Analytics**: `getAnalytics()`
  - **Webhooks**: `listWebhooks()`, `createWebhook()`, `getWebhook()`, `updateWebhook()`, `deleteWebhook()`, `rotateWebhookSecret()`, `testWebhook()`, `listWebhookDeliveries()`, `redeliverWebhook()`
- Bearer API key authentication (`Authorization: Bearer <apiKey>`) via `PostiaClient`.
- `Idempotency-Key` header support via `RequestOptions.idempotencyKey` on `POST` and `PATCH` requests.
- Typed RFC 9457 `application/problem+json` error handling via `PostiaError` (exposing `status`, `code`, `title`, `detail`, `errors`, `requestId`, `type`, `retryAfter`, and `rateLimit`).
- Webhook HMAC-SHA256 signature and timestamp-window verification via `verifyWebhookSignature()`.
