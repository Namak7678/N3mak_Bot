CREATE TABLE IF NOT EXISTS payment_ledger (
  payment_id TEXT PRIMARY KEY,
  webhook_id TEXT NOT NULL UNIQUE,
  membership_id TEXT,
  plan_id TEXT NOT NULL,
  currency TEXT NOT NULL,
  decimals INTEGER NOT NULL,
  gross_amount TEXT NOT NULL,
  net_amount TEXT,
  status TEXT NOT NULL CHECK (status = 'succeeded'),
  paid_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_payment_ledger_membership
  ON payment_ledger(membership_id);
CREATE INDEX IF NOT EXISTS idx_payment_ledger_currency_created
  ON payment_ledger(currency, created_at);
