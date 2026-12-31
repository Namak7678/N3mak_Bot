# ECC integration for N3mak

Status: staged integration on `integration/ecc-hermes-codex`. No production deployment or local Hermes configuration has been changed by this repository update.

## Pinned upstream
- Project: https://github.com/affaan-m/ECC
- License: MIT
- Upstream branch at integration time: `main`
- Pinned commit: `e9d7b7fea1f123b175ae11730b3ddb9af27930d9`
- Local path: `vendor/ECC`

The submodule pins a reviewed upstream revision; it does not copy ECC's entire runtime into the N3mak bot process.

## Why this integration is selective
N3mak already has a Node.js bot, Telegram operations, payment safeguards, PostgreSQL, and a separate Hermes operator shell. ECC is an engineering workflow layer, not a replacement bot or gateway. Its cross-harness documentation distinguishes native Claude/Codex support from the more limited Hermes adapter. Therefore:
- keep the existing N3mak runtime and Telegram bot unchanged;
- use ECC's Hermes minimal adapter rather than a full profile;
- use the repository-level `AGENTS.md` for Codex-compatible engineering instructions;
- import only skills needed for the current task;
- defer shared memory MCP and automated hooks until their permissions and behavior are separately reviewed.

## Checkout
From a clean clone of N3mak_Bot:

```bash
git submodule update --init --recursive
```

Confirm the pin:

```bash
git -C vendor/ECC rev-parse HEAD
```

Expected SHA: `e9d7b7fea1f123b175ae11730b3ddb9af27930d9`.

## Hermes installation — controlled local step
Run from Git Bash in the N3mak repository after confirming Node.js 18+ and Git are installed:

```bash
cd vendor/ECC
./install.sh --profile minimal --target hermes
```

This is the upstream documented Hermes target. Review the installer's dry-run/plan support before applying if the existing Hermes configuration contains custom settings. Back up the current Hermes configuration first. Do not replace `~/.hermes/config.yaml`, Telegram credentials, gateway settings, or existing skills. If the installer proposes overwriting any of those, stop and use a manual selective import.

This local command has not been run by the GitHub repository integration. It requires access to the machine where Hermes is installed.

## Codex / repository agents
Codex-compatible agents read the root `AGENTS.md`. The shared ECC source is available in `vendor/ECC`; use selected skills by reading their `SKILL.md` files. Start with:
- `skills/test-driven-development/SKILL.md` (if present in the pinned revision)
- `skills/agent-security-hardening/SKILL.md`
- `skills/agent-architecture-audit/SKILL.md`
- `skills/agent-introspection-debugging/SKILL.md`

Do not assume Codex has the same native hook behavior as Claude Code. Keep hooks disabled until separately validated.

## Acceptance checks
1. Submodule checkout resolves to the exact pinned SHA.
2. Existing N3mak bot tests pass without changes to runtime dependencies.
3. Hermes starts with its current model/provider and existing Telegram connection after the minimal adapter is applied.
4. Existing Telegram polling/webhook mode remains unchanged; no second bot or token is created.
5. Existing health checks and payment safeguards remain unchanged.
6. No secrets appear in Git diffs, logs, test output, or memory.
7. No production deployment occurs as part of this integration.

## Rollback
The integration can be removed by reverting the integration PR. The submodule pointer and repository instructions are isolated changes; no production service, database, or payment configuration is changed by them.
