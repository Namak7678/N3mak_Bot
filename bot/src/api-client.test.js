const assert = require('node:assert/strict');
const { describe, it, afterEach } = require('node:test');
const { propagation } = require('@opentelemetry/api');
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

  it('forwards active trace context to the internal API', async () => {
    let received;
    propagation.setGlobalPropagator({
      inject(_context, carrier, setter) {
        setter.set(carrier, 'traceparent', '00-0123456789abcdef0123456789abcdef-0123456789abcdef-01');
        setter.set(carrier, 'baggage', 'user.id=private');
      },
      extract(context) {
        return context;
      },
      fields() {
        return ['traceparent', 'baggage'];
      },
    });
    global.fetch = async (_url, options) => {
      received = options;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };

    await postJsonWithRetry({
      baseUrl: 'https://api.example.com',
      path: '/api/internal/leads',
      secret: 'server-secret',
      payload: { externalKey: 'lead-2' },
      idempotencyKey: 'lead-2',
      timeoutMs: 100,
      maxRetries: 0,
    });

    assert.equal(
      received.headers.traceparent,
      '00-0123456789abcdef0123456789abcdef-0123456789abcdef-01',
    );
    assert.equal(received.headers.baggage, undefined);
  });
});
