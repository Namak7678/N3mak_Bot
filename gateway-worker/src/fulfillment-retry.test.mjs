import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import worker from './worker.js';

function makeDb() {
  const state = { fulfillment: null, keys: [], failNextKeyInsert: true };
  return {
    state,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async run() {
              if (sql.includes('INSERT OR IGNORE INTO fulfillments')) {
                if (state.fulfillment) return { meta: { changes: 0 } };
                state.fulfillment = {
                  membership_id: args[0],
                  plan_id: args[1],
                  webhook_id: args[2],
                  event: args[3],
                  created_at: args[4],
                  key_id: null,
                  status: args[5] || 'pending',
                  updated_at: args[6] || args[4],
                  error: null,
                };
                return { meta: { changes: 1 } };
              }
              if (sql.includes("SET status = 'processing'")) {
                const f = state.fulfillment;
                const canClaim = f && (f.status === 'pending' || f.status === 'failed');
                if (!canClaim) return { meta: { changes: 0 } };
                f.status = 'processing';
                f.updated_at = args[0];
                return { meta: { changes: 1 } };
              }
              if (sql.includes("SET status = 'failed'")) {
                if (state.fulfillment) {
                  state.fulfillment.status = 'failed';
                  state.fulfillment.error = args[0];
                  state.fulfillment.updated_at = args[1];
                }
                return { meta: { changes: 1 } };
              }
              if (sql.includes('INSERT INTO api_keys')) {
                if (state.failNextKeyInsert) {
                  state.failNextKeyInsert = false;
                  throw new Error('simulated D1 insert failure');
                }
                state.keys.push({ id: args[0], membership_id: args[4] });
                return { meta: { changes: 1 } };
              }
              if (sql.includes('UPDATE fulfillments SET key_id')) {
                if (state.fulfillment) {
                  state.fulfillment.key_id = args[0];
                  state.fulfillment.status = 'completed';
                  state.fulfillment.error = null;
                  state.fulfillment.updated_at = args[1] || new Date().toISOString();
                }
                return { meta: { changes: 1 } };
              }
              throw new Error('Unhandled SQL in test: ' + sql);
            },
            async first() {
              if (sql.includes('SELECT key_id, status FROM fulfillments')) {
                const f = state.fulfillment;
                return f ? { key_id: f.key_id, status: f.status } : null;
              }
              throw new Error('Unhandled SELECT in test: ' + sql);
            },
          };
        },
      };
    },
  };
}

function signedRequest(body, secret, id) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', secret).update(`${id}.${timestamp}.${body}`).digest('base64');
  return new Request('https://n3mak-gateway.n3mak.workers.dev/webhooks/whop', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'webhook-id': id,
      'webhook-timestamp': timestamp,
      'webhook-signature': `v1,${signature}`,
    },
    body,
  });
}

test('failed key mint is retryable and a later webhook completes exactly once', async () => {
  const secret = 'ws_test_signing_secret';
  const DB = makeDb();
  const env = {
    DB,
    WHOP_WEBHOOK_SECRET: secret,
    PUBLIC_BASE_URL: 'https://n3mak-gateway.n3mak.workers.dev',
  };
  const ctx = { waitUntil() {} };
  const body = JSON.stringify({
    type: 'payment.succeeded',
    data: {
      plan_id: 'plan_n2uiwphhI5YG7',
      membership_id: 'membership-retry-test',
      email: 'buyer@example.test',
    },
  });

  const first = await worker.fetch(signedRequest(body, secret, 'evt-first'), env, ctx);
  assert.equal(first.status, 500);
  assert.equal(DB.state.fulfillment.status, 'failed');
  assert.equal(DB.state.keys.length, 0);

  const retry = await worker.fetch(signedRequest(body, secret, 'evt-retry'), env, ctx);
  assert.equal(retry.status, 200);
  const retryBody = await retry.json();
  assert.ok(retryBody.keyId);
  assert.equal(retryBody.membershipId, 'membership-retry-test');
  assert.equal(DB.state.fulfillment.status, 'completed');
  assert.equal(DB.state.fulfillment.key_id, retryBody.keyId);
  assert.equal(DB.state.keys.length, 1);

  const duplicate = await worker.fetch(signedRequest(body, secret, 'evt-duplicate'), env, ctx);
  assert.equal(duplicate.status, 200);
  assert.equal((await duplicate.json()).duplicate, true);
  assert.equal(DB.state.keys.length, 1);
});
