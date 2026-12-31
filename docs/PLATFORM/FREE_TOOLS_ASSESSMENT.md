# N3mak — Free tooling, reliability and revenue integration register

**Working state:** open draft PR #62 on an isolated branch. No production deployment, paid subscription, real purchase or customer outreach was performed.

## Verified changes in the branch

- Gitleaks secret scanning integrated into existing CI.
- Trivy v0.77.0 integrated with a verified release-archive SHA-256; medium/high/critical findings block the scan.
- Gatus v5.38.0 monitoring configuration and local-only Docker Compose prepared; config boot-tested in an ephemeral CI container and image pinned by digest.
- Production Dockerfile uses `npm ci`, a non-root `node` user and Node.js 22.
- Dependabot configured for weekly npm and GitHub Actions update proposals with a seven-day cooldown.
- Vulnerable dependencies remediated: OpenTelemetry 0.223.3, `uuid` 11.1.1, `body-parser` 1.20.9, `qs` 6.16.3 and `protobufjs` 7.6.6.
- Lockfile regenerated with non-forced compatible updates.

## Latest verified CI results

On branch head `96cc87b`:
- Gitleaks: passed; no finding reported.
- Bot tests: passed.
- `npm audit --omit=dev --audit-level=moderate`: passed; zero vulnerabilities.
- Production Docker image build: passed on Node.js 22 with a non-root runtime user.
- Trivy v0.77.0: passed with no medium/high/critical vulnerability or misconfiguration findings in `bot`, `gateway-worker` and `ops/monitoring`.
- Gateway test-and-bundle workflow: passed.
- Gatus v5.38.0 container: loaded the supplied configuration and served its dashboard in ephemeral CI.
- GitHub Actions/Dependabot security audit (zizmor): passed.
- Public checkout reachability: product page and all three checkout URLs returned HTTP 200 without a purchase.

## Actual production health

The active N3mak Telegram bot is on the existing Render endpoint, not the stale Railway service:
- Render bot `/health`: HTTP 200; response `n3mak bot ok`.
- Render bot `/status`: HTTP 200; `ok=true`, `storage_ready=true`, `uptime_s=82163`, `self_pings=152` at the time of the verified run.
- N3mak gateway `/health`: HTTP 200; `ok=true`, `service=n3mak-gateway`, demo enabled.
- The corrected five-minute heartbeat independently checks all three endpoints and passed.

Railway project `n3mak-api` still reports its bot/API/Redis/Postgres resources offline and its bot deployment failed. Those resources are not the active Render bot path and were not changed. The approved Render workspace visible through the connector currently lists no services, even though the public Render endpoint is healthy; service-level Render management access remains mismatched.

## Tool decisions

| Tool | Purpose | Status |
|---|---|---|
| [Gitleaks](https://github.com/gitleaks/gitleaks) | Detect committed secrets | Integrated and passed |
| [Trivy](https://github.com/aquasecurity/trivy) | Dependency and infrastructure scanning | Integrated, digest-verified and blocking |
| [Gatus](https://github.com/TwiN/gatus) | Continuous endpoint checks and status dashboard | Config validated; Compose prepared, not permanently deployed |
| [Dependabot](https://github.com/dependabot) | Dependency update proposals | Weekly npm and GitHub Actions updates with cooldown |
| [GlitchTip](https://github.com/GlitchTip/GlitchTip) | Self-hosted exception tracking | Deferred until a persistent zero-cost host is confirmed |
| [Beszel](https://github.com/henrygd/beszel) | Host/container resource monitoring | Deferred; managed platforms do not expose host-level agent access |
| [changedetection.io](https://github.com/dgtlmoon/changedetection.io) | Website/feed change monitoring | Separate opportunity-intelligence workstream |

## Gatus deployment notes

- Compose: `ops/monitoring/docker-compose.yml`.
- Config: `ops/monitoring/gatus/config/config.yaml`.
- Checks Render bot liveness, Render bot storage readiness, and gateway health.
- Dashboard binds only to `127.0.0.1:8080`; do not expose publicly without authentication and reverse-proxy controls.
- SQLite data is stored in `ops/monitoring/gatus/data`.
- No new account, domain, token, service or subscription is created.
- Start only on a user-controlled persistent Docker host: `docker compose -f ops/monitoring/docker-compose.yml up -d`.

## Trivy supply-chain controls

- Official release: `v0.77.0`, published 2026-12-01 and marked immutable by GitHub.
- Linux x86_64 archive SHA-256: `c9504e6ff8184b91e8e7266c84ad8538f76347f1e5488e07cb083855883cd9a6`.
- The workflow downloads the official release archive and verifies the digest; it does not use the third-party Trivy GitHub Action.
- The scan fails on medium, high or critical vulnerability/misconfiguration findings.

## Revenue funnel evidence and remaining gaps

The existing gateway has Pioneer ($3), Starter ($9) and Pro ($49) Whop checkout plans, a public demo endpoint and a signed Whop webhook handler.

Verified:
- Gateway health: HTTP 200.
- Whop product page: HTTP 200.
- All three checkout URLs: HTTP 200.
- Unsigned webhook request: HTTP 401.

**Confirmed revenue blocker:** the live Worker responds to an unsigned `/webhooks/whop` request with `WHOP_SECRET_MISSING`. The production Worker secret `WHOP_WEBHOOK_SECRET` is absent. Therefore signed payment events cannot currently be verified and automatic key fulfillment cannot complete.

Still unverified:
- Whop dashboard webhook URL and event subscriptions.
- Signed payment event → D1 membership deduplication → key minting → Telegram delivery.
- A real paid customer or reconciled revenue.

The code accepts `payment.succeeded`, `membership.activated` and `membership.went_valid`. No real payment was made.

## Credential exposure warning

Railway service metadata exposed one environment-variable **name** matching the format of a Telegram bot token. The actual `TELEGRAM_BOT_TOKEN` value was not read or copied. Treat the token as exposed: rotate it through BotFather, then update the existing Render bot secret and any remaining Railway copy. Do not publish the token or malformed variable name. This is not a reason to create a second bot.

## Sales pipeline

HubSpot account `N3mak Space X` contains 105 contacts and zero deals. An AI-focused contact search returned 10 records, including three CEO-level contacts. No deals, tasks, sequences or outreach were created. Apollo's free plan rejects its AI prospecting and people-search endpoints, so no credits were spent and no contacts were enriched.

Public research indicates that Pond builds AI-agent infrastructure and Pango provides AI agents for e-commerce operations; both are plausible but unqualified prospects for an API gateway. This is a lead hypothesis, not a confirmed buyer. [Pond](https://joinpond.ai/) and [Pango](https://pango.ai/).

## Next actions

1. Rotate the exposed Telegram token and update the existing Render bot secret.
2. Connect the Cloudflare account that owns `n3mak-gateway`, set `WHOP_WEBHOOK_SECRET` from the Whop dashboard, and verify webhook URL/event subscriptions.
3. Run a signed non-charge test event if Whop offers test mode; otherwise verify with the first buyer only after owner approval.
4. Qualify the two candidate AI businesses, then create CRM deals/tasks only after approval.
5. Keep PR #62 in draft until the owner authorizes merging. Merging may trigger the existing production deployment workflow; no production deployment was run.

## Cost and deployment guardrails

- Zero paid services, paid API plans, or credit-card trials.
- No production deploy from this branch.
- No new bot, token, or duplicate monitoring stack.
- Never expose health payloads containing internal IDs or secrets.
