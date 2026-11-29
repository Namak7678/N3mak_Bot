# N3mak Cross-Project Parallel Research Hub

**Status:** merged to `main` (commit `3102bbc03d494285cd0b7266643af0116c00ca54`); deployment workflow blocked by missing Cloudflare credentials  
**Purpose:** one controlled research capability for N3mak projects, with Parallel Search and Extract behind the existing N3mak Gateway.

## Executive decision

Do not distribute the Parallel API key across Telegram bots, browser apps, Vercel projects, Railway services, or repositories. Keep one provider credential in the existing Cloudflare Worker secret store. Internal project backends call the N3mak Gateway using a separate service token. Browser/mobile clients must never receive either secret.

This creates a single research entry point and avoids duplicate agents, duplicate subscriptions, and key sprawl.

## Existing assets discovered

### GitHub repositories

The linked GitHub account exposes 48 repositories. Priority repositories and their role:

| Repository | Role in the shared system |
|---|---|
| `N3mak_Bot` | Existing Telegram bot, payment flows, gateway worker and operational workflows; integration host |
| `N3-core` | Core platform / shared foundation; verify exact active scope before code changes |
| `n3mak-company-os` | Company operating system, roles, tasks, decisions and commercial delivery |
| `n3mak-ai-agent` | Telegram business agent: exposure checks, website dossiers, quoting and sales |
| `n3mak-exposure-index` | Published ransomware exposure snapshot and public board data |
| `n3mak-radar` | Public Radar24 board |
| `n3mak-protocol` | Resource DNA and autonomous opportunity protocol |
| `Atlantis-x` | Blue Economy intelligence and investment platform |
| `vpn-N3mak` | Existing VPN / landing asset |
| `n3mak-frontend` / `n3mak-backend` | Existing application frontend/backend candidates; repository names and README need consolidation review |
| `n3mak-realtor-agent` | Real-estate agent workstream |
| `n3mak-markiting-plan` | Marketing and distribution workstream |

Other repositories are retained as assets, not automatically treated as production systems. Do not delete, rename, or merge repositories as part of this integration.

### Vercel

The authenticated team exposes 17 projects. Verified examples:

| Project | Latest observed deployment |
|---|---|
| `n3mak-bot` | BLOCKED |
| `n3mak-web` | CANCELED |
| `n3mak-marketplace` | READY |
| `n3mak-buy` | project exists; deployment not yet audited |

These are deployment observations, not proof of application health. All three inspected Vercel projects point to the same GitHub repository `Namak7678/N3mak_Bot` at the time checked. The `n3mak-web` cancellation is explained by its Ignored Build Step: `git diff --quiet HEAD^ HEAD -- .` returned exit code 0, so Vercel intentionally skipped the build because it detected no relevant change. The `n3mak-marketplace` build completed READY. The `n3mak-bot` deployment is BLOCKED and its build event endpoint returned no events; this needs a separate Vercel project/deployment audit. Do not create replacement projects or change root directories until the intended mapping is confirmed.

### Railway

Existing project `n3mak-api` has a production environment and these services:

- `n3mak-bot`
- `api`
- `Redis`
- `Postgres`

No service, database, domain, or deployment was changed during this integration.

### Supabase

- `herirrtuhrlullvbqeze` — `ACTIVE_HEALTHY`
- `undpqlrwlzckbucpozdl` — `INACTIVE`

Do not migrate or reconnect data until each application's actual database connection is confirmed. The inactive project is not selected as a shared database.

### Railway service audit (read-only)

Production environment in `n3mak-api`:

| Service | State | Latest deployment | Source |
|---|---|---|---|
| `n3mak-bot` | live | SUCCESS | `Namak7678/N3mak_Bot`, root `bot` |
| `api` | live-with-staged-changes | no latest deployment returned | `Namak7678/n3mak-backend`, root `extracted/n3mak-v2` |
| `Redis` | live | SUCCESS | `redis:7` |
| `Postgres` | live | SUCCESS | `postgres:16` |

A pending Railway patch with 15 changes is staged across this environment; it was not accepted or deployed. The API service has live staged changes. Do not accept the patch until its full diff is reviewed and the intended changes are confirmed.

**Credential hygiene alert:** the Railway bot service's returned variable-name list contained one token-shaped entry rather than a normal environment-variable name. Its value was not requested or copied into this document. Audit that variable in Railway; if it is the active Telegram bot token, treat it as exposed and rotate it through BotFather, then update dependent services together. This does not authorize changing the bot token during this integration.

### Supabase access limitation

The Supabase connector returned that database tools are not enabled for this account. Project inventory was visible, but table/schema inspection was not available. No database changes were attempted.

## Parallel integration implemented in this branch

### Internal endpoints

- `POST /v1/internal/research/search`
- `POST /v1/internal/research/extract`

Both endpoints are server-to-server only and require:

`Authorization: Bearer <N3MAK_RESEARCH_TOKEN>`

The provider key is read only from the Cloudflare Worker secret `PARALLEL_API_KEY`. It is never returned to callers, included in logs, or placed in source control.

### Adapter behavior

- Uses Parallel's current GA endpoints: `/v1/search` and `/v1/extract`.
- Search validates an objective and 1–6 keyword queries.
- Extract accepts up to 20 public HTTPS URLs, deduplicates them and rejects local/private IP targets, localhost and non-HTTPS URLs.
- Provider timeout: 20 seconds.
- Upstream error bodies are not forwarded, reducing accidental leakage.
- Missing provider secret fails closed with HTTP 503.
- No new npm dependency is required.

### Project routing map

All projects use the same gateway interface; each request carries an explicit `project` label in its objective and task metadata at the caller.

