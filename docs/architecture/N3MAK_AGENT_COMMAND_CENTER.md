# N3mak Agent Command Center — MVP

## Objective
Use the existing `@N3mak_bot` as the single command inbox. Do not create additional Telegram bots, duplicate tokens, or parallel task databases.

## Specialist registry
| Key | Agent | Responsibility |
|---|---|---|
| dev | Dev Agent | Code changes, bug fixes, tests, pull requests |
| business | Business Agent | Leads, offers, sales experiments, customer pipeline |
| marketing | Marketing Agent | Campaigns, bilingual content, video briefs, publishing |
| research | Research Agent | Opportunity discovery, source validation, competitor research |
| operations | Operations Agent | Service health, integrations, operational tasks |
| finance | Finance Agent | Revenue visibility and read-only reconciliation |
| qa | QA & Security Agent | Test plans, verification, security review |

## Telegram command interface
- `/team <task>`: classify and assign a task automatically.
- `/team <agent> <task>`: explicitly assign to a specialist.
- `/team status`: list open and blocked tasks.
- `/team_done <id>`: close a task after its work is verified.
- `/team_block <id>`: mark a task blocked.

All commands are restricted to configured admin IDs, with `OWNER_TELEGRAM_ID` as the owner fallback and `ADMIN_TELEGRAM_IDS` for additional admins. Tasks are stored in the existing `management_tasks` table and agent activity remains in `agent_runs`.

## Important execution boundary
This MVP implements command intake, routing, authorization, and a shared task queue. It does **not** claim that a task is executed merely because it was assigned. Each specialist requires a verified execution adapter (for example GitHub actions for Dev, CRM actions for Business, and a connected publishing account for Marketing). A task must remain open until its execution adapter returns evidence and QA verifies the result.

## Guardrails
- Reuse the current bot, database, gateway, and connected integrations.
- No new paid services or subscriptions.
- No automatic payments, transfers, public publishing, or production secrets changes.
- Never store credentials or API tokens in task descriptions or logs.
- Keep human approval for irreversible or externally visible actions.

## Next implementation stages
1. Add and test the command router.
2. Connect Dev Agent to repository workflows and require tests/PR evidence.
3. Connect Business and Marketing to already-connected CRM/publishing accounts.
4. Add a unified status report with task age, owner, evidence URL, and blockers.


## Specialist operating playbooks
The existing Brainbase agent **N3mak Central Operations Manager** is the single coordination agent. Seven specialist playbooks are installed under that manager: Dev; Business & Sales; Marketing & Media; Research & Opportunities; Operations & Integrations; Finance & Revenue Control; QA & Security.

These playbooks define role procedures; they are not seven separately running agents. The manager currently has GitHub, Linear, and Notion MCP connections enabled. Other ChatGPT-connected providers are not automatically available inside Brainbase or Telegram.

## Execution evidence
- Telegram command intake and routing are implemented in this PR.
- The queue is not yet a distributed worker system. No role should be marked complete merely because it was assigned.
- Each execution adapter must return evidence (commit/PR, CRM record, published URL, health check, or reconciliation record).
- QA verifies the evidence before release or completion.
- Production deployment and public publishing remain approval-gated.
