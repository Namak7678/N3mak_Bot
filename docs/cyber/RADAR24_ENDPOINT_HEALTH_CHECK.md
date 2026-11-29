# Radar24 Endpoint Health Check

**Checked:** 2026-11-30 using a live Parallel fetch of both advertised snapshot URLs.  
**Purpose:** Record the actual read-only response before changing any production consumer.

## Results

### 1. Raw GitHub snapshot

URL: https://raw.githubusercontent.com/Namak7678/n3mak-exposure-index/main/data/latest.json

Observed response:
- Valid JSON.
- `updated`: `2026-11-29T13:46:35.056Z`
- `countries`: 60 entries.
- Top entries included US 295, CA 38, DE 29, GB 24 and IT 17.

Status: **usable snapshot at the time checked**, but not fresh at the 2026-11-30 check. The timestamp indicates a lag of more than one day; enforce a stale-data warning rather than silently presenting it as live.

### 2. Render machine-readable endpoint

URL: https://n3mak-bot-n7dx.onrender.com/api/index

Observed response:
```json
{"updated":"2026-11-29T22:56:30.881Z","countries":[]}
```

Status: **not usable as the current country index** because the `countries` array is empty, despite the endpoint having a later timestamp than the raw GitHub snapshot.

## Decision

- Keep the existing bot scheduler pointed at the raw GitHub `data/latest.json` feed for now; it contains country records and matches the current bot's expected contract.
- Do not switch the scheduler to the Render API until its empty response is fixed and verified.
- Mark the Render endpoint as degraded/invalid for country-index consumers while `countries.length === 0`.
- Add automated health checks for HTTP status, JSON parsing, schema validity, non-empty country records, timestamp freshness and country-code/value validation.
- If the raw feed is stale, show a stale-data warning and avoid publishing a misleading "current" ranking. The bot may fall back to its evergreen security checklist.
- The Render endpoint owner should inspect the data-loading/generation path and return a non-empty snapshot or an explicit unavailable status; do not fabricate counts to fill the array.

## Required regression checks

1. Raw feed returns valid JSON and at least one valid country row.
2. Render endpoint returns valid JSON and non-empty countries before it is considered healthy.
3. Both endpoints agree on schema and, when both are healthy, on the snapshot version/timestamp.
4. Empty arrays, missing timestamps, invalid country codes, non-numeric counts and stale snapshots are rejected or visibly marked.
5. The existing scheduler continues to use the verified raw feed until a deliberate, tested source migration is approved.

**No production code or endpoint was changed by this check.** The bot token, scheduler, channel and dashboard remain untouched.
