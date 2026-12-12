const assert = require('node:assert/strict');
const { describe, it, afterEach } = require('node:test');
const { postJsonWithRetry } = require('./api-client');

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
});

describe('postJsonWithRetry', () => {
  it('adds service and idempotency headers', async () => {
    let received;
    global.fetch = async (url, options) => {
      received = { url, options };
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };

    const result = await postJsonWithRetry({
      baseUrl: 'https://api.example.com/',
      path: '/api/internal/leads',
      secret: 'server-secret',
      payload: { externalKey: 'lead-1' },
      idempotencyKey: 'lead-1',
      timeoutMs: 100,
      maxRetries: 0,
    });

    assert.equal(result.ok, true);
    assert.equal(received.url, 'https://api.example.com/api/internal/leads');
    assert.equal(received.options.headers['x-n3mak-service-key'], 'server-secret');
    assert.equal(received.options.headers['idempotency-key'], 'lead-1');
  });

  it('rejects requests without a base url or idempotency key', async () => {
    await assert.rejects(
      postJsonWithRetry({ baseUrl: '', secret: 's', payload: {}, idempotencyKey: 'k' }),
      /BACKEND_API_URL/,
    );
    await assert.rejects(
      postJsonWithRetry({ baseUrl: 'https://api.example.com', secret: 's', payload: {} }),
      /idempotencyKey/,
    );
  });
});
