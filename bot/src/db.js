const { Pool } = require('pg');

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
    CREATE TABLE IF NOT EXISTS realtor_leads (
      id BIGSERIAL PRIMARY KEY,
      telegram_id BIGINT NOT NULL,
      username TEXT,
      intent TEXT,
      budget TEXT,
      area TEXT,
      timeline TEXT,
      external_key TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS management_tasks (
      id BIGSERIAL PRIMARY KEY,
      role TEXT NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      owner TEXT,
      source TEXT,
      external_key TEXT UNIQUE,
      created_by BIGINT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS agent_runs (
      id BIGSERIAL PRIMARY KEY,
      agent_role TEXT NOT NULL,
      status TEXT NOT NULL,
      summary TEXT,
      metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
      started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      finished_at TIMESTAMPTZ
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS financial_reconciliations (
      id BIGSERIAL PRIMARY KEY,
      status TEXT NOT NULL,
      negative_balances INTEGER NOT NULL DEFAULT 0,
      fee_mismatches INTEGER NOT NULL DEFAULT 0,
      incomplete_deposits INTEGER NOT NULL DEFAULT 0,
      duplicate_sessions INTEGER NOT NULL DEFAULT 0,
      summary JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

async function saveCyberReportLead(telegramUser, fields) {
  const r = await pool.query(
    `INSERT INTO cyber_report_leads
      (telegram_id, username, company_name, public_domain, country, request_type, business_contact)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, created_at`,
    [telegramUser.id, telegramUser.username || null, fields.company || 'Not provided',
      fields.domain || null, fields.country || null, fields.report || null, fields.contact || null]
  );
  return r.rows[0];
}

async function saveRealtorLead(telegramUser, fields, externalKey) {
  const r = await pool.query(
    `INSERT INTO realtor_leads
      (telegram_id, username, intent, budget, area, timeline, external_key)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (external_key) DO UPDATE
      SET username = EXCLUDED.username,
          intent = EXCLUDED.intent,
          budget = EXCLUDED.budget,
          area = EXCLUDED.area,
          timeline = EXCLUDED.timeline,
          updated_at = NOW()
     RETURNING id, created_at`,
    [telegramUser.id, telegramUser.username || null, fields.intent || null,
      fields.budget || null, fields.area || null, fields.timeline || null, externalKey],
  );
  return r.rows[0];
}

async function createManagementTask({ role, title, owner, source, externalKey, createdBy }) {
  const r = await pool.query(
    `INSERT INTO management_tasks (role, title, owner, source, external_key, created_by)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (external_key) DO UPDATE SET updated_at = NOW()
     RETURNING id, status, created_at`,
    [role, title, owner || null, source || null, externalKey, createdBy || null],
  );
  return r.rows[0];
}

async function listManagementTasks(limit = 20) {
  const r = await pool.query(
    `SELECT id, role, title, status, owner, source, created_at, updated_at
     FROM management_tasks
     WHERE status <> 'done'
     ORDER BY CASE status WHEN 'blocked' THEN 0 WHEN 'open' THEN 1 ELSE 2 END,
              created_at DESC
     LIMIT $1`,
    [limit],
  );
  return r.rows;
}

async function updateManagementTask(id, status, owner) {
  const r = await pool.query(
    `UPDATE management_tasks
     SET status = $2, owner = COALESCE($3, owner), updated_at = NOW()
     WHERE id = $1
     RETURNING id, role, title, status, owner`,
    [id, status, owner || null],
  );
  return r.rows[0] || null;
}

async function getAgentMetrics() {
  const [tasks, realtor, cyber, users] = await Promise.all([
    pool.query(`SELECT status, COUNT(*)::int AS count FROM management_tasks GROUP BY status`),
    pool.query(`SELECT status, COUNT(*)::int AS count FROM realtor_leads GROUP BY status`),
    pool.query(`SELECT status, COUNT(*)::int AS count FROM cyber_report_leads GROUP BY status`),
    pool.query(`SELECT COUNT(*)::int AS count FROM users`),
  ]);
  return {
    tasks: Object.fromEntries(tasks.rows.map((row) => [row.status, row.count])),
    realtorLeads: Object.fromEntries(realtor.rows.map((row) => [row.status, row.count])),
    cyberLeads: Object.fromEntries(cyber.rows.map((row) => [row.status, row.count])),
    users: users.rows[0].count,
  };
}

async function recordAgentRun(role, status, summary, metrics) {
  await pool.query(
    `INSERT INTO agent_runs (agent_role, status, summary, metrics, finished_at)
     VALUES ($1,$2,$3,$4,NOW())`,
    [role, status, summary, JSON.stringify(metrics || {})],
  );
}

async function reconcileFinanceReadOnly() {
  const [negativeBalances, feeMismatches, incompleteDeposits, duplicateSessions] =
    await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS count FROM users WHERE balance_usd < 0`),
      pool.query(`
        SELECT COUNT(*)::int AS count
        FROM deposits
        WHERE ABS(amount_usd - fee_usd - credited_usd) > 0.01
      `),
      pool.query(`
        SELECT COUNT(*)::int AS count
        FROM deposits
        WHERE status IS NULL OR status <> 'completed' OR credited_usd IS NULL
      `),
      pool.query(`
        SELECT COUNT(*)::int AS count
        FROM (
          SELECT stripe_session_id
          FROM deposits
          GROUP BY stripe_session_id
          HAVING COUNT(*) > 1
        ) duplicates
      `),
    ]);

  const snapshot = {
    negativeBalances: negativeBalances.rows[0].count,
    feeMismatches: feeMismatches.rows[0].count,
    incompleteDeposits: incompleteDeposits.rows[0].count,
    duplicateSessions: duplicateSessions.rows[0].count,
  };
  const status = Object.values(snapshot).some((count) => count > 0) ? 'attention' : 'healthy';

  await pool.query(
    `INSERT INTO financial_reconciliations
      (status, negative_balances, fee_mismatches, incomplete_deposits, duplicate_sessions, summary)
     VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
    [status, snapshot.negativeBalances, snapshot.feeMismatches,
      snapshot.incompleteDeposits, snapshot.duplicateSessions, JSON.stringify(snapshot)],
  );

  return { status, ...snapshot };
}

module.exports = {
  pool, initDb, upsertUser, getBalance, creditDeposit, creditReferralBonus,
  getPlatformRevenue, saveCyberReportLead, saveRealtorLead,
  createManagementTask, listManagementTasks, updateManagementTask,
  getAgentMetrics, recordAgentRun, reconcileFinanceReadOnly,
};
