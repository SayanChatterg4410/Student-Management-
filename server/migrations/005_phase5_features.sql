-- Migration 005: Phase 5 Feature Upgrades
-- Notifications, Email Logs, System Settings, and Bursary Payment Extensions

-- 1. Notifications Center
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT, -- NULL denotes institutional broadcast
  type TEXT NOT NULL DEFAULT 'info', -- 'warning', 'academic', 'finance', 'system', 'info'
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- 2. Email Logs & Outbox Audit
CREATE TABLE IF NOT EXISTS email_logs (
  id TEXT PRIMARY KEY,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  template TEXT NOT NULL,
  status TEXT DEFAULT 'sent',
  body_preview TEXT,
  details TEXT,
  sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_email_logs_sent_at ON email_logs(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_logs_to_email ON email_logs(to_email);

-- 3. System Global Settings
CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed Default Institutional Settings
INSERT OR IGNORE INTO system_settings (key, value) VALUES
  ('institution_name', 'Aura Academy of Advanced Sciences'),
  ('campus_motto', 'Excellence in Computational Intelligence & Research'),
  ('registrar_email', 'registrar@aura-academy.edu'),
  ('active_semester', 'Spring 2026'),
  ('attendance_warning_threshold', '75'),
  ('honor_roll_gpa_threshold', '3.50'),
  ('email_smtp_mode', 'simulated'),
  ('currency_symbol', '$'),
  ('payment_gateway_mode', 'sandbox');

-- Seed Initial Broadcast Notifications
INSERT OR IGNORE INTO notifications (id, user_id, type, title, message, link, is_read, created_at) VALUES
  ('NOTIF-INIT-001', NULL, 'academic', 'Spring 2026 Enrollment Open', 'Course registration and section selection for Spring 2026 is officially open.', 'courses', 0, CURRENT_TIMESTAMP),
  ('NOTIF-INIT-002', NULL, 'system', 'Phase 5 Upgrades Activated', 'Official PDF transcripts, digital QR student IDs, bursary checkout, and analytics are live.', 'dashboard', 0, CURRENT_TIMESTAMP),
  ('NOTIF-INIT-003', NULL, 'finance', 'Tuition Settlement Window', 'Spring 2026 Bursary clearance invoices are available for payment.', 'finance', 0, CURRENT_TIMESTAMP);
