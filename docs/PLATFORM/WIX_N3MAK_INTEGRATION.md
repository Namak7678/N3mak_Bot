# Wix → N3mak event intake

This change adds an authenticated, idempotent event receiver to the existing N3mak Gateway. It does not create another Wix site or change Wix checkout, pricing plans, Whop, or production secrets.

## Receiver

- URL after deployment: `https://n3mak-gateway.n3mak.workers.dev/webhooks/wix`
- Method: `POST`
- Authentication: configure a shared secret of at least 32 characters as the Cloudflare Worker secret `WIX_WEBHOOK_SECRET`; send it as `x-n3mak-wix-secret` or `Authorization: Bearer <secret>`.
- Payload: Wix event envelope containing a stable event `id`, event type/slug and entity/order identifiers.
- Deduplication: `wix_webhook_events.event_id` is unique; repeat deliveries do not notify twice.
- Notifications: event type, entity ID and status only. Buyer email, phone, address and full payload are not stored or forwarded.
- Fulfillment: deliberately not automatic. An incoming event is only an alert; verify the order/payment status in Wix before granting access or issuing an N3mak key.

## Verified Wix site capabilities

Read-only catalog discovery on the existing site found 47 installed triggers and 32 installed actions. The site has:

- Trigger: **Order paid** (`appId: 1380b703-ce81-ff05-f115-39571d94dfcd`, `triggerKey: domain_events_wix.ecom.v1.automation_trigger-order_paid_issued`).
- Action: **Send HTTP request** (`appId: 139ef4fa-c108-8f9a-c7be-d5f492a2c939`, `actionKey: webhooks-action`).

The official Send HTTP request action schema exposes URL, method and body-wrapping controls. Its documented configuration does not expose a custom authorization-header field. Therefore a direct automation-to-receiver connection cannot currently supply the receiver's required secret header using the documented action alone.

## Wix connection method

Use a trusted relay that accepts the Wix automation request and attaches the shared secret header when forwarding to N3mak, or implement Wix developer-app webhook signature verification in the receiver. Do **not** put a reusable N3mak secret in browser-visible site code, public pages, or an unprotected URL.

Wix's developer-app webhooks have their own signed-event verification flow and public key. They are not authenticated by this shared-secret header alone. If using Wix's native app webhook delivery rather than an automation/relay that adds the secret, implement Wix's signature verification against the app's public key before enabling the endpoint.

## Deployment checklist

1. Merge this PR after review.
2. Apply `migrations/0002_wix_webhook_events.sql` to the existing `n3mak-gateway` D1 database.
3. Set `WIX_WEBHOOK_SECRET` with Wrangler or the Cloudflare dashboard; never commit it.
4. Deploy the existing Worker.
5. Configure the Wix **Order paid** trigger and **Send HTTP request** action to send only the order ID, order number, payment status, event ID and currency/total fields needed by N3mak to a trusted relay. Have the relay attach `x-n3mak-wix-secret` when forwarding.
6. Send a test event, verify one Telegram notification, then replay it and verify `duplicate: true`.

No paid service or new cloud resource is required by this code change.
