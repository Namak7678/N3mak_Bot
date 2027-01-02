# DNSHE integration for N3mak

Status: source integrated into the existing `Namak7678/N3mak_Bot` repository; live account registration and production DNS activation are pending DNSHE account credentials and an owner-approved domain selection.

## What this adds

- A dependency-free Node.js 18+ public WHOIS probe at `scripts/dnshe-whois.mjs`.
- No new bot, token, paid service, package dependency, or Cloudflare dependency.
- Suitable suffixes from DNSHE's published catalogue: `.bot.cd` for assistants/webhooks, `.us.ci` for CI/CD/API test endpoints, `.de5.net` for technical demos, and `.cc.cd` for project/brand showcases.

## Run a live public check

```sh
node scripts/dnshe-whois.mjs n3mak.bot.cd
node scripts/dnshe-whois.mjs n3mak.de5.net
node scripts/dnshe-whois.mjs n3mak.us.ci
node scripts/dnshe-whois.mjs n3mak.cc.cd
```

The WHOIS endpoint is public by default and DNSHE documents a limit of 2 requests/minute/IP. Run checks sequentially and do not loop aggressively. WHOIS availability is a point-in-time observation, not a reservation.

## Registration and DNS management

1. Sign in to the DNSHE console and check the desired prefix/suffix in Manage domains.
2. Create API credentials under Manage domains → API Management.
3. Store `DNSHE_API_KEY` and `DNSHE_API_SECRET` only as deployment secrets (never in Git, client code, logs, or chat).
4. Use DNSHE's documented API to list domains, inspect quota, register an approved subdomain, and manage DNS records.
5. Verify the target hosting provider's DNS instructions before adding records. Do not change existing N3mak production DNS or nameservers as part of this integration.
6. Monitor expiry and renew within the documented 180-day renewal window.

API base: `https://api005.dnshe.com/index.php?m=domain_hub`
Auth headers: `X-API-Key`, `X-API-Secret`.
Domain list: `endpoint=subdomains&action=list`.
Quota: `endpoint=quota`.
WHOIS: `endpoint=whois&domain=<full-domain>`.

## N3mak deployment policy

- Keep existing `n3mak.nastu.net` and active production endpoints unchanged.
- Use DNSHE names first for sandbox, monitoring, CI/CD, demo, and non-critical webhook endpoints.
- Do not use a free subdomain as the only identity for a paid production product until uptime, renewal, support, DNS control, and ownership risks are assessed.
- Never place API credentials in public GitHub files.
- No domain is registered by this integration automatically. Registration consumes account quota and must be selected in the DNSHE console.

## Upstream

- Repository: https://github.com/dnshe/DNSHE-FreeDomains
- API reference: https://github.com/dnshe/DNSHE-FreeDomains/blob/main/docs/api.md
- Console: https://dnshe.com/
