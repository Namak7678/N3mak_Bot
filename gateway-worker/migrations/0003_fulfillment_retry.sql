ALTER TABLE fulfillments ADD COLUMN status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE fulfillments ADD COLUMN updated_at TEXT;
ALTER TABLE fulfillments ADD COLUMN error TEXT;

UPDATE fulfillments
SET status = 'completed', updated_at = COALESCE(updated_at, created_at)
WHERE key_id IS NOT NULL;

UPDATE fulfillments
SET updated_at = created_at
WHERE updated_at IS NULL;
