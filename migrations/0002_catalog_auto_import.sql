-- CINESTRX catalogue import foundation (forward-only migration)
ALTER TABLE movies ADD COLUMN fingerprint TEXT;
ALTER TABLE movies ADD COLUMN trailer_url TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_movies_fingerprint ON movies(fingerprint) WHERE fingerprint IS NOT NULL;

ALTER TABLE server_sources ADD COLUMN source_type TEXT NOT NULL DEFAULT 'html_index';
ALTER TABLE server_sources ADD COLUMN scan_enabled INTEGER NOT NULL DEFAULT 1;
ALTER TABLE server_sources ADD COLUMN last_scan_at TEXT;
ALTER TABLE server_sources ADD COLUMN last_status TEXT;
ALTER TABLE server_sources ADD COLUMN last_error TEXT;

CREATE TABLE IF NOT EXISTS movie_source_links (
  id TEXT PRIMARY KEY,
  movie_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  source_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  play_url TEXT NOT NULL,
  download_url TEXT,
  file_size_bytes INTEGER,
  discovered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(source_id, source_path),
  FOREIGN KEY(movie_id) REFERENCES movies(id) ON DELETE CASCADE,
  FOREIGN KEY(source_id) REFERENCES server_sources(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_movie_source_links_movie ON movie_source_links(movie_id);

CREATE TABLE IF NOT EXISTS source_scan_runs (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  status TEXT NOT NULL,
  pages_scanned INTEGER NOT NULL DEFAULT 0,
  files_found INTEGER NOT NULL DEFAULT 0,
  movies_created INTEGER NOT NULL DEFAULT 0,
  links_added INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at TEXT,
  FOREIGN KEY(source_id) REFERENCES server_sources(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_source_scan_runs_source ON source_scan_runs(source_id, started_at);

INSERT OR IGNORE INTO server_sources(id,label,base_url,enabled,source_type,scan_enabled)
VALUES
 ('moviehaat','MovieHaat','https://moviehaat.net/',1,'html_index',1),
 ('isp-lan','ISP Movie Server','http://172.16.50.14/',1,'html_index',1),
 ('moviehaat-upload','MovieHaat Upload Directory','http://cdn2.moviehaat.net:8080/Upload/',1,'html_index',1);
