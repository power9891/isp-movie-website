-- Customer-submitted movie requests for CINESTRX.
CREATE TABLE IF NOT EXISTS movie_requests (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  mobile_number TEXT NOT NULL,
  user_id TEXT NOT NULL,
  movie_title TEXT NOT NULL,
  release_year INTEGER,
  director TEXT,
  cast_names TEXT,
  language TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  email_status TEXT NOT NULL DEFAULT 'pending',
  email_error TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_movie_requests_created ON movie_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movie_requests_status ON movie_requests(status, created_at DESC);
CREATE TABLE IF NOT EXISTS movie_request_rate_limits (
  ip_hash TEXT PRIMARY KEY,
  last_request_at INTEGER NOT NULL
);
