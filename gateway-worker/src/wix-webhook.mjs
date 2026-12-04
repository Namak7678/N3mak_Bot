const enc = new TextEncoder();

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function authorized(req, secret) {
  if (typeof secret !== "string" || secret.length < 32) return false;
  const header = req.headers.get("x-n3mak-wix-secret") || "";
  const auth = req.headers.get("authorization") || "";
  const bearer = auth.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() || "";
  return timingSafeEqual(header, secret) || timingSafeEqual(bearer, secret);
}

function firstString(...values) {
  return values.find((v) => typeof v === "string" && v.trim())?.trim() || "";
}

function normalizeWixEvent(payload) {
  const actionBody = payload.actionEvent?.body || {};
  const updated = payload.updatedEvent?.currentEntity || {};
  const order = actionBody.order || updated.order || payload.data?.order || payload.order || {};
  const subscription = actionBody.subscription || updated.subscription || payload.data?.subscription || {};
  const eventType = firstString(
    payload.eventType,
    payload.type,
    [payload.entityFqdn, payload.slug].filter(Boolean).join("."),
    payload.slug
  ).toLowerCase();
  const entityId = firstString(
    payload.entityId,
    order.id,
    subscription.id,
    payload.data?.id,
    payload.id
  );
  const status = firstString(
    order.paymentStatus,
    order.lastPaymentStatus,
    order.status,
    actionBody.payment?.status,
    payload.data?.paymentStatus,
    payload.paymentStatus,
    subscription.status,
    payload.status
  ).toUpperCase();
  const eventId = firstString(payload.id, payload.eventId, payload.metadata?.eventId);
  return { eventId, eventType, entityId, status };
}

function isRelevant(eventType) {
  return /(order|payment|subscription|pricing.plan)/i.test(eventType);
}

export async function handleWixWebhook(req, env, options = {}) {
  if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  if (!authorized(req, env.WIX_WEBHOOK_SECRET)) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }

  const raw = await req.text();
  if (raw.length > 65536) return json({ ok: false, error: "payload_too_large" }, 413);
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return json({ ok: false, error: "invalid_payload" }, 400);
  }

  const event = normalizeWixEvent(payload);
  if (!event.eventId) return json({ ok: false, error: "event_id_required" }, 400);
  if (!event.eventType || !isRelevant(event.eventType)) {
    return json({ ok: true, skipped: "unrelated_event" });
  }

  const receivedAt = new Date().toISOString();
  const result = await env.DB.prepare(
    "INSERT OR IGNORE INTO wix_webhook_events (event_id, event_type, entity_id, payment_status, received_at) VALUES (?, ?, ?, ?, ?)"
  ).bind(event.eventId, event.eventType, event.entityId || null, event.status || null, receivedAt).run();

  if (!result.meta || result.meta.changes === 0) {
    return json({ ok: true, duplicate: true });
  }

  const paidLike = /paid|approved|active|purchased|completed|success/i.test(event.status) ||
    /order_purchased|order_marked_as_paid|order_paid|payment_status_updated|subscription_activated/i.test(event.eventType);
  const message =
    "Wix → N3mak event\n" +
    "Event: " + event.eventType + "\n" +
    "Entity: " + (event.entityId || "not supplied") + "\n" +
    "Status: " + (event.status || "not supplied") + "\n" +
    "Payment-like event: " + (paidLike ? "yes — verify in Wix before fulfillment" : "no");

  let notification = "not_configured";
  if (typeof options.notify === "function") {
    const sent = await options.notify(env, message);
    notification = sent ? "sent" : "failed";
  } else if (env.TELEGRAM_BOT_TOKEN && env.OWNER_TELEGRAM_ID) {
    try {
      const response = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: env.OWNER_TELEGRAM_ID,
          text: message,
          disable_web_page_preview: true,
        }),
      });
      const resultJson = await response.json().catch(() => ({}));
      notification = response.ok && resultJson.ok ? "sent" : "failed";
    } catch {
      notification = "failed";
    }
  }

  return json({ ok: true, duplicate: false, event_type: event.eventType, notification });
}

export { normalizeWixEvent };
