# N3mak Exposure Index — Existing Integration Audit

**Audit date:** 2026-11-30  
**Repository inspected:** https://github.com/Namak7678/n3mak-exposure-index  
**Purpose:** Record the current live integration before any adapter or deployment changes.

## 1. Repository status

GitHub confirms:
- Repository: `Namak7678/n3mak-exposure-index`
- Default branch: `main`
- Visibility: public
- Existing README describes a country-level daily dataset of organizations published on ransomware leak sites.
- README says the dataset is rebuilt every six hours by an autonomous agent.
- README says "Free to use with attribution" and names attribution as "N3mak Exposure Index".
- README lists:
  - Board: https://namak7678.github.io/n3mak-radar/
  - Methodology/press page: https://namak7678.github.io/n3mak-radar/press.html
  - Machine-readable endpoint: https://n3mak-bot-n7dx.onrender.com/api/index

## 2. Current raw snapshot checked

File: https://github.com/Namak7678/n3mak-exposure-index/blob/main/data/latest.json

At inspection, the file contained:
- `updated`: `2026-11-29T13:46:35.056Z`
- `countries`: 60 country entries
- Leading country: US, 295 listings
- Next entries: CA 38, DE 29, GB 24, IT 17
- NL: 3 listings
- AE: 5 listings
- EG: 2 listings

These are the contents of the retrieved snapshot, not a live real-time count. The timestamp was the previous day at retrieval; the dashboard must expose freshness and warn when the source becomes stale. Keep the public label as listings/claims, not confirmed attacks.

## 3. Integration discrepancy to resolve before coding

The existing bot scheduler in `Namak7678/N3mak_Bot/bot/src/scheduler.js` reads:
`https://raw.githubusercontent.com/Namak7678/n3mak-exposure-index/main/data/latest.json`

The index repository README separately advertises:
`https://n3mak-bot-n7dx.onrender.com/api/index`

Both may serve the same data, but equivalence has not been verified. Do not change the bot consumer yet. Next implementation step should make read-only requests to both endpoints, compare schema and timestamps, check status/latency, and determine which is canonical. Preserve the current raw GitHub feed as fallback until verified.

## 4. Licensing gate — no root LICENSE file found

A GitHub contents lookup for a root `LICENSE` file returned 404. The README's "Free to use with attribution" statement is useful project guidance, but it is not a complete formal license grant by itself.

**Decision:** Do not assume that the full dataset, source code, collection process, or all upstream records are cleared for commercial redistribution. Before monetizing derived datasets:
1. Inspect the repository's full file tree for license/terms/methodology notices.
2. Identify upstream source licenses and terms.
3. Ask the repository owner/maintainer for explicit written permission if any material ambiguity remains.
4. Keep attribution and source lineage on every record.
5. Restrict public display to the minimum metadata needed; do not mirror stolen content.

The N3mak-owned index may be reused internally as the current product baseline, but third-party upstream rights remain separate.

## 5. Existing snapshot contract

The retrieved `data/latest.json` contains:
- top-level `updated` ISO timestamp;
- `countries` array;
- each country item has `country`, `victims`, `index`, and `level`.

The existing bot scheduler only requires `updated` and `countries[]`, validating two-letter country codes and numeric `victims`. Preserve these fields and meanings. Future additions must be optional and backward-compatible.

## 6. Next execution block

1. Inspect all files in `n3mak-exposure-index`, especially workflows, generator scripts, source configuration, and methodology/terms.
2. Verify raw GitHub snapshot vs Render API with read-only requests.
3. Trace the upstream provider used by the current autonomous agent. Confirm commercial-use permission before enabling commercial distribution.
4. Add freshness monitoring and a clear stale-data state.
5. Only then implement an adapter or change data-source selection.
6. Keep the current Telegram bot, token, channel, dashboard URL, and schedule intact.

**Not yet performed:** no runtime HTTP request to the two data endpoints, no source-generator changes, no deployment, and no commercial licensing approval.
