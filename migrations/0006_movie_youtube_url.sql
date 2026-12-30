-- Add a separate YouTube playback URL; preserve existing direct Play and Download URLs.
ALTER TABLE movies ADD COLUMN youtube_url TEXT;
