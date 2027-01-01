# N3mak Integration Registry

Last audited: 2027-01-01  
Owner: N3mak  
Canonical repository: Namak7678/N3mak_Bot

This is the single inventory for integrations used by the existing N3mak system. A connector being available in ChatGPT, a repository containing code, or a service existing in a provider account does not mean the integration is operational.

## Current control snapshot — 2027-01-01

- **Revenue ledger (Neon project n3mak-bot / main):** branch is ready. Current read-only counts show 0 orders, 0 invoices, 0 deposits and 0 paid transactions; recorded revenue is therefore zero. There is 1 user. The outbox contains 50 queued messages about published exposure notices; these are not verified prospects or sales and must not be sent without approval.
- **Ciarem customer channel:** AI readiness verdict is ready; one Webchat channel is active. Last 7 days: 0 conversations, 0 new leads and 0 messages. The sole human admin has availability marked inactive; no calendar is connected. Four targeted Webchat tests now return corrected fixed replies for discounts, meeting availability, combined service/discount questions and combined service/meeting questions. The full 41-scenario evaluation is still running; do not claim the suite passed until its result is retrieved.
- **Ciarem knowledge:** canonical n3mak.nastu.net source is ERROR/fetch_failed. The existing Netlify fallback source main--n3mak.netlify.app is READY with 14 fragments and 1 of 10 pages failed. Keep the failed source and fallback; do not delete either without owner approval.
- **DNS:** n3mak.nastu.net currently has no A/AAAA/CNAME records and no TLS endpoint; bot.n3mak.nastu.net does not exist. The fallback main--n3mak.netlify.app has working DNS and a valid TLS certificate through 2027-03-19.
- **Render:** the previously approved workspace My Workspace currently lists no services. The service is associated with a separate workspace named N3mak web; that workspace was not inspected because it has not been approved for access in this audit.
- **Legacy Railway project n3mak-api:** production still has a failed legacy bot deployment (build failure from 2026-11-26) and two staged changes. No staged changes were applied and no redeploy/restart was attempted.
- **Shopify:** store e1jrdz-pc is currently restricted by a billing/plan issue; no store changes or paid action were attempted.
- **AgentMail:** connected organization currently has zero inboxes; exact lookup for Sales@n3mak found no match. No replacement inbox was created.
- **Whop:** last recorded revenue smoke test returned WHOP_SECRET_MISSING on the live webhook. The connected Cloudflare account currently exposes zero Worker scripts, so the owning account must be reconnected before the existing Worker secret or deployment can be inspected. No production deployment or D1 migration was run.
- **Vercel / GitHub:** n3mak-bot production deployment is READY and n3mak-buy homepage returned HTTP 200. PRs #55, #61, #62 and #63 remain open and unmerged; PR #63's Vercel check is blocked by the free daily deployment cap. No PR was merged or deployed.

## Status definitions
- **implemented-unverified** — code/configuration exists; live production behavior has not been verified.
- **blocked** — a specific prerequisite prevents activation or verification.
- **connected-unverified** — prior account connection is known, but current end-to-end operation has not been tested.
- **planned** — requested or designed, with no verified live connection.
- **not-authorized** — intentionally read-only or requires explicit approval before actions.
- **verified** — only allowed after a timestamped successful end-to-end test is recorded.

## Core platform

| Integration | Current status | Evidence / location | Next verification or blocker |
|---|---|---|---|
| Existing Telegram bot | implemented-unverified | bot/ and bot/src/; preserve existing bot identity | Test webhook, command response and owner alert without changing token |
| Telegram Radar24 channel | connected-unverified | https://t.me/n3makradar24 | Test authorized publish path and confirm bilingual post |
| N3mak Gateway | blocked | Intended Worker name n3mak-gateway; gateway-worker/ and wrangler.toml | Current Cloudflare connection lists one accessible account with zero Worker scripts; reconnect the Cloudflare account that owns N3mak and grant Workers Scripts: Edit before inspecting secrets, bindings, health or deployment. Do not create a replacement Worker |
| D1 database | implemented-unverified | Existing n3mak-gateway D1 binding in wrangler.toml | Apply migration 0002_ops_agent_state.sql; run read/write health check |
| Ops Workflow | blocked | gateway-worker/src/ops-agent.mjs, OPS_AGENT.md and wrangler.toml; configured schedule is every 5 minutes (*/5 * * * *) and checks Gateway + Railway bot + D1 | Production schedule and D1 state are not verified; current connected Cloudflare account exposes zero Worker scripts, so n3mak-gateway cannot be inspected from this connection; prior audit recorded missing GitHub Actions secrets below |
| Vercel app/API | connected-unverified | Existing canonical n3mak-bot project (production deployment READY); n3mak-buy production homepage returned HTTP 200 on 2027-01-01 | Verify application routes and API/payment paths. Vercel account also contains multiple similarly named N3mak projects linked to the same repository; inventory and consolidate only after dependency/traffic review, without deleting anything yet |
| Whop payments | implemented-unverified | marketing/product-facts.md and gateway-worker/src/worker.js; Pioneer checkout link is present on the live storefront | Current Whop seller analytics and webhook configuration are not accessible through the connected tools; verify WHOP_WEBHOOK_SECRET, subscribed events, D1 fulfillment, buyer delivery and owner alert before claiming a sale |
| GitHub Actions | connected-unverified | Workflows in .github/workflows/ | Re-run deployment after required secrets exist |

