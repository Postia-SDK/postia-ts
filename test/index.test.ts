import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  DEFAULT_BASE_URL,
  PostiaClient,
  PostiaError,
  verifyWebhookSignature,
} from '../src/index.ts';

interface CapturedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
}

function makeMockFetch(
  handler: (req: CapturedRequest, rawInit: RequestInit) => Response | Promise<Response>,
) {
  const captured: CapturedRequest[] = [];
  const mockFetch: typeof globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const headers: Record<string, string> = {};
    if (init.headers) {
      const h = new Headers(init.headers);
      h.forEach((v, k) => {
        headers[k.toLowerCase()] = v;
      });
    }
    let body: unknown = undefined;
    if (typeof init.body === 'string') {
      try {
        body = JSON.parse(init.body);
      } catch {
        body = init.body;
      }
    } else if (init.body !== undefined) {
      body = init.body;
    }
    const req: CapturedRequest = {
      url,
      method: (init.method ?? 'GET').toUpperCase(),
      headers,
      body,
    };
    captured.push(req);
    return handler(req, init);
  };
  return { mockFetch, captured };
}

function jsonResponse(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

test('constructor validation and defaults', () => {
  assert.equal(DEFAULT_BASE_URL, 'https://pub.postia.app');
  assert.throws(() => new PostiaClient({ apiKey: '' }), /apiKey/);
  const client = new PostiaClient({ apiKey: 'pst_test_123', baseUrl: 'https://example.test///' });
  assert.equal(client.baseUrl, 'https://example.test');
});

test('covers all 22 endpoints with auth, query params, and idempotencyKey', async () => {
  const { mockFetch, captured } = makeMockFetch((req) => {
    if (req.url.endsWith('/v1/me')) {
      return jsonResponse({
        account: { id: 'acc-1', status: 'active' },
        key: { prefix: 'pst_test_12', mode: 'test', scopes: ['posts:read'], expires_at: null },
        limits: { requests_per_second: 5 },
        credits: 20,
      });
    }
    if (req.url.endsWith('/v1/channels')) {
      return jsonResponse({ data: [{ channel_id: 'ch-1', network: 'telegram', title: 'News', active: true }] });
    }
    if (req.url.includes('/v1/posts?')) {
      return jsonResponse({ data: [{ post_id: 'p-1', status: 'draft', media: 0 }], total: 1, next_cursor: null });
    }
    if (req.method === 'POST' && req.url.endsWith('/v1/posts')) {
      return jsonResponse({ post_id: 'p-1', status: 'draft', text: 'hi' }, 201);
    }
    if (req.method === 'DELETE' && req.url.endsWith('/v1/posts/p-1')) {
      return jsonResponse({ deleted: true });
    }
    if (req.method === 'POST' && req.url.endsWith('/v1/media/uploads')) {
      return jsonResponse({
        upload_id: 'up-1',
        upload_url: 'https://uploads.example/up-1',
        method: 'PUT',
        expires_in_seconds: 300,
      }, 201);
    }
    if (req.url.startsWith('https://uploads.example/')) {
      return new Response('', { status: 200 });
    }
    if (req.url.endsWith('/v1/webhooks') && req.method === 'GET') {
      return jsonResponse({ data: [] });
    }
    if (req.url.endsWith('/deliveries?limit=10&cursor=c1')) {
      return jsonResponse({ data: [], next_cursor: null });
    }
    if (req.url.endsWith('/delete') || req.method === 'DELETE') {
      return jsonResponse({ deleted: true });
    }
    return jsonResponse({ ok: true });
  });

  const client = new PostiaClient({
    apiKey: 'pst_test_secret',
    baseUrl: 'https://api.postia.test',
    fetch: mockFetch,
  });

  const me = await client.getMe();
  assert.equal(me.credits, 20);

  const channels = await client.listChannels();
  assert.equal(channels.data[0]?.channel_id, 'ch-1');

  await client.listPosts({ limit: 10, cursor: 'abc', status: 'draft', q: 'hello' });
  await client.createPost({ text: 'hi', channel_ids: ['ch-1'] }, { idempotencyKey: 'idem-1' });
  await client.getPost('p-1');
  await client.updatePost('p-1', { text: 'updated' }, { idempotencyKey: 'idem-2' });
  await client.publishPost('p-1', { idempotencyKey: 'idem-3' });
  await client.schedulePost('p-1', { schedule_at: '2026-12-24T09:00:00Z' }, { idempotencyKey: 'idem-4' });
  await client.deletePost('p-1');
  await client.startUpload({ post_id: 'p-1', file_name: 'a.jpg', byte_size: 10 }, { idempotencyKey: 'idem-5' });
  await client.completeUpload('up-1', { post_id: 'p-1', alt: 'photo' }, { idempotencyKey: 'idem-6' });
  await client.uploadMedia({
    post_id: 'p-1',
    file_name: 'b.png',
    data: new Uint8Array([1, 2, 3]),
    contentType: 'image/png',
    alt: 'alt text',
  });
  await client.addMediaFromUrl({ post_id: 'p-1', url: 'https://example.com/pic.jpg' }, { idempotencyKey: 'idem-7' });
  await client.getAnalytics({ days: 7, channel_id: 'ch-1' });
  await client.listWebhooks();
  await client.createWebhook({ url: 'https://hook.example/in', events: ['post.published'] }, { idempotencyKey: 'idem-8' });
  await client.getWebhook('wh-1');
  await client.updateWebhook('wh-1', { active: true }, { idempotencyKey: 'idem-9' });
  await client.deleteWebhook('wh-1');
  await client.rotateWebhookSecret('wh-1', { idempotencyKey: 'idem-10' });
  await client.testWebhook('wh-1', { idempotencyKey: 'idem-11' });
  await client.listWebhookDeliveries('wh-1', { limit: 10, cursor: 'c1' });
  await client.redeliverWebhook('wh-1', 'del-1', { idempotencyKey: 'idem-12' });

  // Verify Authorization header on API calls
  const apiCalls = captured.filter((c) => c.url.startsWith('https://api.postia.test'));
  assert.ok(apiCalls.length >= 22);
  for (const call of apiCalls) {
    assert.equal(call.headers['authorization'], 'Bearer pst_test_secret');
  }

  // Verify idempotency keys
  const createCall = captured.find((c) => c.method === 'POST' && c.url.endsWith('/v1/posts'));
  assert.equal(createCall?.headers['idempotency-key'], 'idem-1');
  const patchCall = captured.find((c) => c.method === 'PATCH' && c.url.endsWith('/v1/posts/p-1'));
  assert.equal(patchCall?.headers['idempotency-key'], 'idem-2');

  // Verify query parameters
  const listPostsCall = captured.find((c) => c.url.includes('/v1/posts?'));
  assert.equal(
    listPostsCall?.url,
    'https://api.postia.test/v1/posts?limit=10&cursor=abc&status=draft&q=hello',
  );
  const analyticsCall = captured.find((c) => c.url.includes('/v1/analytics'));
  assert.equal(
    analyticsCall?.url,
    'https://api.postia.test/v1/analytics?days=7&channel_id=ch-1',
  );
});

test('parses RFC 9457 application/problem+json into PostiaError', async () => {
  const { mockFetch } = makeMockFetch(() =>
    new Response(
      JSON.stringify({
        type: 'https://developers.postia.app/errors/validation_failed',
        title: 'The request has invalid fields',
        status: 400,
        detail: 'Check text length',
        errors: [{ field: 'text', message: 'Must be at most 100000 characters' }],
        request_id: 'req_abc123',
      }),
      {
        status: 400,
        headers: {
          'Content-Type': 'application/problem+json',
          'Retry-After': '5',
          'RateLimit-Limit': '20',
          'RateLimit-Remaining': '0',
          'RateLimit-Reset': '1',
        },
      },
    ),
  );

  const client = new PostiaClient({ apiKey: 'pst_test_123', fetch: mockFetch });

  await assert.rejects(
    () => client.createPost({ text: 'bad' }),
    (err: unknown) => {
      assert.ok(err instanceof PostiaError);
      assert.equal(err.status, 400);
      assert.equal(err.code, 'validation_failed');
      assert.equal(err.title, 'The request has invalid fields');
      assert.equal(err.detail, 'Check text length');
      assert.deepEqual(err.errors, [
        { field: 'text', message: 'Must be at most 100000 characters' },
      ]);
      assert.equal(err.requestId, 'req_abc123');
      assert.equal(err.retryAfter, 5);
      assert.deepEqual(err.rateLimit, { limit: 20, remaining: 0, reset: 1 });
      return true;
    },
  );
});

test('verifyWebhookSignature validates HMAC-SHA256 and timestamp window', async () => {
  const secret = 'whsec_test_secret_value';
  const payload = JSON.stringify({ id: 'evt_1', type: 'post.published' });
  const t = 1_700_000_000;
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${t}.${payload}`)
    .digest('hex');

  assert.equal(
    await verifyWebhookSignature({
      payload,
      signatureHeader: `t=${t},v1=${sig}`,
      secret,
      nowSeconds: t + 10,
    }),
    true,
  );

  // Expired timestamp
  assert.equal(
    await verifyWebhookSignature({
      payload,
      signatureHeader: `t=${t},v1=${sig}`,
      secret,
      nowSeconds: t + 400,
    }),
    false,
  );

  // Tampered payload
  assert.equal(
    await verifyWebhookSignature({
      payload: '{"id":"evt_2"}',
      signatureHeader: `t=${t},v1=${sig}`,
      secret,
      nowSeconds: t + 10,
    }),
    false,
  );
});
