'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createReadyHandler } = require('./ready');

function responseRecorder() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('Vercel readiness succeeds when the database is reachable and Redis is optional', async () => {
  const handler = createReadyHandler({
    pool: { query: async () => ({ rows: [{ '?column?': 1 }] }) },
    redis: null,
  });
  const response = responseRecorder();

  await handler({}, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.status, 'ready');
  assert.deepEqual(response.body.checks, { database: 'ready', redis: 'disabled' });
});

test('Vercel readiness fails when the database is unavailable', async () => {
  const handler = createReadyHandler({
    pool: { query: async () => { throw new Error('connection refused'); } },
    redis: null,
  });
  const response = responseRecorder();

  await handler({}, response);

  assert.equal(response.statusCode, 503);
  assert.equal(response.body.status, 'not_ready');
  assert.equal(response.body.checks.database, 'unavailable');
});

test('Vercel readiness fails when configured Redis is unavailable', async () => {
  const handler = createReadyHandler({
    pool: { query: async () => ({ rows: [{ '?column?': 1 }] }) },
    redis: { ping: async () => { throw new Error('connection refused'); } },
  });
  const response = responseRecorder();

  await handler({}, response);

  assert.equal(response.statusCode, 503);
  assert.equal(response.body.checks.redis, 'unavailable');
});
