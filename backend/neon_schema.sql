-- MathQuest 2026 PostgreSQL schema.
-- The FastAPI application also creates these tables on first startup.
CREATE TABLE IF NOT EXISTS participants (
    id SERIAL PRIMARY KEY,
    public_code VARCHAR(24) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    device_hash VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_participants_public_code ON participants(public_code);
CREATE INDEX IF NOT EXISTS ix_participants_phone ON participants(phone);

CREATE TABLE IF NOT EXISTS questions (
    id SERIAL PRIMARY KEY,
    title VARCHAR(160) NOT NULL DEFAULT 'Mathematics challenge',
    prompt TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_option VARCHAR(1) NOT NULL CHECK (correct_option IN ('A','B','C','D')),
    timer_seconds INTEGER NOT NULL DEFAULT 45 CHECK (timer_seconds BETWEEN 5 AND 3600),
    points INTEGER NOT NULL DEFAULT 10 CHECK (points BETWEEN 0 AND 10000),
    qr_token VARCHAR(80) NOT NULL UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_questions_qr_token ON questions(qr_token);

CREATE TABLE IF NOT EXISTS quiz_attempts (
    id SERIAL PRIMARY KEY,
    participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'started',
    secret_hash VARCHAR(64) NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deadline_at TIMESTAMPTZ NOT NULL,
    ended_at TIMESTAMPTZ NULL,
    selected_option VARCHAR(1) NULL,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    points_awarded INTEGER NOT NULL DEFAULT 0,
    close_reason VARCHAR(40) NULL,
    CONSTRAINT uq_one_attempt_per_participant_question UNIQUE (participant_id, question_id)
);
CREATE INDEX IF NOT EXISTS ix_quiz_attempts_participant_id ON quiz_attempts(participant_id);
CREATE INDEX IF NOT EXISTS ix_quiz_attempts_question_id ON quiz_attempts(question_id);
CREATE INDEX IF NOT EXISTS ix_quiz_attempts_status ON quiz_attempts(status);

CREATE TABLE IF NOT EXISTS event_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    event_open BOOLEAN NOT NULL DEFAULT TRUE,
    geofence_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    latitude DOUBLE PRECISION NULL,
    longitude DOUBLE PRECISION NULL,
    radius_meters INTEGER NOT NULL DEFAULT 250,
    require_fullscreen BOOLEAN NOT NULL DEFAULT TRUE,
    lock_on_tab_switch BOOLEAN NOT NULL DEFAULT TRUE
);
INSERT INTO event_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
