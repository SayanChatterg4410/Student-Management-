-- Migration 007: Teacher / Faculty Access Governance
INSERT OR IGNORE INTO system_settings (key, value) VALUES
  ('faculty_invite_code', 'AURA-FACULTY-2026');

