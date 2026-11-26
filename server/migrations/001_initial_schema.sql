-- Migration 001: Initial Core Schema
-- AuraAcademy Student Management System

-- 1. Users / Authentication Accounts
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL,
  avatar TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Students / Scholars Directory
CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  department TEXT NOT NULL,
  year TEXT NOT NULL,
  semester TEXT DEFAULT 'Spring 2026',
  gpa REAL DEFAULT 0.00,
  attendance INTEGER DEFAULT 100,
  status TEXT DEFAULT 'Active',
  tuition_status TEXT DEFAULT 'Pending',
  avatar TEXT,
  bio TEXT DEFAULT '',
  guardian_name TEXT,
  guardian_relation TEXT,
  guardian_phone TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Course Modules Catalog
CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  credits INTEGER NOT NULL DEFAULT 3,
  instructor TEXT NOT NULL,
  instructor_avatar TEXT,
  schedule TEXT NOT NULL,
  room TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 40,
  enrolled INTEGER NOT NULL DEFAULT 0,
  level TEXT DEFAULT 'Undergraduate',
  semester TEXT DEFAULT 'Spring 2026',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Course Enrollments (Many-to-Many with Constraints)
CREATE TABLE IF NOT EXISTS course_enrollments (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(student_id, course_id),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- 5. Grades & Transcripts
CREATE TABLE IF NOT EXISTS grades (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  course_code TEXT NOT NULL,
  course_title TEXT NOT NULL,
  score INTEGER NOT NULL,
  grade TEXT NOT NULL,
  semester TEXT DEFAULT 'Spring 2026',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 6. Biometric / Roll-Call Attendance
CREATE TABLE IF NOT EXISTS attendance (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  student_id TEXT NOT NULL,
  status TEXT NOT NULL, -- 'Present', 'Late', 'Absent'
  recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(date, student_id),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 7. Invoices & Bursary
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  amount REAL NOT NULL,
  term TEXT NOT NULL DEFAULT 'Spring 2026',
  status TEXT NOT NULL DEFAULT 'Pending', -- 'Paid', 'Pending', 'Overdue'
  issue_date TEXT NOT NULL,
  due_date TEXT,
  paid_date TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 8. Campus Bulletins & Priority Notices
CREATE TABLE IF NOT EXISTS notices (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Academic',
  priority TEXT NOT NULL DEFAULT 'Normal',
  author TEXT NOT NULL DEFAULT 'Institutional Administration',
  date TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 9. Activity Event Audit Trail
CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  user_name TEXT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);
