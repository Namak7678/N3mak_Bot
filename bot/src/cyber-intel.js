'use strict';

const CISA_KEV_URL = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';
const CVE_PATTERN = /^CVE-\d{4}-\d{4,}$/i;

function normalizeRansomwareUse(value) {
  const normalized = String(value || '').trim().toLowerCase();
  if (['known', 'yes', 'true'].includes(normalized)) return 'known';
  if (['no', 'false'].includes(normalized)) return 'no';
  return 'unknown';
}

function normalizeKevEntry(entry) {
  if (!entry || typeof entry !== 'object' || !CVE_PATTERN.test(String(entry.cveID || '').trim())) {
    throw new TypeError('Invalid CISA KEV entry: valid CVE ID is required');
  }
  return {
    id: String(entry.cveID).trim().toUpperCase(),
    vendor: String(entry.vendorProject || 'Unknown vendor').trim(),
    product: String(entry.product || 'Unknown product').trim(),
    title: String(entry.vulnerabilityName || 'Known exploited vulnerability').trim(),
    dateAdded: String(entry.dateAdded || '').trim(),
    dueDate: String(entry.dueDate || '').trim(),
    exploitation: 'confirmed',
    ransomwareUse: normalizeRansomwareUse(entry.knownRansomwareCampaignUse),
    description: String(entry.shortDescription || '').trim(),
    source: 'CISA KEV',
    sourceUrl: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
  };
}

function selectRecentKevEntries(entries, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const days = Number.isFinite(Number(options.days)) ? Math.max(0, Number(options.days)) : 7;
  const cutoff = now.getTime() - days * 24 * 60 * 60 * 1000;
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => entry && CVE_PATTERN.test(String(entry.cveID || '').trim()))
    .filter((entry) => {
      const added = Date.parse(entry.dateAdded);
      return Number.isFinite(added) && added <= now.getTime() && added >= cutoff;
    })
    .map(normalizeKevEntry)
    .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded) || a.id.localeCompare(b.id));
}

function buildCyberPulsePost(items) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const lines = items.slice(0, 5).map((item) => [
    `• ${item.id} — ${item.vendor} / ${item.product}`,
    `  Added: ${item.dateAdded} | Remediation due: ${item.dueDate || 'not specified'}`,
    `  Active exploitation confirmed | Ransomware campaign use: ${item.ransomwareUse}`,
  ].join('\n'));
  return [
    '🛡️ N3MAK CYBER PULSE | CISA KEV',
    `Newly tracked exploited vulnerabilities: ${items.length}`,
    '',
    ...lines,
    '',
    'Important: CISA KEV confirms exploitation in the wild. “Unknown” ransomware status does NOT mean ransomware use is confirmed.',
    '',
    'العربية: إدراج الثغرة في سجل CISA يعني وجود دليل على استغلالها فعلياً. حالة استخدام الفدية تُعرض بشكل مستقل؛ وUnknown لا تعني تأكيد استخدامها في هجمات الفدية.',
    '',
    'Source: https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
    'CISA feed: https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
    '',
    'N3mak Radar24 | Public-source intelligence — verify exposure before taking action.',
  ].join('\n');
}

async function fetchRecentKevEntries(options = {}) {
  const fetchImpl = options.fetch || globalThis.fetch;
  if (typeof fetchImpl !== 'function') throw new Error('Fetch API is unavailable');
  const response = await fetchImpl(options.url || CISA_KEV_URL, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(options.timeoutMs || 10000),
  });
  if (!response.ok) throw new Error(`CISA KEV feed HTTP ${response.status}`);
  const payload = await response.json();
  if (!payload || !Array.isArray(payload.vulnerabilities)) {
    throw new Error('CISA KEV feed has an unexpected format');
  }
  return selectRecentKevEntries(payload.vulnerabilities, options);
}

async function fetchCyberPulsePost(options = {}) {
  const items = await fetchRecentKevEntries(options);
  return buildCyberPulsePost(items);
}

module.exports = {
  CISA_KEV_URL,
  normalizeKevEntry,
  selectRecentKevEntries,
  buildCyberPulsePost,
  fetchRecentKevEntries,
  fetchCyberPulsePost,
};
