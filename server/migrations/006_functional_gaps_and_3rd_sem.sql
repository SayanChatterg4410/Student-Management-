-- Migration 006: Functional Gaps & 3rd Sem Section-Wise Attendance Register
-- 1. Password Reset Tokens
CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at DATETIME NOT NULL,
  used INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_password_resets_email ON password_resets(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_password_resets_expires_at ON password_resets(expires_at);

-- 2. Section-Wise Attendance Header Metadata (ATTENDANCE 3RD SEM.xlsx)
CREATE TABLE IF NOT EXISTS section_attendance_sheets (
  id TEXT PRIMARY KEY,
  semester TEXT NOT NULL DEFAULT '3rd Sem',
  section TEXT NOT NULL,
  ca301_total INTEGER,
  ca302_total INTEGER,
  ca303_total INTEGER,
  ca304_total INTEGER,
  ca305_total INTEGER,
  ca391_total INTEGER,
  total_classes INTEGER NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(semester, section)
);

-- 3. Section-Wise Student Attendance Records
CREATE TABLE IF NOT EXISTS section_attendance_records (
  id TEXT PRIMARY KEY,
  semester TEXT NOT NULL DEFAULT '3rd Sem',
  section TEXT NOT NULL,
  row_order INTEGER NOT NULL DEFAULT 0,
  group_break_before INTEGER NOT NULL DEFAULT 0,
  exam_roll_no TEXT NOT NULL DEFAULT '1.2071E+11',
  student_name TEXT NOT NULL,
  is_flagged_name INTEGER NOT NULL DEFAULT 0,
  ca301 INTEGER,
  ca302 INTEGER,
  ca303 INTEGER,
  ca304 INTEGER,
  ca305 INTEGER,
  ca391 INTEGER,
  total_attended INTEGER NOT NULL DEFAULT 0,
  percentage INTEGER NOT NULL DEFAULT 0,
  student_id TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(semester, section, student_name)
);

CREATE INDEX IF NOT EXISTS idx_section_att_section ON section_attendance_records(semester, section, row_order);
CREATE INDEX IF NOT EXISTS idx_section_att_name ON section_attendance_records(LOWER(student_name));

-- Seed Section Headers from ATTENDANCE 3RD SEM.xlsx
INSERT OR IGNORE INTO section_attendance_sheets (
  id, semester, section, ca301_total, ca302_total, ca303_total, ca304_total, ca305_total, ca391_total, total_classes
) VALUES
  ('SHEET-3SEM-SECA', '3rd Sem', 'Sec-A', 10, 11, NULL, 9, 8, 3, 50),
  ('SHEET-3SEM-SECB', '3rd Sem', 'Sec-B', 10, 12, 14, 9, 6, 4, 67);

-- Seed Exact Sec-A Records (43 Scholars)
INSERT OR IGNORE INTO section_attendance_records (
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
  ('SECA-043', '3rd Sem', 'Sec-A', 43, 1, '1.2071E+11', 'NANDITA DAS', 1, 4, 2, NULL, 5, 2, 0, 13, 26);

-- Seed Exact Sec-B Records (43 Scholars)
INSERT OR IGNORE INTO section_attendance_records (
  id, semester, section, row_order, group_break_before, exam_roll_no, student_name, is_flagged_name,
  ca301, ca302, ca303, ca304, ca305, ca391, total_attended, percentage
) VALUES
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
  ('SECB-043', '3rd Sem', 'Sec-B', 43, 0, '1.2071E+11', 'TITHI DEY', 0, 0, 1, 0, 1, 0, 0, 2, 3);

