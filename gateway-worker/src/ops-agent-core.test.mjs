import test from 'node:test';
import assert from 'node:assert/strict';
import { checkHealthTarget } from './ops-agent-core.mjs';

test('health check reports an HTTP 200 JSON health endpoint as healthy', async () => {
  const result = await checkHealthTarget(
    { name: 'gateway', url: 'https://example.test/health' },
    async () => new Response(JSON.stringify({ ok: true, service: 'n3mak-gateway' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }),
  );
  assert.equal(result.status, 'healthy');
  assert.equal(result.http_status, 200);
});

test('health check accepts Railway status: ok payloads', async () => {
  const result = await checkHealthTarget(
    { name: 'railway_bot', url: 'https://example.test/health' },
    async () => new Response(JSON.stringify({ status: 'ok' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }),
  );
  assert.equal(result.status, 'healthy');
});

test('health check reports non-2xx responses as unhealthy without throwing', async () => {
  const result = await checkHealthTarget(
    { name: 'gateway', url: 'https://example.test/health' },
    async () => new Response('unavailable', { status: 503 }),
  );
  assert.equal(result.status, 'unhealthy');
  assert.equal(result.http_status, 503);
});

test('health check reports network errors as unhealthy without leaking exception details', async () => {
  const result = await checkHealthTarget(
    { name: 'gateway', url: 'https://example.test/health' },
    async () => { throw new Error('private network detail'); },
  );
  assert.equal(result.status, 'unhealthy');
  assert.equal(result.error, 'network_error');
});
