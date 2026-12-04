CREATE TABLE IF NOT EXISTS wix_webhook_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  entity_id TEXT,
  payment_status TEXT,
  received_at TEXT NOT NULL
);
