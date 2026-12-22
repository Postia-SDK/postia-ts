# Changelog

All notable changes to the Postia TypeScript SDK (`postia`) will be documented in this file.

## [1.2.0] - 2026-12-22

### Added

- Types for `posts` in the analytics response: views, reach, likes, comments, shares, saves and clicks, in total and per post. A number the network does not give is null.

## [1.1.0] - 2026-12-04

### Added

- Analytics filters: period (`from` / `to`), networks and several channels at once.
- Channel `external_id` (username or id on the network) and `account` (the connected account of a destination).

### Changed

- A destination channel's `title` is now its own name instead of "account / destination".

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
