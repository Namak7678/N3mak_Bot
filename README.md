# N3mak_Bot

Telegram + Whop monetization for N3mak AI Gateway.

## Shared Research Infrastructure

- Cross-project Parallel research hub, project inventory, secure endpoints and activation checklist: [docs/PLATFORM/PARALLEL_CROSS_PROJECT_INTEGRATION.md](docs/PLATFORM/PARALLEL_CROSS_PROJECT_INTEGRATION.md)
- DNSHE free-domain integration: [docs/PLATFORM/DNSHE_N3MAK_INTEGRATION.md](docs/PLATFORM/DNSHE_N3MAK_INTEGRATION.md). Includes a dependency-free public WHOIS probe at `scripts/dnshe-whois.mjs`.

## Optional OpenTelemetry tracing

Set `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` to a trusted OTLP/HTTP collector to enable traces; it is disabled when empty. Telegram spans include update type only, and the bot forwards W3C trace context on its internal API calls without adding message content or user identifiers.

## Open-source management agent roles

Set `ADMIN_TELEGRAM_IDS` to a comma-separated allowlist before using the `/ops_status`, `/ops_task`, `/ops_done`, `/ops_block`, `/sales_status`, `/risk_status`, `/profit_status`, and `/profit_reconcile` commands.

- Operations Agent: creates, blocks, and completes internal tasks.
- Sales Agent: summarizes realtor/cyber leads and follow-up tasks.
- Risk Agent: checks PostgreSQL, API, and bot endpoints without displaying credentials.
- Finance Agent: reports deposit totals and platform fees from PostgreSQL in read-only mode.
- Finance Agent also reconciles negative balances, fee mismatches, incomplete deposits, and duplicate payment sessions every six hours. It creates a human-review task for anomalies and never transfers, refunds, or modifies money automatically.

These roles run inside the existing open-source bot and remain fail-safe: they do not publish, spend, refund, or change paid-provider state without a separate human-approved workflow.

## N3mak Radar24 — Cyber Exposure Intelligence

Radar24 is the existing public-source ransomware exposure intelligence stream integrated with the current bot and channel. The bot consumes the existing exposure-index snapshot and publishes bilingual channel briefs.

- Telegram channel: https://t.me/n3makradar24
- Dashboard: https://namak7678.github.io/n3mak-radar/
- Snapshot feed: https://raw.githubusercontent.com/Namak7678/n3mak-exposure-index/main/data/latest.json
- Integration blueprint, data sources, competitors, safety rules, schema and implementation sequence: [docs/cyber/N3MAK_RADAR24_INTELLIGENCE.md](docs/cyber/N3MAK_RADAR24_INTELLIGENCE.md)
- Commercial-use licensing gate and market validation: [docs/cyber/RADAR24_MARKET_AND_SOURCE_LICENSE_REVIEW.md](docs/cyber/RADAR24_MARKET_AND_SOURCE_LICENSE_REVIEW.md)
- Existing index audit, snapshot freshness and feed discrepancy: [docs/cyber/RADAR24_EXISTING_INDEX_AUDIT.md](docs/cyber/RADAR24_EXISTING_INDEX_AUDIT.md)
- Live endpoint health check and source-selection decision: [docs/cyber/RADAR24_ENDPOINT_HEALTH_CHECK.md](docs/cyber/RADAR24_ENDPOINT_HEALTH_CHECK.md)
- Render runtime diagnosis, zero-signal root cause and safe fallback PR: [docs/cyber/RADAR24_RENDER_LIVE_SERVICE_DIAGNOSIS.md](docs/cyber/RADAR24_RENDER_LIVE_SERVICE_DIAGNOSIS.md)

**Data caveat:** a ransomware leak-site listing is an unverified exposure claim unless independently corroborated. Do not present it as proof of a confirmed intrusion.

## Buy (live)
- Starter $9: https://whop.com/checkout/plan_IkWmnOwW1ShYY
- Pro $49: https://whop.com/checkout/plan_SrqGnbkktuOUc
- Product: https://whop.com/n3mak-ai-gateway
- Bot: https://t.me/N3mak_bot
