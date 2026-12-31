# N3mak — Free tooling assessment and integration register

**Status:** open draft PR on an isolated branch. Gitleaks and the bot unit tests passed in CI. Gatus configuration, checksum-pinned Trivy scan, Docker reproducibility fix and revenue-funnel smoke tests have been added. No production service was deployed and no paid plan was enabled.

## Existing controls and defect discovered

The repository already had:
- Bot CI with unit tests and syntax checks.
- Gateway tests, SARA LLM tests and Wrangler dry-run build.
- A five-minute production heartbeat workflow.

**Confirmed heartbeat defect:** the old workflow monitored the retired/secondary Render hostname and expected a plain-text health response. The repository's current Railway bot code exposes JSON `/health` and database/cache-aware JSON `/ready`; the active gateway exposes JSON `/health`. The monitor now checks the Railway bot liveness/readiness and the existing N3mak gateway independently. Latest observed run: gateway returned valid JSON and passed; both Railway bot routes returned HTTP 404, so the overall health check correctly fails. Railway environment inspection independently reports the bot, API, Redis and Postgres services offline; the bot's latest deployment is FAILED and the API has no live deployment. A staged Railway patch remains uncommitted; it was not accepted or deployed.

## Tool decisions and integration status

| Tool | Purpose | Integration status |
|---|---|---|
| [Gitleaks](https://github.com/gitleaks/gitleaks) | Detect committed secrets | Integrated into existing CI; first scan passed |
| [Gatus](https://github.com/TwiN/gatus) | Continuous endpoint checks and status dashboard | Added pinned Docker Compose and config for bot liveness, bot readiness and gateway health; not started because no approved persistent Docker host is attached |
| [Trivy](https://github.com/aquasecurity/trivy) | Filesystem, dependency and infrastructure scanning | Added weekly/manual/PR workflow; downloads official v0.77.0 release and verifies exact SHA-256 before running; report-only until findings are reviewed |
| [GlitchTip](https://github.com/GlitchTip/GlitchTip) | Self-hosted exception tracking | Deferred: requires persistent application/database host |
| [Beszel](https://github.com/henrygd/beszel) | Host/container resource monitoring | Deferred: managed Railway/Cloudflare services do not expose host-level agent access |
| [changedetection.io](https://github.com/dgtlmoon/changedetection.io) | Website/feed change monitoring | Separate opportunity-intelligence workstream |
| [Dependabot](https://github.com/dependabot) | Dependency update proposals | Weekly npm and GitHub Actions updates configured |

## Gatus deployment

- Compose file: `ops/monitoring/docker-compose.yml`.
- Config: `ops/monitoring/gatus/config/config.yaml`.
- Dashboard binds only to `127.0.0.1:8080`; do not expose it publicly without authentication/reverse-proxy controls.
- SQLite data is stored in `ops/monitoring/gatus/data`.
- Defaults point to the existing Railway bot and Cloudflare Worker gateway. No new service, domain, account, token or subscription is created.
- Start only on a user-controlled persistent Docker host after reviewing the compose file: `docker compose -f ops/monitoring/docker-compose.yml up -d`.

## Trivy supply-chain controls

- Official Trivy release selected: `v0.77.0`, published 2026-12-01 and marked immutable by GitHub.
- Linux x86_64 archive SHA-256 pinned to the GitHub release asset digest: `c9504e6ff8184b91e8e7266c84ad8538f76347f1e5488e07cb083855883cd9a6`.
- Workflow does not use the third-party Trivy GitHub Action; it downloads the official release archive and verifies the digest before execution.
- Initial mode is report-only (`--exit-code 0`) so existing builds are not blocked by untriaged findings. Promote to a blocking gate only after reviewing results and remediation.
- The March 2026 Trivy supply-chain incident is documented as the reason for strict version and digest verification.

## Dependency findings from the first CI run

- Gitleaks: passed; no secret finding was reported by that run.
- Locked dependency installation: passed.
- Bot unit tests: passed after the dependency remediation.
- Gateway test-and-bundle workflow: passed.
- Production Docker image build: passed with lockfile-based install and non-root runtime user.
- Dependency remediation workflow: passed; the generated lockfile was committed back to the draft PR branch.
- `npm audit --omit=dev --audit-level=high`: **found 0 vulnerabilities** after the compatible updates. The CI threshold is being tightened to moderate-or-higher.
- Railway production: bot, API, Redis and Postgres report offline; no active deployments. The Railway bot's configured public hostname returns HTTP 404 for both `/health` and `/ready`.
- Cloudflare gateway: public `/health` returned `{\"ok\":true,\"service\":\"n3mak-gateway\"}` in GitHub Actions.
- Production npm audit: failed; 28 advisories (24 moderate, 4 high).
- Main dependency chains:
  - `body-parser` upgraded to `1.20.9` (patched).
  - OpenTelemetry packages pinned at `0.214.0` / core `2.6.1`, affected by GHSA-8988-4f7v-96qf; npm audit suggests a coordinated SDK upgrade to `@opentelemetry/sdk-node@0.223.3`.
  - `uuid` resolved to `11.1.1` using an explicit npm override; the existing `node-cron` major was retained and the bot tests passed.
  - `qs` resolved to `6.16.3`; `protobufjs` resolved to `7.6.6`.
- No blind `npm audit fix --force` was applied. Compatible fixes were applied with `npm audit fix --package-lock-only`, then exact lockfile installation, tests and Docker build.

## Next steps

1. Read the first live run of the corrected heartbeat and confirm Railway bot liveness/readiness and gateway health.
2. Run the new Trivy workflow and review its HIGH/CRITICAL output.
3. Remediate npm dependency chains in a separate lockfile update with tests: update the OpenTelemetry family together, update body-parser/qs within compatible ranges, and evaluate node-cron/uuid without an untested major upgrade.
4. Start Gatus only on an approved persistent host; do not create a new paid runtime.
5. Keep PR #62 unmerged until the dependency audit and security review are clean.

## Revenue path

The existing gateway has paid Pioneer ($3), Starter ($9) and Pro ($49) plans, Whop checkout links, a public demo endpoint and a signed Whop webhook handler. A new zero-charge smoke workflow checks the gateway, product/checkout URL reachability and safe rejection of unsigned webhook requests. These checks do not purchase, create a subscription, or prove that paid fulfillment works end-to-end. Revenue cannot be claimed until a real buyer completes checkout and the signed webhook activates a key; do not make a real payment or create a paid subscription for testing without explicit approval.

## Credential exposure warning

Railway service metadata exposed one environment-variable **name** that matched the format of a Telegram bot token. The actual `TELEGRAM_BOT_TOKEN` value was not read or copied. Treat the bot token as exposed: rotate it through BotFather, then update the existing Railway `TELEGRAM_BOT_TOKEN` secret and dependent webhook configuration together. Do not publish the token or its malformed variable name. This is not a reason to create a second bot.

## Cost and safety rules

- Zero paid services, paid API plans, or credit-card trials.
- No production deploy from this branch.
- No new bot, token, or duplicate monitoring stack.
- Never expose health payloads containing internal IDs or secrets.
- Verify licenses, release provenance, versions and runtime requirements before installation.
