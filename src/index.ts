/**
 * Official TypeScript/Node.js SDK for the Postia API.
 * Zero runtime dependencies; uses the standard Fetch API.
 */

export const DEFAULT_BASE_URL = 'https://pub.postia.app';
export const DEFAULT_TIMEOUT_MS = 30_000;

export type PostStatus =
  | 'draft'
  | 'scheduled'
  | 'publishing'
  | 'published'
  | 'partiallyFailed'
  | 'failed'
  | 'canceled';

export type WebhookEventType =
  | 'post.published'
  | 'post.failed'
  | 'channel.disconnected';

export type WebhookDeliveryStatus = 'pending' | 'succeeded' | 'failed';

export interface PostiaFieldError {
  field: string;
  message: string;
}

export interface RateLimitInfo {
  limit?: number;
  remaining?: number;
  reset?: number;
}

export interface PostiaErrorOptions {
  status: number;
  code: string;
  title: string;
  detail?: string;
  errors?: PostiaFieldError[];
  requestId?: string;
  type?: string;
  retryAfter?: number;
  rateLimit?: RateLimitInfo;
}

/**
 * Error thrown when the Postia API returns a non-2xx response
 * (parsed from RFC 9457 `application/problem+json`).
 */
export class PostiaError extends Error {
  readonly status: number;
  readonly code: string;
  readonly title: string;
  readonly detail: string | undefined;
  readonly errors: PostiaFieldError[] | undefined;
  readonly requestId: string | undefined;
  readonly type: string | undefined;
  readonly retryAfter: number | undefined;
  readonly rateLimit: RateLimitInfo | undefined;

