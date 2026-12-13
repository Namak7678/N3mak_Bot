const assert = require('node:assert/strict');
const { test, afterEach } = require('node:test');
const { dispatchWorkflowEvent, createSignature } = require('./workflow-event');

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
});

test('n8n adapter skips cleanly when webhook is not configured', async () => {
  const result = await dispatchWorkflowEvent({
    url: '',
    idempotencyKey: 'lead-1',
    event: { eventType: 'lead.created' },
  });
  assert.deepEqual(result, { skipped: true, reason: 'N8N_WEBHOOK_URL_NOT_CONFIGURED' });
});

test('n8n adapter sends signed JSON with an idempotency key', async () => {
  let received;
  global.fetch = async (url, options) => {
    received = { url, options };
    return new Response(JSON.stringify({ accepted: true }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  const event = { eventType: 'lead.realtor.created', externalKey: 'lead-1' };
  const secret = 'test-workflow-secret';
  const body = JSON.stringify(event);
  const result = await dispatchWorkflowEvent({
    url: 'https://automation.example.com/webhook/n3mak',
    secret,
    idempotencyKey: 'lead-1',
    timeoutMs: 100,
    maxRetries: 0,
    event,
  });

  assert.equal(result.delivered, true);
  assert.equal(received.url, 'https://automation.example.com/webhook/n3mak');
  assert.equal(received.options.headers['idempotency-key'], 'lead-1');
  assert.equal(
    received.options.headers['x-n8n-signature'],
    `sha256=${createSignature(secret, body)}`,
  );
  assert.equal(received.options.body, body);
});

test('n8n adapter rejects retries disabled for permanent 400 responses', async () => {
  global.fetch = async () => new Response('bad payload', { status: 400 });

  await assert.rejects(
    dispatchWorkflowEvent({
      url: 'https://automation.example.com/webhook/n3mak',
      idempotencyKey: 'lead-1',
      event: { eventType: 'lead.created' },
      maxRetries: 3,
    }),
    /HTTP 400/,
  );
});
