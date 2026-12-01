CREATE TABLE IF NOT EXISTS gifts (
    id TEXT PRIMARY KEY,

    message TEXT NOT NULL,

    floating_words TEXT NOT NULL DEFAULT '[]',

    theme TEXT NOT NULL DEFAULT 'romantic-cosmos',

    audio_key TEXT NOT NULL,

    audio_filename TEXT NOT NULL,

    audio_content_type TEXT NOT NULL,

    audio_size INTEGER NOT NULL,

    created_at INTEGER NOT NULL,

    expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_gifts_expiry
ON gifts(expires_at);