  constructor(options: PostiaErrorOptions) {
    const message = options.detail
      ? `${options.title}: ${options.detail}`
      : options.title;
    super(message);
    this.name = 'PostiaError';
    this.status = options.status;
    this.code = options.code;
    this.title = options.title;
    this.detail = options.detail;
    this.errors = options.errors;
    this.requestId = options.requestId;
    this.type = options.type;
    this.retryAfter = options.retryAfter;
    this.rateLimit = options.rateLimit;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export interface PostiaClientOptions {
  /** Bearer API key (`pst_live_...` or `pst_test_...`). */
  apiKey: string;
  /** API base URL. Defaults to `https://pub.postia.app`. */
  baseUrl?: string;
  /** Custom `fetch` implementation (defaults to `globalThis.fetch`). */
  fetch?: typeof globalThis.fetch;
  /** Request timeout in milliseconds. Defaults to `30000`. */
  timeoutMs?: number;
}

export interface RequestOptions {
  /** Idempotency key (`1..255` chars), sent on `POST` and `PATCH` requests. */
  idempotencyKey?: string;
  /** Optional `AbortSignal` to cancel the request. */
  signal?: AbortSignal;
  /** Additional request headers. */
  headers?: Record<string, string>;
  /** Override request timeout in milliseconds for this call. */
  timeoutMs?: number;
}

export interface MeAccount {
  id: string;
  status: string;
  [key: string]: unknown;
}

export interface MeKey {
  prefix: string;
  mode: string;
  scopes: string[];
  expires_at: string | null;
  [key: string]: unknown;
}

export interface MeLimits {
  requests_per_second: number;
  [key: string]: unknown;
}

export interface MeResponse {
  account: MeAccount;
  key: MeKey;
  limits: MeLimits;
  credits?: number;
}

export interface Channel {
  channel_id: string;
  network: string;
  /** Name of the channel, group, page or board posts go to. */
  title: string;
  /** Username or id of the channel on the network. */
  external_id?: string;
  /** The connected account; only on `account:destination` channels. */
  account?: { title: string; external_id: string };
  active: boolean;
}

function csv(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v.join(',') : v;
}

function isoDate(v: string | Date | undefined): string | undefined {
  return v instanceof Date ? v.toISOString() : v;
}

export interface ListChannelsResponse {
  data: Channel[];
}

export interface ListPostsParams {
  limit?: number;
  cursor?: string;
  status?: PostStatus;
  q?: string;
}

export interface PostRepeat {
  times?: string[];
  every?: number;
  unit?: string;
  [key: string]: unknown;
}

export interface PostFields {
  text?: string;
  title?: string | null;
  channel_ids?: string[];
  append_signature?: boolean;
  signature_id?: string | null;
  watermark_id?: string | null;
  folder_id?: string | null;
  settings?: Record<string, unknown>[];
  cross_post?: Record<string, unknown> | null;
  repeat?: PostRepeat | null;
  channel_overrides?: Record<string, unknown>[];
}

export interface CreatePostInput extends PostFields {
  channel_set_id?: string;
  schedule_at?: string;
  publish?: boolean;
}

export type UpdatePostInput = PostFields;

export interface SchedulePostInput {
  schedule_at: string;
}

export interface PostMedia {
  media_id: string;
  kind: string;
  mime_type: string;
  file_name: string;
  alt?: string | null;
  bytes?: number;
  width?: number;
  height?: number;
}

export interface PostChannelResult {
  channel_id: string | null;
  publication_id?: string;
  status: string;
  url?: string;
  error?: string;
}

export interface PostSummary {
  post_id: string;
  status: PostStatus;
  title?: string | null;
  text?: string;
  scheduled_at?: string | null;
  published_at?: string | null;
  repeat?: PostRepeat | null;
  channels?: PostChannelResult[];
  media?: number;
}

export interface Post {
  post_id: string;
  status: PostStatus;
  title?: string | null;
  text?: string;
  scheduled_at?: string | null;
  published_at?: string | null;
  repeat?: PostRepeat | null;
  media?: PostMedia[];
  has_cover?: boolean;
  append_signature?: boolean;
  settings?: Record<string, unknown>[];
  cross_post?: Record<string, unknown> | null;
  channels?: PostChannelResult[];
}

export interface ListPostsResponse {
  data: PostSummary[];
  total: number;
  next_cursor: string | null;
}

export interface DeleteResponse {
  deleted: boolean;
}

export interface StartUploadInput {
  post_id: string;
  file_name: string;
  byte_size?: number;
  as?: 'cover';
}

export interface StartUploadResponse {
  upload_id: string;
  upload_url: string;
  method: 'PUT';
  expires_in_seconds: number;
}

export interface CompleteUploadInput {
  post_id: string;
  as?: 'cover';
  alt?: string | null;
  file_name?: string;
}

export interface AddMediaFromUrlInput {
  post_id: string;
  url: string;
  alt?: string | null;
}

export interface GetAnalyticsParams {
  /** Last N days (1-365). Ignored when `from` is set. */
  days?: number;
  /** One channel id or several, from `listChannels()`. */
  channel_id?: string | string[];
  /** One network or several, e.g. `['telegram', 'instagram']`. */
  network?: string | string[];
  /** Period start, ISO 8601 date or date-time (`2026-11-01`). */
  from?: string | Date;
  /** Period end, inclusive. A bare date means the end of that day. */
  to?: string | Date;
}

export interface AnalyticsPublishing {
  days: number;
  published: number;
  failed: number;
  skipped: number;
  pending: number;
  per_network: Record<string, unknown>[];
  daily_published: Record<string, unknown>[];
}

export interface AnalyticsAudiencePoint {
  at: string;
  members: number;
}

export interface AnalyticsAudienceSeries {
  channel_id: string;
  network: string;
  title: string;
  change: number;
  points: AnalyticsAudiencePoint[];
}

/** `null` means the network does not give that number. */
export interface AnalyticsPostNumbers {
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  clicks: number | null;
}

export interface AnalyticsPost extends AnalyticsPostNumbers {
  post_id: string;
  channel_id: string | null;
  network: string | null;
  /** The channel's name. */
  title: string | null;
  /** How the post begins. */
  text: string;
  url: string | null;
  published_at: string;
  /** When the network was last asked. */
  read_at: string;
}

export interface AnalyticsPosts {
  /** How many posts the totals cover. */
  measured: number;
  totals: AnalyticsPostNumbers;
  /** The 20 most recent of them. */
  posts: AnalyticsPost[];
}

export interface AnalyticsResponse {
  publishing?: AnalyticsPublishing;
  audience?: AnalyticsAudienceSeries[];
  posts?: AnalyticsPosts;
}

export interface Webhook {
  id: string;
  url: string;
  events: WebhookEventType[];
  active: boolean;
  failing_since: string | null;
  created_at: string;
  /** Signing secret (`whsec_...`), returned only on create and secret rotation. */
  secret?: string;
}

export interface ListWebhooksResponse {
  data: Webhook[];
}

export interface CreateWebhookInput {
  url: string;
  events: WebhookEventType[];
}

export interface UpdateWebhookInput {
  url?: string;
  events?: WebhookEventType[];
  active?: boolean;
}

export interface WebhookDelivery {
  id: string;
  event_id: string;
  type: string;
  status: WebhookDeliveryStatus;
  attempt: number;
  next_attempt_at: string | null;
  response_status: number | null;
  response_ms: number | null;
  error: string | null;
  created_at: string;
}

export interface ListWebhookDeliveriesParams {
  limit?: number;
  cursor?: string;
}

export interface ListWebhookDeliveriesResponse {
  data: WebhookDelivery[];
  next_cursor: string | null;
}

export interface WebhookEvent<TData = Record<string, unknown>> {
  id: string;
  type: WebhookEventType | string;
  created_at: string;
  data: TData;
}

export interface UploadMediaInput {
  post_id: string;
  file_name: string;
  data: BodyInit | ArrayBuffer | ArrayBufferView;
  contentType?: string;
  byte_size?: number;
  as?: 'cover';
  alt?: string | null;
}

export interface VerifyWebhookSignatureOptions {
  /** Raw request body bytes or UTF-8 string. */
  payload: string | Uint8Array;
  /** Value of the `Postia-Signature` header (`t=<unix>,v1=<hex>`). */
  signatureHeader: string;
  /** Endpoint signing secret (`whsec_...`). */
  secret: string;
  /** Maximum allowed clock skew in seconds. Defaults to `300` (5 minutes). */
  toleranceSeconds?: number;
  /** Current Unix timestamp in seconds (defaults to `Math.floor(Date.now() / 1000)`). */
  nowSeconds?: number;
}

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

function extractCodeFromType(type: unknown, status: number): string {
  if (typeof type === 'string' && type.length > 0 && type !== 'about:blank') {
    const clean = type.split('?')[0]?.split('#')[0] ?? '';
    const segments = clean.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    if (last) {
      return last;
    }
  }
  return `http_${status}`;
}

function parseOptionalInt(value: string | null): number | undefined {
  if (value === null || value === '') return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseRateLimit(headers: Headers): RateLimitInfo | undefined {
  const limit = parseOptionalInt(headers.get('ratelimit-limit'));
  const remaining = parseOptionalInt(headers.get('ratelimit-remaining'));
  const reset = parseOptionalInt(headers.get('ratelimit-reset'));
  if (limit === undefined && remaining === undefined && reset === undefined) {
    return undefined;
  }
  return { limit, remaining, reset };
}

function isFieldErrorArray(value: unknown): value is PostiaFieldError[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Record<string, unknown>).field === 'string' &&
        typeof (item as Record<string, unknown>).message === 'string',
    )
  );
}

