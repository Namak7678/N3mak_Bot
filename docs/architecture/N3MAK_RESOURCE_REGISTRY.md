# N3mak Resource Registry and Consolidation Rules

## Purpose
Stop project and tool sprawl. This file is the inventory entry point for N3mak execution work. Update it when a canonical resource changes; do not create a replacement bot, token, database, or project without an explicit decision.

## Canonical control plane
- Primary source repository: `Namak7678/N3mak_Bot`.
- Primary Telegram command inbox: existing `@N3mak_bot` (reuse its existing token and identity).
- Task ledger: the existing PostgreSQL `management_tasks` table in the bot service.
- Agent activity ledger: existing `agent_runs` table.
- Command intake MVP: `bot/src/team-commander.js` on branch `n3mak/agent-command-center-mvp`, proposed in PR #45.
- Do not use the Vercel preview deployment as proof that Telegram command processing is live.

## Infrastructure inventory observed 2026-12-27
### Railway
- Project `n3mak-api`: services `n3mak-bot`, `api`, `Redis`, `Postgres`.
- Project `diligent-beauty`: service `n3mak-backend`.
- The `n3mak-bot` service is configured to build from `Namak7678/N3mak_Bot`, branch `main`, root directory `bot`, Dockerfile `Dockerfile`.
- The latest recorded `n3mak-bot` deployment was FAILED during `BUILD_IMAGE` (commit `1c605d31fef6415c49f3f28c1a06083fdebf25b4`, 2026-11-26).
- Live environment status check on 2026-12-27 reported all four services in `n3mak-api` as OFFLINE and no active deployments. This must be resolved before claiming the Telegram bot is live.
- Build logs for the November 26 failure were outside the workspace's 3-day retention window at the time of inspection, so the exact build error remains unknown.

### Vercel
- The repository is linked to nine Vercel projects, including `n3mak-bot-sl69`, `n3mak_bot`, `n3mak-bot`, `n3mak-bot-s7x3`, `n3mak-web`, `n3mak-marketplace`, `n3mak-buy`, `n3mak-saas-landing-demo`, and `layali`.
- A preview deployment for PR #45 was READY on `n3mak-bot-sl69`.
- Its `/health` endpoint returned a response stating webhook `configured=false`, `pending=0`, `lastErrorPresent=true`, and `hasSecret=false`. This is not proof of a functioning Telegram bot.
- Treat Vercel projects as separate product surfaces only after confirming each project's root directory, owner, production domain, and actual purpose. Do not delete or merge any project until its purpose and dependencies are verified.

## Consolidation policy
1. One canonical Telegram bot identity and token.
2. One canonical task ledger and one agent registry.
3. One deployment owner per runtime service; avoid deploying the same bot from multiple Vercel/Railway projects.
4. Keep product web frontends separate only where they have distinct user-facing purposes.
5. Inventory integrations and permissions before adding another provider.
6. No paid plans, new subscriptions, project deletion, production deployment, or token rotation without explicit user approval.
7. Mark every task as queued, running, blocked, or done; 'done' requires a verifiable result or evidence URL.

## Immediate blockers
- Restore and verify the canonical Railway runtime.
- Resolve the failed Railway image build using a fresh deployment log (the old logs expired).
- Confirm the canonical PostgreSQL and Redis services are provisioned and available; do not infer availability from variable names.
- Confirm the existing Telegram bot receives commands after the service is restored.
- Only then activate the command-router branch in production.


## Agent coordination layer — verified 2026-12-27
- One existing Brainbase agent is configured as **N3mak Central Operations Manager**.
- Seven role playbooks are installed under that existing manager: Dev, Business & Sales, Marketing & Media, Research & Opportunities, Operations & Integrations, Finance & Revenue Control, and QA & Security.
- Its enabled MCP servers are GitHub, Linear, and Notion. This is not the same as the ChatGPT connector inventory and does not automatically grant the Brainbase agent or Telegram bot access to HubSpot, publishing tools, Railway, or other ChatGPT-connected providers.
- No additional Brainbase agents were created, no paid agent task was run, and no new service was provisioned.
- The Telegram /team queue and Brainbase workspace are not yet synchronized. A secure, verified bridge is still required before describing them as one live distributed team.
