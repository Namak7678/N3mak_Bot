# N3mak AI Gateway — product facts

Sources: `gateway-worker/src/worker.js`, `bot/src/whop.js`, `bot/src/fulfillment/whopFulfill.js`, the live store, and the live Whop checkout. This file distinguishes the current Cloudflare Worker path from the legacy bot/OmniRoute path.

## Plans & checkout

| Plan | Price | Checkout | Plan ID |
|------|-------|----------|---------|
| Pioneer | $3 one-time | https://whop.com/checkout/plan_n2uiwphhI5YG7 | `plan_n2uiwphhI5YG7` |
| Starter | $9 (promo `first9` / `FIRST9` may reduce it to $6) | https://whop.com/checkout/plan_IkWmnOwW1ShYY | `plan_IkWmnOwW1ShYY` |
| Pro | $49 | https://whop.com/checkout/plan_SrqGnbkktuOUc | `plan_SrqGnbkktuOUc` |

- Primary public checkout verified: Pioneer checkout page loads and displays **$3.00 one-time**.
- Bot: https://t.me/N3mak_bot (`/buy`, `/pricing`, `/whop`)
- Store: https://n3mak-buy.vercel.app/ — live HTTP 200; current copy says delivery within a few hours.
- Whop product page still has stale copy claiming instant delivery and old posts claiming “10 seats”. Do not repeat either claim.
- Marketing focus: promote **Pioneer $3 only** until higher tiers have a clear buyer-facing differentiation. Starter and Pro remain configured but are not the lead offer.
- No seat/capacity limit is verified. Do not claim a seat cap.

## Buyer-facing delivery promise

- Current store wording: key delivered through `@N3mak_bot` within a few hours after Whop payment.
- Do not say “instant / فوري”. The Whop product page and older social posts still contain stale instant-delivery wording and must be corrected in Whop when authenticated access is available.
- Owner-approved refund policy (2026-11-06): full refund if the key does not arrive within 24 hours after confirmed payment, or if the delivered key fails authentication/API access after the buyer contacts support with the Whop receipt and Telegram username. Automated refund tooling is not verified.

## Current Cloudflare Worker gateway

- Public API base: `https://n3mak-gateway.n3mak.workers.dev/v1`.
- Health endpoint: `GET https://n3mak-gateway.n3mak.workers.dev/health` returned HTTP 200 in the latest edge triage.
- Buyer keys are `n3k_…`, hashed in D1; paid plans are minted by the Worker.
- Current Worker limits in `gateway-worker/src/worker.js`:

| Plan | Requests/day | Requests/minute | Models | Max output tokens |
|------|--------------|-----------------|--------|-------------------|
| Pioneer | 200 | 5 | `gpt-oss-20b`, `llama-3.1-8b` | 1,024 |
| Starter | 1,000 | 20 | Pioneer models + `gpt-oss-120b`, `mistral-small-3.1-24b`, `qwen2.5-coder-32b` | 4,096 |
| Pro | 10,000 | 60 | all models in the Worker `MODELS` map | 8,192 |

- The Worker currently uses Cloudflare Workers AI model IDs. Do not describe the current Worker fulfilment path as OmniRoute or promise the older CFP model list / USD daily usage caps unless the production deployment is independently confirmed to use that legacy path.
- Demo endpoint: `POST https://n3mak-gateway.n3mak.workers.dev/v1/demo/chat`, anonymous, rate-limited (1 request/minute and 3/day per IP; global cap defaults to 300/day). This is the lowest-friction product demo; never expose buyer keys in the demo.

## Whop webhook — authoritative endpoint to configure

- Configure Whop to send events to **`https://n3mak-gateway.n3mak.workers.dev/webhooks/whop`**.
- This is the Cloudflare Worker route in `gateway-worker/src/worker.js`; it verifies Standard Webhooks HMAC-SHA256 using Worker secret `WHOP_WEBHOOK_SECRET`.
- Supported event names include `payment.succeeded`, `membership.activated`, and `membership.went_valid` (plus underscore aliases).
- The handler maps the three plan IDs above, deduplicates fulfillment by membership ID in D1, mints a buyer key, sends the buyer a Telegram DM when `telegram_id` is present in checkout metadata, and sends the owner a sale notice when `OWNER_TELEGRAM_ID` is configured.
- The Worker route is distinct from the legacy bot endpoint `POST /webhooks/whop` on the bot server. Do not point Whop at a dead desktop/quick-tunnel URL or assume the legacy bot listener is the active route.
- **Not yet verified:** the production Worker secret is configured, Whop's dashboard points to this exact URL, the correct event subscriptions are enabled, and an end-to-end live payment triggers delivery. A public health HTTP 200 does not prove webhook configuration or payment fulfillment.

## Legacy bot/OmniRoute fulfillment

- `bot/src/fulfillment/whopFulfill.js` contains a separate legacy fulfillment implementation that can mint OmniRoute keys.
- It is not the same as the current Worker implementation. Do not mix the legacy OmniRoute tier limits, key format, delivery logs, or local fulfillment files with the Worker/D1 records.
- Use the Cloudflare Worker path as the current intended public buyer gateway unless a live deployment inspection proves otherwise.

## Open verification items

1. Confirm Whop webhook URL and event subscriptions in the seller dashboard.
2. Confirm Worker secret `WHOP_WEBHOOK_SECRET` exists without exposing its value.
3. Confirm `TELEGRAM_BOT_TOKEN` and `OWNER_TELEGRAM_ID` Worker bindings are present.
4. Perform one owner-authorized live test purchase only if explicitly approved; otherwise verify with a Whop test event if supported by the configured account.
5. Confirm D1 `fulfillments` and `api_keys` records after a valid event, and confirm buyer + owner Telegram delivery.
6. Confirm actual paid transactions in Whop seller analytics. Do not infer revenue from page visits, checkout opens, or test events.

## Assets

- Maker identity: **N3mak team** (no personal names).
