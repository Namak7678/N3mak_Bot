# ECC integration for N3mak

Status: staged integration on `integration/ecc-hermes-codex`. No production deployment or local Hermes configuration has been changed by this repository update.

## Pinned upstream
- Project: https://github.com/affaan-m/ECC
- License: MIT
- Pinned commit: `e9d7b7fea1f123b175ae11730b3ddb9af27930d9`
- Local path: `vendor/ECC`

The submodule pins a reviewed upstream revision; it does not copy ECC's runtime into the N3mak bot process.

## Integration boundary
N3mak already has a Node.js bot, Telegram operations, payment safeguards, PostgreSQL, and a separate Hermes operator shell. ECC is an engineering workflow layer, not a replacement bot or gateway.

- Keep the existing N3mak runtime and Telegram bot unchanged.
- Use only ECC's Hermes minimal profile after a local dry-run review.
- Use root `AGENTS.md` for Codex-compatible repository instructions.
- Import only skills needed for the current task.
- Keep hooks and shared-memory MCP deferred until permissions and behavior are separately reviewed.
- Do not add a second Telegram bot, token, gateway, database, or paid dependency.

## Checkout and pin verification
From a clean clone of N3mak_Bot:

```bash
git submodule update --init --recursive
git -C vendor/ECC rev-parse HEAD
```

Expected SHA: `e9d7b7fea1f123b175ae11730b3ddb9af27930d9`.

## Hermes installation — dry-run first, no automatic production changes
The pinned upstream installer supports `--dry-run` and `--json`. Its Hermes target installs shared rules, skills, and commands into `~/.hermes/`.

Before applying anything:
1. Back up the current Hermes configuration and record its current model/provider, Telegram mode, gateway settings, and installed skills.
2. Confirm Node.js 18+ and Git are already installed. Do not install or upgrade them as part of this task.
3. From Git Bash in the N3mak repository, run the plan only:

```bash
cd vendor/ECC
./install.sh --target hermes --profile minimal --dry-run --json
```

4. Review every planned destination and excluded/skipped path. Stop if the plan would overwrite Hermes configuration, Telegram credentials, gateway settings, or existing skills.
5. Only after a clean plan and separate approval, apply the exact same command without `--dry-run`.

Important: the upstream `install.sh` wrapper automatically runs `npm install --ignore-scripts --no-audit --no-fund` when its `node_modules` directory is absent, including before a dry-run. This downloads dependencies and requires network access. Do not run it on the production Hermes machine until that dependency step and the complete dry-run plan have been reviewed. No installer command has been run as part of this GitHub PR.

## Codex / repository agents
Codex-compatible agents read the root `AGENTS.md`. The shared ECC source is available in `vendor/ECC`; use selected skills by reading their `SKILL.md` files. Verified paths in the pinned revision:
- `skills/verification-loop/SKILL.md` — build, type, lint, test, and security verification workflow.
- `skills/agent-security-hardening/SKILL.md` — agent trust boundaries and permission hardening.
- `skills/agent-architecture-audit/SKILL.md` — architecture and agent-stack diagnostics.
- `skills/agent-introspection-debugging/SKILL.md` — evidence-led failure diagnosis and contained recovery.

The previously listed `skills/test-driven-development/SKILL.md` does not exist at the pinned revision and is intentionally not referenced. Do not assume Codex has the same native hook behavior as Claude Code. Keep hooks disabled until separately validated.

## Acceptance checks
1. Submodule checkout resolves to the exact pinned SHA.
2. Existing N3mak bot tests pass without changes to runtime dependencies.
3. The Hermes dry-run plan contains only approved ECC files and does not overwrite existing user configuration.
4. After an approved local application, Hermes starts with its current model/provider and existing Telegram connection.
5. Existing Telegram polling/webhook mode remains unchanged; no second bot or token is created.
6. Existing health checks and payment safeguards remain unchanged.
7. No secrets appear in Git diffs, logs, test output, or memory.
8. No production deployment occurs as part of this integration.

## Rollback
The repository integration can be removed by reverting the integration PR. The submodule pointer and repository instructions are isolated changes; no production service, database, or payment configuration is changed by them. Any separately approved local Hermes installation must be rolled back using the installer's recorded state/backup, not by deleting the entire `~/.hermes/` directory.
