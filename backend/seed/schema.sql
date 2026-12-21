-- Super Torcedor - Schema PostgreSQL (Idempotente)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS clubs (
    id SERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    short_name VARCHAR(20) NOT NULL,
    slug VARCHAR(80) NOT NULL UNIQUE,
    country VARCHAR(50) NOT NULL DEFAULT 'Brasil',
    primary_color VARCHAR(7) NOT NULL DEFAULT '#111827',
    secondary_color VARCHAR(7) NOT NULL DEFAULT '#FFFFFF',
    badge_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS questions (
    id SERIAL PRIMARY KEY,
    difficulty VARCHAR(10) NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
    category VARCHAR(40) NOT NULL DEFAULT 'Geral',
    prompt TEXT NOT NULL UNIQUE,
    options JSONB NOT NULL CHECK (jsonb_typeof(options) = 'array' AND jsonb_array_length(options) = 4),
    correct_index SMALLINT NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
    explanation TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mode VARCHAR(16) NOT NULL CHECK (mode IN ('random', 'private', 'bot_fallback')),
    room_code CHAR(4),
    player1_club_id INTEGER NOT NULL REFERENCES clubs(id),
    player2_club_id INTEGER NOT NULL REFERENCES clubs(id),
    player1_name VARCHAR(50) NOT NULL,
    player2_name VARCHAR(50) NOT NULL,
    player1_client_id VARCHAR(64),
    player2_client_id VARCHAR(64),
    player1_score INTEGER NOT NULL DEFAULT 0,
    player2_score INTEGER NOT NULL DEFAULT 0,
    winner_side VARCHAR(10) NOT NULL CHECK (winner_side IN ('player1', 'player2', 'draw')),
    winner_club_id INTEGER REFERENCES clubs(id),
    is_bot_match BOOLEAN NOT NULL DEFAULT FALSE,
    went_to_penalties BOOLEAN NOT NULL DEFAULT FALSE,
    total_rounds SMALLINT NOT NULL DEFAULT 7,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Migrações idempotentes para bancos existentes
ALTER TABLE matches ADD COLUMN IF NOT EXISTS player1_client_id VARCHAR(64);
ALTER TABLE matches ADD COLUMN IF NOT EXISTS player2_client_id VARCHAR(64);
ALTER TABLE matches ALTER COLUMN mode TYPE VARCHAR(16);
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_mode_check;
ALTER TABLE matches ADD CONSTRAINT matches_mode_check CHECK (mode IN ('random', 'private', 'bot_fallback'));

CREATE TABLE IF NOT EXISTS club_daily_stats (
    stat_date DATE NOT NULL DEFAULT CURRENT_DATE,
    club_id INTEGER NOT NULL REFERENCES clubs(id),
    points INTEGER NOT NULL DEFAULT 0,
    wins INTEGER NOT NULL DEFAULT 0,
    draws INTEGER NOT NULL DEFAULT 0,
    losses INTEGER NOT NULL DEFAULT 0,
    matches_played INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (stat_date, club_id)
);

CREATE TABLE IF NOT EXISTS bot_daily_points (
    stat_date DATE NOT NULL DEFAULT CURRENT_DATE,
    client_id VARCHAR(64) NOT NULL,
    points_earned INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (stat_date, client_id)
);

CREATE TABLE IF NOT EXISTS daily_submissions (
    challenge_date DATE NOT NULL,
    client_id VARCHAR(64) NOT NULL,
    club_id INTEGER NOT NULL REFERENCES clubs(id),
    correct_count SMALLINT NOT NULL,
    total_score INTEGER NOT NULL,
    ranking_points_awarded SMALLINT NOT NULL DEFAULT 0,
    results JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (challenge_date, client_id)
);

CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON questions (difficulty);
CREATE INDEX IF NOT EXISTS idx_matches_created_at ON matches (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_club_daily_stats_ranking ON club_daily_stats (stat_date, points DESC, wins DESC);
CREATE INDEX IF NOT EXISTS idx_daily_submissions_date ON daily_submissions (challenge_date);
