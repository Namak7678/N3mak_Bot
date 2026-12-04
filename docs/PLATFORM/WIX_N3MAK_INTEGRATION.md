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

## Wix connection method

Use a Wix automation or a trusted relay that can POST the event envelope to the receiver and attach the shared secret header. Do **not** paste the secret into browser-visible site code, public pages, or a repository.

Wix's developer-app webhooks have their own signed-event verification flow and public key. They are not authenticated by this shared-secret header alone. If using Wix's native app webhook delivery rather than an automation/relay that adds the secret, implement Wix's signature verification against the app's public key before enabling the endpoint.

## Deployment checklist

1. Merge this PR after review.
2. Apply `migrations/0002_wix_webhook_events.sql` to the existing `n3mak-gateway` D1 database.
3. Set `WIX_WEBHOOK_SECRET` with Wrangler or the Cloudflare dashboard; never commit it.
4. Deploy the existing Worker.
5. Configure the Wix outgoing automation/relay to send the selected order/payment/pricing-plan event to the receiver with the secret header.
6. Send a test event, verify one Telegram notification, then replay it and verify `duplicate: true`.

No paid service or new cloud resource is required by this code change.
