# MemPalace pilot for N3Mak

Status: integration pilot prepared on integration/mempalace-pilot. This is NOT a production installation or a live MCP connection.

## Decision

Adopt MemPalace as an optional, isolated memory service for a controlled pilot. Do not replace the existing N3Mak bot, database, Telegram bot, or current agent memory. Keep the current system as the source of truth until the pilot passes the gates below.

Why it is a fit:
- Local-first, verbatim memory with semantic retrieval.
- MCP interface (the upstream project currently documents 47 tools).
- No API key is required for its basic local retrieval path.
- MIT-licensed upstream project.

Upstream: https://github.com/MemPalace/mempalace

## Integration boundary

N3Mak Bot is a Node.js application. MemPalace is a Python CLI/MCP service. Keep it as a separate sidecar process or remote MCP service; do not add its Python/ChromaDB dependencies to the Node bot runtime.

Proposed flow:

1. Curate approved N3Mak project notes, decisions, incident reports, and runbooks.
2. Exclude credentials, tokens, environment files, payment data, personal data, raw customer messages, and unreviewed security feeds.
3. Import only the curated directory into a dedicated MemPalace project wing.
4. Connect one non-production agent through MCP.
5. Start with search/read operations. Enable memory writes only after access controls and backup/restore are tested.
6. Keep existing PostgreSQL records and bot configuration authoritative; MemPalace is a retrieval layer, not a transactional database.

## Pilot setup (separate host or isolated environment)

Use the upstream isolated installer (do not install into global Python):

    uv tool install mempalace
    mempalace init ~/n3mak-memory
    mempalace mine ~/n3mak-approved-memory
    mempalace audit
    mempalace search "N3Mak gateway incident and verified resolution"

For an MCP client, configure the server using the upstream getting-started guide. Do not expose a local stdio server publicly. For a shared remote service, follow the upstream remote-server guide and require authenticated private networking.

Upstream installation and resource notes:
- Python 3.10+.
- First embedding run downloads a model; upstream lists about 30 MB for English-only MiniLM or about 300 MB for multilingual EmbeddingGemma.
- Native Termux/Android installation is not supported.
- Docker is supported, but persistent storage must be mounted under /data.

## Acceptance tests before production

- [ ] Install and start on a separate test host without changing the existing bot.
- [ ] Verify MCP initialize/list-tools and a successful read-only search.
- [ ] Retrieve 10 known N3Mak decisions/incidents; manually confirm relevance and source fidelity.
- [ ] Confirm Arabic and English retrieval quality using actual approved test notes.
- [ ] Confirm no secret or customer data entered the index.
- [ ] Measure idle and peak RAM/CPU; reject deployment if it destabilizes the bot host.
- [ ] Verify backup, restore, and deletion of a test memory.
- [ ] Verify agent-level access boundaries; no cross-project leakage.
- [ ] Keep the service disabled by default until every required test passes.

## Rollback

Stop the MemPalace process and remove its MCP client entry. The N3Mak bot, Telegram, payment processing, and PostgreSQL must continue working unchanged. Preserve or securely delete the pilot data according to the operator's decision.

## Current limitation

GitHub access can stage this integration specification, but it cannot install Python packages on the N3Mak server, provision a host, or activate an MCP connection. Those runtime actions require access to the actual deployment environment. No production deployment is claimed by this document.
