'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { saveCyberIntelItems } = require('./cyber-intel-store');

test('upserts normalized KEV records using parameterized SQL and returns saved count', async () => {
  const calls = [];
  const query = async (sql, values) => { calls.push({ sql, values }); return { rowCount: 1 }; };
  const items = [{
    id: 'CVE-2026-136716',
    vendor: 'Drupal',
    product: 'Core',
    title: 'Improper check',
    dateAdded: '2026-11-27',
    dueDate: '2026-11-30',
    exploitation: 'confirmed',
    ransomwareUse: 'unknown',
    description: 'Public description',
    sourceUrl: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
  }];

  const result = await saveCyberIntelItems(items, query);

  assert.equal(result.saved, 1);
  assert.match(calls[0].sql, /ON CONFLICT \(cve_id\) DO UPDATE/);
  assert.equal(calls[0].values[0], 'CVE-2026-136716');
  assert.equal(calls[0].values[6], 'confirmed');
  assert.equal(calls[0].values[7], 'unknown');
});

test('rejects invalid CVE records before issuing a database query', async () => {
  let called = false;
  await assert.rejects(
    saveCyberIntelItems([{ id: 'not-a-cve' }], async () => { called = true; }),
    /valid CVE ID/,
  );
  assert.equal(called, false);
});
