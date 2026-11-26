-- ============================================================================
-- AuraAcademy Student Management System
-- Production PostgreSQL Enterprise Schema (Parity through Migration 013)
-- Compatible with PostgreSQL 13+, Supabase, Neon, AWS RDS, GCP Cloud SQL
-- ============================================================================

-- Extensions (Optional but recommended for UUID generation and performance)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. Users / System Accounts
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(64) NOT NULL,
  avatar TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Students / Scholars Directory
CREATE TABLE IF NOT EXISTS students (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(64),
  department VARCHAR(128) NOT NULL,
  year VARCHAR(64) NOT NULL,
  semester VARCHAR(64) DEFAULT 'Spring 2026',
  section VARCHAR(32) DEFAULT '',
  exam_roll_no VARCHAR(64) DEFAULT '',
  gpa NUMERIC(3, 2) DEFAULT 0.00,
  attendance INTEGER DEFAULT 100,
  status VARCHAR(64) DEFAULT 'Active',
  tuition_status VARCHAR(64) DEFAULT 'Pending',
  avatar TEXT,
  bio TEXT DEFAULT '',
  guardian_name VARCHAR(255),
  guardian_relation VARCHAR(64),
  guardian_phone VARCHAR(64),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Idempotent column upgrades for existing PostgreSQL deployments
ALTER TABLE students ADD COLUMN IF NOT EXISTS semester VARCHAR(64) DEFAULT 'Spring 2026';
ALTER TABLE students ADD COLUMN IF NOT EXISTS section VARCHAR(32) DEFAULT '';
ALTER TABLE students ADD COLUMN IF NOT EXISTS exam_roll_no VARCHAR(64) DEFAULT '';
ALTER TABLE students ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT '';

-- 3. Academic Courses Catalog
CREATE TABLE IF NOT EXISTS courses (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(32) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  department VARCHAR(128) NOT NULL,
  credits INTEGER NOT NULL DEFAULT 3,
  instructor VARCHAR(255) NOT NULL,
  instructor_avatar TEXT,
  schedule VARCHAR(128) NOT NULL,
  room VARCHAR(64) NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 40,
  enrolled INTEGER NOT NULL DEFAULT 0,
  level VARCHAR(64) DEFAULT 'Undergraduate',
  semester VARCHAR(64) DEFAULT 'Spring 2026',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. Course Enrollments (Many-to-Many Relationship)
CREATE TABLE IF NOT EXISTS course_enrollments (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id VARCHAR(64) NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_student_course UNIQUE (student_id, course_id)
);

-- 5. Grades & Academic Transcripts
CREATE TABLE IF NOT EXISTS grades (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_code VARCHAR(32) NOT NULL,
  course_title VARCHAR(255) NOT NULL,
  score INTEGER NOT NULL,
  grade VARCHAR(8) NOT NULL,
  semester VARCHAR(64) DEFAULT 'Spring 2026',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 6. Biometric & Daily Roll-Call Attendance
CREATE TABLE IF NOT EXISTS attendance (
  id VARCHAR(64) PRIMARY KEY,
  date DATE NOT NULL,
  student_id VARCHAR(64) NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  status VARCHAR(32) NOT NULL, -- 'Present', 'Late', 'Absent'
  recorded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_attendance_date_student UNIQUE (date, student_id)
);

-- 7. Tuition & Bursary Invoices
CREATE TABLE IF NOT EXISTS invoices (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  student_name VARCHAR(255) NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,
  term VARCHAR(64) NOT NULL DEFAULT 'Spring 2026',
  status VARCHAR(32) NOT NULL DEFAULT 'Pending', -- 'Paid', 'Pending', 'Overdue'
  issue_date DATE NOT NULL,
  due_date DATE,
  paid_date DATE,
  payment_method VARCHAR(64),
  transaction_id VARCHAR(128),
  receipt_number VARCHAR(128),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE invoices ADD COLUMN IF NOT EXISTS due_date DATE;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS payment_method VARCHAR(64);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS transaction_id VARCHAR(128);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS receipt_number VARCHAR(128);

-- 8. Campus Bulletins & Priority Notices
CREATE TABLE IF NOT EXISTS notices (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(64) NOT NULL DEFAULT 'Academic',
  priority VARCHAR(32) NOT NULL DEFAULT 'Normal',
  author VARCHAR(255) NOT NULL DEFAULT 'Institutional Administration',
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 9. Activity Event Audit Trail
CREATE TABLE IF NOT EXISTS activity_logs (
  id VARCHAR(64) PRIMARY KEY,
  action VARCHAR(128) NOT NULL,
  details TEXT NOT NULL,
  user_name VARCHAR(255),
  timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 10. Performance Indexes (B-Tree)
CREATE INDEX IF NOT EXISTS idx_pg_students_email ON students(email);
CREATE INDEX IF NOT EXISTS idx_pg_students_department ON students(department);
CREATE INDEX IF NOT EXISTS idx_pg_students_semester ON students(semester);
CREATE INDEX IF NOT EXISTS idx_pg_students_section ON students(section);
CREATE INDEX IF NOT EXISTS idx_pg_students_year ON students(year);
CREATE INDEX IF NOT EXISTS idx_pg_students_status ON students(status);
CREATE INDEX IF NOT EXISTS idx_pg_students_gpa ON students(gpa);
CREATE INDEX IF NOT EXISTS idx_pg_students_attendance ON students(attendance);
CREATE INDEX IF NOT EXISTS idx_pg_students_created_at ON students(created_at);

CREATE INDEX IF NOT EXISTS idx_pg_grades_student_id ON grades(student_id);
CREATE INDEX IF NOT EXISTS idx_pg_grades_created_at ON grades(created_at);

CREATE INDEX IF NOT EXISTS idx_pg_attendance_date ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_pg_attendance_student_id ON attendance(student_id);

CREATE INDEX IF NOT EXISTS idx_pg_enrollments_student ON course_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_pg_enrollments_course ON course_enrollments(course_id);

CREATE INDEX IF NOT EXISTS idx_pg_invoices_student_id ON invoices(student_id);
CREATE INDEX IF NOT EXISTS idx_pg_invoices_status ON invoices(status);

CREATE INDEX IF NOT EXISTS idx_pg_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_pg_courses_code ON courses(code);
CREATE INDEX IF NOT EXISTS idx_pg_courses_department ON courses(department);

-- 11. Security & Operational Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64),
  user_email VARCHAR(255),
  user_role VARCHAR(64),
  action VARCHAR(128) NOT NULL,
  entity_type VARCHAR(64) NOT NULL,
  entity_id VARCHAR(64),
  ip_address VARCHAR(45),
  user_agent TEXT,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pg_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pg_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_pg_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_pg_audit_logs_entity ON audit_logs(entity_type, entity_id);

-- 12. Notifications Center
CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64),
  type VARCHAR(32) NOT NULL DEFAULT 'info',
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  link VARCHAR(128),
  is_read SMALLINT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pg_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_pg_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_pg_notifications_created_at ON notifications(created_at DESC);

-- 13. Email Logs & Outbox Audit
CREATE TABLE IF NOT EXISTS email_logs (
  id VARCHAR(64) PRIMARY KEY,
  to_email VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  template VARCHAR(64) NOT NULL,
  status VARCHAR(32) DEFAULT 'sent',
  body_preview TEXT,
  details TEXT,
  sent_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pg_email_logs_sent_at ON email_logs(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_pg_email_logs_to_email ON email_logs(to_email);

-- 14. System Global Settings
CREATE TABLE IF NOT EXISTS system_settings (
  key VARCHAR(64) PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 15. Password Reset Verification Tokens (Migration 006)
CREATE TABLE IF NOT EXISTS password_resets (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used SMALLINT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pg_password_resets_email ON password_resets(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_pg_password_resets_expires_at ON password_resets(expires_at);

-- 16. Section-Wise Attendance Header Metadata (Migrations 006 & 011)
CREATE TABLE IF NOT EXISTS section_attendance_sheets (
  id VARCHAR(64) PRIMARY KEY,
  semester VARCHAR(64) NOT NULL DEFAULT '3rd Sem',
  section VARCHAR(32) NOT NULL,
  ca301_total INTEGER,
  ca302_total INTEGER,
  ca303_total INTEGER,
  ca304_total INTEGER,
  ca305_total INTEGER,
  ca391_total INTEGER,
  total_classes INTEGER NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_section_att_sheet UNIQUE (semester, section)
);

-- 17. Section-Wise Student Attendance Records (Migrations 006 & 011)
CREATE TABLE IF NOT EXISTS section_attendance_records (
  id VARCHAR(64) PRIMARY KEY,
  semester VARCHAR(64) NOT NULL DEFAULT '3rd Sem',
  section VARCHAR(32) NOT NULL,
  row_order INTEGER NOT NULL DEFAULT 0,
  group_break_before SMALLINT NOT NULL DEFAULT 0,
  exam_roll_no VARCHAR(64) NOT NULL DEFAULT '1.2071E+11',
  student_name VARCHAR(255) NOT NULL,
  is_flagged_name SMALLINT NOT NULL DEFAULT 0,
  ca301 INTEGER,
  ca302 INTEGER,
  ca303 INTEGER,
  ca304 INTEGER,
  ca305 INTEGER,
  ca391 INTEGER,
  total_attended INTEGER NOT NULL DEFAULT 0,
  percentage INTEGER NOT NULL DEFAULT 0,
  student_id VARCHAR(64),
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_section_att_record UNIQUE (semester, section, student_name)
);

CREATE INDEX IF NOT EXISTS idx_pg_section_att_section ON section_attendance_records(semester, section, row_order);
CREATE INDEX IF NOT EXISTS idx_pg_section_att_name ON section_attendance_records(LOWER(student_name));

-- ============================================================================
-- Idempotent Reference Seeds & Cohort Synchronization (Migrations 005 - 013)
-- ============================================================================

INSERT INTO system_settings (key, value) VALUES
  ('institution_name', 'Aura Academy of Advanced Sciences'),
  ('campus_motto', 'Excellence in Computational Intelligence & Research'),
  ('registrar_email', 'registrar@aura-academy.edu'),
  ('active_semester', 'Spring 2026'),
  ('attendance_warning_threshold', '75'),
  ('honor_roll_gpa_threshold', '3.50'),
  ('email_smtp_mode', 'simulated'),
  ('currency_symbol', '$'),
  ('payment_gateway_mode', 'sandbox'),
  ('faculty_invite_code', 'AURA-FACULTY-2026')
ON CONFLICT (key) DO NOTHING;

INSERT INTO notifications (id, user_id, type, title, message, link, is_read, created_at) VALUES
  ('NOTIF-INIT-001', NULL, 'academic', 'Spring 2026 Enrollment Open', 'Course registration and section selection for Spring 2026 is officially open.', 'courses', 0, CURRENT_TIMESTAMP),
  ('NOTIF-INIT-002', NULL, 'system', 'Phase 5 Upgrades Activated', 'Official PDF transcripts, digital QR student IDs, bursary checkout, and analytics are live.', 'dashboard', 0, CURRENT_TIMESTAMP),
  ('NOTIF-INIT-003', NULL, 'finance', 'Tuition Settlement Window', 'Spring 2026 Bursary clearance invoices are available for payment.', 'finance', 0, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

-- Seed 1st, 2nd & 3rd Sem Section Attendance Sheets
INSERT INTO section_attendance_sheets (
  id, semester, section, ca301_total, ca302_total, ca303_total, ca304_total, ca305_total, ca391_total, total_classes
) VALUES
  ('SHEET-3SEM-SECA', '3rd Sem', 'Sec-A', 10, 11, NULL, 9, 8, 3, 50),
  ('SHEET-3SEM-SECB', '3rd Sem', 'Sec-B', 10, 12, 14, 9, 6, 4, 67),
  ('SHEET-1SEM-SECA', '1st Sem', 'Sec-A', 12, 10, 11, 9, 8, 4, 54),
  ('SHEET-1SEM-SECB', '1st Sem', 'Sec-B', 12, 11, 12, 10, 7, 4, 56),
  ('SHEET-2SEM-SECA', '2nd Sem', 'Sec-A', 11, 12, 10, 9, 8, 4, 54),
  ('SHEET-2SEM-SECB', '2nd Sem', 'Sec-B', 11, 12, 13, 9, 7, 4, 56)
ON CONFLICT DO NOTHING;

-- Seed Exact 3rd Sem Sec-A Records (43 Scholars)
INSERT INTO section_attendance_records (
  id, semester, section, row_order, group_break_before, exam_roll_no, student_name, is_flagged_name,
  ca301, ca302, ca303, ca304, ca305, ca391, total_attended, percentage
) VALUES
  ('SECA-001', '3rd Sem', 'Sec-A', 1,  0, '1.2071E+11', 'AKASH KARMAKAR', 0, 7, 5, NULL, 5, 5, 2, 30, 60),
  ('SECA-002', '3rd Sem', 'Sec-A', 2,  0, '1.2071E+11', 'AYAN GHOSH', 0, 3, 6, NULL, 3, 3, 1, 19, 38),
  ('SECA-003', '3rd Sem', 'Sec-A', 3,  0, '1.2071E+11', 'PRIYA CHATTERJEE', 0, 4, 3, NULL, 2, 2, 1, 15, 30),
  ('SECA-004', '3rd Sem', 'Sec-A', 4,  0, '1.2071E+11', 'SANIA SULTANA', 0, 5, 5, NULL, 5, 3, 0, 18, 36),
  ('SECA-005', '3rd Sem', 'Sec-A', 5,  0, '1.2071E+11', 'ABHIJEET KUMAR PANDEY', 0, 9, 9, NULL, 6, 3, 3, 39, 78),
  ('SECA-006', '3rd Sem', 'Sec-A', 6,  0, '1.2071E+11', 'AGNIVA RAHA', 0, 3, 6, NULL, 5, 3, 2, 25, 50),
  ('SECA-007', '3rd Sem', 'Sec-A', 7,  0, '1.2071E+11', 'AJAY KUMAR DEY', 0, 4, 4, NULL, 1, 2, 0, 11, 22),
  ('SECA-008', '3rd Sem', 'Sec-A', 8,  0, '1.2071E+11', 'ANKAN PAL', 0, 5, 7, NULL, 6, 3, 1, 25, 50),
  ('SECA-009', '3rd Sem', 'Sec-A', 9,  1, '1.2071E+11', 'ANTARA MANDAL', 0, 4, 7, NULL, 4, 3, 0, 18, 36),
  ('SECA-010', '3rd Sem', 'Sec-A', 10, 0, '1.2071E+11', 'ANUSHUYA DEY', 0, 8, 6, NULL, 5, 4, 2, 31, 62),
  ('SECA-011', '3rd Sem', 'Sec-A', 11, 0, '1.2071E+11', 'ARCHISMAN CHATTERJEE', 0, 7, 6, NULL, 6, 6, 3, 37, 74),
  ('SECA-012', '3rd Sem', 'Sec-A', 12, 0, '1.2071E+11', 'ARDHENDU KHAN', 0, 4, 4, NULL, 2, 0, 2, 18, 36),
  ('SECA-013', '3rd Sem', 'Sec-A', 13, 0, '1.2071E+11', 'ARINDAM MALLIK', 0, 5, 3, NULL, 5, 3, 2, 24, 48),
  ('SECA-014', '3rd Sem', 'Sec-A', 14, 0, '1.2071E+11', 'ARITRA GORAI', 0, 7, 5, NULL, 5, 4, 3, 33, 66),
  ('SECA-015', '3rd Sem', 'Sec-A', 15, 0, '1.2071E+11', 'ASHWARIA BHANDARI', 0, 7, 9, NULL, 7, 6, 3, 41, 82),
  ('SECA-016', '3rd Sem', 'Sec-A', 16, 1, '1.2071E+11', 'AYAN DUTTA', 0, 5, 5, NULL, 4, 1, 3, 27, 54),
  ('SECA-017', '3rd Sem', 'Sec-A', 17, 0, '1.2071E+11', 'AYAN HALDER', 0, 1, 1, NULL, 1, 0, 0, 3, 6),
  ('SECA-018', '3rd Sem', 'Sec-A', 18, 0, '1.2071E+11', 'BABLIE RAJ', 1, 4, 7, NULL, 4, 1, 1, 20, 40),
  ('SECA-019', '3rd Sem', 'Sec-A', 19, 0, '1.2071E+11', 'BIBHAS RUIDAS', 0, 0, 0, NULL, 0, 0, 0, 0, 0),
  ('SECA-020', '3rd Sem', 'Sec-A', 20, 0, '1.2071E+11', 'BIJIT KARMAKAR', 0, 8, 7, NULL, 6, 5, 3, 38, 76),
  ('SECA-021', '3rd Sem', 'Sec-A', 21, 0, '1.2071E+11', 'BIKASH MONDAL', 0, 1, 3, NULL, 1, 1, 1, 10, 20),
  ('SECA-022', '3rd Sem', 'Sec-A', 22, 0, '1.2071E+11', 'BISWAJIT BESRA', 0, 5, 7, NULL, 4, 4, 1, 24, 48),
  ('SECA-023', '3rd Sem', 'Sec-A', 23, 0, '1.2071E+11', 'DEBTULYA SARKAR', 0, 2, 2, NULL, 3, 2, 0, 9, 18),
  ('SECA-024', '3rd Sem', 'Sec-A', 24, 0, '1.2071E+11', 'DEEPANWITA MUKHERJEE', 0, 4, 3, NULL, 2, 2, 1, 15, 30),
  ('SECA-025', '3rd Sem', 'Sec-A', 25, 0, '1.2071E+11', 'DINABANDHU HAZRA', 0, 7, 6, NULL, 4, 4, 2, 29, 58),
  ('SECA-026', '3rd Sem', 'Sec-A', 26, 0, '1.2071E+11', 'DIPSIKHA LAHA', 0, 8, 8, NULL, 6, 5, 2, 35, 70),
  ('SECA-027', '3rd Sem', 'Sec-A', 27, 0, '1.2071E+11', 'DIPTANU MONDAL', 0, 4, 5, NULL, 4, 1, 3, 26, 52),
  ('SECA-028', '3rd Sem', 'Sec-A', 28, 0, '1.2071E+11', 'DONA GHOSH', 0, 9, 8, NULL, 6, 5, 2, 36, 72),
  ('SECA-029', '3rd Sem', 'Sec-A', 29, 0, '1.2071E+11', 'GOURAB DAS', 0, 1, 2, NULL, 1, 0, 1, 8, 16),
  ('SECA-030', '3rd Sem', 'Sec-A', 30, 0, '1.2071E+11', 'GOURAB DEY', 0, 7, 7, NULL, 5, 5, 1, 28, 56),
  ('SECA-031', '3rd Sem', 'Sec-A', 31, 0, '1.2071E+11', 'GOURAV MONDAL', 0, 2, 1, NULL, 2, 0, 0, 5, 10),
  ('SECA-032', '3rd Sem', 'Sec-A', 32, 0, '1.2071E+11', 'INDRANIL PROSAD BANERJEE', 0, 4, 4, NULL, 1, 2, 1, 15, 30),
  ('SECA-033', '3rd Sem', 'Sec-A', 33, 0, '1.2071E+11', 'ISITA KONAR', 1, 3, 4, NULL, 3, 3, 0, 13, 26),
  ('SECA-034', '3rd Sem', 'Sec-A', 34, 0, '1.2071E+11', 'JIT MANDAL', 0, 4, 3, NULL, 6, 5, 1, 22, 44),
  ('SECA-035', '3rd Sem', 'Sec-A', 35, 0, '1.2071E+11', 'KOUSHIKI ROY', 0, 6, 9, NULL, 6, 4, 3, 37, 74),
  ('SECA-036', '3rd Sem', 'Sec-A', 36, 0, '1.2071E+11', 'KRISHNENDU PRAMANIK', 0, 6, 8, NULL, 4, 3, 1, 25, 50),
  ('SECA-037', '3rd Sem', 'Sec-A', 37, 0, '1.2071E+11', 'KUNAL NANDI', 0, 2, 1, NULL, 3, 4, 0, 10, 20),
  ('SECA-038', '3rd Sem', 'Sec-A', 38, 0, '1.2071E+11', 'MANISHA KUMARI', 1, 3, 3, NULL, 4, 2, 2, 20, 40),
  ('SECA-039', '3rd Sem', 'Sec-A', 39, 0, '1.2071E+11', 'MANISHA NANDI', 0, 5, 6, NULL, 5, 4, 2, 28, 56),
  ('SECA-040', '3rd Sem', 'Sec-A', 40, 0, '1.2071E+11', 'MANOJ KUMAR YADAV', 0, 6, 6, NULL, 5, 4, 1, 25, 50),
  ('SECA-041', '3rd Sem', 'Sec-A', 41, 0, '1.2071E+11', 'MD MOINUL HAQUE', 0, 1, 3, NULL, 3, 3, 0, 10, 20),
  ('SECA-042', '3rd Sem', 'Sec-A', 42, 0, '1.2071E+11', 'MD WAQUAR ANSARI', 0, 5, 4, NULL, 3, 2, 1, 18, 36),
  ('SECA-043', '3rd Sem', 'Sec-A', 43, 1, '1.2071E+11', 'NANDITA DAS', 1, 4, 2, NULL, 5, 2, 0, 13, 26),
  ('SECB-001', '3rd Sem', 'Sec-B', 1,  0, '1.2071E+11', 'NEHA PATRA', 0, 2, 2, 0, 3, 2, 0, 9, 13),
  ('SECB-002', '3rd Sem', 'Sec-B', 2,  0, '1.2071E+11', 'NIRANJAN KUMAR', 0, 5, 1, 3, 3, 3, 1, 19, 28),
  ('SECB-003', '3rd Sem', 'Sec-B', 3,  0, '1.2071E+11', 'NITA MANDAL', 0, 4, 8, 5, 3, 4, 2, 32, 48),
  ('SECB-004', '3rd Sem', 'Sec-B', 4,  0, '1.2071E+11', 'NITESH SINGH', 0, 1, 3, 2, 1, 0, 0, 7, 10),
  ('SECB-005', '3rd Sem', 'Sec-B', 5,  0, '1.2071E+11', 'PALLABI DEY', 0, 3, 6, 7, 3, 1, 3, 32, 48),
  ('SECB-006', '3rd Sem', 'Sec-B', 6,  0, '1.2071E+11', 'PARTHO SARTHI GUIN', 0, 5, 4, 6, 5, 2, 1, 26, 39),
  ('SECB-007', '3rd Sem', 'Sec-B', 7,  0, '1.2071E+11', 'PIYUSH KUMAR SINGH', 0, 3, 6, 4, 3, 0, 1, 20, 30),
  ('SECB-008', '3rd Sem', 'Sec-B', 8,  0, '1.2071E+11', 'PRASHANTA MONDAL', 0, 0, 0, 0, 0, 0, 1, 4, 6),
  ('SECB-009', '3rd Sem', 'Sec-B', 9,  0, '1.2071E+11', 'PRASUN BAGDI', 0, 5, 7, 9, 6, 1, 2, 36, 54),
  ('SECB-010', '3rd Sem', 'Sec-B', 10, 0, '1.2071E+11', 'PRERANA CHAKRABORTY', 0, 5, 6, 6, 6, 1, 1, 28, 42),
  ('SECB-011', '3rd Sem', 'Sec-B', 11, 1, '1.2071E+11', 'PRIYANJALI GHOSH', 0, 4, 8, 5, 4, 4, 2, 33, 49),
  ('SECB-012', '3rd Sem', 'Sec-B', 12, 0, '1.2071E+11', 'PRIYANKA SARKAR', 0, 5, 8, 11, 3, 2, 3, 41, 61),
  ('SECB-013', '3rd Sem', 'Sec-B', 13, 0, '1.2071E+11', 'PRIYESH KUMAR GUPTA', 0, 4, 7, 7, 3, 2, 2, 31, 46),
  ('SECB-014', '3rd Sem', 'Sec-B', 14, 0, '1.2071E+11', 'RANADIP DAS', 0, 4, 4, 2, 2, 1, 1, 17, 25),
  ('SECB-015', '3rd Sem', 'Sec-B', 15, 0, '1.2071E+11', 'RIMPA BANERJEE', 0, 3, 5, 7, 3, 2, 1, 24, 36),
  ('SECB-016', '3rd Sem', 'Sec-B', 16, 0, '1.2071E+11', 'RITAMVAR GUHAROY', 0, 0, 0, 0, 0, 0, 0, 0, 0),
  ('SECB-017', '3rd Sem', 'Sec-B', 17, 0, '1.2071E+11', 'RITU MALICK', 0, 0, 0, 0, 0, 0, 0, 0, 0),
  ('SECB-018', '3rd Sem', 'Sec-B', 18, 0, '1.2071E+11', 'RUDRA RUP SINGHA', 0, 3, 9, 7, 2, 1, 3, 34, 51),
  ('SECB-019', '3rd Sem', 'Sec-B', 19, 0, '1.2071E+11', 'SANGITA DERE', 0, 6, 5, 3, 5, 3, 1, 26, 39),
  ('SECB-020', '3rd Sem', 'Sec-B', 20, 0, '1.2071E+11', 'SARMISTHA DEY', 0, 1, 6, 6, 3, 1, 2, 25, 37),
  ('SECB-021', '3rd Sem', 'Sec-B', 21, 0, '1.2071E+11', 'SAYAN CHATTERJEE', 0, 4, 9, 7, 4, 1, 3, 37, 55),
  ('SECB-022', '3rd Sem', 'Sec-B', 22, 0, '1.2071E+11', 'SAYAN PARIA', 0, 8, 8, 8, 5, 3, 2, 40, 60),
  ('SECB-023', '3rd Sem', 'Sec-B', 23, 0, '1.2071E+11', 'SAYAN SANYAL', 0, 5, 10, 11, 5, 4, 4, 51, 76),
  ('SECB-024', '3rd Sem', 'Sec-B', 24, 0, '1.2071E+11', 'SAYANDIP DAS', 0, 3, 7, 6, 2, 0, 2, 26, 39),
  ('SECB-025', '3rd Sem', 'Sec-B', 25, 0, '1.2071E+11', 'SHAMPA DEY', 1, 7, 8, 9, 3, 3, 4, 46, 69),
  ('SECB-026', '3rd Sem', 'Sec-B', 26, 0, '1.2071E+11', 'SHIVAM BHARTI', 0, 6, 6, 6, 5, 5, 0, 28, 42),
  ('SECB-027', '3rd Sem', 'Sec-B', 27, 0, '1.2071E+11', 'SHRUTI MAJI', 0, 4, 10, 11, 4, 2, 4, 47, 70),
  ('SECB-028', '3rd Sem', 'Sec-B', 28, 0, '1.2071E+11', 'SHUVA MONDAL', 0, 7, 5, 5, 6, 1, 1, 28, 42),
  ('SECB-029', '3rd Sem', 'Sec-B', 29, 0, '1.2071E+11', 'SHUVARANJAN SARKAR', 0, 5, 5, 4, 4, 2, 1, 24, 36),
  ('SECB-030', '3rd Sem', 'Sec-B', 30, 0, '1.2071E+11', 'SIDDHARTHA GUPTA', 0, 3, 5, 2, 2, 1, 1, 17, 25),
  ('SECB-031', '3rd Sem', 'Sec-B', 31, 0, '1.2071E+11', 'SILKY KUMARI BARNAWAL', 0, 1, 2, 0, 1, 0, 0, 4, 6),
  ('SECB-032', '3rd Sem', 'Sec-B', 32, 0, '1.2071E+11', 'SIMRAN MALLICK', 0, 7, 4, 2, 6, 4, 1, 27, 40),
  ('SECB-033', '3rd Sem', 'Sec-B', 33, 0, '1.2071E+11', 'SK MIRAJUDDIN', 0, 1, 5, 2, 2, 0, 0, 10, 15),
  ('SECB-034', '3rd Sem', 'Sec-B', 34, 0, '1.2071E+11', 'SOUVIK GANGULI', 0, 6, 8, 9, 6, 3, 2, 40, 60),
  ('SECB-035', '3rd Sem', 'Sec-B', 35, 0, '1.2071E+11', 'SUBHAJIT BANERJEE', 0, 4, 9, 9, 5, 1, 3, 40, 60),
  ('SECB-036', '3rd Sem', 'Sec-B', 36, 1, '1.2071E+11', 'SUDEEP KUMAR MAJI', 0, 0, 0, 0, 0, 0, 0, 0, 0),
  ('SECB-037', '3rd Sem', 'Sec-B', 37, 0, '1.2071E+11', 'SUDEEPTA BHAKAT', 0, 3, 1, 6, 3, 3, 1, 20, 30),
  ('SECB-038', '3rd Sem', 'Sec-B', 38, 0, '1.2071E+11', 'SUDIPTA GHOSH', 0, 1, 0, 2, 1, 0, 0, 4, 6),
  ('SECB-039', '3rd Sem', 'Sec-B', 39, 0, '1.2071E+11', 'SUMAN PAL', 0, 5, 7, 10, 3, 2, 3, 39, 58),
  ('SECB-040', '3rd Sem', 'Sec-B', 40, 1, '1.2071E+11', 'SUVAM KUNDU', 0, 6, 5, 5, 5, 2, 2, 31, 46),
  ('SECB-041', '3rd Sem', 'Sec-B', 41, 0, '1.2071E+11', 'SWATI VERMA', 0, 2, 2, 0, 3, 2, 0, 9, 13),
  ('SECB-042', '3rd Sem', 'Sec-B', 42, 0, '1.2071E+11', 'TANUSHRI BASURI', 0, 4, 9, 9, 5, 1, 3, 40, 60),
  ('SECB-043', '3rd Sem', 'Sec-B', 43, 0, '1.2071E+11', 'TITHI DEY', 0, 0, 1, 0, 1, 0, 0, 2, 3)
ON CONFLICT DO NOTHING;

-- Seed 1st Sem Section Attendance Records derived from 3rd Sem records
INSERT INTO section_attendance_records (
  id, semester, section, row_order, group_break_before, exam_roll_no, student_name, is_flagged_name,
  ca301, ca302, ca303, ca304, ca305, ca391, total_attended, percentage
)
SELECT
  '1S-' || r.id,
  '1st Sem',
  r.section,
  r.row_order,
  r.group_break_before,
  r.exam_roll_no,
  r.student_name,
  r.is_flagged_name,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca301_total, GREATEST(1, COALESCE(r.ca301, 0) + (r.row_order % 3))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca302_total, GREATEST(1, COALESCE(r.ca302, 0) + (((r.row_order + 1) % 3) - 1))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca303_total, GREATEST(1, ROUND(((r.percentage / 100.0) * s.ca303_total)::numeric)::INTEGER + (r.row_order % 2))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca304_total, GREATEST(1, COALESCE(r.ca304, 0) + (r.row_order % 2))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca305_total, GREATEST(0, COALESCE(r.ca305, 0) + (((r.row_order + 2) % 3) - 1))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca391_total, GREATEST(1, COALESCE(r.ca391, 0) + (r.row_order % 2))) END,
  0,
  0
FROM section_attendance_records r
JOIN section_attendance_sheets s ON s.semester = '1st Sem' AND s.section = r.section
WHERE r.semester = '3rd Sem'
ON CONFLICT DO NOTHING;

UPDATE section_attendance_records sar
SET
  total_attended = COALESCE(ca301, 0) + COALESCE(ca302, 0) + COALESCE(ca303, 0) + COALESCE(ca304, 0) + COALESCE(ca305, 0) + COALESCE(ca391, 0),
  percentage = LEAST(100, ROUND((
    (COALESCE(ca301, 0) + COALESCE(ca302, 0) + COALESCE(ca303, 0) + COALESCE(ca304, 0) + COALESCE(ca305, 0) + COALESCE(ca391, 0)) * 100.0
    / (SELECT total_classes FROM section_attendance_sheets WHERE semester = '1st Sem' AND section = sar.section)
  )::numeric)::INTEGER)
WHERE semester = '1st Sem';

-- Seed 2nd Sem Section Attendance Records derived from 3rd Sem records
INSERT INTO section_attendance_records (
  id, semester, section, row_order, group_break_before, exam_roll_no, student_name, is_flagged_name,
  ca301, ca302, ca303, ca304, ca305, ca391, total_attended, percentage
)
SELECT
  '2S-' || r.id,
  '2nd Sem',
  r.section,
  r.row_order,
  r.group_break_before,
  r.exam_roll_no,
  r.student_name,
  r.is_flagged_name,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca301_total, GREATEST(1, COALESCE(r.ca301, 0) + (((r.row_order + 1) % 3) - 1))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca302_total, GREATEST(1, COALESCE(r.ca302, 0) + (r.row_order % 2))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca303_total, GREATEST(1, ROUND(((r.percentage / 100.0) * s.ca303_total)::numeric)::INTEGER + ((r.row_order + 1) % 2))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca304_total, GREATEST(1, COALESCE(r.ca304, 0) + (((r.row_order + 2) % 3) - 1))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca305_total, GREATEST(0, COALESCE(r.ca305, 0) + (r.row_order % 2))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE LEAST(s.ca391_total, GREATEST(1, COALESCE(r.ca391, 0))) END,
  0,
  0
FROM section_attendance_records r
JOIN section_attendance_sheets s ON s.semester = '2nd Sem' AND s.section = r.section
WHERE r.semester = '3rd Sem'
ON CONFLICT DO NOTHING;

UPDATE section_attendance_records sar
SET
  total_attended = COALESCE(ca301, 0) + COALESCE(ca302, 0) + COALESCE(ca303, 0) + COALESCE(ca304, 0) + COALESCE(ca305, 0) + COALESCE(ca391, 0),
  percentage = LEAST(100, ROUND((
    (COALESCE(ca301, 0) + COALESCE(ca302, 0) + COALESCE(ca303, 0) + COALESCE(ca304, 0) + COALESCE(ca305, 0) + COALESCE(ca391, 0)) * 100.0
    / (SELECT total_classes FROM section_attendance_sheets WHERE semester = '2nd Sem' AND section = sar.section)
  )::numeric)::INTEGER)
WHERE semester = '2nd Sem';

-- Clean legacy demo placeholders (Migrations 008 & 009)
DELETE FROM students WHERE id IN ('STU-2026-002', 'STU-2026-003', 'STU-2026-004', 'STU-2026-087', 'STU-2026-088', 'STU-2026-089');
DELETE FROM users WHERE id IN ('USR-103135', 'USR-116051', 'USR-962922');

-- Insert 3rd Sem cohort students linked to section_attendance_records
INSERT INTO students (
  id, name, email, phone, department, year, semester, section, exam_roll_no, gpa, attendance, status, tuition_status, avatar, bio
)
SELECT
  'STU-3SEM-' || REPLACE(REPLACE(id, 'SECA-', 'A'), 'SECB-', 'B'),
  student_name,
  LOWER(REPLACE(student_name, ' ', '.')) || '.' || LOWER(REPLACE(section, '-', '')) || '.' || row_order || '@aura.edu',
  '',
  'Computer Science',
  '2nd Year',
  '3rd Sem • ' || section,
  section,
  exam_roll_no,
  0.00,
  percentage,
  CASE WHEN percentage < 50 THEN 'At Risk' ELSE 'Active' END,
  'Paid',
  CASE
    WHEN section = 'Sec-A' THEN 'data:image/svg+xml,%3Csvg xmlns=''http://www.w3.org/2000/svg'' viewBox=''0 0 100 100''%3E%3Ccircle cx=''50'' cy=''50'' r=''50'' fill=''%231e3a5f''/%3E%3Ccircle cx=''50'' cy=''38'' r=''18'' fill=''%2338bdf8''/%3E%3Cellipse cx=''50'' cy=''85'' rx=''28'' ry=''20'' fill=''%2338bdf8''/%3E%3C/svg%3E'
    ELSE 'data:image/svg+xml,%3Csvg xmlns=''http://www.w3.org/2000/svg'' viewBox=''0 0 100 100''%3E%3Ccircle cx=''50'' cy=''50'' r=''50'' fill=''%232e2000''/%3E%3Ccircle cx=''50'' cy=''38'' r=''18'' fill=''%23fbbf24''/%3E%3Cellipse cx=''50'' cy=''85'' rx=''28'' ry=''20'' fill=''%23fbbf24''/%3E%3C/svg%3E'
  END,
  '3rd Semester • ' || section || ' | Exam Roll No: ' || exam_roll_no
FROM section_attendance_records
WHERE semester = '3rd Sem'
ON CONFLICT DO NOTHING;

-- Insert 1st Sem & 2nd Sem cohort students (Migration 011)
INSERT INTO students (
  id, name, email, phone, department, year, semester, section, exam_roll_no, gpa, attendance, status, tuition_status, avatar, bio
)
SELECT
  'STU-1SEM-' || REPLACE(REPLACE(REPLACE(id, '1S-', ''), 'SECA-', 'A'), 'SECB-', 'B'),
  student_name,
  LOWER(REPLACE(student_name, ' ', '.')) || '.1sem.' || LOWER(REPLACE(section, '-', '')) || '.' || row_order || '@aura.edu',
  '',
  'Computer Science',
  '1st Year',
  '1st Sem • ' || section,
  section,
  exam_roll_no,
  0.00,
  percentage,
  CASE WHEN percentage < 50 THEN 'At Risk' ELSE 'Active' END,
  'Paid',
  CASE
    WHEN section = 'Sec-A' THEN 'data:image/svg+xml,%3Csvg xmlns=''http://www.w3.org/2000/svg'' viewBox=''0 0 100 100''%3E%3Ccircle cx=''50'' cy=''50'' r=''50'' fill=''%231e3a5f''/%3E%3Ccircle cx=''50'' cy=''38'' r=''18'' fill=''%2338bdf8''/%3E%3Cellipse cx=''50'' cy=''85'' rx=''28'' ry=''20'' fill=''%2338bdf8''/%3E%3C/svg%3E'
    ELSE 'data:image/svg+xml,%3Csvg xmlns=''http://www.w3.org/2000/svg'' viewBox=''0 0 100 100''%3E%3Ccircle cx=''50'' cy=''50'' r=''50'' fill=''%232e2000''/%3E%3Ccircle cx=''50'' cy=''38'' r=''18'' fill=''%23fbbf24''/%3E%3Cellipse cx=''50'' cy=''85'' rx=''28'' ry=''20'' fill=''%23fbbf24''/%3E%3C/svg%3E'
  END,
  '1st Semester • ' || section || ' | Exam Roll No: ' || exam_roll_no
FROM section_attendance_records
WHERE semester = '1st Sem'
ON CONFLICT DO NOTHING;

INSERT INTO students (
  id, name, email, phone, department, year, semester, section, exam_roll_no, gpa, attendance, status, tuition_status, avatar, bio
)
SELECT
  'STU-2SEM-' || REPLACE(REPLACE(REPLACE(id, '2S-', ''), 'SECA-', 'A'), 'SECB-', 'B'),
  student_name,
  LOWER(REPLACE(student_name, ' ', '.')) || '.2sem.' || LOWER(REPLACE(section, '-', '')) || '.' || row_order || '@aura.edu',
  '',
  'Computer Science',
  '1st Year',
  '2nd Sem • ' || section,
  section,
  exam_roll_no,
  0.00,
  percentage,
  CASE WHEN percentage < 50 THEN 'At Risk' ELSE 'Active' END,
  'Paid',
  CASE
    WHEN section = 'Sec-A' THEN 'data:image/svg+xml,%3Csvg xmlns=''http://www.w3.org/2000/svg'' viewBox=''0 0 100 100''%3E%3Ccircle cx=''50'' cy=''50'' r=''50'' fill=''%231e3a5f''/%3E%3Ccircle cx=''50'' cy=''38'' r=''18'' fill=''%2338bdf8''/%3E%3Cellipse cx=''50'' cy=''85'' rx=''28'' ry=''20'' fill=''%2338bdf8''/%3E%3C/svg%3E'
    ELSE 'data:image/svg+xml,%3Csvg xmlns=''http://www.w3.org/2000/svg'' viewBox=''0 0 100 100''%3E%3Ccircle cx=''50'' cy=''50'' r=''50'' fill=''%232e2000''/%3E%3Ccircle cx=''50'' cy=''38'' r=''18'' fill=''%23fbbf24''/%3E%3Cellipse cx=''50'' cy=''85'' rx=''28'' ry=''20'' fill=''%23fbbf24''/%3E%3C/svg%3E'
  END,
  '2nd Semester • ' || section || ' | Exam Roll No: ' || exam_roll_no
FROM section_attendance_records
WHERE semester = '2nd Sem'
ON CONFLICT DO NOTHING;

-- Link section_attendance_records.student_id to corresponding student rows
UPDATE section_attendance_records
SET student_id = 'STU-3SEM-' || REPLACE(REPLACE(id, 'SECA-', 'A'), 'SECB-', 'B')
WHERE semester = '3rd Sem' AND student_id IS NULL;

UPDATE section_attendance_records
SET student_id = 'STU-1SEM-' || REPLACE(REPLACE(REPLACE(id, '1S-', ''), 'SECA-', 'A'), 'SECB-', 'B')
WHERE semester = '1st Sem' AND student_id IS NULL;

UPDATE section_attendance_records
SET student_id = 'STU-2SEM-' || REPLACE(REPLACE(REPLACE(id, '2S-', ''), 'SECA-', 'A'), 'SECB-', 'B')
WHERE semester = '2nd Sem' AND student_id IS NULL;

-- Seed 3rd Sem CA Courses with updated Subject Names (Migrations 008, 010 & 012)
DELETE FROM courses WHERE id = 'CRS-273596' OR code = 'QC401';

INSERT INTO courses (
  id, code, title, department, credits, instructor, schedule, room, capacity, enrolled, level, semester
) VALUES
  ('CRS-CA301', 'CA-301', 'Data Science', 'Data Science', 4, 'Department Faculty', 'Mon / Wed 10:00 AM', 'CA Block 301', 90, 86, 'Undergraduate', '3rd Sem'),
  ('CRS-CA302', 'CA-302', 'Software Engineering', 'Software Engineering', 4, 'Department Faculty', 'Tue / Thu 10:00 AM', 'CA Block 302', 90, 86, 'Undergraduate', '3rd Sem'),
  ('CRS-CA303', 'CA-303', 'Computer Networks', 'Computer Networks', 4, 'Department Faculty', 'Mon / Fri 11:30 AM', 'CA Block 303', 90, 86, 'Undergraduate', '3rd Sem'),
  ('CRS-CA304', 'CA-304', 'Design & Analysis of Algorithm', 'Design & Analysis of Algorithm', 4, 'Department Faculty', 'Tue / Fri 01:30 PM', 'CA Block 304', 90, 86, 'Undergraduate', '3rd Sem'),
  ('CRS-CA305', 'CA-305', 'Cyber Security', 'Cyber Security', 3, 'Department Faculty', 'Wed / Thu 02:30 PM', 'CA Block 305', 90, 86, 'Undergraduate', '3rd Sem'),
  ('CRS-CA391', 'CA-391', 'Computer Lab (CA-391)', 'Data Science', 2, 'Lab Faculty', 'Friday 03:30 PM', 'Computing Lab 1', 90, 86, 'Undergraduate', '3rd Sem')
ON CONFLICT (id) DO NOTHING;

-- Enroll all 3rd Sem scholars into the 6 core subjects & keep enrolled count synced (Migration 013)
INSERT INTO course_enrollments (id, student_id, course_id)
SELECT
  'ENR-' || s.id || '-' || c.code,
  s.id,
  c.id
FROM students s
CROSS JOIN courses c
WHERE s.semester LIKE '3rd Sem%'
  AND c.id IN ('CRS-CA301', 'CRS-CA302', 'CRS-CA303', 'CRS-CA304', 'CRS-CA305', 'CRS-CA391')
ON CONFLICT DO NOTHING;

UPDATE courses
SET enrolled = (
  SELECT COUNT(*)
  FROM course_enrollments ce
  WHERE ce.course_id = courses.id
)
WHERE id IN ('CRS-CA301', 'CRS-CA302', 'CRS-CA303', 'CRS-CA304', 'CRS-CA305', 'CRS-CA391');
