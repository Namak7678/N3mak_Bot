const { Pool } = require('pg');
const { saveCyberIntelItems: persistCyberIntelItems } = require('./cyber-intel-store');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

pool.on('error', err => {
  console.error('[db] unexpected pool error:', err.message);
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      telegram_id BIGINT UNIQUE NOT NULL,
      username TEXT,
      first_name TEXT,
      language_code TEXT DEFAULT 'en',
      currency TEXT DEFAULT 'USD',
      balance_usd NUMERIC(18,2) NOT NULL DEFAULT 0,
      referred_by BIGINT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS balance_usd NUMERIC(18,2) NOT NULL DEFAULT 0;`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS deposits (
      id BIGSERIAL PRIMARY KEY,
      telegram_id BIGINT NOT NULL,
      amount_usd NUMERIC(18,2) NOT NULL,
      fee_usd NUMERIC(18,2) NOT NULL DEFAULT 0,
      credited_usd NUMERIC(18,2) NOT NULL,
      stripe_session_id TEXT UNIQUE NOT NULL,
      status TEXT DEFAULT 'completed',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  await pool.query(`ALTER TABLE deposits ADD COLUMN IF NOT EXISTS fee_usd NUMERIC(18,2) NOT NULL DEFAULT 0;`);
  await pool.query(`ALTER TABLE deposits ADD COLUMN IF NOT EXISTS credited_usd NUMERIC(18,2);`);
  await pool.query(`UPDATE deposits SET credited_usd = amount_usd WHERE credited_usd IS NULL;`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS portfolios (
      id BIGSERIAL PRIMARY KEY,
      telegram_id BIGINT REFERENCES users(telegram_id),
      market TEXT NOT NULL,
      amount NUMERIC(18,2) NOT NULL DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cyber_report_leads (
      id BIGSERIAL PRIMARY KEY,
      telegram_id BIGINT NOT NULL,
      username TEXT,
      company_name TEXT NOT NULL,
      public_domain TEXT,
      country TEXT,
      request_type TEXT,
      business_contact TEXT,
      source TEXT NOT NULL DEFAULT 'n3mak-radar',
      status TEXT NOT NULL DEFAULT 'new',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cyber_intel_items (
      cve_id TEXT PRIMARY KEY,
      vendor_project TEXT NOT NULL,
      product TEXT NOT NULL,
      vulnerability_name TEXT NOT NULL,
      date_added DATE NOT NULL,
      due_date DATE,
      exploitation_status TEXT NOT NULL CHECK (exploitation_status IN ('confirmed')),
      ransomware_campaign_use TEXT NOT NULL CHECK (ransomware_campaign_use IN ('known', 'no', 'unknown')),
      short_description TEXT,
      source_url TEXT NOT NULL,
      first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  console.log('[db] tables ready');
}

async function getBalance(telegramId) {
  const r = await pool.query('SELECT balance_usd FROM users WHERE telegram_id = $1', [telegramId]);
  return r.rows[0] ? Number(r.rows[0].balance_usd) : 0;
}

const PLATFORM_FEE_RATE = 0.02;

async function creditDeposit(telegramId, amountUsd, stripeSessionId) {
  const fee = Math.round(amountUsd * PLATFORM_FEE_RATE * 100) / 100;
  const credited = Math.round((amountUsd - fee) * 100) / 100;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const inserted = await client.query(
      `INSERT INTO deposits (telegram_id, amount_usd, fee_usd, credited_usd, stripe_session_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (stripe_session_id) DO NOTHING
       RETURNING id`,
      [telegramId, amountUsd, fee, credited, stripeSessionId],
    );
    if (inserted.rowCount > 0) {
      const userUpdate = await client.query(
        'UPDATE users SET balance_usd = balance_usd + $1 WHERE telegram_id = $2 RETURNING telegram_id',
        [credited, telegramId],
      );
      if (userUpdate.rowCount !== 1) {
        throw new Error('Cannot credit a deposit for an unknown Telegram user');
      }
    }
    await client.query('COMMIT');
    return { fee, credited, applied: inserted.rowCount > 0 };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function getPlatformRevenue() {
  const r = await pool.query(`
    SELECT
      COALESCE(SUM(fee_usd), 0)::numeric AS total_fees,
      COALESCE(SUM(amount_usd), 0)::numeric AS total_deposited,
      COUNT(*)::int AS deposit_count
    FROM deposits
    WHERE stripe_session_id NOT LIKE 'referral:%'
  `);
  return r.rows[0];
}

async function upsertUser(telegramUser, referredBy) {
  const { id, username, first_name, language_code } = telegramUser;
  const result = await pool.query(
    `INSERT INTO users (telegram_id, username, first_name, language_code, referred_by)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (telegram_id) DO UPDATE
       SET username = EXCLUDED.username, first_name = EXCLUDED.first_name
     RETURNING (xmax = 0) AS is_new`,
    [id, username || null, first_name || null, language_code || 'en', referredBy || null],
  );
  return result.rows[0].is_new;
}

const REFERRAL_BONUS_USD = 1;

async function creditReferralBonus(referrerTelegramId, newUserTelegramId) {
  await creditDeposit(referrerTelegramId, REFERRAL_BONUS_USD, `referral:${newUserTelegramId}`);
}

async function saveCyberIntelItems(items) {\n  return persistCyberIntelItems(items, pool.query.bind(pool));\n}\n\nasync function saveCyberReportLead(telegramUser, fields) {
  const r = await pool.query(
    `INSERT INTO cyber_report_leads
      (telegram_id, username, company_name, public_domain, country, request_type, business_contact)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, created_at`,
    [telegramUser.id, telegramUser.username || null, fields.company || 'Not provided',
      fields.domain || null, fields.country || null, fields.report || null, fields.contact || null]
  );
  return r.rows[0];
}

module.exports = { pool, initDb, upsertUser, getBalance, creditDeposit, creditReferralBonus, getPlatformRevenue, saveCyberReportLead, saveCyberIntelItems };
