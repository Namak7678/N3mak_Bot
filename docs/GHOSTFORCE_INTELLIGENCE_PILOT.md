# GHOSTFORCE Intelligence Pilot — N3mak

**Status:** Design pilot, non-production branch  
**Date:** 2026-12-14  
**Repository:** `Namak7678/N3mak_Bot`  
**Branch:** `pilot/ghostforce-intelligence`

## Objective

Turn the GHOSTFORCE daily report into a repeatable N3mak analysis workflow that extracts actionable, source-backed opportunities and operational findings. This pilot reuses the existing N3mak bot, PostgreSQL connection, management-agent framework, agent-run history, and existing LLM routing. It does not create another bot, project, database, paid service, or subscription.

## Existing components verified in the repository

- Telegram bot: Telegraf / Express in `bot/src`.
- Existing AI route: `bot/src/llm.js`, with OmniRoute-compatible configuration documented in `bot/README.md`.
- Existing database helpers: `bot/src/db.js`.
- Existing operational tables: `management_tasks` and `agent_runs`.
- Existing admin-gated operations commands: `bot/src/management-agents.js`.
- Existing scheduled HQ reporting: `bot/src/hq-reporter.js`.
- Existing Vercel webhook functions under `bot/api`.

The repository's `second-brain/STATUS_TODAY.md` is dated 2026-09-21. Its claims are historical and must not be treated as live service health on 2026-12-14.

## Pilot scope (read-only analysis)

### Input
One GHOSTFORCE report pasted by an authorized admin or supplied as a structured text/JSON payload. The first pilot is manual intake; no autonomous web crawling, email access, Telegram broadcasting, or account mutations are enabled.

### Four analysis lanes
1. **Opportunity Hunter** — tenders, partnerships, buyers/suppliers, funding and investable public-company research.
2. **Operations Monitor** — project/integration status, evidence, blockers, risks and next safe action.
3. **Market Brief** — relevant news and weather with source date and source URL.
4. **Decision Queue** — top three ranked actions, confidence, owner suggestion and approval requirement.

### Required record fields
- `kind`: opportunity | project_status | news | market_signal | action
- `title`, `country`, `sector`, `organization`
- `source_url`, `source_published_at`, `checked_at`
- `status`: verified | unverified | expired | blocked | watch
- `confidence`: 0–100
- `fit_score`: 0–100 (opportunities only)
- `value_range`, `deadline`, `eligibility`, `evidence`
- `next_step`, `approval_required`, `duplicate_key`

Missing values stay null/unknown. Never infer a deadline, value, eligibility, deployment status, or operational health.

## Scoring rules

Opportunity fit score (0–100):
- Strategic geography and sector fit: 30
- Commercial relevance / plausible route to revenue: 25
- Eligibility and access clarity: 15
- Deadline and execution feasibility: 15
- Source quality and evidence completeness: 15

Confidence is separate from fit. An attractive but unverified lead must not be promoted as a verified opportunity. Expired and uncheckable items are excluded from the active top-three list.

## Pilot storage — no schema migration

For the first run:
- Store each completed analysis as one `agent_runs` record with `agent_role='ghostforce_intelligence'`.
- Store structured output in the existing JSONB `metrics` field and a short summary in `summary`.
- Only create `management_tasks` records for concrete follow-up tasks after admin approval; do not auto-create tasks from speculative leads.
- Do not change `users`, `portfolios`, deposits, balances, billing, API keys, or webhook configuration.
- Do not add a new table until the pilot proves useful and the owner explicitly approves a schema change.

## Telegram interaction proposal

Admin-only commands, reusing the existing `ADMIN_TELEGRAM_IDS` guard:
- `/ghost_analyze` — analyze the supplied report text; return a concise Arabic result.
- `/ghost_top` — show the latest three verified opportunities and their source links.
- `/ghost_ops` — show project blockers and evidence-backed next steps.
- `/ghost_history` — show recent analysis run timestamps and summaries.

No command may send external messages, publish to a channel, submit tenders, contact buyers/sellers, execute transactions, or place trades. Output is returned only to the requesting authorized admin.

## Safety and evidence gates

- Source URL required for an item to be marked verified.
- Capture publication date and verification timestamp separately.
- Deduplicate by normalized source URL + title + country; compare with previous pilot runs before resurfacing.
- EU/Russia-related opportunities require sanctions, ownership, counterparty, goods/services and payment-route screening. If screening cannot be completed, label **legal review required** and do not rank as actionable.
- Stocks are informational research only: disclose uncertainty and risks; no buy/sell instruction.
- Operational status is reported only after a live read check. Repository documentation is not proof of running services.
- All production changes, publishing, outreach, submissions, payments and financial actions remain disabled without explicit approval.

## Pilot acceptance criteria

A first test passes when:
1. One report is ingested without changing production services.
2. Output is Arabic and divided into the four analysis lanes.
3. Each opportunity has a source, checked date, confidence, fit score, eligibility/deadline state, and next step—or is explicitly marked incomplete.
4. Duplicate items are suppressed against available history.
5. The top-three list contains only active, verifiable opportunities.
6. Operations findings distinguish repository evidence from live runtime evidence.
7. Analysis history is stored using the existing `agent_runs` JSONB field only.
8. No outbound message, publication, submission, trade, payment, deployment, or schema migration occurs.

## Next implementation steps

1. Review this pilot design.
2. Implement the parser/scorer and admin-only Telegram commands on this branch.
3. Add unit tests for scoring, deduplication, expiry, missing evidence and sanctions-review gating.
4. Run tests and inspect the diff.
5. Keep the work on this branch; do not merge or deploy until the owner explicitly approves.

## Current verification boundary

Repository metadata and the listed source files were read from GitHub on 2026-12-14. No live Railway, Vercel, Cloudflare, Telegram, OmniRoute, database, or SARA runtime health check was performed as part of this design step.
