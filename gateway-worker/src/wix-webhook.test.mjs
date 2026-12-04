import test from "node:test";
import assert from "node:assert/strict";
import { handleWixWebhook, normalizeWixEvent } from "./wix-webhook.mjs";

const SECRET = "test-secret-value-that-is-at-least-thirty-two-characters";

function makeRequest(body, headers = {}, method = "POST") {
  return new Request("https://n3mak-gateway.test/webhooks/wix", {
    method,
    headers: { "content-type": "application/json", ...headers },
    body: method === "POST" ? body : undefined,
  });
}

function makeEnv(changes = 1) {
  const calls = [];
  return {
    calls,
    env: {
      WIX_WEBHOOK_SECRET: SECRET,
      DB: {
        prepare(sql) {
          return {
            bind(...values) {
              calls.push({ sql, values });
              return { run: async () => ({ meta: { changes } }) };
            },
          };
        },
      },
    },
  };
}

test("requires the shared secret before reading or storing events", async () => {
  const { env, calls } = makeEnv();
  const response = await handleWixWebhook(makeRequest(JSON.stringify({ id: "evt-1" })), env);
  assert.equal(response.status, 401);
  assert.equal(calls.length, 0);
});

test("stores a relevant event once and emits a privacy-minimized notification", async () => {
  const { env, calls } = makeEnv(1);
  let notice = "";
  const payload = {
    id: "evt-123",
    entityFqdn: "wix.ecom.v1.order",
    slug: "payment_status_updated",
    entityId: "order-456",
    actionEvent: { body: { order: { id: "order-456", paymentStatus: "PAID", buyer: { email: "private@example.com" } } } },
  };
  const response = await handleWixWebhook(
    makeRequest(JSON.stringify(payload), { "x-n3mak-wix-secret": SECRET }),
    env,
    { notify: async (_env, message) => { notice = message; return true; } }
  );
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.duplicate, false);
  assert.equal(body.notification, "sent");
  assert.equal(calls.length, 1);
  assert.match(notice, /order-456/);
  assert.doesNotMatch(notice, /private@example.com/);
});

test("returns duplicate without sending a second notification", async () => {
  const { env } = makeEnv(0);
  let notified = false;
  const response = await handleWixWebhook(
    makeRequest(JSON.stringify({ id: "evt-123", type: "order_paid", entityId: "order-1" }), { authorization: "Bearer " + SECRET }),
    env,
    { notify: async () => { notified = true; return true; } }
  );
  assert.equal((await response.json()).duplicate, true);
  assert.equal(notified, false);
});

test("rejects malformed JSON and missing event IDs", async () => {
  const { env } = makeEnv();
  const malformed = await handleWixWebhook(makeRequest("{", { "x-n3mak-wix-secret": SECRET }), env);
  assert.equal(malformed.status, 400);
  const missingId = await handleWixWebhook(makeRequest(JSON.stringify({ type: "order_paid" }), { "x-n3mak-wix-secret": SECRET }), env);
  assert.equal(missingId.status, 400);
});

test("normalizes the Wix event envelope", () => {
  const event = normalizeWixEvent({
    id: "evt-1",
    entityFqdn: "wix.pricing_plans.v2.order",
    slug: "marked_as_paid",
    entityId: "order-1",
    actionEvent: { body: { order: { id: "order-1", lastPaymentStatus: "PAID" } } },
  });
  assert.equal(event.eventId, "evt-1");
  assert.equal(event.eventType, "wix.pricing_plans.v2.order.marked_as_paid");
  assert.equal(event.entityId, "order-1");
  assert.equal(event.status, "PAID");
});
