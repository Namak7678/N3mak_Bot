# Radar24 — Market Validation and Data-Use Review

**Research date:** 2026-11-30  
**Purpose:** Add a mandatory commercial-use gate and initial market evidence to the N3mak Radar24 MVP. This addendum supplements `N3MAK_RADAR24_INTELLIGENCE.md`.

## 1. Critical correction: Ransomware.live free API v2 is not approved for business use

The provider's API comparison page states:
- API v2 is free and does not require authentication.
- API v2 is rate-limited to **1 request per minute per endpoint**.
- API v2 is intended for **personal use only** and is **not intended for corporate or business use**.
- API PRO is described by the provider as free, requires an API key, supports 500,000 calls/month and is intended for everyone/business use subject to the provider's Terms & Conditions.

Sources:
- https://www.ransomware.live/api
- https://www.ransomware.live/t&c
- https://www.ransomware.live/apidocs
- https://api-pro.ransomware.live/docs

**Implementation decision:** Do not use the anonymous/free v2 API in a commercial N3mak service unless the provider's current written terms explicitly permit that use. The provider currently describes API PRO as free with a key; before commercial production, obtain the key through the provider's official flow and review the current Terms & Conditions. A free API key is still subject to quota, terms, and possible policy changes. Do not treat "free" as permission to ignore licensing or terms.

The earlier blueprint's P1 recommendation to use v2 `/recentvictims` and `/groups` must therefore be conditional: it is suitable only for non-commercial evaluation consistent with the provider's terms. For commercial pilots, use an explicitly permitted source such as RansomLook's CC BY 4.0 data (with attribution), or Ransomware.live API PRO after terms review.

## 2. RansomLook: distinguish code license from data license

The current RansomLook About page states:
- The software is open source under **AGPL-3.0**.
- Website/API/dataset content is made available under **Creative Commons Attribution 4.0 International (CC BY 4.0)**.
- The provider says content may be shared and adapted, including commercially, with appropriate credit.
- Most read endpoints are public; the bulk export endpoint requires an API key.

Sources:
- https://www.ransomlook.io/about
- https://www.ransomlook.io/doc
- https://github.com/RansomLook/RansomLook

**Implementation decision:**
- Using the hosted public API/data: retain attribution and follow CC BY 4.0 requirements; verify any separate service terms/rate limits.
- Self-hosting or modifying RansomLook software: review AGPL-3.0 obligations, especially when making a modified network service available to users. Do not copy its code into N3mak without a license review.
- Keep source attribution and license metadata with every ingested record and published dataset.

## 3. Ransomwatch license and operational caveat

The repository README identifies Unlicense. It also warns that the feeds are dynamically generated from infrastructure controlled by threat actors and should be treated cautiously. The README asks commercial platforms that leverage the project to consider sponsorship.

Sources:
- https://github.com/joshhighet/ransomwatch
- https://github.com/joshhighet/ransomwatch/blob/main/LICENSE

**Implementation decision:** Treat it as an optional corroborating signal, not the sole source of truth. Preserve attribution and review the current repository license and project guidance before redistribution. Do not automatically ingest or expose raw threat-actor infrastructure URLs.

## 4. Market evidence — directional, not a pricing commitment

Parallel search surfaced the following public research:
- Allot's SMB Security Survey Q2 2026 reports that about one-third of surveyed SMBs had encountered a cyber threat tied to business operations, 25% rank ransomware among top cyber concerns, and 84% indicated willingness to pay their telecom provider for a cybersecurity solution. The report describes low, predictable monthly per-device pricing preferences, with a cited $10–$18/device/month range in its survey context.
  - https://www.allot.com/resources/small_businesses_big_cyber_targets_SMB_Survey_Report_Q2_26.pdf
- Panorays' 2024 CISO third-party cyber risk survey reports 65% of respondents increased third-party cyber risk management budgets for 2024, and 92% were implementing or planning a designated solution.
  - https://resources.panorays.com/hubfs/assets/Report_2024_Third-Party_Cyber_Risk_Survey.pdf
- Black Kite's August 2026 press release describes an analysis of 13,336 ransomware incidents with verifiable revenue in North America and Europe (Jan 2023–Jun 2026), reporting 73% hit mid-market organizations with $10M–$1B annual revenue.
  - https://blackkite.com/press-releases/black-kite-research-reveals-that-ranswares-primary-target-is-the-mid-market-not-enterprises-as-widely-assumed

**Interpretation:** There is directional evidence of SMB cyber concern and enterprise interest in third-party risk. These sources do **not** prove that customers will pay specifically for a public ransomware-listing dashboard, nor that the survey pricing transfers to N3mak. Validate willingness to pay with direct interviews and a paid pilot before setting prices.

## 5. Revised commercial MVP source strategy

1. **Evaluation/dev:** use public sources only within their stated terms. Do not use Ransomware.live anonymous v2 for business operations.
2. **Commercial pilot:** prefer RansomLook's hosted API/data under CC BY 4.0 with required attribution, after checking live service terms and rate limits; alternatively use Ransomware.live API PRO after official key issuance and terms review.
3. **Secondary cross-check:** use Ransomwatch cautiously and preserve its source identity and license note.
4. **Corroboration:** use company statements, national CERT notices and reputable reporting to raise confidence. Never convert an attacker claim into a confirmed incident automatically.
5. **Customer validation:** interview SMB IT providers/MSPs and mid-market security/risk teams. Test whether they value supplier watchlists, bilingual regional reporting, and alerting enough to pay. Do not infer demand from general cybersecurity spending surveys alone.

## 6. Required source registry additions

For every source, record:
- `license_code` and `license_url`
- `commercial_use_allowed` with values `yes`, `no`, or `review_required`
- `attribution_text`
- `terms_url`
- `rate_limit`
- `authentication_required`
- `last_terms_reviewed_at`
- `data_delay_or_refresh_cadence`

Block commercial publication if `commercial_use_allowed != yes`. A human must review any source marked `review_required`.

## 7. Changes to implementation acceptance criteria

- Commercial mode must reject or disable sources whose terms prohibit business use.
- Each published data point must retain source and license attribution.
- The pipeline must enforce per-source rate limits and record response status/headers where available.
- A source's free access status must never be treated as a commercial-use license.
- Market validation must include direct customer feedback and at least one paid pilot before pricing or revenue claims are considered validated.
- Keep this source/legal gate separate from the Telegram bot; no changes to bot token, scheduler identity, or channel are needed.

## 8. Research links

- Allot SMB Security Survey Q2 2026: https://www.allot.com/resources/small_businesses_big_cyber_targets_SMB_Survey_Report_Q2_26.pdf
- Panorays 2024 Third-Party Cyber Risk Survey: https://resources.panorays.com/hubfs/assets/Report_2024_Third-Party_Cyber_Risk_Survey.pdf
- Black Kite mid-market ransomware analysis: https://blackkite.com/press-releases/black-kite-research-reveals-that-ransomwares-primary-target-is-the-mid-market-not-enterprises-as-widely-assumed
- Ransomware.live API comparison and terms: https://www.ransomware.live/api
- RansomLook license and data terms: https://www.ransomlook.io/about
- Ransomwatch repository and license: https://github.com/joshhighet/ransomwatch
