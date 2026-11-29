CREATE TABLE IF NOT EXISTS wallet_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  address TEXT NOT NULL,
  chain_id INTEGER NOT NULL,
  block_number INTEGER NOT NULL,
  native_symbol TEXT NOT NULL,
  balance TEXT NOT NULL,
  balance_wei TEXT NOT NULL,
  source TEXT NOT NULL,
  checked_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wallet_snapshots_address_chain_time
  ON wallet_snapshots(address, chain_id, checked_at DESC);
