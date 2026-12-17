-- Migration 0002: Ensure epoch-millisecond timestamp columns use BIGINT in PostgreSQL

ALTER TABLE paper_history
    ALTER COLUMN updated_at TYPE BIGINT;

ALTER TABLE reporter_links
    ALTER COLUMN created_at TYPE BIGINT;

ALTER TABLE reporters
    ALTER COLUMN created_at TYPE BIGINT;

ALTER TABLE security_alerts
    ALTER COLUMN created_at TYPE BIGINT;

ALTER TABLE reporter_submissions
    ALTER COLUMN created_at TYPE BIGINT;
