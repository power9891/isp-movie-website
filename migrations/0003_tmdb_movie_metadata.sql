-- TMDB metadata and single-link playback support. Forward-only migration.
ALTER TABLE movies ADD COLUMN tmdb_id TEXT;
ALTER TABLE movies ADD COLUMN imdb_id TEXT;
ALTER TABLE movies ADD COLUMN original_language TEXT;
ALTER TABLE movies ADD COLUMN cast_json TEXT;
ALTER TABLE movies ADD COLUMN director TEXT;
ALTER TABLE movies ADD COLUMN genres_json TEXT;
ALTER TABLE movies ADD COLUMN release_date TEXT;
ALTER TABLE movies ADD COLUMN popularity REAL;
ALTER TABLE movies ADD COLUMN vote_average REAL;
ALTER TABLE movies ADD COLUMN backdrop_url TEXT;
ALTER TABLE movies ADD COLUMN source_provider TEXT;
ALTER TABLE movies ADD COLUMN metadata_updated_at TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_movies_tmdb_id ON movies(tmdb_id) WHERE tmdb_id IS NOT NULL;
