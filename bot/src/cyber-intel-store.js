'use strict';

const CVE_PATTERN = /^CVE-\\d{4}-\\d{4,}$/i;
const UPSERT_SQL = `
  INSERT INTO cyber_intel_items (
    cve_id, vendor_project, product, vulnerability_name, date_added, due_date,
    exploitation_status, ransomware_campaign_use, short_description, source_url,
    first_seen_at, last_seen_at
  ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
  ON CONFLICT (cve_id) DO UPDATE SET
    vendor_project = EXCLUDED.vendor_project,
    product = EXCLUDED.product,
    vulnerability_name = EXCLUDED.vulnerability_name,
    date_added = EXCLUDED.date_added,
    due_date = EXCLUDED.due_date,
    exploitation_status = EXCLUDED.exploitation_status,
    ransomware_campaign_use = EXCLUDED.ransomware_campaign_use,
    short_description = EXCLUDED.short_description,
    source_url = EXCLUDED.source_url,
    last_seen_at = NOW()
`;

async function saveCyberIntelItems(items, query) {
  if (!Array.isArray(items)) throw new TypeError('Cyber intelligence items must be an array');
  if (typeof query !== 'function') throw new TypeError('A database query function is required');
  let saved = 0;
  for (const item of items) {
    if (!item || !CVE_PATTERN.test(String(item.id || '')) ||
        item.exploitation !== 'confirmed' ||
        !['known', 'no', 'unknown'].includes(item.ransomwareUse)) {
      throw new TypeError('Invalid cyber intelligence record: valid CVE ID and status fields are required');
    }
    await query(UPSERT_SQL, [
      item.id, item.vendor || 'Unknown vendor', item.product || 'Unknown product',
      item.title || 'Known exploited vulnerability', item.dateAdded || null,
      item.dueDate || null, item.exploitation, item.ransomwareUse,
      item.description || '', item.sourceUrl || 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
    ]);
    saved += 1;
  }
  return { saved };
}

module.exports = { saveCyberIntelItems, UPSERT_SQL };
