# N3mak — Free tooling, reliability and revenue integration register

**Working state:** open draft PR #62 on an isolated branch. No production deployment, paid subscription, real purchase or customer outreach was performed.

## Verified changes in the branch

- Gitleaks secret scanning integrated into the existing bot CI.
- Trivy v0.77.0 integrated with verified official release SHA-256; scans bot, gateway-worker and monitoring configuration and blocks MEDIUM/HIGH/CRITICAL findings.
- Gatus configuration and Docker Compose prepared; its configuration was boot-tested in an ephemeral CI container.
- Production bot Dockerfile uses lockfile-based `npm ci`, Node.js 22 and a non-root runtime user.
- Dependabot configured for weekly npm and GitHub Actions updates with a seven-day cooldown.
- zizmor added for GitHub Actions and Dependabot static security analysis. First scan identified unpinned action references, broad workflow-level write permission and secrets outside a deployment environment. Those findings were addressed by SHA-pinning actions, removing the one-off write-enabled remediation workflow, adding a dedicated production environment to the deployment job, and adding Dependabot cooldown. The follow-up zizmor run passed.
- Dependency remediation updated OpenTelemetry to 0.223.3, `uuid` to 11.1.1, `body-parser` to 1.20.9, `qs` to 6.16.3 and `protobufjs` to 7.6.6.

## Test evidence

Latest completed runs for the current branch:
- Gitleaks: passed; no finding reported.
- Bot tests: 43 passed, 0 failed.
- Production npm audit at moderate threshold: 0 vulnerabilities.
- Production Docker image build: passed.
- Trivy scan: passed with no MEDIUM/HIGH/CRITICAL findings in bot, gateway-worker and ops/monitoring.
- Gateway test-and-bundle workflow: passed.
- Gatus config validation: passed after correcting the production bot target.
- zizmor GitHub Actions/Dependabot audit: passed after fixing its findings.
- Existing production heartbeat: Render bot liveness, Render database readiness and Cloudflare gateway health all passed.

## Production monitoring target

The active Telegram bot runtime is the existing Render service at `https://n3mak-bot-n7dx.onrender.com`. Its real health contracts are:
- `GET /health`: plain-text response `n3mak bot ok`.
- `GET /status`: JSON readiness response requiring `ok=true`, `storage_ready=true` and positive `uptime_s`.

The main-branch heartbeat passed on 2026-12-31 at 16:20 UTC. The corrected branch heartbeat also passed on 2026-12-31 at 20:49 UTC, including the Cloudflare gateway check. The initial branch draft mistakenly targeted a Railway hostname; that was corrected. The selected Railway workspace returned no services and is not the active bot runtime. Do not deploy or restore a second Railway bot.

Gatus now checks the confirmed Render `/health` and `/status` routes plus the Cloudflare gateway `/health`. Gatus is validated as configuration only; it is not running as a new persistent service because no approved persistent Docker host is attached.

## Tool decisions

| Tool | Purpose | Status |
|---|---|---|
| [Gitleaks](https://github.com/gitleaks/gitleaks) | Detect committed secrets | Integrated and passed |
| [Trivy](https://github.com/aquasecurity/trivy) | Dependency and infrastructure scanning | Integrated; release digest verified; blocking gate enabled |
| [Gatus](https://github.com/TwiN/gatus) | Continuous endpoint checks and status dashboard | Config and Compose added; config boot-test passed; persistent deployment deferred |
| [Dependabot](https://github.com/dependabot) | Dependency update proposals | Weekly npm and GitHub Actions updates; seven-day cooldown |
| [zizmor](https://github.com/zizmorcore/zizmor) | Static analysis of GitHub Actions and Dependabot configuration | Integrated; follow-up audit passed |
| [GlitchTip](https://github.com/GlitchTip/GlitchTip) | Self-hosted exception tracking | Deferred until a persistent zero-cost host is confirmed |
| [Beszel](https://github.com/henrygd/beszel) | Host/container resource monitoring | Deferred; managed services do not expose host-level agent access |
| [changedetection.io](https://github.com/dgtlmoon/changedetection.io) | Website/feed change monitoring | Separate opportunity-intelligence workstream |

## Revenue funnel evidence and remaining gaps

The existing gateway has Pioneer ($3), Starter ($9) and Pro ($49) Whop checkout plans.

Verified without a purchase:
- Cloudflare gateway health: HTTP 200.
- Whop product page: HTTP 200.
- All three checkout URLs: HTTP 200.
- Unsigned request to `/webhooks/whop`: HTTP 401, but the response body is `{"ok":false,"error":"WHOP_SECRET_MISSING"}`.

**Confirmed blocker:** the live Worker does not have `WHOP_WEBHOOK_SECRET`. It therefore cannot validate Whop webhook signatures and cannot safely fulfil paid access. The revenue smoke workflow correctly fails on this condition rather than marking checkout reachability as a successful sale.

PR #61 contains the payment-ledger correction: it handles current `variant_id` payloads, verifies paid payment status, deduplicates payment IDs, records gross/net amounts by currency and exposes authenticated finance reporting. Its checks passed, but it remains unmerged and undeployed.

Still unverified:
- Correct Whop webhook endpoint and event subscriptions in Whop.
- The correct signing secret installed in the existing Cloudflare Worker.
- Signed payment event → D1 deduplication → key fulfilment → Telegram delivery.
- A real paying customer or reconciled revenue.

No real payment was made, and no customer outreach was sent.

## Credential caution

A token-shaped string appeared in metadata for the inactive Railway workspace. The actual Render bot token value was not read or copied. Because the Railway workspace contains no services, do not rotate or reconfigure a production token based only on that unrelated metadata. Verify the existing Render bot's credential state through its authorized settings; rotate the existing token only if the actual secret was exposed. Do not create a second Telegram bot.

## Sales prospecting

Apollo's free plan rejected its people-search endpoint. No paid credits were spent and no contacts were enriched. Publicly listed German property-management prospects were identified separately from public company websites; they are unqualified leads until their needs are confirmed. No outreach was sent.

## Next actions

1. In Whop Developer → Webhooks, confirm the existing endpoint `https://n3mak-gateway.n3mak.workers.dev/webhooks/whop` and required payment events.
2. Copy the signing secret directly from Whop into the existing Cloudflare Worker secret named `WHOP_WEBHOOK_SECRET`. Do not paste the secret into chat. Do not deploy production changes until the owner approves the deployment window.
3. After the secret is installed, rerun the zero-charge smoke workflow and use Whop test mode if available; otherwise validate the first real buyer only with explicit owner approval.
4. Review PR #61 and PR #62 separately. Do not merge either if it would trigger an unapproved production deployment.
5. Begin customer discovery with the public property-management prospect shortlist; obtain consent before sending marketing email.

## Cost and deployment guardrails

- Zero paid services, paid API plans or credit-card trials.
- No production deploy from this branch.
- No new bot, token or duplicate monitoring stack.
- Never expose health payloads containing internal IDs or secrets.