function buildQuery(
  params?: Record<string, string | number | boolean | undefined>,
): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verify a `Postia-Signature` webhook header using Web Crypto HMAC-SHA256.
 * Rejects signatures whose timestamp is older or newer than `toleranceSeconds` (default 300s).
 */
export async function verifyWebhookSignature(
  options: VerifyWebhookSignatureOptions,
): Promise<boolean> {
  const {
    payload,
    signatureHeader,
    secret,
    toleranceSeconds = 300,
    nowSeconds = Math.floor(Date.now() / 1000),
  } = options;

  if (!signatureHeader || !secret) return false;

  let timestampStr: string | undefined;
  const signatures: string[] = [];

  for (const part of signatureHeader.split(',')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const k = part.slice(0, eqIndex).trim();
    const v = part.slice(eqIndex + 1).trim();
    if (k === 't') timestampStr = v;
    else if (k === 'v1' && v) signatures.push(v.toLowerCase());
  }

  if (!timestampStr || signatures.length === 0) return false;
  if (!/^\d+$/.test(timestampStr)) return false;

  const timestamp = Number.parseInt(timestampStr, 10);
  if (!Number.isFinite(timestamp)) return false;
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;

  const encoder = new TextEncoder();
  const payloadBytes =
    typeof payload === 'string' ? encoder.encode(payload) : payload;
  const prefixBytes = encoder.encode(`${timestampStr}.`);
  const signedBytes = new Uint8Array(prefixBytes.length + payloadBytes.length);
  signedBytes.set(prefixBytes, 0);
  signedBytes.set(payloadBytes, prefixBytes.length);

  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const macBuffer = await globalThis.crypto.subtle.sign('HMAC', key, signedBytes);
  const expectedHex = Array.from(new Uint8Array(macBuffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

  return signatures.some((sig) => timingSafeEqualHex(sig, expectedHex));
}

/**
 * Client for the Postia public API (`https://pub.postia.app`).
 */
export class PostiaClient {
  readonly apiKey: string;
  readonly baseUrl: string;
  readonly timeoutMs: number;
  private readonly fetchImpl: typeof globalThis.fetch;

  constructor(options: PostiaClientOptions) {
    if (!options || typeof options.apiKey !== 'string' || options.apiKey.trim() === '') {
      throw new Error('PostiaClient requires a non-empty apiKey');
    }
    const fetchFn = options.fetch ?? globalThis.fetch;
    if (typeof fetchFn !== 'function') {
      throw new Error('No fetch implementation available');
    }
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = fetchFn;
  }

  private async request<T>(
    method: HttpMethod,
    path: string,
    params?: {
      query?: Record<string, string | number | boolean | undefined>;
      body?: unknown;
      options?: RequestOptions;
    },
  ): Promise<T> {
    const options = params?.options;
    const url = `${this.baseUrl}${path}${buildQuery(params?.query)}`;

    const headers: Record<string, string> = {
      Accept: 'application/json, application/problem+json',
      Authorization: `Bearer ${this.apiKey}`,
      ...options?.headers,
    };

    if (
      (method === 'POST' || method === 'PATCH') &&
      options?.idempotencyKey !== undefined
    ) {
      headers['Idempotency-Key'] = options.idempotencyKey;
    }

    let bodyStr: string | undefined;
    if (params?.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      bodyStr = JSON.stringify(params.body);
    }

    const timeoutMs = options?.timeoutMs ?? this.timeoutMs;
    const controller = new AbortController();
    let timedOut = false;

    const onParentAbort = () => controller.abort(options?.signal?.reason);
    if (options?.signal) {
      if (options.signal.aborted) {
        controller.abort(options.signal.reason);
      } else {
        options.signal.addEventListener('abort', onParentAbort, { once: true });
      }
    }

    const timer =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            controller.abort(new Error(`Request timed out after ${timeoutMs}ms`));
          }, timeoutMs)
        : undefined;

    try {
      const response = await this.fetchImpl(url, {
        method,
        headers,
        body: bodyStr,
        signal: controller.signal,
      });

      const rawText = await response.text();
      let parsed: unknown = undefined;
      if (rawText.length > 0) {
        try {
          parsed = JSON.parse(rawText);
        } catch {
          parsed = undefined;
        }
      }

      if (!response.ok) {
        const problem =
          typeof parsed === 'object' && parsed !== null
            ? (parsed as Record<string, unknown>)
            : {};

        const status =
          typeof problem.status === 'number' ? problem.status : response.status;
        const type = typeof problem.type === 'string' ? problem.type : undefined;
        const code =
          typeof problem.code === 'string'
            ? problem.code
            : extractCodeFromType(type, status);
        const title =
          typeof problem.title === 'string'
            ? problem.title
            : response.statusText || `HTTP ${status}`;
        const detail =
          typeof problem.detail === 'string'
            ? problem.detail
            : parsed === undefined && rawText.length > 0
              ? rawText.slice(0, 500)
              : undefined;
        const errors = isFieldErrorArray(problem.errors)
          ? problem.errors
          : undefined;
        const requestId =
          typeof problem.request_id === 'string'
            ? problem.request_id
            : response.headers.get('x-request-id') ?? undefined;

        throw new PostiaError({
          status,
          code,
          title,
          detail,
          errors,
          requestId,
          type,
          retryAfter: parseOptionalInt(response.headers.get('retry-after')),
          rateLimit: parseRateLimit(response.headers),
        });
      }

      return (parsed ?? {}) as T;
    } catch (err) {
      if (timedOut && err instanceof Error && err.name === 'AbortError') {
        throw new Error(`Request timed out after ${timeoutMs}ms`);
      }
      throw err;
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      if (options?.signal) {
        options.signal.removeEventListener('abort', onParentAbort);
      }
    }
  }

  // ---- Account ----

  /** `GET /v1/me` — Inspect the caller's account, key scopes, rate limits, and credits. */
  getMe(options?: RequestOptions): Promise<MeResponse> {
    return this.request<MeResponse>('GET', '/v1/me', { options });
  }

  /** `GET /v1/channels` — List connected social channels (`channels:read`). */
  listChannels(options?: RequestOptions): Promise<ListChannelsResponse> {
    return this.request<ListChannelsResponse>('GET', '/v1/channels', { options });
  }

  // ---- Posts ----

  /** `GET /v1/posts` — List posts, newest first (`posts:read`). */
  listPosts(
    params?: ListPostsParams,
    options?: RequestOptions,
  ): Promise<ListPostsResponse> {
    return this.request<ListPostsResponse>('GET', '/v1/posts', {
      query: params
        ? {
            limit: params.limit,
            cursor: params.cursor,
            status: params.status,
            q: params.q,
          }
        : undefined,
      options,
    });
  }

  /** Iterate through all pages of posts matching `params`. */
  async *paginatePosts(
    params?: Omit<ListPostsParams, 'cursor'>,
    options?: RequestOptions,
  ): AsyncGenerator<PostSummary, void, undefined> {
    let cursor: string | undefined;
    do {
      const page = await this.listPosts({ ...params, cursor }, options);
      for (const item of page.data) {
        yield item;
      }
      cursor = page.next_cursor ?? undefined;
    } while (cursor);
  }

  /** `POST /v1/posts` — Create a draft, or schedule/publish immediately (`posts:write`). */
  createPost(
    input: CreatePostInput,
    options?: RequestOptions,
  ): Promise<Post> {
    return this.request<Post>('POST', '/v1/posts', { body: input, options });
  }

  /** `GET /v1/posts/{post_id}` — Fetch one post with its media and per-channel results (`posts:read`). */
  getPost(postId: string, options?: RequestOptions): Promise<Post> {
    return this.request<Post>(
      'GET',
      `/v1/posts/${encodeURIComponent(postId)}`,
      { options },
    );
  }

  /** `PATCH /v1/posts/{post_id}` — Update a draft post (`posts:write`). */
  updatePost(
    postId: string,
    input: UpdatePostInput,
    options?: RequestOptions,
  ): Promise<Post> {
    return this.request<Post>(
      'PATCH',
      `/v1/posts/${encodeURIComponent(postId)}`,
      { body: input, options },
    );
  }

  /** `DELETE /v1/posts/{post_id}` — Delete a post (`posts:write`). */
  deletePost(
    postId: string,
    options?: RequestOptions,
  ): Promise<DeleteResponse> {
    return this.request<DeleteResponse>(
      'DELETE',
      `/v1/posts/${encodeURIComponent(postId)}`,
      { options },
    );
  }

  /** `POST /v1/posts/{post_id}/publish` — Send a draft post now (`posts:write`). */
  publishPost(postId: string, options?: RequestOptions): Promise<Post> {
    return this.request<Post>(
      'POST',
      `/v1/posts/${encodeURIComponent(postId)}/publish`,
      { options },
    );
  }

  /** `POST /v1/posts/{post_id}/schedule` — Schedule a draft post (`posts:write`). */
  schedulePost(
    postId: string,
    input: SchedulePostInput | string,
    options?: RequestOptions,
  ): Promise<Post> {
    const body: SchedulePostInput =
      typeof input === 'string' ? { schedule_at: input } : input;
    return this.request<Post>(
      'POST',
      `/v1/posts/${encodeURIComponent(postId)}/schedule`,
      { body, options },
    );
  }

  // ---- Media ----

  /** `POST /v1/media/uploads` — Request a presigned upload URL (`media:write`). */
  startUpload(
    input: StartUploadInput,
    options?: RequestOptions,
  ): Promise<StartUploadResponse> {
    return this.request<StartUploadResponse>('POST', '/v1/media/uploads', {
      body: input,
      options,
    });
  }

  /** `POST /v1/media/uploads/{upload_id}/complete` — Attach an uploaded file to its post (`media:write`). */
  completeUpload(
    uploadId: string,
    input: CompleteUploadInput,
    options?: RequestOptions,
  ): Promise<Post> {
    return this.request<Post>(
      'POST',
      `/v1/media/uploads/${encodeURIComponent(uploadId)}/complete`,
      { body: input, options },
    );
  }

  /**
   * Convenience helper: `startUpload` -> `PUT` bytes to presigned `upload_url` -> `completeUpload`.
   */
  async uploadMedia(
    input: UploadMediaInput,
    options?: RequestOptions,
  ): Promise<Post> {
    const inferredSize =
      input.byte_size ??
      (input.data instanceof ArrayBuffer
        ? input.data.byteLength
        : ArrayBuffer.isView(input.data)
          ? input.data.byteLength
          : typeof input.data === 'string'
            ? new TextEncoder().encode(input.data).byteLength
            : undefined);

    const start = await this.startUpload(
      {
        post_id: input.post_id,
        file_name: input.file_name,
        ...(inferredSize !== undefined ? { byte_size: inferredSize } : {}),
        ...(input.as !== undefined ? { as: input.as } : {}),
      },
      options,
    );

    const putHeaders: Record<string, string> = {};
    if (input.contentType) {
      putHeaders['Content-Type'] = input.contentType;
    }

    const putBody: BodyInit = ArrayBuffer.isView(input.data)
      ? (input.data as unknown as BodyInit)
      : (input.data as BodyInit);

    const putResponse = await this.fetchImpl(start.upload_url, {
      method: start.method,
      headers: putHeaders,
      body: putBody,
      signal: options?.signal,
    });

    if (!putResponse.ok) {
      throw new PostiaError({
        status: putResponse.status,
        code: 'upload_failed',
        title: `Presigned upload failed with HTTP ${putResponse.status}`,
        detail: putResponse.statusText || undefined,
      });
    }

    return this.completeUpload(
      start.upload_id,
      {
        post_id: input.post_id,
        file_name: input.file_name,
        ...(input.as !== undefined ? { as: input.as } : {}),
        ...(input.alt !== undefined ? { alt: input.alt } : {}),
      },
      options,
    );
  }

  /** `POST /v1/media/from_url` — Attach a file downloaded by Postia from a public HTTPS URL (`media:write`). */
  addMediaFromUrl(
    input: AddMediaFromUrlInput,
    options?: RequestOptions,
  ): Promise<Post> {
    return this.request<Post>('POST', '/v1/media/from_url', {
      body: input,
      options,
    });
  }

  // ---- Analytics ----

  /** `GET /v1/analytics` — Get publishing counts and audience series (`analytics:read`). */
  getAnalytics(
    params?: GetAnalyticsParams,
    options?: RequestOptions,
  ): Promise<AnalyticsResponse> {
    return this.request<AnalyticsResponse>('GET', '/v1/analytics', {
      query: params
        ? {
            days: params.days,
            channel_id: csv(params.channel_id),
            network: csv(params.network),
            from: isoDate(params.from),
            to: isoDate(params.to),
          }
        : undefined,
      options,
    });
  }

  // ---- Webhooks ----

  /** `GET /v1/webhooks` — List webhook endpoints (`webhooks:manage`). */
  listWebhooks(options?: RequestOptions): Promise<ListWebhooksResponse> {
    return this.request<ListWebhooksResponse>('GET', '/v1/webhooks', {
      options,
    });
  }

  /** `POST /v1/webhooks` — Create a webhook endpoint (`webhooks:manage`). */
  createWebhook(
    input: CreateWebhookInput,
    options?: RequestOptions,
  ): Promise<Webhook> {
    return this.request<Webhook>('POST', '/v1/webhooks', {
      body: input,
      options,
    });
  }

  /** `GET /v1/webhooks/{webhook_id}` — Fetch a webhook endpoint (`webhooks:manage`). */
  getWebhook(webhookId: string, options?: RequestOptions): Promise<Webhook> {
    return this.request<Webhook>(
      'GET',
      `/v1/webhooks/${encodeURIComponent(webhookId)}`,
      { options },
    );
  }

  /** `PATCH /v1/webhooks/{webhook_id}` — Update or re-enable a webhook endpoint (`webhooks:manage`). */
  updateWebhook(
    webhookId: string,
    input: UpdateWebhookInput,
    options?: RequestOptions,
  ): Promise<Webhook> {
    return this.request<Webhook>(
      'PATCH',
      `/v1/webhooks/${encodeURIComponent(webhookId)}`,
      { body: input, options },
    );
  }

  /** `DELETE /v1/webhooks/{webhook_id}` — Delete a webhook endpoint and its history (`webhooks:manage`). */
  deleteWebhook(
    webhookId: string,
    options?: RequestOptions,
  ): Promise<DeleteResponse> {
    return this.request<DeleteResponse>(
      'DELETE',
      `/v1/webhooks/${encodeURIComponent(webhookId)}`,
      { options },
    );
  }

  /** `POST /v1/webhooks/{webhook_id}/rotate_secret` — Rotate the signing secret (`webhooks:manage`). */
  rotateWebhookSecret(
    webhookId: string,
    options?: RequestOptions,
  ): Promise<Webhook> {
    return this.request<Webhook>(
      'POST',
      `/v1/webhooks/${encodeURIComponent(webhookId)}/rotate_secret`,
      { options },
    );
  }

  /** `POST /v1/webhooks/{webhook_id}/test` — Queue a `ping` delivery (`webhooks:manage`). */
  testWebhook(
    webhookId: string,
    options?: RequestOptions,
  ): Promise<WebhookDelivery> {
    return this.request<WebhookDelivery>(
      'POST',
      `/v1/webhooks/${encodeURIComponent(webhookId)}/test`,
      { options },
    );
  }

  /** `GET /v1/webhooks/{webhook_id}/deliveries` — List deliveries, newest first (`webhooks:manage`). */
  listWebhookDeliveries(
    webhookId: string,
    params?: ListWebhookDeliveriesParams,
    options?: RequestOptions,
  ): Promise<ListWebhookDeliveriesResponse> {
    return this.request<ListWebhookDeliveriesResponse>(
      'GET',
      `/v1/webhooks/${encodeURIComponent(webhookId)}/deliveries`,
      {
        query: params
          ? {
              limit: params.limit,
              cursor: params.cursor,
            }
          : undefined,
        options,
      },
    );
  }

  /** `POST /v1/webhooks/{webhook_id}/deliveries/{delivery_id}/redeliver` — Redeliver an event (`webhooks:manage`). */
  redeliverWebhook(
    webhookId: string,
    deliveryId: string,
    options?: RequestOptions,
  ): Promise<WebhookDelivery> {
    return this.request<WebhookDelivery>(
      'POST',
      `/v1/webhooks/${encodeURIComponent(webhookId)}/deliveries/${encodeURIComponent(deliveryId)}/redeliver`,
      { options },
    );
  }
}

export { PostiaClient as Postia };
export default PostiaClient;