| Workstream | Research focus | Expected output |
|---|---|---|
| N3mak Company OS | competitors, operations, legal, pricing, delivery playbooks | cited decision brief, tasks, ADR candidates |
| N3mak AI Agent / SaaS | SMB pain points, buyer evidence, competitors, pricing and channels | validated offers, lead dossiers, pricing tests |
| Radar24 / cyber | source freshness, licensing, threat context, corroboration | attributed evidence with confidence and freshness; never assert breach from a leak-site listing alone |
| Atlantis-X | ports, vessels, fleets, investors, regulations, tenders, blue economy | source-linked country/company/opportunity records |
| Realtor Agent | brokerage workflows, local regulations, property market and lead qualification | market dossier, workflow recommendations, qualified leads |
| N3mak Protocol | underused resources, supply/demand, partners and investment opportunities | Resource DNA evidence and ranked opportunities |
| VPN / infrastructure | upstream changes, security advisories, compatibility and incidents | actionable technical/security advisories |
| Marketing / growth | channel opportunities, audience intent, competitor positioning | tested content briefs and distribution experiments |

Research results are evidence, not execution instructions. Every downstream action must pass the target project's own authorization, validation and approval rules.

## Credential activation checklist

### GitHub repository secrets (one-time owner action)

Open [N3mak_Bot repository secrets](https://github.com/Namak7678/N3mak_Bot/settings/secrets/actions) → **New repository secret** and add these four names:

| Secret name | Value source | Purpose |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare Dashboard → My Profile → API Tokens; create a token scoped to the existing account with Workers Scripts:Edit and D1:Edit | Deploy existing Worker and apply its already-configured D1 migrations |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Dashboard → Workers & Pages → account details | Select the existing Cloudflare account |
| `PARALLEL_API_KEY` | Parallel account → API keys → create a fresh key | Provider authentication |
| `N3MAK_RESEARCH_TOKEN` | Generate a random 64-character hex token locally (e.g. `openssl rand -hex 32`) | Internal service-to-service authentication; not a provider credential |

Do not paste any of these values into issues, pull requests, chat, source files, or Telegram. The workflow added in PR #35 will transfer the two research secrets into the existing Worker using `wrangler secret put` before deployment. Cloudflare deployment credentials remain GitHub Actions secrets only.


The code is merged, but runtime activation is blocked. The automatic Cloudflare deploy workflow ran on the merge and stopped before D1 migration or Worker deployment because GitHub Actions has no `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_ACCOUNT_ID` repository secrets. The existing Worker was not changed by this run. A previously pasted Parallel credential is not reused; rotate it if it was a real API key.

1. Create a fresh Parallel API key in the official Parallel platform.
2. In the existing Cloudflare Worker for `n3mak-gateway`, set:
   - `PARALLEL_API_KEY` — provider credential
   - `N3MAK_RESEARCH_TOKEN` — separate random service-to-service token (at least 32 characters)
3. Store only `N3MAK_RESEARCH_TOKEN` in trusted backend environments that need research. Never put it in a browser, static site, Telegram client, or Git file.
4. Configure the existing GitHub Actions deployment credentials (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) only if automatic deployment is desired; otherwise deploy through an already authenticated Cloudflare workflow.
5. Test with one internal search and one extract request.
6. Check usage and limits before enabling recurring research jobs.
7. Only after verification, wire each project backend to the same gateway URL; keep the research module centralized.

Example Cloudflare secret commands (run from the existing gateway-worker project directory; values are entered interactively and must not be committed):

```bash
npx wrangler secret put PARALLEL_API_KEY
npx wrangler secret put N3MAK_RESEARCH_TOKEN
```

Generate a fresh service token locally (do not paste it into chat):

```bash
openssl rand -hex 32
```

## Validation and release gates

PR #34 was merged after GitHub Actions passed the gateway test suite, Worker syntax check and Wrangler dry-run bundle. The first run exposed a malformed private-IPv4 validation regex; it was corrected and the subsequent full run passed. CI run: https://github.com/Namak7678/N3mak_Bot/actions/runs/46322165622

The merged code adds tests for:
- Search payload and GA endpoint routing.
- Invalid search requests.
- Public HTTPS URL validation and private-target rejection.
- Extract URL deduplication.
- Missing provider secret.
- Sanitized upstream failures.

CI runs `node --test src/*.test.mjs`, Worker syntax checks and a Wrangler dry-run bundle. These checks passed for PR #34. Do not deploy until the two Cloudflare secrets are configured and a live authenticated smoke test passes.

## Known limits / next execution block

- The research adapter and routes are merged in source control only. The merge-triggered deploy workflow failed at its credential pre-check because `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are absent; no D1 migration or Worker deployment ran, and `PARALLEL_API_KEY` / `N3MAK_RESEARCH_TOKEN` are not configured.
- Vercel and Railway backends are inventoried, not yet wired to call the internal research API.
- The Vercel project `n3mak-bot` remains BLOCKED with no build events returned; `n3mak-web` was intentionally skipped by its Ignored Build Step; `n3mak-marketplace` is READY. The project root/build configuration still needs a project-by-project audit.
- Railway's `n3mak-api` environment has a 15-change staged patch and the API service is live-with-staged-changes; review that patch before any future accept/deploy action.
- Supabase table/schema inspection is blocked because database tools are not enabled for this account; no Supabase data was changed.
- Parallel Search and Extract are enabled by this adapter. Research/FindAll/other premium products are not enabled by this change.

## Official Parallel API references

- Search quickstart: https://docs.parallel.ai/search/search-quickstart
- Extract quickstart: https://docs.parallel.ai/extract/extract-quickstart
- API overview and GA migration guidance: https://docs.parallel.ai/getting-started/overview
