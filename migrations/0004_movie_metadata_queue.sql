-- Background enrichment queue for complete cast, crew, trailer and external IDs.
CREATE TABLE IF NOT EXISTS movie_metadata_queue (
  tmdb_id TEXT PRIMARY KEY,
  priority INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'queued',
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_error TEXT
);
CREATE INDEX IF NOT EXISTS idx_movie_metadata_queue_status
ON movie_metadata_queue(status,priority,created_at);
