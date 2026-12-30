# N3mak Ops Agent

The existing `n3mak-gateway` Worker hosts a scheduled Cloudflare Workflow named
`n3mak-ops-agent`. Its configured schedule is every 5 minutes and checks the
existing gateway health endpoint plus the existing D1 binding. It records the
latest result in the same `n3mak-gateway` D1 database.

## Safety and scope

- Monitoring only in this first phase; it does not restart services, modify code,
  deploy, spend money, trade, or change customer/payment data.
- Sends a Telegram alert to the configured owner only when the monitor first
  detects an unhealthy state, then at most once every six hours while unhealthy.
- Uses the existing `TELEGRAM_BOT_TOKEN`, `OWNER_TELEGRAM_ID`,
  `PUBLIC_BASE_URL`, Worker, and D1 resources. No new bot, token, or service.
- Workflow schedule: every 5 minutes (UTC), matching `gateway-worker/wrangler.toml`.
- The deployment workflow applies the new D1 migration before deploying the
  existing Worker. Production deployment remains gated by merging to `main`.

## Inspect status

The latest status is available through the existing admin authentication gate:

`GET https://n3mak-gateway.n3mak.workers.dev/admin/ops/status`

Send `Authorization: Bearer $ADMIN_TOKEN`. It is also stored in `ops_agent_state` in the existing D1 database:

```sql
SELECT status, checked_at, last_alert_at, details_json
FROM ops_agent_state
WHERE id = 'singleton';
```

## Verification

Run the focused tests and full gateway checks:

```bash
node --test src/ops-agent-core.test.mjs
node --test src/*.test.mjs
node --check src/worker.js
npx --yes wrangler@4 deploy --dry-run --outdir /tmp/n3mak-worker-dist
```

This first phase is a durable scheduled monitor, not yet an autonomous remediation
agent. Remediation actions and AI task execution must be added behind explicit
allow-lists and approval gates in a later phase.
