# N3mak Integration Registry

Last audited: 2026-12-06  
Owner: N3mak  
Canonical repository: Namak7678/N3mak_Bot

This is the single inventory for integrations used by the existing N3mak system. A connector being available in ChatGPT, a repository containing code, or a service existing in a provider account does not mean the integration is operational.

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
| N3mak Gateway | implemented-unverified | gateway-worker/; Worker n3mak-gateway | Deploy after secrets are configured; test /health, authenticated models and admin status |
| D1 database | implemented-unverified | Existing n3mak-gateway D1 binding in wrangler.toml | Apply migration 0002_ops_agent_state.sql; run read/write health check |
| Ops Workflow | blocked | gateway-worker/src/ops-agent.mjs and OPS_AGENT.md; 15-minute schedule configured in code | Production deploy blocked by missing GitHub Actions secrets listed below |
| Vercel app/API | connected-unverified | Existing n3mak-bot project and bot/vercel.json | Verify latest deployment, domain, health endpoint and database binding |
| Whop payments | implemented-unverified | bot/src/whop.js, bot/src/fulfillment/, gateway webhook route | Configure webhook secret in provider and Worker; test signed event flow before accepting payments |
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