-- Migration 003: Additional Field Verification
-- Ensures bio and due_date columns exist without breaking existing deployments

-- SQLite allows ADD COLUMN in ALTER TABLE; if column exists, this can be safely executed or wrapped.
-- Note: SQLite does not support IF NOT EXISTS in ALTER TABLE ADD COLUMN, so our migration runner checks PRAGMA table_info.
-- This file serves as documentation and runner target.
SELECT 1;
