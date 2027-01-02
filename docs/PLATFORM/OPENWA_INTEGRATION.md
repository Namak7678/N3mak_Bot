# OpenWA integration blueprint for N3mak

Status: evaluated; integration design committed for review. The gateway is NOT deployed and no WhatsApp number has been linked.

## Decision

Use OpenWA only as an optional WhatsApp channel adapter behind the existing N3mak bot/API. Do not create a second business brain, duplicate customer database, or a new Telegram bot.

OpenWA is a self-hosted, MIT-licensed WhatsApp API gateway with REST, webhooks, dashboard, multi-session support, SQLite/PostgreSQL, optional Redis, and Docker Compose. It uses unofficial WhatsApp Web clients (whatsapp-web.js or Baileys), not Meta's official Cloud API.

## Intended N3mak flow

1. Customer sends an inbound WhatsApp message to a dedicated N3mak number.
2. OpenWA receives it and posts a signed webhook to a small N3mak adapter.
3. Adapter verifies the HMAC signature, validates the session and event, normalizes the message, and forwards it to the existing N3mak support/sales workflow.
4. Existing N3mak logic decides the response; the adapter sends the reply through OpenWA's REST API.
5. Store message/event IDs and delivery status for idempotency and audit. Never store API keys or WhatsApp session secrets in source control.

## Initial safe scope

- Inbound customer support and opted-in sales conversations.
- Replies to customers who contacted N3mak first.
- Order/status notifications only where recipients explicitly opted in.
- Human handoff for payment disputes, refunds, account access, sensitive data, and uncertain requests.
- No cold outreach, contact scraping, unsolicited bulk campaigns, or automated financial actions.

## Hard deployment gates

- Use a dedicated WhatsApp number that can be isolated from personal and primary business communications. Do not connect a primary number.
- OpenWA's default whatsapp-web.js engine uses Chromium and needs roughly 2 GB RAM as a starting point; a light session is commonly 300–500 MB and busy sessions can exceed 3 GiB. Baileys is lighter (roughly 30–80 MB per session in the README) but has a higher fingerprint/restriction risk.
- The current N3mak Windows machine has constrained free RAM; do not install the Chromium engine locally.
- A persistent host with durable storage, backups, TLS, restricted inbound access, and a health check is required. Do not deploy this as an ephemeral/serverless function or assume a free sleeping service is reliable 24/7.
- No paid host, phone number, WhatsApp API provider, or subscription may be activated without explicit budget approval.
- For regulated or revenue-critical EU/EEA customer communications, use Meta's official WhatsApp Cloud API instead. OpenWA is unofficial and carries a non-zero account restriction/ban risk.
- Keep Telegram and email as fallback channels. WhatsApp must not become the only authentication, payment, or support path.

## Security requirements

- Put OpenWA behind HTTPS and network restrictions; never expose the dashboard or API publicly without strong authentication.
- Keep admin keys server-side in secret storage. Create a least-privilege operator key scoped to the one session and only approved chats.
- Verify webhook HMAC signatures, reject replayed/duplicate events, apply per-session send pacing and rate limits, and redact message content from logs.
- Back up the persistent OpenWA data volume and test restore before production.
- Keep plugins disabled unless individually reviewed; OpenWA plugin workers are not a security boundary against malicious code.

## Acceptance tests before production

1. Health endpoint returns success after restart.
2. QR pairing succeeds on the dedicated number without logging out any existing WhatsApp account.
3. Inbound text creates exactly one normalized N3mak event.
4. Duplicate webhook delivery does not create duplicate CRM/support tasks.
5. Reply reaches the test handset and delivery status is recorded.
6. Unauthorized API key, wrong session, disallowed chat, invalid HMAC, and replayed event are rejected.
7. Restart preserves session and message state.
8. Telegram bot and existing N3mak services remain healthy throughout.

## Current result

- Repository access verified for `Namak7678/N3Mak_Bot` (default branch `main`).
- This blueprint is isolated on a feature branch for review.
- No production deployment, WhatsApp pairing, customer messaging, or paid resource activation has occurred.
- Next execution step is to select an existing persistent host with sufficient RAM and durable storage, then deploy a separate OpenWA service and connect it to the existing N3mak adapter. Do not merge a deployment configuration until host capacity and the dedicated number are confirmed.

## Upstream

- https://github.com/rmyndharis/OpenWA
- https://docs.open-wa.org/getting-started/installation
- https://github.com/rmyndharis/OpenWA/blob/main/SECURITY.md
