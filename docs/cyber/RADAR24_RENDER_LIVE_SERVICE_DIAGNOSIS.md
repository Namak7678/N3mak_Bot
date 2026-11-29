# Radar24 Render Live-Service Diagnosis

**Checked:** 2026-11-30  
**Affected public service:** `https://n3mak-bot-n7dx.onrender.com`  
**Code repository identified:** [Namak7678/n3mak-bot-live](https://github.com/Namak7678/n3mak-bot-live)

## Confirmed runtime observations

| Endpoint | Observed result | Meaning |
|---|---|---|
| `/health` | `n3mak bot ok` | HTTP process is alive; this route does not check the database or ingestion. |
| `/api/radar?limit=5` | `count: 0`, `signals: []` | No signal rows are available through the service. |
| `/api/index` | `countries: []` | Country index is empty because it is derived from the same database signal table. |
| `/status` | `durable: true`, `signals: 0`, `watch: 0` | Database initialization completed, but the signals table has no usable rows. |

The status response also includes internal operational details and channel identifiers. Do not copy or republish the full response; keep that endpoint restricted in a future security-hardening change.

## Root cause narrowed down

The Render API implementation is in `n3mak-bot-live`, not in `n3mak-exposure-index`.

- `bot.js` serves `/api/index` by calling `store.exposureIndex()`.
- `store.js` calculates the index only from rows in the Postgres `signals` table where `detail` contains a two-letter `country: XX` field.
- The same service currently reports zero signal rows. Therefore, the empty country index is a downstream symptom of an empty ingestion store.
- The process health route reports only that the HTTP server is alive. It does not prove that the collector or database writes are working.
- The collector's current logging does not expose a structured source-status report, so the exact reason for zero inserts (source fetch, response parsing, database insert, or a stale deployment) remains unconfirmed.

## Feed shape check

A live, unauthenticated fetch of the two public feed URLs returned JSON arrays during this check:

- `https://api.ransomware.live/v2/recentvictims`: records include fields such as `victim`, `country`, `group`, and `attackdate`.
- `https://api.ransomware.live/recentvictims`: records include fields such as `post_title`, `country`, `group_name`, and `discovered` / `published`.

The existing collector has parsing branches for these field names. This does not prove that the Render process can fetch the feeds or successfully write records to its database.

**Commercial-use warning:** the prior source-license review records that the anonymous Ransomware.live v2 API is described by its provider as personal-use only. Do not expand or rely on that anonymous endpoint for a commercial N3mak runtime. Use a provider/API whose current terms explicitly permit the intended commercial use.

## Safe code change prepared

Pull request: [n3mak-bot-live #1 — Restore Radar24 index API when database signals are empty](https://github.com/Namak7678/n3mak-bot-live/pull/1)

The PR:
- keeps database-derived rows as the primary source;
- falls back read-only to the existing public `n3mak-exposure-index/data/latest.json` snapshot when the database index is empty;
- validates country codes and numeric victim counts;
- returns the snapshot's actual `updated` timestamp and marks data older than 48 hours as stale;
- applies the same fallback to SVG badges;
- adds five Node built-in tests.

Local verification: `node --test exposure-index.test.js` passed 5/5 tests.

## Deployment status and next actions

The PR is open and has not been merged or deployed. No production service, database, Telegram bot token, or channel was changed by this diagnosis.

After review/merge, verify `/api/index` reports `source: github-snapshot-fallback` and a non-empty country list, then investigate the collector separately with structured counters for source HTTP status, parsed record count, valid country count, insert success count, and insert errors. Do not report the index as live if the snapshot is stale.
