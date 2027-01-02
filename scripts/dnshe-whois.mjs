#!/usr/bin/env node
'use strict';

// N3mak DNSHE public WHOIS / availability probe.
// Node.js >=18.19. No dependencies and no credentials required.
// Usage: node scripts/dnshe-whois.mjs n3mak.bot.cd

const domain = String(process.argv[2] || '').trim().toLowerCase();
if (!domain || !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) {
  console.error('Usage: node scripts/dnshe-whois.mjs <fully-qualified-domain>');
  process.exit(2);
}

const endpoint = new URL('https://api005.dnshe.com/index.php');
endpoint.searchParams.set('m', 'domain_hub');
endpoint.searchParams.set('endpoint', 'whois');
endpoint.searchParams.set('domain', domain);

async function main() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: { accept: 'application/json' },
      signal: controller.signal,
    });
    const raw = await response.text();
    let data;
    try { data = JSON.parse(raw); } catch {
      throw new Error(`DNSHE returned non-JSON content (HTTP ${response.status})`);
    }
    if (!response.ok) throw new Error(`DNSHE HTTP ${response.status}: ${data.message || 'request failed'}`);
    const registered = data.registered === true || Boolean(data.status && data.status !== 'unregistered');
    const result = {
      provider: 'DNSHE',
      domain,
      registered,
      status: data.status || (registered ? 'registered' : 'unregistered'),
      expires_at: data.expires_at || null,
      nameservers: data.nameservers || data.name_servers || [],
      checked_at: new Date().toISOString(),
      note: 'WHOIS result only; availability can change before registration.',
    };
    console.log(JSON.stringify(result, null, 2));
    if (data.rate_limit) console.error(`WHOIS quota remaining: ${data.rate_limit.remaining ?? 'unknown'}`);
  } finally {
    clearTimeout(timeout);
  }
}

main().catch((error) => {
  console.error(`DNSHE check failed: ${error.name === 'AbortError' ? 'request timed out' : error.message}`);
  process.exitCode = 1;
});
