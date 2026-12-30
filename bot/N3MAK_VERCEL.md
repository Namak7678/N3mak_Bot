# Running N3mak_Bot on Vercel (free tier)

This is the free, no-credit-card alternative to the original Railway
setup, used because Railway's trial expired. Trade-offs vs. Railway:

- **Webhook mode only** — there's no persistent process to long-poll, so
  `TELEGRAM_BOT_TOKEN` webhook mode is the only option here (this is
  automatic, no config needed).
- **Promo auto-posting: once/day instead of twice/day** — Vercel's Hobby
  (free) plan only allows a cron job to fire once daily. See
  `vercel.json` / `api/cron-promo.js`. Upgrading to Vercel Pro removes
  this limit if it matters later.
- **Redis (rate limiting) is optional** — the bot fails open without it.

## Required environment variables (Vercel project → Settings → Environment Variables)

- `TELEGRAM_BOT_TOKEN`
- `DATABASE_URL` (Neon connection string)
- `DB_SSL=true` (Neon requires TLS; this repo only enables it when this is set)
- `SETUP_SECRET` — any random string you pick, protects `/api/setup-webhook`

Optional (add later, no code changes needed):
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` — enables real deposits
- `TELEGRAM_CHANNEL_ID`, `OWNER_TELEGRAM_ID`
- `REDIS_URL` — enables anti-flood rate limiting

## One-time setup after each fresh deploy

Call the endpoint with **POST**. Do not put the setup secret in the URL or query string.

Example (run from a trusted terminal; keep the secret out of shell history where possible):

    curl -X POST "https://<your-deployment>.vercel.app/api/setup-webhook" \
      -H "x-setup-secret: <SETUP_SECRET>" \
      -H "Content-Type: application/json"

The handler rejects GET requests and reads the secret from the `x-setup-secret`
header (or an `Authorization: Bearer <SETUP_SECRET>` header). It registers
the Telegram webhook at `/api/telegram`. Safe to re-run after a deployment
URL change. Never commit or paste `SETUP_SECRET` or `TELEGRAM_BOT_TOKEN`
into source control, issue comments, or chat messages.

## Health monitoring

- `/health` is a read-only liveness endpoint.
- `/ready` checks PostgreSQL and, when configured, Redis without changing the schema.
- The GitHub heartbeat resolves the current successful Vercel production
  deployment from GitHub, then checks both endpoints every five minutes. Set
  the repository secret `N3MAK_BOT_HEALTH_URL` only to override discovery.
- The public health response reports webhook status without returning its URL
  or Telegram's error text.

## Local/Railway path unaffected

`src/index.js` (used by Railway) still works exactly as before — polling
or webhook mode based on `PUBLIC_URL`, unchanged. The Vercel functions in
`api/` reuse the same `src/bot-instance.js`, `src/db.js`, etc., so command
logic is never duplicated.
