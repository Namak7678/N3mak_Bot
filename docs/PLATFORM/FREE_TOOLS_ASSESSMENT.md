# N3mak — Free tooling, reliability and revenue integration register

**Working state:** open draft PR #62 on an isolated branch. No production deployment, paid subscription, real purchase or customer outreach was performed.

## Verified changes in the branch

- Gitleaks secret scanning integrated into existing CI.
- Trivy v0.77.0 integrated with a verified release-archive SHA-256; medium/high/critical findings now block the scan.
- Gatus monitoring configuration and local-only Docker Compose prepared for persistent hosting; config boot-tested in an ephemeral CI container.
- Production Dockerfile now uses `npm ci`, a non-root `node` user and Node.js 22.
- Dependabot configured for weekly npm and GitHub Actions update proposals.
- Dependency remediation updated OpenTelemetry to 0.223.3, `uuid` to 11.1.1, `body-parser` to 1.20.9, `qs` to 6.16.3 and `protobufjs` to 7.6.6.
- The lockfile was regenerated using non-forced compatible updates and committed to this branch.

## Test evidence

Latest completed verification before the Node 22 refresh:
- Gitleaks: passed; no finding reported.
- Bot tests: 43 passed, 0 failed.
- Production npm audit at moderate threshold: found 0 vulnerabilities.
- Production Docker image build: passed.
- Trivy v0.77.0 scan of `bot` and `gateway-worker`: no medium/high/critical findings and no misconfiguration findings.
- Gateway test-and-bundle workflow: passed.
- Public revenue smoke test: passed without making a purchase.

A new verification run is underway for the Node.js 22 base image and the blocking Trivy scan that now also includes `ops/monitoring`.

## Production monitoring defect and live service state

The original five-minute heartbeat monitored a stale Render hostname and expected a plain-text health response. The repository's current Railway bot exposes JSON `/health` and `/ready`; the Cloudflare gateway exposes JSON `/health`.

The corrected heartbeat tests all endpoints independently:
- Railway bot `/health`: HTTP 404.
- Railway bot `/ready`: HTTP 404.
- Cloudflare gateway `/health`: HTTP 200 with `ok=true` and `service=n3mak-gateway`.

Railway environment inspection reports the bot, API, Redis and Postgres services offline; the bot's latest deployment is failed and the API has no live deployment. A staged Railway patch remains uncommitted and was not accepted or deployed. The specifically approved Render workspace contains no services. The Cloudflare connector's current account cannot see the Worker, although its public endpoint is reachable.

## Tool decisions

| Tool | Purpose | Status |
|---|---|---|
| [Gitleaks](https://github.com/gitleaks/gitleaks) | Detect committed secrets | Integrated and passed |
| [Trivy](https://github.com/aquasecurity/trivy) | Dependency and infrastructure scanning | Integrated; release digest verified; blocking gate enabled |
| [Gatus](https://github.com/TwiN/gatus) | Continuous endpoint checks and status dashboard | Config and Compose added; not running because no approved persistent Docker host is attached |
| [Dependabot](https://github.com/dependabot) | Dependency update proposals | Weekly npm and GitHub Actions updates configured |
| [GlitchTip](https://github.com/GlitchTip/GlitchTip) | Self-hosted exception tracking | Deferred until a persistent zero-cost host is confirmed |
| [Beszel](https://github.com/henrygd/beszel) | Host/container resource monitoring | Deferred; managed Railway/Cloudflare services do not expose host-level agent access |
| [changedetection.io](https://github.com/dgtlmoon/changedetection.io) | Website/feed change monitoring | Separate opportunity-intelligence workstream |

## Gatus deployment notes

- Compose: `ops/monitoring/docker-compose.yml`.
- Config: `ops/monitoring/gatus/config/config.yaml`.
- Checks bot liveness, bot readiness/database/cache, and gateway health.
- Dashboard binds only to `127.0.0.1:8080`; do not expose publicly without authentication and reverse-proxy controls.
- SQLite data is stored in `ops/monitoring/gatus/data`. The Gatus v5.38.0 image is pinned to the exact digest verified by the CI pull.
- No new account, domain, token, service or subscription is created.
- Start only on a user-controlled persistent Docker host: `docker compose -f ops/monitoring/docker-compose.yml up -d`.

## Trivy supply-chain controls

- Official release: `v0.77.0`, published 2026-12-01 and marked immutable by GitHub.
- Linux x86_64 archive SHA-256: `c9504e6ff8184b91e8e7266c84ad8538f76347f1e5488e07cb083855883cd9a6`.
- The workflow downloads the official release archive and verifies the digest; it does not use the third-party Trivy GitHub Action.
- The scan now fails on medium, high or critical vulnerability/misconfiguration findings.

## Revenue funnel evidence and remaining gaps

The existing gateway has Pioneer ($3), Starter ($9) and Pro ($49) Whop checkout plans, a public demo endpoint and a signed Whop webhook handler.

Verified from GitHub Actions:
- Gateway health: HTTP 200.
- Whop product page: HTTP 200.
- All three checkout URLs: HTTP 200.
- Unsigned webhook request: HTTP 401, as expected.

Confirmed blocker from the live Worker: an unsigned request to `/webhooks/whop` returns HTTP 401 with `WHOP_SECRET_MISSING`. The production Worker secret `WHOP_WEBHOOK_SECRET` is therefore absent. This prevents every Whop payment event from being verified and blocks automatic key fulfillment.

Still not verified:
- Whop dashboard webhook URL and event subscriptions.
- Signed payment event → D1 membership deduplication → key minting → Telegram delivery.
- A real paid customer or reconciled revenue.

The code accepts `payment.succeeded`, `membership.activated` and `membership.went_valid`. The current public health and checkout checks do not prove that the fulfillment chain is configured. The missing Worker secret is a confirmed blocker, not an assumption. No real payment was made.

## Credential exposure warning

Railway service metadata exposed one environment-variable **name** matching the format of a Telegram bot token. The actual `TELEGRAM_BOT_TOKEN` value was not read or copied. Treat that token as exposed: rotate it through BotFather, then update the existing Railway `TELEGRAM_BOT_TOKEN` secret and dependent webhook configuration. Do not publish the token or the malformed variable name. This is not a reason to create a second bot.

## Sales prospecting constraint

Apollo's free plan rejects the AI prospecting and people-search API endpoints. The zero-credit company lookup works, but the result set is not sufficient to qualify decision-makers. No credits were spent, no contacts were enriched, and no outreach was sent.

## Next actions

1. Confirm the new Node.js 22 and blocking Trivy runs pass.
2. Rotate the exposed Telegram token and update the existing secret through the authorized account.
3. Restore the Railway bot/API/database services in a controlled environment, then request explicit approval before any production deployment.
4. Connect the Cloudflare account that owns `n3mak-gateway`, set `WHOP_WEBHOOK_SECRET` from Whop Developer → Webhooks, then verify Whop's webhook URL and event subscriptions.
5. Run a signed, non-charge test event if Whop provides a test mode; otherwise verify with the first real buyer only after the owner approves the test.

## Cost and deployment guardrails

- Zero paid services, paid API plans, or credit-card trials.
- No production deploy from this branch.
- No new bot, token, or duplicate monitoring stack.
- Never expose health payloads containing internal IDs or secrets.