## Research, data and security

| Integration | Current status | Evidence / location | Next verification or blocker |
|---|---|---|---|
| Radar24 exposure feed | implemented-unverified | Existing feed and dashboard documented in root README | Check feed freshness, schema and publish pipeline |
| Parallel research API | blocked | Gateway routes in gateway-worker/src/parallel-research.mjs | PARALLEL_API_KEY and N3MAK_RESEARCH_TOKEN are missing from GitHub Actions |
| Binance wallet monitoring | not-authorized | Monitoring-only opportunity concept | No trading; connect read-only wallet/address sources only after scope and chain are confirmed |
| Cyber exposure intelligence | implemented-unverified | bot/src/cyber-report-lead.js and Radar24 docs | Verify sources, freshness, licensing and false-positive handling |

## Automation and knowledge

| Integration | Current status | Evidence / location | Next verification or blocker |
|---|---|---|---|
| Zapier | connected-unverified | Previously connected Google Sheets/Telegram and other app workflows | Inventory active Zaps and verify each trigger/action; do not create duplicates |
| Google Sheets | connected-unverified | Prior Zapier connection | Verify exact spreadsheet and permitted read/write action |
| Notion / second brain | planned | Existing second-brain/ directory | Identify canonical workspace/database and test read before write |
| Windmill | planned | Existing target workspace n3mak-team | Verify workspace access and existing jobs before adding anything |
| Hermes | connected-unverified | Existing Windows installation | Gateway and Telegram stability must be tested on user's machine |
| OpenMausBot | connected-unverified | Existing local installation | Verify local health and existing MCP links; do not create another bot |
| SARA | implemented-unverified | Existing N3mak bot/gateway project context | Confirm actual runtime path and Telegram webhook ownership |

## Marketing and commerce

| Integration | Current status | Evidence / location | Next verification or blocker |
|---|---|---|---|
| YouTube / Instagram / TikTok | planned | N3mak Media Network scope | Account authorization and publishing tests required |
| Publora / Breakreach | planned | Previously evaluated; no verified social account publishing connection | Check current plan and account connection before use; no paid upgrade |
| N3mak Commerce | implemented-unverified | Existing repo Namak7678/n3mak-company-os contains commerce schemas and quote tools | Verify one product, supplier, landed cost and order workflow before claiming commerce is live |
| Shopify / Wix | planned | Requested platform integrations | Inspect existing accounts/projects first; do not create duplicate stores or sites |
| Whop checkout | implemented-unverified | Existing product/plan references in bot README and gateway | Complete signed payment-to-fulfillment test |

## Agent identity and community

| Integration | Current status | Evidence / location | Next verification or blocker |
|---|---|---|---|
| Agent Community / N3mak identity | issued-unverified | Public DMV pre-registration: https://dmv.agentcommunity.org/c/UNIT-EA6-484Y/n3mak ; identity: n3mak.agent ; certificate: UNIT-EA6-484Y ; operator: N3mak ; contact email supplied: N3mak.team@proton.me | Confirm the email confirmation arrived; retain the public certificate link. Treat this as a community identity only: it does not confer DNS/domain ownership, authenticate SARA/Hermes, or prove any runtime integration. Do not create a new bot or expose credentials. |

| AgentMail sales inbox | blocked | AgentMail account currently returns zero inboxes; exact lookup for Sales@n3mak returned no match | Do not create a random agentmail.to inbox or claim the company address exists; connect/verify the intended company-domain mailbox before outbound sales use |

## Required GitHub Actions secrets

The last recorded production deployment attempt stopped before deployment because these repository secrets were absent:

1. CLOUDFLARE_API_TOKEN
2. CLOUDFLARE_ACCOUNT_ID
3. PARALLEL_API_KEY
4. N3MAK_RESEARCH_TOKEN

Add them only in GitHub repository Settings → Secrets and variables → Actions. Never paste secret values into chat, commit them, or place them in this document. After adding them, rerun the existing deployment workflow and confirm the D1 migration and Worker deployment.

## Rules for every integration

1. Reuse existing accounts, bots, tokens, databases, projects and domains.
2. No paid plans, credits, subscriptions or purchases without explicit approval.
3. Default to read-only access. Enable writes only for a documented use case.
4. Never store credentials in source control or this registry.
5. A connection is verified only after a real end-to-end test, with timestamp, test result and rollback note.
6. Record provider, resource ID/name, scopes, owner, status, last test, failure reason and next action before adding another integration.
7. Do not claim 24/7 operation until the production workflow has deployed and at least one scheduled run is observed.

## Immediate execution order

1. Add the four missing GitHub Actions secrets securely.
2. Rerun the existing gateway deployment; verify Worker + D1 migration + /admin/ops/status.
3. Test Telegram alert delivery using the existing bot.
4. Audit the current Zapier automations and existing Vercel/Railway projects; record IDs and health without creating replacements.
5. Connect one integration at a time, beginning with Telegram → SARA/Gateway → owner alert.