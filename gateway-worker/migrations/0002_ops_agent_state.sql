CREATE TABLE IF NOT EXISTS ops_agent_state (
  id TEXT PRIMARY KEY CHECK (id = 'singleton'),
  status TEXT NOT NULL,
  checked_at TEXT NOT NULL,
  last_alert_at TEXT,
  details_json TEXT NOT NULL
);
