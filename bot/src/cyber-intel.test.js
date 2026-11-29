'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeKevEntry,
  selectRecentKevEntries,
  buildCyberPulsePost,
} = require('./cyber-intel');

test('normalizes CISA KEV entries without conflating active exploitation and ransomware use', () => {
  const item = normalizeKevEntry({
    cveID: 'CVE-2026-136716',
    vendorProject: 'Drupal',
    product: 'Core',
    vulnerabilityName: 'Improper check',
    dateAdded: '2026-11-27',
    dueDate: '2026-11-30',
    knownRansomwareCampaignUse: 'Unknown',
    shortDescription: 'Unauthenticated takeover in incomplete installation states.',
  });

  assert.equal(item.id, 'CVE-2026-136716');
  assert.equal(item.exploitation, 'confirmed');
  assert.equal(item.ransomwareUse, 'unknown');
  assert.equal(item.source, 'CISA KEV');
});

test('rejects malformed entries and keeps only entries inside the requested date window', () => {
  const entries = [
    { cveID: 'CVE-2026-100001', dateAdded: '2026-11-27', knownRansomwareCampaignUse: 'Unknown' },
    { cveID: 'CVE-2026-100002', dateAdded: '2026-11-01', knownRansomwareCampaignUse: 'Known' },
    { cveID: 'not-a-cve', dateAdded: '2026-11-27' },
  ];
  const result = selectRecentKevEntries(entries, { now: new Date('2026-11-29T12:00:00Z'), days: 7 });
  assert.deepEqual(result.map((item) => item.id), ['CVE-2026-100001']);
});

test('builds a bilingual post that explicitly labels ransomware status as unknown', () => {
  const post = buildCyberPulsePost([{
    id: 'CVE-2026-136716',
    vendor: 'Drupal',
    product: 'Core',
    dateAdded: '2026-11-27',
    dueDate: '2026-11-30',
    ransomwareUse: 'unknown',
    description: 'Unauthenticated takeover in incomplete installation states.',
  }]);

  assert.match(post, /CVE-2026-136716/);
  assert.match(post, /Active exploitation confirmed/);
  assert.match(post, /Ransomware campaign use: unknown/);
  assert.match(post, /Unknown لا تعني تأكيد استخدامها في هجمات الفدية/);
  assert.match(post, /cisa.gov/);
});

test('fetches the public CISA feed through an injectable boundary and applies the date filter', async () => {
  const { fetchRecentKevEntries, CISA_KEV_URL } = require('./cyber-intel');
  let requestedUrl = '';
  const items = await fetchRecentKevEntries({
    now: new Date('2026-11-29T12:00:00Z'),
    days: 7,
    fetch: async (url) => {
      requestedUrl = url;
      return {
        ok: true,
        json: async () => ({
          vulnerabilities: [
            { cveID: 'CVE-2026-100001', vendorProject: 'Vendor', product: 'Product', dateAdded: '2026-11-27', dueDate: '2026-11-30', knownRansomwareCampaignUse: 'Known' },
            { cveID: 'CVE-2026-100002', dateAdded: '2026-10-01', knownRansomwareCampaignUse: 'Unknown' },
          ],
        }),
      };
    },
  });
  assert.equal(requestedUrl, CISA_KEV_URL);
  assert.deepEqual(items.map((item) => item.id), ['CVE-2026-100001']);
  assert.equal(items[0].ransomwareUse, 'known');
});

test('rejects unsuccessful CISA feed responses instead of silently publishing empty intelligence', async () => {
  const { fetchRecentKevEntries } = require('./cyber-intel');
  await assert.rejects(
    fetchRecentKevEntries({ fetch: async () => ({ ok: false, status: 503 }) }),
    /CISA KEV feed HTTP 503/,
  );
});
