# Awesome LLM Apps — N3mak Adoption Register

**Upstream:** https://github.com/Shubhamsaboo/awesome-llm-apps
**License reported by upstream:** Apache-2.0 (verify each subproject's own license before copying code)
**Integration policy:** reuse selected patterns and skills inside the existing N3mak system; do not create a second bot, gateway, database, Telegram identity, or paid subscription.

## Decision

This repository is a catalogue of independent agent/RAG applications and agent skills, not one installable product. Its examples use different runtimes, model providers, credentials, and dependency sets. Therefore, do not clone/install the entire catalogue into production.

## N3mak candidates

| Candidate | N3mak use | Decision | Cost / risk gate |
|---|---|---|---|
| Notary skill | Evidence receipts for every metric, test result, and claimed revenue; prevents invented zeros | Adopt as reporting standard; port its checker only after fetching and reviewing its complete scripts | Local/offline; must not claim a check ran unless it did |
| Dependency Doctor | Inspect one selected requirements/package manifest before repairs | Adopt for per-project diagnosis; do not run a broad auto-upgrade | Offline default; optional PyPI check requires explicit approval |
| Advisor Orchestrator Worker | Split large research/build tasks into workers and independent review | Reference architecture only; do not enable its CLI/API fallbacks by default | Requires external CLIs/API keys and may incur charges |
| Shift Brief | Create reproducible handoff packets for the existing N3mak bot/team | Adopt workflow pattern for delegated tasks | Local checks; no automatic external delivery |
| Project Graveyard | Identify duplicated/abandoned work before starting another N3mak service | Use only against explicitly selected local project folders | Read-only; requires local repository access |

## Target placement in the existing system

- docs/PLATFORM/AWESOME_LLM_APPS_INTEGRATION.md — this adoption register.
- Future repo-local skills belong under .agents/skills/ only after the complete upstream skill directory (SKILL.md, scripts, references, license) has been imported and reviewed.
- Operational reports should carry source receipts: repository/path, commit SHA, command, exit code, and observed output.
- Any model/provider configuration must reuse the currently approved N3mak gateway/model routing. No new provider account, API key, paid API, or subscription is authorized by this integration.

## Safe activation sequence

1. Inspect the exact target manifest and current branch before modifying dependencies.
2. Import one complete skill at a time; preserve its license and upstream attribution.
3. Run its documented offline checks in an isolated environment.
4. Add a small integration test to the existing N3mak bot; do not change Telegram polling/webhooks, payment handling, or production secrets.
5. Promote from a review branch only after tests pass and a human approves the production merge/deploy.

## Verified in this integration pass

- Read the upstream README and confirmed that it describes a collection of independent applications and skills, with examples requiring different runtimes and sometimes external API credentials.
- Read the upstream skill specifications for Dependency Doctor, Advisor Orchestrator Worker, Notary, Shift Brief, and Project Graveyard.
- Read the existing Namak7678/N3Mak_Bot/README.md; the target is the existing Telegram + Whop gateway repository with existing operations, sales, risk, finance, and Radar24 functions.
- Created this adoption register on branch integrations/awesome-llm-apps.

## Not yet verified / not claimed

- No upstream app has been installed or executed in a runtime in this pass.
- No Python/npm dependencies have been installed.
- No production bot, gateway, database, Telegram webhook, Whop payment flow, or 24/7 worker has been changed.
- No revenue, customer, uptime, or successful transaction has been measured.

## Source links

- Upstream catalogue: https://github.com/Shubhamsaboo/awesome-llm-apps
- Dependency Doctor: https://github.com/Shubhamsaboo/awesome-llm-apps/tree/main/agent_skills/dependency-doctor
- Notary: https://github.com/Shubhamsaboo/awesome-llm-apps/tree/main/agent_skills/notary
- Advisor Orchestrator Worker: https://github.com/Shubhamsaboo/awesome-llm-apps/tree/main/agent_skills/advisor-orchestrator-worker
- Shift Brief: https://github.com/Shubhamsaboo/awesome-llm-apps/tree/main/agent_skills/shift-brief
- Project Graveyard: https://github.com/Shubhamsaboo/awesome-llm-apps/tree/main/agent_skills/project-graveyard