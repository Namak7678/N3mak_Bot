import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

function makeDb() {
  const state = { fulfillment: null, keys: [], failNextKeyInsert: true };
  return {
    state,
    prepare(sql) {
      return {
        bind(...args) {
          const execute = async () => {
            if (sql.includes('INSERT OR IGNORE INTO fulfillments')) {
              if (state.fulfillment) return { meta: { changes: 0 } };
              state.fulfillment = {
                membership_id: args[0], plan_id: args[1], webhook_id: args[2],
                event: args[3], created_at: args[4], key_id: null,
                status: args[5] || 'pending', updated_at: args[6] || args[4], error: null,
              };
              return { meta: { changes: 1 } };
            }
            if (sql.includes("SET status = 'processing'")) {
              const f = state.fulfillment;
              const canClaim = f && (f.status === 'pending' || f.status === 'failed');
              if (!canClaim) return { meta: { changes: 0 } };
              f.status = 'processing';
              f.updated_at = args[0];
              return { meta: { changes: 1 }, results: [{ membership_id: f.membership_id }] };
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
          };
          return {
            run: execute,
            first: async () => {
              if (sql.includes("SET status = 'processing'")) {
                const result = await execute();
                return result.meta.changes ? { membership_id: state.fulfillment.membership_id } : null;
              }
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

async function loadProductionFulfill() {
  const source = await readFile(new URL('./worker.js', import.meta.url), 'utf8');
  const start = source.indexOf('async function fulfill(');
  const end = source.indexOf('\nasync function handleWhop', start);
  assert.ok(start >= 0 && end > start, 'production fulfill function must be present');
  const mintKey = async (env, { plan, membershipId }) => {
    await env.DB.prepare(
      'INSERT INTO api_keys (id, key_hash, key_prefix, plan, membership_id, telegram_id, label, created_at, expires_at, key_plain) VALUES (?,?,?,?,?,?,?,?,?,?)'
    ).bind('key-test', 'hash', 'n3k_test', plan, membershipId, null, null, new Date().toISOString(), null, null).run();
    return { key: 'n3k_test_key', id: 'key-test', plan, expires_at: null, limits: {} };
  };
  return vm.runInNewContext(
    source.slice(start, end) + '\nfulfill',
    { mintKey, baseUrl: () => 'https://n3mak-gateway.n3mak.workers.dev/v1', deliveryText: () => 'key', tg: async () => ({ ok: true }) }
  );
}

test('failed key mint can be retried; successful fulfillment is deduplicated', async () => {
  const fulfill = await loadProductionFulfill();
  const DB = makeDb();
  const env = { DB };
  const args = { plan: 'pioneer', membershipId: 'membership-retry-test', telegramId: null, email: 'buyer@example.test' };

  await assert.rejects(() => fulfill(env, { url: 'https://n3mak-gateway.n3mak.workers.dev/webhooks/whop' }, args), /simulated D1 insert failure/);

  const retry = await fulfill(env, { url: 'https://n3mak-gateway.n3mak.workers.dev/webhooks/whop' }, args);
  assert.equal(retry.duplicate, undefined);
  assert.equal(retry.id, 'key-test');
  assert.equal(DB.state.fulfillment.status, 'completed');
  assert.equal(DB.state.fulfillment.key_id, 'key-test');
  assert.equal(DB.state.keys.length, 1);

  const duplicate = await fulfill(env, { url: 'https://n3mak-gateway.n3mak.workers.dev/webhooks/whop' }, args);
  assert.equal(duplicate.duplicate, true);
  assert.equal(DB.state.keys.length, 1);
});
