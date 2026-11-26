-- Migration 011: Add 1st Sem and 2nd Sem Section Attendance & Student Records derived from 3rd Sem Data
-- (Keeps 3rd Sem records completely untouched)

-- 1. Seed 1st Sem & 2nd Sem Section Attendance Sheets
INSERT OR IGNORE INTO section_attendance_sheets (
  id, semester, section, ca301_total, ca302_total, ca303_total, ca304_total, ca305_total, ca391_total, total_classes
) VALUES
  ('SHEET-1SEM-SECA', '1st Sem', 'Sec-A', 12, 10, 11, 9, 8, 4, 54),
  ('SHEET-1SEM-SECB', '1st Sem', 'Sec-B', 12, 11, 12, 10, 7, 4, 56),
  ('SHEET-2SEM-SECA', '2nd Sem', 'Sec-A', 11, 12, 10, 9, 8, 4, 54),
  ('SHEET-2SEM-SECB', '2nd Sem', 'Sec-B', 11, 12, 13, 9, 7, 4, 56);

-- 2. Seed 1st Sem Section Attendance Records derived from each student's 3rd Sem record
INSERT OR IGNORE INTO section_attendance_records (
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
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca301_total, MAX(1, COALESCE(r.ca301, 0) + ((r.row_order % 3) - 0))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca302_total, MAX(1, COALESCE(r.ca302, 0) + (((r.row_order + 1) % 3) - 1))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca303_total, MAX(1, CAST(ROUND((r.percentage / 100.0) * s.ca303_total) AS INTEGER) + (r.row_order % 2))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca304_total, MAX(1, COALESCE(r.ca304, 0) + ((r.row_order % 2)))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca305_total, MAX(0, COALESCE(r.ca305, 0) + (((r.row_order + 2) % 3) - 1))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca391_total, MAX(1, COALESCE(r.ca391, 0) + (r.row_order % 2))) END,
  0,
  0
FROM section_attendance_records r
JOIN section_attendance_sheets s ON s.semester = '1st Sem' AND s.section = r.section
WHERE r.semester = '3rd Sem';

-- Compute exact 1st Sem total_attended & percentage from subject columns
UPDATE section_attendance_records
SET
  total_attended = COALESCE(ca301, 0) + COALESCE(ca302, 0) + COALESCE(ca303, 0) + COALESCE(ca304, 0) + COALESCE(ca305, 0) + COALESCE(ca391, 0),
  percentage = MIN(100, CAST(ROUND(
    (COALESCE(ca301, 0) + COALESCE(ca302, 0) + COALESCE(ca303, 0) + COALESCE(ca304, 0) + COALESCE(ca305, 0) + COALESCE(ca391, 0)) * 100.0
    / (SELECT total_classes FROM section_attendance_sheets WHERE semester = '1st Sem' AND section = section_attendance_records.section)
  ) AS INTEGER))
WHERE semester = '1st Sem';

-- 3. Seed 2nd Sem Section Attendance Records derived from each student's 3rd Sem record
INSERT OR IGNORE INTO section_attendance_records (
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
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca301_total, MAX(1, COALESCE(r.ca301, 0) + (((r.row_order + 1) % 3) - 1))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca302_total, MAX(1, COALESCE(r.ca302, 0) + ((r.row_order % 2)))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca303_total, MAX(1, CAST(ROUND((r.percentage / 100.0) * s.ca303_total) AS INTEGER) + ((r.row_order + 1) % 2))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca304_total, MAX(1, COALESCE(r.ca304, 0) + (((r.row_order + 2) % 3) - 1))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca305_total, MAX(0, COALESCE(r.ca305, 0) + (r.row_order % 2))) END,
  CASE WHEN r.total_attended = 0 THEN 0 ELSE MIN(s.ca391_total, MAX(1, COALESCE(r.ca391, 0))) END,
  0,
  0
FROM section_attendance_records r
JOIN section_attendance_sheets s ON s.semester = '2nd Sem' AND s.section = r.section
WHERE r.semester = '3rd Sem';

-- Compute exact 2nd Sem total_attended & percentage from subject columns
UPDATE section_attendance_records
SET
  total_attended = COALESCE(ca301, 0) + COALESCE(ca302, 0) + COALESCE(ca303, 0) + COALESCE(ca304, 0) + COALESCE(ca305, 0) + COALESCE(ca391, 0),
  percentage = MIN(100, CAST(ROUND(
    (COALESCE(ca301, 0) + COALESCE(ca302, 0) + COALESCE(ca303, 0) + COALESCE(ca304, 0) + COALESCE(ca305, 0) + COALESCE(ca391, 0)) * 100.0
    / (SELECT total_classes FROM section_attendance_sheets WHERE semester = '2nd Sem' AND section = section_attendance_records.section)
  ) AS INTEGER))
WHERE semester = '2nd Sem';

-- 4. Insert 1st Sem & 2nd Sem student cohort entries into students table linked to section_attendance_records
INSERT OR IGNORE INTO students (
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
WHERE semester = '1st Sem';

INSERT OR IGNORE INTO students (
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
WHERE semester = '2nd Sem';

-- Link 1st Sem and 2nd Sem section_attendance_records.student_id to their new student rows
UPDATE section_attendance_records
SET student_id = 'STU-1SEM-' || REPLACE(REPLACE(REPLACE(id, '1S-', ''), 'SECA-', 'A'), 'SECB-', 'B')
WHERE semester = '1st Sem' AND student_id IS NULL;

UPDATE section_attendance_records
SET student_id = 'STU-2SEM-' || REPLACE(REPLACE(REPLACE(id, '2S-', ''), 'SECA-', 'A'), 'SECB-', 'B')
WHERE semester = '2nd Sem' AND student_id IS NULL;

