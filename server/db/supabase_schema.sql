-- Cadence — Supabase PostgreSQL Schema
-- Paste and run this once in your Supabase project ("Cadence") SQL Editor.
-- Also create two Storage buckets named: `audio` and `posters` (private is fine;
-- the Express server streams media securely using your SUPABASE_SERVICE_ROLE_KEY).

-- 1. Separate table for Listeners (Users)
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  remember_me BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Separate table for Artists
CREATE TABLE IF NOT EXISTS artists (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  bio TEXT DEFAULT '',
  email TEXT UNIQUE,
  password_hash TEXT,
  remember_me BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Separate table for Admins
CREATE TABLE IF NOT EXISTS admins (
  id BIGSERIAL PRIMARY KEY,
  first_name TEXT NOT NULL DEFAULT 'Admin',
  last_name TEXT DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  remember_me BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS songs (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  artist_id BIGINT REFERENCES artists(id) ON DELETE SET NULL,
  artist TEXT NOT NULL,
  album TEXT DEFAULT '',
  genre TEXT DEFAULT '',
  duration_seconds DOUBLE PRECISION DEFAULT 0,
  audio_path TEXT NOT NULL,
  audio_mime TEXT NOT NULL,
  poster_path TEXT NOT NULL,
  poster_mime TEXT NOT NULL,
  dominant_color TEXT DEFAULT '#ECEEF2',
  lyrics TEXT DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  play_count INTEGER NOT NULL DEFAULT 0,
  uploaded_by_type TEXT CHECK (uploaded_by_type IN ('user', 'artist', 'admin')),
  uploaded_by_id BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS playlists (
  id BIGSERIAL PRIMARY KEY,
  owner_type TEXT NOT NULL DEFAULT 'user' CHECK (owner_type IN ('user', 'artist', 'admin')),
  owner_id BIGINT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS playlist_songs (
  id BIGSERIAL PRIMARY KEY,
  playlist_id BIGINT NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
  song_id BIGINT NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(playlist_id, song_id)
);

CREATE TABLE IF NOT EXISTS likes (
  id BIGSERIAL PRIMARY KEY,
  owner_type TEXT NOT NULL DEFAULT 'user' CHECK (owner_type IN ('user', 'artist', 'admin')),
  owner_id BIGINT NOT NULL,
  song_id BIGINT NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(owner_type, owner_id, song_id)
);

CREATE TABLE IF NOT EXISTS play_history (
  id BIGSERIAL PRIMARY KEY,
  owner_type TEXT NOT NULL DEFAULT 'user' CHECK (owner_type IN ('user', 'artist', 'admin')),
  owner_id BIGINT NOT NULL,
  song_id BIGINT NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  played_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_songs_created_at ON songs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_songs_artist_id ON songs(artist_id);
CREATE INDEX IF NOT EXISTS idx_songs_play_count ON songs(play_count DESC);
CREATE INDEX IF NOT EXISTS idx_play_history_owner_time ON play_history(owner_type, owner_id, played_at DESC);
CREATE INDEX IF NOT EXISTS idx_playlist_songs_order ON playlist_songs(playlist_id, position ASC);
CREATE INDEX IF NOT EXISTS idx_likes_owner_song ON likes(owner_type, owner_id, song_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_artists_email ON artists(email);
CREATE INDEX IF NOT EXISTS idx_admins_email ON admins(email);

-- Refresh Supabase PostgREST schema cache immediately after creating tables.
NOTIFY pgrst, 'reload schema';
