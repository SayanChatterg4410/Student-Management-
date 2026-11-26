-- Migration 008: Sync 3rd Sem Sec-A & Sec-B Students and CA-301..CA-391 Courses into Main Directory

-- 1. Remove earlier unlinked placeholder/test scholar rows so the directory reflects real 3rd Sem students
DELETE FROM students WHERE id IN ('STU-2026-002', 'STU-2026-003', 'STU-2026-004');

-- 2. Align Sayan Chatterjee (STU-2026-001) with his real Sec-B record (55% attendance, 37/67 classes)
UPDATE students
SET
  name = 'SAYAN CHATTERJEE',
  department = 'Computer Science',
  year = '2nd Year',
  semester = '3rd Sem • Sec-B',
  section = 'Sec-B',
  exam_roll_no = '1.2071E+11',
  attendance = 55,
  status = 'Active',
  bio = '3rd Semester • Sec-B | Exam Roll No: 1.2071E+11',
  updated_at = CURRENT_TIMESTAMP
WHERE id = 'STU-2026-001';

UPDATE section_attendance_records
SET student_id = 'STU-2026-001'
WHERE id = 'SECB-021'
  AND EXISTS (SELECT 1 FROM students WHERE id = 'STU-2026-001');

-- 3. Insert all 3rd Sem Sec-A and Sec-B students from section_attendance_records into students
INSERT OR IGNORE INTO students (
  id,
  name,
  email,
  phone,
  department,
  year,
  semester,
  section,
  exam_roll_no,
  gpa,
  attendance,
  status,
  tuition_status,
  avatar,
  bio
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
WHERE id != 'SECB-021'
   OR NOT EXISTS (SELECT 1 FROM students WHERE id = 'STU-2026-001');

-- 4. Link every section_attendance_records row to its corresponding students.id
UPDATE section_attendance_records
SET student_id = 'STU-3SEM-' || REPLACE(REPLACE(id, 'SECA-', 'A'), 'SECB-', 'B')
WHERE student_id IS NULL;

-- 5. Seed 3rd Semester CA Courses (CA-301 through CA-391)
INSERT OR IGNORE INTO courses (
  id, code, title, department, credits, instructor, schedule, room, capacity, enrolled, level, semester
) VALUES
  ('CRS-CA301', 'CA-301', 'Computer Architecture & Organization (CA-301)', 'Computer Science', 4, 'Department Faculty', 'Mon / Wed 10:00 AM', 'CA Block 301', 90, 86, 'Undergraduate', '3rd Sem'),
  ('CRS-CA302', 'CA-302', 'Data Structures & Algorithms (CA-302)', 'Computer Science', 4, 'Department Faculty', 'Tue / Thu 10:00 AM', 'CA Block 302', 90, 86, 'Undergraduate', '3rd Sem'),
  ('CRS-CA303', 'CA-303', 'Object-Oriented Programming (CA-303)', 'Computer Science', 4, 'Department Faculty', 'Mon / Fri 11:30 AM', 'CA Block 303', 90, 86, 'Undergraduate', '3rd Sem'),
  ('CRS-CA304', 'CA-304', 'Database Management Systems (CA-304)', 'Computer Science', 4, 'Department Faculty', 'Tue / Fri 01:30 PM', 'CA Block 304', 90, 86, 'Undergraduate', '3rd Sem'),
  ('CRS-CA305', 'CA-305', 'Operating Systems & Architecture (CA-305)', 'Computer Science', 3, 'Department Faculty', 'Wed / Thu 02:30 PM', 'CA Block 305', 90, 86, 'Undergraduate', '3rd Sem'),
  ('CRS-CA391', 'CA-391', 'Computer Programming Laboratory (CA-391)', 'Computer Science', 2, 'Lab Faculty', 'Friday 03:30 PM', 'Computing Lab 1', 90, 86, 'Undergraduate', '3rd Sem');

