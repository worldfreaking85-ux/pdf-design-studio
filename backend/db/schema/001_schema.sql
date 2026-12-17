-- Canonical PostgreSQL Schema for NewsDesk
-- Target: PostgreSQL 14+ (local PostgreSQL or Supabase PostgreSQL)

CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(120) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_models (
    key VARCHAR(40) PRIMARY KEY,
    label VARCHAR(60) NOT NULL,
    hint VARCHAR(160) NOT NULL DEFAULT '',
    provider VARCHAR(20) NOT NULL,
    model_id VARCHAR(120) NOT NULL DEFAULT '',
    vision BOOLEAN NOT NULL DEFAULT FALSE,
    in_picker BOOLEAN NOT NULL DEFAULT TRUE,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS api_keys (
    provider VARCHAR(20) PRIMARY KEY,
    secret BYTEA NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usage (
    id SERIAL PRIMARY KEY,
    task VARCHAR(20) NOT NULL,
    model VARCHAR(40) NOT NULL,
    chars_in INTEGER NOT NULL DEFAULT 0,
    chars_out INTEGER NOT NULL DEFAULT 0,
    ms INTEGER NOT NULL DEFAULT 0,
    ok BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS style_templates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS learned_files (
    path VARCHAR(400) PRIMARY KEY,
    size INTEGER NOT NULL,
    mtime DOUBLE PRECISION NOT NULL,
    sha256 VARCHAR(64) NOT NULL,
    kind VARCHAR(20) NOT NULL,
    category VARCHAR(40) NOT NULL,
    pages INTEGER NOT NULL DEFAULT 0,
    note VARCHAR(1000) NOT NULL DEFAULT '',
    learned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS examples (
    id SERIAL PRIMARY KEY,
    kind VARCHAR(20) NOT NULL,
    category VARCHAR(40) NOT NULL DEFAULT 'general',
    category_known BOOLEAN NOT NULL DEFAULT TRUE,
    path VARCHAR(400) NOT NULL DEFAULT '',
    page INTEGER NOT NULL DEFAULT 0,
    text TEXT NOT NULL DEFAULT '',
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    vector BYTEA,
    vector_model VARCHAR(80) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_examples_kind ON examples (kind);
CREATE INDEX IF NOT EXISTS ix_examples_category ON examples (category);
CREATE INDEX IF NOT EXISTS ix_examples_path ON examples (path);

CREATE TABLE IF NOT EXISTS train_runs (
    id SERIAL PRIMARY KEY,
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password VARCHAR(200) NOT NULL,
    role VARCHAR(60) NOT NULL DEFAULT 'Editor',
    initials VARCHAR(10) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_users_email ON users (email);

CREATE TABLE IF NOT EXISTS news_articles (
    id VARCHAR(64) PRIMARY KEY,
    n INTEGER NOT NULL DEFAULT 1,
    title VARCHAR(500) NOT NULL DEFAULT '',
    subtitle VARCHAR(500) NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    category VARCHAR(60) NOT NULL DEFAULT 'general',
    importance INTEGER NOT NULL DEFAULT 5,
    images JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS editions (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(200) NOT NULL DEFAULT 'Untitled Edition',
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS password_reset_otps (
    id SERIAL PRIMARY KEY,
    email VARCHAR(160) NOT NULL,
    otp VARCHAR(10) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_password_reset_otps_email ON password_reset_otps (email);

CREATE TABLE IF NOT EXISTS paper_history (
    id VARCHAR(192) PRIMARY KEY,
    user_email VARCHAR(160) NOT NULL,
    paper_id VARCHAR(80) NOT NULL,
    title VARCHAR(300) NOT NULL DEFAULT 'Untitled Newspaper',
    page_count INTEGER NOT NULL DEFAULT 1,
    news_count INTEGER NOT NULL DEFAULT 0,
    updated_at BIGINT NOT NULL DEFAULT 0,
    data JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS ix_paper_history_user_email ON paper_history (user_email);
CREATE INDEX IF NOT EXISTS ix_paper_history_updated_at ON paper_history (updated_at);

CREATE TABLE IF NOT EXISTS reporter_links (
    token VARCHAR(64) PRIMARY KEY,
    editor_email VARCHAR(160) NOT NULL,
    edition_name VARCHAR(160) NOT NULL DEFAULT 'NewsDesk',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS ix_reporter_links_editor_email ON reporter_links (editor_email);

CREATE TABLE IF NOT EXISTS reporters (
    id VARCHAR(64) PRIMARY KEY,
    link_token VARCHAR(64) NOT NULL,
    name VARCHAR(120) NOT NULL,
    phone VARCHAR(40) NOT NULL DEFAULT '',
    email VARCHAR(160) NOT NULL DEFAULT '',
    area VARCHAR(120) NOT NULL DEFAULT '',
    device_id VARCHAR(120) NOT NULL,
    device_info VARCHAR(300) NOT NULL DEFAULT '',
    selfie_data TEXT NOT NULL DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS ix_reporters_link_token ON reporters (link_token);
CREATE INDEX IF NOT EXISTS ix_reporters_device_id ON reporters (device_id);
CREATE INDEX IF NOT EXISTS ix_reporters_status ON reporters (status);

CREATE TABLE IF NOT EXISTS security_alerts (
    id SERIAL PRIMARY KEY,
    link_token VARCHAR(64) NOT NULL,
    editor_email VARCHAR(160) NOT NULL,
    reporter_name VARCHAR(120) NOT NULL DEFAULT '',
    reporter_phone VARCHAR(40) NOT NULL DEFAULT '',
    device_id VARCHAR(120) NOT NULL DEFAULT '',
    device_info VARCHAR(300) NOT NULL DEFAULT '',
    message VARCHAR(500) NOT NULL DEFAULT '',
    seen BOOLEAN NOT NULL DEFAULT FALSE,
    created_at BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS ix_security_alerts_link_token ON security_alerts (link_token);
CREATE INDEX IF NOT EXISTS ix_security_alerts_editor_email ON security_alerts (editor_email);

CREATE TABLE IF NOT EXISTS reporter_submissions (
    id VARCHAR(80) PRIMARY KEY,
    link_token VARCHAR(64) NOT NULL,
    reporter_id VARCHAR(64) NOT NULL,
    reporter_name VARCHAR(120) NOT NULL DEFAULT '',
    reporter_area VARCHAR(120) NOT NULL DEFAULT '',
    title VARCHAR(500) NOT NULL DEFAULT '',
    subtitle VARCHAR(500) NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    images JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS ix_reporter_submissions_link_token ON reporter_submissions (link_token);
CREATE INDEX IF NOT EXISTS ix_reporter_submissions_reporter_id ON reporter_submissions (reporter_id);
CREATE INDEX IF NOT EXISTS ix_reporter_submissions_status ON reporter_submissions (status);
