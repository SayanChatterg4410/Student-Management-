import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { runMigrations } from './migrate.js';
import { generateInitialsAvatar } from '../src/lib/avatar.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure data directory exists
const dataDir = path.resolve(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'aura.db');
const db = new Database(dbPath);

// Enable WAL mode for high concurrent performance and foreign keys
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize database schema and run migrations
export function initDB() {
  runMigrations(db);
  db.exec(`
    -- Users / Institutional Accounts
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      avatar TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Students / Scholars Directory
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

    -- Grades & Academic Transcripts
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

    -- Attendance Logs
    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      student_id TEXT NOT NULL,
      status TEXT NOT NULL, -- 'Present', 'Late', 'Absent'
      recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(date, student_id),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    -- Academic Courses & Syllabi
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

    -- Course Enrollments Relationship (Many-to-Many between Students and Courses)
    CREATE TABLE IF NOT EXISTS course_enrollments (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, course_id),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    -- Campus Bulletins & Priority Notices
    CREATE TABLE IF NOT EXISTS notices (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Academic',
      priority TEXT NOT NULL DEFAULT 'Normal', -- 'High', 'Normal', 'Urgent'
      author TEXT NOT NULL DEFAULT 'Institutional Administration',
      date TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Tuition & Bursary Invoices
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

    -- Activity Event Audit Trail
    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      action TEXT NOT NULL,
      details TEXT NOT NULL,
      user_name TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Phase 2 Migrations: Ensure existing tables have newly added columns
  const studentCols = db.prepare("PRAGMA table_info(students)").all().map(c => c.name);
  if (!studentCols.includes('bio')) {
    db.exec("ALTER TABLE students ADD COLUMN bio TEXT DEFAULT ''");
  }

  const invoiceCols = db.prepare("PRAGMA table_info(invoices)").all().map(c => c.name);
  if (!invoiceCols.includes('due_date')) {
    db.exec("ALTER TABLE invoices ADD COLUMN due_date TEXT");
  }

  // Remove obsolete/insecure default demo accounts with hardcoded plaintext passwords
  db.prepare(`
    DELETE FROM users 
    WHERE id IN ('USR-ADMIN', 'USR-FACULTY', 'USR-STUDENT')
  `).run();

  // One-time security migration: Hash any remaining plaintext passwords using bcrypt
  const usersWithPlaintext = db.prepare('SELECT id, password FROM users').all();
  const updatePasswordStmt = db.prepare('UPDATE users SET password = ? WHERE id = ?');
  for (const u of usersWithPlaintext) {
    if (u.password && !u.password.startsWith('$2a$') && !u.password.startsWith('$2b$')) {
      const hashed = bcrypt.hashSync(u.password, 10);
      updatePasswordStmt.run(hashed, u.id);
    }
  }

  // Synchronize users and students tables so scholar names and records are always aligned
  const scholarUsers = db.prepare("SELECT id, name, email, avatar FROM users WHERE role = 'Scholar' OR role = 'Student'").all();
  for (const u of scholarUsers) {
    const existingStudent = db.prepare('SELECT id FROM students WHERE LOWER(email) = LOWER(?)').get(u.email);
    if (existingStudent) {
      db.prepare('UPDATE students SET name = ?, avatar = COALESCE(avatar, ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(u.name, u.avatar, existingStudent.id);
    } else {
      const countRow = db.prepare('SELECT COUNT(*) as count FROM students').get();
      const studentId = 'STU-2026-' + String(countRow.count + 1).padStart(3, '0');
      db.prepare(`
        INSERT INTO students (id, name, email, phone, department, year, semester, gpa, attendance, status, tuition_status, avatar, bio)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(studentId, u.name, u.email.toLowerCase(), '', 'Computer Science', '1st Year', 'Spring 2026', 0.00, 100, 'Active', 'Paid', u.avatar, 'Scholar enrolled in undergraduate curriculum with active standing.');
    }
  }

  // Migrate any legacy third-party Unsplash avatar URLs to offline SVG initials avatars
  const legacyUsers = db.prepare("SELECT id, name, role FROM users WHERE avatar LIKE '%images.unsplash.com%'").all();
  if (legacyUsers.length > 0) {
    const stmt = db.prepare('UPDATE users SET avatar = ? WHERE id = ?');
    for (const u of legacyUsers) {
      stmt.run(generateInitialsAvatar(u.name, u.role), u.id);
    }
  }
  const legacyStudents = db.prepare("SELECT id, name FROM students WHERE avatar LIKE '%images.unsplash.com%'").all();
  if (legacyStudents.length > 0) {
    const stmt = db.prepare('UPDATE students SET avatar = ? WHERE id = ?');
    for (const s of legacyStudents) {
      stmt.run(generateInitialsAvatar(s.name, 'scholar'), s.id);
    }
  }
  const legacyCourses = db.prepare("SELECT id, instructor FROM courses WHERE instructor_avatar LIKE '%images.unsplash.com%'").all();
  if (legacyCourses.length > 0) {
    const stmt = db.prepare('UPDATE courses SET instructor_avatar = ? WHERE id = ?');
    for (const c of legacyCourses) {
      stmt.run(generateInitialsAvatar(c.instructor || 'Faculty Lead', 'faculty'), c.id);
    }
  }

  // Provision initial administrator ONLY if configured via environment variables
  // and no administrative account currently exists
  const initialAdminEmail = process.env.INITIAL_ADMIN_EMAIL;
  const initialAdminPassword = process.env.INITIAL_ADMIN_PASSWORD;

  if (initialAdminEmail && initialAdminPassword) {
    const adminCheck = db.prepare(`
      SELECT id FROM users 
      WHERE LOWER(email) = LOWER(?)
    `).get(initialAdminEmail.trim());

    if (!adminCheck) {
      const adminId = 'USR-ADMIN-' + Math.random().toString(36).substring(2, 8).toUpperCase();
      const adminName = process.env.INITIAL_ADMIN_NAME || 'Dean Sterling';
      const hashedPassword = bcrypt.hashSync(initialAdminPassword, 10);
      const avatar = generateInitialsAvatar(adminName, 'admin');

      db.prepare(`
        INSERT INTO users (id, name, email, password, role, avatar)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        adminId,
        adminName,
        initialAdminEmail.trim().toLowerCase(),
        hashedPassword,
        'System Administrator',
        avatar
      );
      console.log(`[Security] Provisioned configured initial administrator: ${initialAdminEmail}`);
    }
  }

  // Provision initial teacher/faculty ONLY if configured via environment variables
  const initialTeacherEmail = process.env.INITIAL_TEACHER_EMAIL;
  const initialTeacherPassword = process.env.INITIAL_TEACHER_PASSWORD;
  if (initialTeacherEmail && initialTeacherPassword) {
    const teacherCheck = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(initialTeacherEmail.trim());
    if (!teacherCheck) {
      const teacherId = 'USR-FACULTY-' + Math.random().toString(36).substring(2, 8).toUpperCase();
      const teacherName = process.env.INITIAL_TEACHER_NAME || 'Prof. Alistair Vance';
      const hashedPassword = bcrypt.hashSync(initialTeacherPassword, 10);
      const avatar = generateInitialsAvatar(teacherName, 'faculty');
      db.prepare(`
        INSERT INTO users (id, name, email, password, role, avatar)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(teacherId, teacherName, initialTeacherEmail.trim().toLowerCase(), hashedPassword, 'Faculty', avatar);
      console.log(`[Security] Provisioned configured initial faculty: ${initialTeacherEmail}`);
    }
  }
}

// Automatically initialize schema when imported
initDB();

export default db;
