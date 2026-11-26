import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import db from './db.js';
import {
  checkDatabaseHealth,
  queryAll as dbQueryAll,
  queryGet as dbQueryGet,
  executeWrite as dbExecuteWrite,
  withTransaction as dbWithTransaction
} from './postgres-adapter.js';
import {
  hashPassword,
  comparePassword,
  generateToken,
  authenticateToken,
  requireRole,
  normalizeRole
} from './auth.js';
import {
  requestCorrelationMiddleware,
  httpLoggerMiddleware,
  getMetricsSnapshot,
  logger
} from './logger.js';
import { errorHandler } from './errors.js';
import {
  validate,
  loginSchema,
  registerSchema,
  createTeacherSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateAvatarSchema,
  createStudentSchema,
  updateStudentSchema,
  importStudentsSchema,
  createGradeSchema,
  updateGradeSchema,
  markAttendanceSchema,
  bulkAttendanceSchema,
  createCourseSchema,
  createNoticeSchema,
  createInvoiceSchema,
  payInvoiceSchema,
  updateSettingsSchema,
  dispatchAttendanceWarningSchema,
  enrollStudentSchema,
  updateSectionAttendanceSchema,
  updateSectionMetaSchema
} from './validators.js';
import { logAudit, getAuditLogs } from './audit.js';
import {
  sendEmail,
  sendAttendanceWarningEmail,
  sendPaymentReceiptEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail
} from './email.js';
import {
  createNotification,
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  evaluateStudentThresholdAlerts,
  scanInstitutionalAlerts
} from './notifications.js';
import { getSettings, updateSettings } from './settings.js';
import { createDatabaseBackup } from './backup.js';
import { generateInitialsAvatar, getSafeAvatar } from '../src/lib/avatar.js';

dotenv.config();

const app = express();

// Trust single reverse-proxy hop (Render/Railway/Nginx) so req.ip & auth rate limits identify clients accurately
app.set('trust proxy', 1);

// Response compression (Gzip/Deflate/Brotli) for API and static assets
app.use(compression());

// Hardened HTTP security headers with CSP tuned for React/Vite/Canvas/SVG/Google Fonts
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'", 'ws:', 'wss:', 'http://localhost:3000', 'http://127.0.0.1:3000'],
      frameSrc: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: null
    }
  },
  crossOriginEmbedderPolicy: false
}));

// Request Correlation ID & Telemetry Access Logging
app.use(requestCorrelationMiddleware);
app.use(httpLoggerMiddleware);

// -------------------------------------------------------------
// RESTRICTED CORS CONFIGURATION
// -------------------------------------------------------------
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173')
  .split(',')
  .map(s => s.trim());

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g., local server calls, same-origin, curl)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('CORS policy: Access from this origin is not permitted.'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '3mb' }));

// Helper: Convert numerical score (0-100) to Letter Grade and Grade Points
function calculateGrade(score) {
  const num = Number(score);
  if (num >= 93) return { grade: 'A', points: 4.0 };
  if (num >= 90) return { grade: 'A-', points: 3.7 };
  if (num >= 87) return { grade: 'B+', points: 3.3 };
  if (num >= 83) return { grade: 'B', points: 3.0 };
  if (num >= 80) return { grade: 'B-', points: 2.7 };
  if (num >= 75) return { grade: 'C+', points: 2.3 };
  if (num >= 70) return { grade: 'C', points: 2.0 };
  return { grade: 'F', points: 0.0 };
}

// Helper: Standard ISO Date (YYYY-MM-DD) avoiding timezone shifting
function getISODate(d = new Date()) {
  const date = typeof d === 'string' ? new Date(d) : d;
  if (isNaN(date.getTime())) return new Date().toISOString().split('T')[0];
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateValue(val) {
  if (!val) return val;
  if (val instanceof Date) return getISODate(val);
  return String(val);
}

// Helper: Recalculate student GPA from real grade records
async function recomputeStudentGPA(studentId, tx = null) {
  const runAll = tx ? tx.queryAll : (sql, params) => dbQueryAll(db, sql, params);
  const runExec = tx ? tx.execute : (sql, params) => dbExecuteWrite(db, sql, params);

  const grades = await runAll('SELECT score FROM grades WHERE student_id = ?', [studentId]);
  if (grades.length === 0) {
    await runExec('UPDATE students SET gpa = 0.00, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [studentId]);
    return 0.00;
  }

  let totalPoints = 0;
  for (const g of grades) {
    totalPoints += calculateGrade(g.score).points;
  }
  const newGpa = Number((totalPoints / grades.length).toFixed(2));
  await runExec('UPDATE students SET gpa = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [newGpa, studentId]);
  return newGpa;
}

// Helper: Recalculate student attendance percentage incrementally from section baseline + daily roll call records
async function recomputeStudentAttendance(studentId, tx = null) {
  const runGet = tx ? tx.queryGet : (sql, params) => dbQueryGet(db, sql, params);
  const runAll = tx ? tx.queryAll : (sql, params) => dbQueryAll(db, sql, params);
  const runExec = tx ? tx.execute : (sql, params) => dbExecuteWrite(db, sql, params);

  const sectionRow = await runGet(
    `
      SELECT sar.total_attended, COALESCE(sas.total_classes, 50) AS total_classes
      FROM section_attendance_records sar
      LEFT JOIN section_attendance_sheets sas
        ON sas.semester = sar.semester AND sas.section = sar.section
      WHERE sar.student_id = ?
      ORDER BY sar.updated_at DESC
      LIMIT 1
    `,
    [studentId]
  );

  const records = await runAll('SELECT status FROM attendance WHERE student_id = ?', [studentId]);
  const baseAttended = sectionRow ? Number(sectionRow.total_attended || 0) : 0;
  const baseTotal = sectionRow ? Number(sectionRow.total_classes || 50) : 0;

  const presentCount = records.filter(r => r.status === 'Present').length;
  const lateCount = records.filter(r => r.status === 'Late').length;
  const dailyWeighted = presentCount + (lateCount * 0.5);
  const dailyTotal = records.length;

  const totalSessions = baseTotal + dailyTotal;
  if (totalSessions === 0) {
    const existing = await runGet('SELECT attendance FROM students WHERE id = ?', [studentId]);
    const preserved = existing && existing.attendance !== null && existing.attendance !== undefined
      ? Number(existing.attendance)
      : 100;
    await runExec('UPDATE students SET attendance = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [preserved, studentId]);
    return preserved;
  }

  const percent = Math.min(100, Math.round(((baseAttended + dailyWeighted) / totalSessions) * 100));
  if (sectionRow) {
    const syncedStatus = percent < 50 ? 'At Risk' : 'Active';
    await runExec(
      'UPDATE students SET attendance = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [percent, syncedStatus, studentId]
    );
  } else {
    await runExec('UPDATE students SET attendance = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [percent, studentId]);
  }
  return percent;
}

// Helper: Format student entity ensuring guardian, semester, bio, and grades are properly shaped
async function formatStudent(s) {
  if (!s) return null;
  const grades = await dbQueryAll(
    db,
    'SELECT id, course_code as code, course_title as title, score, grade, semester, created_at FROM grades WHERE student_id = ? ORDER BY created_at DESC',
    [s.id]
  );
  s.grades = grades;
  s.gpa = Number(s.gpa || 0);
  s.attendance = s.attendance !== null && s.attendance !== undefined ? Number(s.attendance) : 100;
  s.bio = s.bio || '';
  s.semester = s.semester || 'Spring 2026';
  s.guardian = {
    name: s.guardian_name || '',
    relation: s.guardian_relation || 'Parent',
    phone: s.guardian_phone || ''
  };
  return s;
}

// Helper: Format invoice with both camelCase and snake_case properties
function formatInvoice(inv) {
  if (!inv) return null;
  const dueDate = formatDateValue(inv.due_date || inv.issue_date || getISODate());
  const issueDate = formatDateValue(inv.issue_date || getISODate());
  const paidDate = inv.paid_date ? formatDateValue(inv.paid_date) : null;
  const description = inv.term || 'Tuition Fee';
  const amount = Number(inv.amount || 0);
  return {
    ...inv,
    amount,
    // CamelCase fields for frontend convenience
    studentId: inv.student_id,
    studentName: inv.student_name,
    dueDate,
    issueDate,
    paidDate,
    paymentMethod: inv.payment_method || null,
    transactionId: inv.transaction_id || null,
    receiptNumber: inv.receipt_number || null,
    description,
    term: description,
    // SnakeCase fields for SQLite / API consistency
    student_id: inv.student_id,
    student_name: inv.student_name,
    due_date: dueDate,
    issue_date: issueDate,
    paid_date: paidDate,
    payment_method: inv.payment_method || null,
    transaction_id: inv.transaction_id || null,
    receipt_number: inv.receipt_number || null
  };
}

// -------------------------------------------------------------
// 1. AUTHENTICATION ROUTES (Real Authentication, Passwords Hashed, JWT)
// -------------------------------------------------------------

// Production-only brute-force protection for auth endpoints (keeps local dev/test frictionless)
function createProductionAuthLimiter({ max = 10, windowMs = 15 * 60 * 1000, skipSuccessfulRequests = false, message }) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests,
    skip: () => process.env.NODE_ENV !== 'production',
    handler: (req, res) => {
      logger.warn('Auth rate limit exceeded', {
        requestId: req.requestId,
        path: req.originalUrl,
        ip: req.ip
      });
      return res.status(429).json({
        error: message || 'Too many authentication attempts. Please wait 15 minutes and try again.',
        code: 'RATE_LIMIT_EXCEEDED'
      });
    }
  });
}

// Only counts failed login attempts so valid sign-ins never lock out legitimate users
const loginLimiter = createProductionAuthLimiter({
  max: 10,
  skipSuccessfulRequests: true,
  message: 'Too many failed sign-in attempts from this IP. Please try again in 15 minutes.'
});

// Guards account creation, password reset OTP requests, and reset code verification in production
const authRecoveryLimiter = createProductionAuthLimiter({
  max: 10,
  skipSuccessfulRequests: false,
  message: 'Too many authentication requests from this IP. Please try again in 15 minutes.'
});

app.post('/api/auth/login', loginLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await dbQueryGet(
      db,
      'SELECT id, name, email, role, avatar, password FROM users WHERE LOWER(email) = LOWER(?)',
      [email.trim()]
    );
    if (!user) {
      await logAudit(req, {
        action: 'LOGIN_FAILED',
        entityType: 'AUTH',
        details: { email: email.trim(), reason: 'Account not found' }
      });
      return res.status(401).json({ error: 'Invalid credentials. Please verify your email and password.' });
    }

    // Compare with bcrypt hash
    const isValid = await comparePassword(password, user.password);
    if (!isValid) {
      await logAudit(req, {
        action: 'LOGIN_FAILED',
        entityType: 'AUTH',
        entityId: user.id,
        details: { email: user.email, reason: 'Invalid password' }
      });
      return res.status(401).json({ error: 'Invalid credentials. Please verify your email and password.' });
    }

    let studentId = null;
    if (normalizeRole(user.role) === 'Scholar') {
      const studentMatch = await dbQueryGet(db, 'SELECT id, name FROM students WHERE LOWER(email) = LOWER(?)', [user.email]);
      if (studentMatch) {
        studentId = studentMatch.id;
        if (studentMatch.name !== user.name) {
          await dbExecuteWrite(db, 'UPDATE students SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [user.name, studentMatch.id]);
        }
      } else {
        const countRow = await dbQueryGet(db, 'SELECT COUNT(*) as count FROM students');
        studentId = `STU-2026-${String(Number(countRow?.count || 0) + 1).padStart(3, '0')}`;
        await dbExecuteWrite(
          db,
          `
            INSERT INTO students (id, name, email, phone, department, year, semester, gpa, attendance, status, tuition_status, avatar, bio)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          [studentId, user.name, user.email.toLowerCase(), '', 'Computer Science', '1st Year', 'Spring 2026', 0.00, 100, 'Active', 'Paid', user.avatar, 'Scholar enrolled in academic curriculum.']
        );
      }
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      studentId
    };

    // Issue cryptographic server-side JWT session token
    const token = generateToken(sessionUser);

    await logAudit(req, {
      action: 'USER_LOGIN',
      entityType: 'AUTH',
      entityId: user.id,
      details: { email: user.email, role: user.role },
      userId: user.id,
      userEmail: user.email,
      userRole: user.role
    });

    return res.json({
      success: true,
      token,
      user: sessionUser
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/register', authRecoveryLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, role, facultyCode } = req.body;

    // Disallow public Admin registration; allow Teacher/Faculty registration only with valid Faculty Authorization Code
    const canonicalRequestedRole = normalizeRole(role);
    if (canonicalRequestedRole === 'Admin') {
      return res.status(403).json({
        error: 'Public registration is restricted. Administrative accounts must be provisioned internally.'
      });
    }

    if (canonicalRequestedRole === 'Faculty') {
      const settings = await getSettings();
      const expectedCode = (process.env.FACULTY_INVITE_CODE || settings.faculty_invite_code || 'AURA-FACULTY-2026').trim();
      if (!facultyCode || facultyCode.trim() !== expectedCode) {
        return res.status(403).json({
          error: 'Invalid Faculty Authorization Code. Request an invite code from your Campus Administrator.'
        });
      }
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await dbQueryGet(db, 'SELECT id FROM users WHERE LOWER(email) = ?', [normalizedEmail]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email address already exists.' });
    }

    const isFacultyReg = canonicalRequestedRole === 'Faculty';
    const id = `${isFacultyReg ? 'USR-FAC' : 'USR'}-${Date.now().toString().slice(-6)}`;
    const userRole = isFacultyReg ? 'Faculty' : 'Scholar';
    const avatar = generateInitialsAvatar(name.trim(), userRole);

    // Hash password with bcrypt before database insertion
    const hashedPassword = await hashPassword(password);

    await dbExecuteWrite(
      db,
      `
        INSERT INTO users (id, name, email, password, role, avatar)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      [id, name.trim(), normalizedEmail, hashedPassword, userRole, avatar]
    );

    // Automatically insert or sync student directory record ONLY for Scholars
    let studentId = null;
    if (!isFacultyReg) {
      const existingStudent = await dbQueryGet(db, 'SELECT id FROM students WHERE LOWER(email) = ?', [normalizedEmail]);
      if (existingStudent) {
        studentId = existingStudent.id;
        await dbExecuteWrite(db, 'UPDATE students SET name = ?, avatar = COALESCE(avatar, ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?', [name.trim(), avatar, studentId]);
      } else {
        const countRow = await dbQueryGet(db, 'SELECT COUNT(*) as count FROM students');
        studentId = `STU-2026-${String(Number(countRow?.count || 0) + 1).padStart(3, '0')}`;
        await dbExecuteWrite(
          db,
          `
            INSERT INTO students (id, name, email, phone, department, year, semester, gpa, attendance, status, tuition_status, avatar, bio)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          [studentId, name.trim(), normalizedEmail, '', 'Computer Science', '1st Year', 'Spring 2026', 0.00, 100, 'Active', 'Paid', avatar, 'Scholar enrolled in academic curriculum.']
        );
      }
    }

    const newUser = { id, name: name.trim(), email: normalizedEmail, role: userRole, avatar, studentId };
    const token = generateToken(newUser);

    await logAudit(req, {
      action: isFacultyReg ? 'TEACHER_REGISTERED' : 'USER_REGISTERED',
      entityType: 'AUTH',
      entityId: id,
      details: { email: normalizedEmail, role: userRole },
      userId: id,
      userEmail: normalizedEmail,
      userRole
    });

    return res.status(201).json({
      success: true,
      token,
      user: newUser
    });
  } catch (err) {
    next(err);
  }
});

// Authenticated session verification endpoint
app.get('/api/auth/me', authenticateToken, (req, res) => {
  return res.json({
    success: true,
    user: req.user
  });
});

// Self-service password reset: step 1 (request 6-digit verification code)
app.post('/api/auth/forgot-password', authRecoveryLimiter, validate(forgotPasswordSchema), async (req, res, next) => {
  try {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const user = await dbQueryGet(db, 'SELECT id, name, email FROM users WHERE LOWER(email) = ?', [normalizedEmail]);

    if (!user) {
      // Do not reveal account existence
      return res.json({
        success: true,
        message: 'If an institutional account exists for this email, a verification code has been dispatched.'
      });
    }

    const resetCode = String(crypto.randomInt(100000, 1000000));
    const tokenHash = crypto.createHash('sha256').update(`${user.email.toLowerCase()}:${resetCode}`).digest('hex');
    const resetId = `RST-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    // Invalidate previous active reset tokens for this user
    await dbWithTransaction(db, async (tx) => {
      await tx.execute('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0', [user.id]);
      await tx.execute(
        `
          INSERT INTO password_resets (id, user_id, email, token_hash, expires_at, used)
          VALUES (?, ?, ?, ?, ?, 0)
        `,
        [resetId, user.id, user.email.toLowerCase(), tokenHash, expiresAt]
      );
    });

    const emailResult = await sendPasswordResetEmail({
      to: user.email,
      userName: user.name,
      resetCode,
      expiresMinutes: 15
    });

    await logAudit(req, {
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'AUTH',
      entityId: user.id,
      details: { email: user.email, simulated: emailResult.simulated },
      userId: user.id,
      userEmail: user.email
    });

    return res.json({
      success: true,
      message: 'If an institutional account exists for this email, a verification code has been dispatched.',
      simulated: emailResult.simulated,
      ...(emailResult.simulated ? { devResetCode: resetCode } : {})
    });
  } catch (err) {
    next(err);
  }
});

// Self-service password reset: step 2 (verify code and set new password)
app.post('/api/auth/reset-password', authRecoveryLimiter, validate(resetPasswordSchema), async (req, res, next) => {
  try {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const { code, newPassword } = req.body;
    const tokenHash = crypto.createHash('sha256').update(`${normalizedEmail}:${code.trim()}`).digest('hex');

    const record = await dbQueryGet(
      db,
      `
        SELECT * FROM password_resets
        WHERE LOWER(email) = ? AND token_hash = ? AND used = 0
        ORDER BY created_at DESC
        LIMIT 1
      `,
      [normalizedEmail, tokenHash]
    );

    if (!record || new Date(record.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Invalid or expired verification code.' });
    }

    const hashedPassword = await hashPassword(newPassword);
    await dbWithTransaction(db, async (tx) => {
      await tx.execute('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, record.user_id]);
      await tx.execute('UPDATE password_resets SET used = 1 WHERE id = ?', [record.id]);
    });

    await logAudit(req, {
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'AUTH',
      entityId: record.user_id,
      details: { email: normalizedEmail },
      userId: record.user_id,
      userEmail: normalizedEmail
    });

    return res.json({
      success: true,
      message: 'Password updated successfully. You may now sign in with your new credentials.'
    });
  } catch (err) {
    next(err);
  }
});

// Authenticated user password change
app.put('/api/auth/password', authenticateToken, validate(changePasswordSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await dbQueryGet(db, 'SELECT id, email, password FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    const isValid = await comparePassword(currentPassword, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const hashed = await hashPassword(newPassword);
    await dbExecuteWrite(db, 'UPDATE users SET password = ? WHERE id = ?', [hashed, user.id]);

    await logAudit(req, {
      action: 'PASSWORD_CHANGED',
      entityType: 'AUTH',
      entityId: user.id,
      details: { email: user.email }
    });

    return res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
});

// Persist profile avatar in database (users + matching student record)
async function handleAvatarUpdate(req, res, next) {
  try {
    const targetUserId = req.params.id || req.user.id;
    const isSelf = targetUserId === req.user.id;
    const isAdminUser = (req.user.canonicalRole || normalizeRole(req.user.role)) === 'Admin';

    if (!isSelf && !isAdminUser) {
      return res.status(403).json({ error: 'Access denied: you may only update your own profile picture.' });
    }

    const targetUser = await dbQueryGet(db, 'SELECT id, email FROM users WHERE id = ?', [targetUserId]);
    if (!targetUser) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const { avatar } = req.body;
    await dbWithTransaction(db, async (tx) => {
      await tx.execute('UPDATE users SET avatar = ? WHERE id = ?', [avatar, targetUser.id]);
      await tx.execute('UPDATE students SET avatar = ?, updated_at = CURRENT_TIMESTAMP WHERE LOWER(email) = LOWER(?)', [avatar, targetUser.email]);
    });

    await logAudit(req, {
      action: 'USER_AVATAR_UPDATED',
      entityType: 'USER',
      entityId: targetUser.id,
      details: { email: targetUser.email, isDataUri: avatar.startsWith('data:') }
    });

    return res.json({ success: true, avatar });
  } catch (err) {
    next(err);
  }
}

app.put('/api/users/:id/avatar', authenticateToken, validate(updateAvatarSchema), handleAvatarUpdate);
app.put('/api/auth/avatar', authenticateToken, validate(updateAvatarSchema), handleAvatarUpdate);

// -------------------------------------------------------------
// 2. STUDENTS CRUD & DIRECTORY ROUTES (Protected & RBAC Enforced)
// -------------------------------------------------------------

app.get('/api/students', authenticateToken, async (req, res) => {
  try {
    const {
      search = '',
      department = 'All Departments',
      section = 'All',
      semester = 'All',
      year = 'All',
      status = 'All',
      minGpa,
      maxGpa,
      minAttendance,
      sort = 'created_at',
      order = 'desc',
      page,
      limit,
      includeGrades = 'true'
    } = req.query;

    let baseFilter = ' WHERE 1=1';
    const filterParams = [];

    if (search && search.trim()) {
      baseFilter += ` AND (
        LOWER(name) LIKE ? OR
        LOWER(id) LIKE ? OR
        LOWER(email) LIKE ? OR
        LOWER(department) LIKE ? OR
        LOWER(section) LIKE ? OR
        LOWER(exam_roll_no) LIKE ? OR
        LOWER(phone) LIKE ? OR
        LOWER(bio) LIKE ?
      )`;
      const s = `%${search.trim().toLowerCase()}%`;
      filterParams.push(s, s, s, s, s, s, s, s);
    }

    if (department && department !== 'All Departments' && department !== 'All') {
      baseFilter += ` AND (
        LOWER(department) = LOWER(?) OR
        EXISTS (
          SELECT 1 FROM course_enrollments ce
          JOIN courses c ON c.id = ce.course_id
          WHERE ce.student_id = students.id
            AND (LOWER(c.department) = LOWER(?) OR LOWER(c.title) = LOWER(?))
        ) OR
        EXISTS (
          SELECT 1 FROM grades g
          WHERE g.student_id = students.id
            AND LOWER(g.course_title) = LOWER(?)
        )
      )`;
      filterParams.push(department, department, department, department);
    }

    if (section && section !== 'All' && section !== 'All Sections') {
      baseFilter += ' AND section = ?';
      filterParams.push(section);
    }

    if (semester && semester !== 'All' && semester !== 'All Semesters') {
      baseFilter += ' AND (semester = ? OR semester LIKE ?)';
      filterParams.push(semester, `${semester} %`);
    }

    if (year && year !== 'All') {
      baseFilter += ' AND year = ?';
      filterParams.push(year);
    }

    if (status && status !== 'All') {
      baseFilter += ' AND status = ?';
      filterParams.push(status);
    }

    if (minGpa !== undefined && minGpa !== '') {
      baseFilter += ' AND gpa >= ?';
      filterParams.push(Number(minGpa));
    }

    if (maxGpa !== undefined && maxGpa !== '') {
      baseFilter += ' AND gpa <= ?';
      filterParams.push(Number(maxGpa));
    }

    if (minAttendance !== undefined && minAttendance !== '') {
      baseFilter += ' AND attendance >= ?';
      filterParams.push(Number(minAttendance));
    }

    // 1. Compute total matching count using database indexes
    const countSql = `SELECT COUNT(*) as count FROM students${baseFilter}`;
    const totalRow = await dbQueryGet(db, countSql, filterParams);
    const totalCount = totalRow ? Number(totalRow.count) : 0;

    // 2. Sort order validation
    const allowedSortFields = ['name', 'id', 'department', 'section', 'year', 'gpa', 'attendance', 'status', 'created_at'];
    const sortField = allowedSortFields.includes(sort) ? sort : 'created_at';
    const sortDir = (order && order.toLowerCase() === 'asc') ? 'ASC' : 'DESC';

    let dataSql = `SELECT * FROM students${baseFilter} ORDER BY ${sortField} ${sortDir}`;
    const queryParams = [...filterParams];

    // 3. Server-side pagination calculation
    const isPaginated = page !== undefined || limit !== undefined;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = (limit === 'all' || limit === '0') ? 0 : Math.max(1, parseInt(limit, 10) || 20);

    if (isPaginated && limitNum > 0) {
      const offset = (pageNum - 1) * limitNum;
      dataSql += ' LIMIT ? OFFSET ?';
      queryParams.push(limitNum, offset);
    }

    const students = await dbQueryAll(db, dataSql, queryParams);

    // 4. Batch query grades & enrolled subjects for all students in the current page (ELIMINATES N+1 QUERY!)
    if (students.length > 0) {
      const studentIds = students.map((s) => s.id);
      const placeholders = studentIds.map(() => '?').join(',');
      let gradesByStudent = {};
      if (includeGrades !== 'false') {
        const allGrades = await dbQueryAll(
          db,
          `
            SELECT id, student_id, course_code as code, course_title as title, score, grade, semester, created_at
            FROM grades
            WHERE student_id IN (${placeholders})
            ORDER BY created_at DESC
          `,
          studentIds
        );

        for (const g of allGrades) {
          if (!gradesByStudent[g.student_id]) gradesByStudent[g.student_id] = [];
          gradesByStudent[g.student_id].push({
            id: g.id,
            code: g.code,
            title: g.title,
            score: g.score,
            grade: g.grade,
            semester: g.semester,
            created_at: g.created_at
          });
        }
      }

      const enrollmentRows = await dbQueryAll(
        db,
        `
          SELECT ce.student_id, c.title, c.department
          FROM course_enrollments ce
          JOIN courses c ON c.id = ce.course_id
          WHERE ce.student_id IN (${placeholders})
        `,
        studentIds
      );

      const subjectsByStudent = {};
      for (const row of enrollmentRows) {
        if (!subjectsByStudent[row.student_id]) subjectsByStudent[row.student_id] = new Set();
        if (row.title) subjectsByStudent[row.student_id].add(row.title);
        if (row.department) subjectsByStudent[row.student_id].add(row.department);
      }

      for (const s of students) {
        s.grades = gradesByStudent[s.id] || [];
        s.enrolledSubjects = Array.from(subjectsByStudent[s.id] || []);
        s.gpa = Number(s.gpa || 0);
        s.attendance = s.attendance !== null && s.attendance !== undefined ? Number(s.attendance) : 100;
        s.bio = s.bio || '';
        s.semester = s.semester || 'Spring 2026';
        s.guardian = {
          name: s.guardian_name || '',
          relation: s.guardian_relation || 'Parent',
          phone: s.guardian_phone || ''
        };
      }
    }

    const totalPages = limitNum > 0 ? Math.ceil(totalCount / limitNum) || 1 : 1;

    return res.json({
      students,
      total: totalCount,
      page: pageNum,
      limit: limitNum || totalCount,
      totalPages,
      hasMore: pageNum < totalPages
    });
  } catch (err) {
    console.error('Get students error:', err);
    return res.status(500).json({ error: 'Failed to retrieve scholars from database.' });
  }
});

app.get('/api/students/:id', authenticateToken, async (req, res) => {
  try {
    const student = await dbQueryGet(db, 'SELECT * FROM students WHERE id = ?', [req.params.id]);
    if (!student) {
      return res.status(404).json({ error: 'Scholar not found in database.' });
    }

    return res.json(await formatStudent(student));
  } catch (err) {
    console.error('Get student detail error:', err);
    return res.status(500).json({ error: 'Failed to retrieve scholar details.' });
  }
});

// Admin-only: Create new scholar profile
app.post('/api/students', authenticateToken, requireRole('Admin'), validate(createStudentSchema), async (req, res, next) => {
  try {
    const {
      name, email, phone, department, year, semester, bio,
      status = 'Active', tuitionStatus = 'Pending', avatar,
      guardian, guardianName, guardianRelation, guardianPhone
    } = req.body;

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await dbQueryGet(db, 'SELECT id FROM students WHERE LOWER(email) = ?', [normalizedEmail]);
    if (existing) {
      return res.status(409).json({ error: 'A student with this email address already exists.' });
    }

    const countRow = await dbQueryGet(db, 'SELECT COUNT(*) as count FROM students');
    const studentId = `STU-2026-${String(Number(countRow?.count || 0) + 1).padStart(3, '0')}`;
    const studentAvatar = getSafeAvatar(avatar, name.trim(), 'scholar');

    const finalGuardianName = (guardianName || guardian?.name || '').trim();
    const finalGuardianRelation = (guardianRelation || guardian?.relation || 'Parent').trim();
    const finalGuardianPhone = (guardianPhone || guardian?.phone || '').trim();
    const finalSemester = (semester || 'Spring 2026').trim();
    const finalBio = (bio || '').trim();

    await dbWithTransaction(db, async (tx) => {
      await tx.execute(
        `
          INSERT INTO students (
            id, name, email, phone, department, year, semester, gpa, attendance,
            status, tuition_status, avatar, bio, guardian_name, guardian_relation, guardian_phone
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          studentId,
          name.trim(),
          normalizedEmail,
          phone?.trim() || '',
          department,
          year,
          finalSemester,
          0.00, // Derived value initialized to 0.00 until grades are posted
          100,  // Derived roll call rate initialized to 100% until roll call logs are added
          status || 'Active',
          tuitionStatus || 'Pending',
          studentAvatar,
          finalBio,
          finalGuardianName,
          finalGuardianRelation,
          finalGuardianPhone
        ]
      );

      if (req.body.grades && Array.isArray(req.body.grades) && req.body.grades.length > 0) {
        const insertGradeSql = `
          INSERT INTO grades (id, student_id, course_code, course_title, score, grade, semester)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        for (const g of req.body.grades) {
          const gradeInfo = calculateGrade(g.score);
          await tx.execute(insertGradeSql, [
            `GRD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            studentId,
            g.code,
            g.title,
            g.score,
            gradeInfo.grade,
            finalSemester
          ]);
        }
        await recomputeStudentGPA(studentId, tx);
      }
    });

    await logAudit(req, {
      action: 'STUDENT_CREATED',
      entityType: 'STUDENT',
      entityId: studentId,
      details: { name: name.trim(), email: normalizedEmail, department, year }
    });

    const created = await dbQueryGet(db, 'SELECT * FROM students WHERE id = ?', [studentId]);
    return res.status(201).json({ success: true, student: await formatStudent(created) });
  } catch (err) {
    next(err);
  }
});

// Admin-only: Update scholar profile
app.put('/api/students/:id', authenticateToken, requireRole('Admin'), validate(updateStudentSchema), async (req, res, next) => {
  try {
    const studentId = req.params.id;
    const existing = await dbQueryGet(db, 'SELECT id FROM students WHERE id = ?', [studentId]);
    if (!existing) {
      return res.status(404).json({ error: 'Scholar record not found.' });
    }

    const {
      name, email, phone, department, year, semester, bio,
      status, tuitionStatus, tuition_status, avatar,
      guardian, guardianName, guardianRelation, guardianPhone
    } = req.body;

    if (email) {
      const emailCheck = await dbQueryGet(db, 'SELECT id FROM students WHERE LOWER(email) = ? AND id != ?', [email.trim().toLowerCase(), studentId]);
      if (emailCheck) {
        return res.status(409).json({ error: 'Another student already has this email address.' });
      }
    }

    const finalGuardianName = guardianName !== undefined ? guardianName.trim() : (guardian?.name !== undefined ? guardian.name.trim() : null);
    const finalGuardianRelation = guardianRelation !== undefined ? guardianRelation.trim() : (guardian?.relation !== undefined ? guardian.relation.trim() : null);
    const finalGuardianPhone = guardianPhone !== undefined ? guardianPhone.trim() : (guardian?.phone !== undefined ? guardian.phone.trim() : null);

    await dbExecuteWrite(
      db,
      `
        UPDATE students SET
          name = COALESCE(?, name),
          email = COALESCE(?, email),
          phone = COALESCE(?, phone),
          department = COALESCE(?, department),
          year = COALESCE(?, year),
          semester = COALESCE(?, semester),
          bio = COALESCE(?, bio),
          status = COALESCE(?, status),
          tuition_status = COALESCE(?, tuition_status),
          avatar = COALESCE(?, avatar),
          guardian_name = COALESCE(?, guardian_name),
          guardian_relation = COALESCE(?, guardian_relation),
          guardian_phone = COALESCE(?, guardian_phone),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [
        name !== undefined ? name.trim() : null,
        email !== undefined ? email.trim().toLowerCase() : null,
        phone !== undefined ? phone.trim() : null,
        department ?? null,
        year ?? null,
        semester !== undefined ? semester.trim() : null,
        bio !== undefined ? bio.trim() : null,
        status ?? null,
        (tuitionStatus || tuition_status) ?? null,
        avatar ?? null,
        finalGuardianName,
        finalGuardianRelation,
        finalGuardianPhone,
        studentId
      ]
    );

    // Keep GPA and Attendance derived from actual records
    await recomputeStudentGPA(studentId);
    await recomputeStudentAttendance(studentId);
    await evaluateStudentThresholdAlerts(studentId);

    await logAudit(req, {
      action: 'STUDENT_UPDATED',
      entityType: 'STUDENT',
      entityId: studentId,
      details: req.body
    });

    const updated = await dbQueryGet(db, 'SELECT * FROM students WHERE id = ?', [studentId]);
    return res.json({ success: true, student: await formatStudent(updated) });
  } catch (err) {
    next(err);
  }
});

// Admin-only: Delete scholar profile
app.delete('/api/students/:id', authenticateToken, requireRole('Admin'), async (req, res, next) => {
  try {
    const studentId = req.params.id;
    const existing = await dbQueryGet(db, 'SELECT id, name FROM students WHERE id = ?', [studentId]);
    if (!existing) {
      return res.status(404).json({ error: 'Scholar record not found.' });
    }

    await dbExecuteWrite(db, 'DELETE FROM students WHERE id = ?', [studentId]);

    await logAudit(req, {
      action: 'STUDENT_DELETED',
      entityType: 'STUDENT',
      entityId: studentId,
      details: { name: existing.name }
    });

    return res.json({ success: true, message: `Scholar ${existing.name} record deleted successfully.` });
  } catch (err) {
    next(err);
  }
});

// Admin-only: Batch import students
app.post('/api/students/import', authenticateToken, requireRole('Admin'), validate(importStudentsSchema), async (req, res, next) => {
  try {
    const { students: rawList } = req.body;

    let inserted = 0;
    const insertSql = `
      INSERT INTO students (
        id, name, email, phone, department, year, semester, gpa, attendance,
        status, tuition_status, avatar, bio
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await dbWithTransaction(db, async (tx) => {
      const countRow = await tx.queryGet('SELECT COUNT(*) as count FROM students');
      let nextNum = Number(countRow?.count || 0) + 1;

      for (const row of rawList) {
        if (!row.name || !row.email) continue;
        const normEmail = row.email.trim().toLowerCase();
        const exists = await tx.queryGet('SELECT id FROM students WHERE LOWER(email) = ?', [normEmail]);
        if (exists) continue;

        const newId = `STU-2026-${String(nextNum).padStart(3, '0')}`;
        nextNum++;
        const avatar = getSafeAvatar(row.avatar, row.name.trim(), 'scholar');

        await tx.execute(insertSql, [
          newId,
          row.name.trim(),
          normEmail,
          row.phone || '',
          row.department || 'Computer Science',
          row.year || '1st Year',
          row.semester || 'Spring 2026',
          Number(row.gpa) || 0.0,
          Number(row.attendance) || 100,
          row.status || 'Active',
          row.tuitionStatus || row.tuition_status || 'Paid',
          avatar,
          row.bio || ''
        ]);
        inserted++;
      }
    });

    await logAudit(req, {
      action: 'STUDENTS_IMPORTED',
      entityType: 'STUDENT',
      details: { importedCount: inserted }
    });

    return res.json({ success: true, count: inserted });
  } catch (err) {
    next(err);
  }
});

// -------------------------------------------------------------
// 3. GRADEBOOK & EVALUATION ROUTES (Protected & RBAC Enforced)
// -------------------------------------------------------------

app.get('/api/students/:id/grades', authenticateToken, async (req, res) => {
  try {
    const grades = await dbQueryAll(
      db,
      'SELECT id, course_code as code, course_title as title, score, grade, semester, created_at FROM grades WHERE student_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );
    return res.json({ grades });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch grades.' });
  }
});

// Official Academic Transcript Data & Verification Payload
app.get('/api/students/:id/transcript', authenticateToken, async (req, res) => {
  try {
    const studentId = req.params.id;
    const isScholar = normalizeRole(req.user.role) === 'Scholar';

    // Scholars can only view their own transcript
    if (isScholar) {
      const matchedStudent = await dbQueryGet(db, 'SELECT id FROM students WHERE LOWER(email) = LOWER(?)', [req.user.email]);
      const isSelf = (req.user.studentId === studentId) || (matchedStudent?.id === studentId);
      if (!isSelf) {
        return res.status(403).json({ error: 'Access restricted: You may only access your personal academic transcript.' });
      }
    }

    const student = await dbQueryGet(db, 'SELECT * FROM students WHERE id = ?', [studentId]);
    if (!student) {
      return res.status(404).json({ error: 'Scholar not found in institutional directory.' });
    }

    const grades = await dbQueryAll(
      db,
      `
        SELECT g.id, g.course_code as code, g.course_title as title, g.score, g.grade, g.semester, g.created_at,
               COALESCE(c.credits, 3) as credits
        FROM grades g
        LEFT JOIN courses c ON c.code = g.course_code
        WHERE g.student_id = ?
        ORDER BY g.semester DESC, g.course_code ASC
      `,
      [studentId]
    );

    // Compute credit hours and grade points
    let totalCredits = 0;
    let earnedCredits = 0;
    let totalQualityPoints = 0;

    const formattedGrades = grades.map(g => {
      const { points } = calculateGrade(g.score);
      const credits = Number(g.credits) || 3;
      const qualityPoints = points * credits;
      totalCredits += credits;
      if (g.score >= 60) earnedCredits += credits;
      totalQualityPoints += qualityPoints;
      return {
        ...g,
        credits,
        points,
        qualityPoints: Number(qualityPoints.toFixed(2)),
        status: g.score >= 60 ? 'PASSED' : 'FAILED'
      };
    });

    const cumulativeGpa = totalCredits > 0 ? Number((totalQualityPoints / totalCredits).toFixed(2)) : Number(student.gpa || 0);

    let standing = 'Good Academic Standing';
    if (cumulativeGpa >= 3.80) standing = "Summa Cum Laude / Dean's Highest Honors";
    else if (cumulativeGpa >= 3.50) standing = "Dean's Honor List";
    else if (cumulativeGpa < 2.00 && grades.length > 0) standing = 'Academic Warning / Probation';

    const settings = await getSettings();
    const verificationHash = `VER-${Buffer.from(`${studentId}:${cumulativeGpa}:${student.semester}`).toString('base64').slice(0, 16).toUpperCase()}`;

    return res.json({
      success: true,
      transcript: {
        institution: {
          name: settings.institution_name || 'Aura Academy of Advanced Sciences',
          seal: 'OFFICE OF THE REGISTRAR',
          motto: settings.campus_motto,
          registrarEmail: settings.registrar_email
        },
        scholar: {
          id: student.id,
          name: student.name,
          email: student.email,
          department: student.department,
          year: student.year,
          semester: student.semester || 'Spring 2026',
          attendanceRate: student.attendance,
          tuitionStatus: student.tuition_status
        },
        academicSummary: {
          cumulativeGpa,
          totalCreditsAttempted: totalCredits,
          totalCreditsEarned: earnedCredits,
          qualityPoints: Number(totalQualityPoints.toFixed(2)),
          standing,
          issueDate: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
          verificationHash
        },
        coursework: formattedGrades
      }
    });
  } catch (err) {
    console.error('Transcript error:', err);
    return res.status(500).json({ error: 'Failed to generate academic transcript.' });
  }
});

// Admin & Faculty only: Add grade record
app.post('/api/students/:id/grades', authenticateToken, requireRole('Admin', 'Faculty'), validate(createGradeSchema), async (req, res, next) => {
  try {
    const studentId = req.params.id;
    const { code, courseCode, title, courseTitle, score, semester = 'Spring 2026' } = req.body;
    const finalCode = (code || courseCode).trim().toUpperCase();
    const finalTitle = (title || courseTitle).trim();

    const existingSubjectGrade = await dbQueryGet(
      db,
      'SELECT id FROM grades WHERE student_id = ? AND UPPER(TRIM(course_code)) = ?',
      [studentId, finalCode]
    );
    if (existingSubjectGrade) {
      return res.status(409).json({
        error: `Marks for ${finalCode} have already been recorded for this scholar. Please update the existing score instead.`
      });
    }

    const numScore = Math.max(0, Math.min(100, Number(score)));
    const gradeInfo = calculateGrade(numScore);
    const id = `GRD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    await dbExecuteWrite(
      db,
      `
        INSERT INTO grades (id, student_id, course_code, course_title, score, grade, semester)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [id, studentId, finalCode, finalTitle, numScore, gradeInfo.grade, semester]
    );

    const updatedGpa = await recomputeStudentGPA(studentId);
    const alerts = await evaluateStudentThresholdAlerts(studentId);

    await logAudit(req, {
      action: 'GRADE_RECORDED',
      entityType: 'GRADE',
      entityId: id,
      details: { studentId, code: finalCode, title: finalTitle, score: numScore, grade: gradeInfo.grade }
    });

    return res.status(201).json({
      success: true,
      grade: { id, student_id: studentId, code: finalCode, title: finalTitle, score: numScore, grade: gradeInfo.grade, semester },
      newGpa: updatedGpa,
      alertsGenerated: alerts.length
    });
  } catch (err) {
    next(err);
  }
});

// Admin & Faculty only: Update marks for an existing grade record (subject stays fixed)
const handleUpdateGradeScore = async (req, res, next) => {
  try {
    const gradeId = req.params.id;
    const existing = await dbQueryGet(
      db,
      'SELECT id, student_id, course_code as code, course_title as title, score, grade, semester, created_at FROM grades WHERE id = ?',
      [gradeId]
    );
    if (!existing) {
      return res.status(404).json({ error: 'Grade entry not found.' });
    }

    const numScore = Math.max(0, Math.min(100, Number(req.body.score)));
    const gradeInfo = calculateGrade(numScore);

    await dbExecuteWrite(
      db,
      'UPDATE grades SET score = ?, grade = ? WHERE id = ?',
      [numScore, gradeInfo.grade, gradeId]
    );

    const updatedGpa = await recomputeStudentGPA(existing.student_id);
    const alerts = await evaluateStudentThresholdAlerts(existing.student_id);

    await logAudit(req, {
      action: 'GRADE_UPDATED',
      entityType: 'GRADE',
      entityId: gradeId,
      details: { studentId: existing.student_id, code: existing.code, previousScore: existing.score, score: numScore, grade: gradeInfo.grade }
    });

    return res.json({
      success: true,
      grade: {
        ...existing,
        score: numScore,
        grade: gradeInfo.grade
      },
      newGpa: updatedGpa,
      alertsGenerated: alerts.length
    });
  } catch (err) {
    next(err);
  }
};

app.patch('/api/grades/:id', authenticateToken, requireRole('Admin', 'Faculty'), validate(updateGradeSchema), handleUpdateGradeScore);
app.put('/api/grades/:id', authenticateToken, requireRole('Admin', 'Faculty'), validate(updateGradeSchema), handleUpdateGradeScore);

// Admin & Faculty only: Delete grade record
app.delete('/api/grades/:id', authenticateToken, requireRole('Admin', 'Faculty'), async (req, res, next) => {
  try {
    const gradeId = req.params.id;
    const grade = await dbQueryGet(db, 'SELECT student_id, course_code FROM grades WHERE id = ?', [gradeId]);
    if (!grade) return res.status(404).json({ error: 'Grade entry not found.' });

    await dbExecuteWrite(db, 'DELETE FROM grades WHERE id = ?', [gradeId]);
    const updatedGpa = await recomputeStudentGPA(grade.student_id);

    await logAudit(req, {
      action: 'GRADE_DELETED',
      entityType: 'GRADE',
      entityId: gradeId,
      details: { studentId: grade.student_id, courseCode: grade.course_code }
    });

    return res.json({ success: true, newGpa: updatedGpa });
  } catch (err) {
    next(err);
  }
});

// -------------------------------------------------------------
// 4. ATTENDANCE & ROLL CALL ROUTES (Protected & RBAC Enforced)
// -------------------------------------------------------------

app.get('/api/attendance', authenticateToken, async (req, res) => {
  try {
    const date = req.query.date || getISODate();
    const records = await dbQueryAll(db, 'SELECT student_id, status FROM attendance WHERE date = ?', [date]);

    const attendanceMap = {};
    for (const r of records) {
      attendanceMap[r.student_id] = r.status;
    }

    return res.json({ date, records: attendanceMap });
  } catch (err) {
    console.error('Get attendance error:', err);
    return res.status(500).json({ error: 'Failed to load attendance records.' });
  }
});

// Authenticated: Scholar gets their own full attendance history + section sheet record
app.get('/api/attendance/my-history', authenticateToken, async (req, res) => {
  try {
    let studentId = req.user.studentId;
    let studentRow = null;
    if (studentId) {
      studentRow = await dbQueryGet(db, 'SELECT id, name, email, attendance, department, year FROM students WHERE id = ?', [studentId]);
    }
    if (!studentRow) {
      studentRow = await dbQueryGet(db, 'SELECT id, name, email, attendance, department, year FROM students WHERE LOWER(email) = LOWER(?)', [req.user.email]);
      studentId = studentRow?.id;
    }

    const rawHistory = studentId
      ? await dbQueryAll(db, 'SELECT date, status, recorded_at FROM attendance WHERE student_id = ? ORDER BY date DESC', [studentId])
      : [];
    const history = rawHistory.map(h => ({ ...h, date: formatDateValue(h.date) }));

    const presentCount = history.filter((h) => h.status === 'Present').length;
    const lateCount = history.filter((h) => h.status === 'Late').length;
    const absentCount = history.filter((h) => h.status === 'Absent').length;
    const totalSessions = history.length;
    const computedDailyRate = totalSessions > 0
      ? Math.round(((presentCount + lateCount * 0.5) / totalSessions) * 100)
      : null;

    // Match 3rd Sem Section Attendance Sheet by studentId or full name
    const lookupName = (studentRow?.name || req.user.name || '').trim();
    const sectionRecord = await dbQueryGet(
      db,
      `
        SELECT * FROM section_attendance_records
        WHERE (student_id IS NOT NULL AND student_id = ?)
           OR LOWER(TRIM(student_name)) = LOWER(?)
        ORDER BY semester DESC, updated_at DESC
        LIMIT 1
      `,
      [studentId || '', lookupName]
    );

    const sectionMeta = sectionRecord
      ? await dbQueryGet(db, 'SELECT * FROM section_attendance_sheets WHERE semester = ? AND section = ?', [sectionRecord.semester, sectionRecord.section])
      : null;

    const enrolledCourses = studentId
      ? await dbQueryAll(
          db,
          `
            SELECT c.id, c.code, c.title, c.instructor, c.schedule, c.room, c.credits
            FROM course_enrollments ce
            JOIN courses c ON c.id = ce.course_id
            WHERE ce.student_id = ?
            ORDER BY c.code ASC
          `,
          [studentId]
        )
      : [];

    const effectiveRate = sectionRecord
      ? sectionRecord.percentage
      : computedDailyRate !== null
      ? computedDailyRate
      : (studentRow?.attendance ?? 100);

    return res.json({
      history,
      summary: {
        totalSessions,
        presentCount,
        lateCount,
        absentCount,
        rate: effectiveRate
      },
      sectionRecord: sectionRecord || null,
      sectionMeta: sectionMeta || null,
      enrolledCourses
    });
  } catch {
    return res.status(500).json({ error: 'Failed to retrieve attendance history.' });
  }
});

// Get Section-Wise Attendance Sheets (Sec-A / Sec-B) filtered by semester (defaults to '3rd Sem')
app.get('/api/attendance/sections', authenticateToken, async (req, res) => {
  try {
    const requestedSection = req.query.section;
    const requestedSemester = req.query.semester || '3rd Sem';
    const includeAllSemesters = requestedSemester.toLowerCase() === 'all';
    const role = req.user.canonicalRole || normalizeRole(req.user.role);

    let sheetWhere = 'WHERE 1=1';
    const sheetParams = [];
    if (!includeAllSemesters) {
      sheetWhere += ' AND semester = ?';
      sheetParams.push(requestedSemester);
    }
    if (requestedSection) {
      sheetWhere += ' AND section = ?';
      sheetParams.push(requestedSection);
    }
    const sheets = await dbQueryAll(db, `SELECT * FROM section_attendance_sheets ${sheetWhere} ORDER BY semester ASC, section ASC`, sheetParams);

    let records;
    if (role === 'Scholar') {
      if (includeAllSemesters) {
        records = await dbQueryAll(
          db,
          `
            SELECT * FROM section_attendance_records
            WHERE LOWER(TRIM(student_name)) = LOWER(?)
            ORDER BY semester ASC, section ASC, row_order ASC
          `,
          [(req.user.name || '').trim()]
        );
      } else {
        records = await dbQueryAll(
          db,
          `
            SELECT * FROM section_attendance_records
            WHERE semester = ? AND LOWER(TRIM(student_name)) = LOWER(?)
            ORDER BY section ASC, row_order ASC
          `,
          [requestedSemester, (req.user.name || '').trim()]
        );
      }
    } else {
      let recWhere = 'WHERE 1=1';
      const recParams = [];
      if (!includeAllSemesters) {
        recWhere += ' AND semester = ?';
        recParams.push(requestedSemester);
      }
      if (requestedSection) {
        recWhere += ' AND section = ?';
        recParams.push(requestedSection);
      }
      records = await dbQueryAll(
        db,
        `
          SELECT * FROM section_attendance_records
          ${recWhere}
          ORDER BY semester ASC, section ASC, row_order ASC
        `,
        recParams
      );
    }

    return res.json({ sections: sheets, records });
  } catch {
    return res.status(500).json({ error: 'Failed to load section attendance register.' });
  }
});

// Admin & Faculty only: Update a student row in the 3rd Sem Section Attendance Register
app.patch('/api/attendance/sections/:id', authenticateToken, requireRole('Admin', 'Faculty'), validate(updateSectionAttendanceSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await dbQueryGet(db, 'SELECT * FROM section_attendance_records WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Section attendance record not found.' });
    }

    const sheet = await dbQueryGet(db, 'SELECT * FROM section_attendance_sheets WHERE semester = ? AND section = ?', [existing.semester, existing.section]);
    const body = req.body;

    const ca301 = body.ca301 !== undefined ? body.ca301 : existing.ca301;
    const ca302 = body.ca302 !== undefined ? body.ca302 : existing.ca302;
    const ca303 = body.ca303 !== undefined ? body.ca303 : existing.ca303;
    const ca304 = body.ca304 !== undefined ? body.ca304 : existing.ca304;
    const ca305 = body.ca305 !== undefined ? body.ca305 : existing.ca305;
    const ca391 = body.ca391 !== undefined ? body.ca391 : existing.ca391;

    const subjectUpdated = ['ca301', 'ca302', 'ca303', 'ca304', 'ca305', 'ca391'].some((k) => body[k] !== undefined);
    let totalAttended = body.total_attended !== undefined ? body.total_attended : existing.total_attended;
    if (subjectUpdated && body.total_attended === undefined) {
      // Preserve any hidden/unlisted delta if CA-303 is null (Sec-A), otherwise sum subjects
      const prevSum = (existing.ca301 || 0) + (existing.ca302 || 0) + (existing.ca303 || 0) + (existing.ca304 || 0) + (existing.ca305 || 0) + (existing.ca391 || 0);
      const newSum = (ca301 || 0) + (ca302 || 0) + (ca303 || 0) + (ca304 || 0) + (ca305 || 0) + (ca391 || 0);
      const delta = newSum - prevSum;
      totalAttended = Math.max(0, existing.total_attended + delta);
    }

    const totalClasses = sheet?.total_classes || 50;
    const percentage = body.percentage !== undefined
      ? body.percentage
      : Math.min(100, Math.round((totalAttended / totalClasses) * 100));

    const isFlagged = body.is_flagged_name !== undefined
      ? (body.is_flagged_name ? 1 : 0)
      : existing.is_flagged_name;

    const examRollNo = body.exam_roll_no !== undefined ? body.exam_roll_no : existing.exam_roll_no;
    const studentName = body.student_name !== undefined ? body.student_name : existing.student_name;

    await dbExecuteWrite(
      db,
      `
        UPDATE section_attendance_records
        SET exam_roll_no = ?, student_name = ?, is_flagged_name = ?,
            ca301 = ?, ca302 = ?, ca303 = ?, ca304 = ?, ca305 = ?, ca391 = ?,
            total_attended = ?, percentage = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [examRollNo, studentName, isFlagged, ca301, ca302, ca303, ca304, ca305, ca391, totalAttended, percentage, id]
    );

    // Keep linked main student directory record synchronized (including any daily roll-call logs)
    if (existing.student_id) {
      await recomputeStudentAttendance(existing.student_id);
      await evaluateStudentThresholdAlerts(existing.student_id);
    }

    const updated = await dbQueryGet(db, 'SELECT * FROM section_attendance_records WHERE id = ?', [id]);

    await logAudit(req, {
      action: 'SECTION_ATTENDANCE_UPDATED',
      entityType: 'ATTENDANCE',
      entityId: id,
      details: { section: existing.section, studentName, totalAttended, percentage }
    });

    return res.json({ success: true, record: updated });
  } catch (err) {
    next(err);
  }
});

// Admin & Faculty only: Update section header totals
app.put('/api/attendance/sections/:section/meta', authenticateToken, requireRole('Admin', 'Faculty'), validate(updateSectionMetaSchema), async (req, res, next) => {
  try {
    const { section } = req.params;
    const existing = await dbQueryGet(db, 'SELECT * FROM section_attendance_sheets WHERE section = ?', [section]);
    if (!existing) {
      return res.status(404).json({ error: 'Section sheet not found.' });
    }

    const b = req.body;
    const ca301_total = b.ca301_total !== undefined ? b.ca301_total : existing.ca301_total;
    const ca302_total = b.ca302_total !== undefined ? b.ca302_total : existing.ca302_total;
    const ca303_total = b.ca303_total !== undefined ? b.ca303_total : existing.ca303_total;
    const ca304_total = b.ca304_total !== undefined ? b.ca304_total : existing.ca304_total;
    const ca305_total = b.ca305_total !== undefined ? b.ca305_total : existing.ca305_total;
    const ca391_total = b.ca391_total !== undefined ? b.ca391_total : existing.ca391_total;
    const total_classes = b.total_classes !== undefined ? b.total_classes : existing.total_classes;

    await dbExecuteWrite(
      db,
      `
        UPDATE section_attendance_sheets
        SET ca301_total = ?, ca302_total = ?, ca303_total = ?, ca304_total = ?, ca305_total = ?, ca391_total = ?, total_classes = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      [ca301_total, ca302_total, ca303_total, ca304_total, ca305_total, ca391_total, total_classes, existing.id]
    );

    const updated = await dbQueryGet(db, 'SELECT * FROM section_attendance_sheets WHERE id = ?', [existing.id]);
    return res.json({ success: true, sheet: updated });
  } catch (err) {
    next(err);
  }
});

// Admin & Faculty only: Mark individual or batch attendance
app.post('/api/attendance', authenticateToken, requireRole('Admin', 'Faculty'), validate(markAttendanceSchema), async (req, res, next) => {
  try {
    const { date, studentId, status, records } = req.body;
    const upsertSql = `
      INSERT INTO attendance (id, date, student_id, status)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(date, student_id) DO UPDATE SET status = excluded.status, recorded_at = CURRENT_TIMESTAMP
    `;

    // Support batch records payload: { date, records: { [sId]: status } }
    if (records && typeof records === 'object') {
      const updatedRates = {};
      await dbWithTransaction(db, async (tx) => {
        for (const [sId, st] of Object.entries(records)) {
          if (!sId || !st) continue;
          const id = `ATT-${date}-${sId}`;
          await tx.execute(upsertSql, [id, date, sId, st]);
          updatedRates[sId] = await recomputeStudentAttendance(sId, tx);
        }
      });

      for (const sId of Object.keys(updatedRates)) {
        await evaluateStudentThresholdAlerts(sId);
      }

      await logAudit(req, {
        action: 'ATTENDANCE_BATCH_MARKED',
        entityType: 'ATTENDANCE',
        details: { date, count: Object.keys(records).length }
      });

      return res.json({ success: true, date, records, updatedRates });
    }

    const id = `ATT-${date}-${studentId}`;
    await dbExecuteWrite(db, upsertSql, [id, date, studentId, status]);

    const newAttendanceRate = await recomputeStudentAttendance(studentId);
    await evaluateStudentThresholdAlerts(studentId);

    await logAudit(req, {
      action: 'ATTENDANCE_MARKED',
      entityType: 'ATTENDANCE',
      entityId: studentId,
      details: { date, status, rate: newAttendanceRate }
    });

    return res.json({ success: true, studentId, status, date, attendanceRate: newAttendanceRate });
  } catch (err) {
    next(err);
  }
});

// Admin & Faculty only: Bulk mark roll call
app.post('/api/attendance/bulk', authenticateToken, requireRole('Admin', 'Faculty'), validate(bulkAttendanceSchema), async (req, res, next) => {
  try {
    const { date, studentIds, status = 'Present' } = req.body;
    const upsertSql = `
      INSERT INTO attendance (id, date, student_id, status)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(date, student_id) DO UPDATE SET status = excluded.status, recorded_at = CURRENT_TIMESTAMP
    `;

    await dbWithTransaction(db, async (tx) => {
      for (const sId of studentIds) {
        const id = `ATT-${date}-${sId}`;
        await tx.execute(upsertSql, [id, date, sId, status]);
        await recomputeStudentAttendance(sId, tx);
      }
    });

    for (const sId of studentIds) {
      await evaluateStudentThresholdAlerts(sId);
    }

    await logAudit(req, {
      action: 'ATTENDANCE_BULK_MARKED',
      entityType: 'ATTENDANCE',
      details: { date, count: studentIds.length, status }
    });

    return res.json({ success: true, count: studentIds.length });
  } catch (err) {
    next(err);
  }
});

// Admin & Faculty only: Dispatch official attendance warning notice (in-app + email)
app.post('/api/attendance/warnings/dispatch', authenticateToken, requireRole('Admin', 'Faculty'), validate(dispatchAttendanceWarningSchema), async (req, res, next) => {
  try {
    const { studentId, threshold = 75, customMessage } = req.body;
    const student = await dbQueryGet(db, 'SELECT * FROM students WHERE id = ?', [studentId]);
    if (!student) {
      return res.status(404).json({ error: 'Scholar record not found.' });
    }

    const currentRate = student.attendance !== undefined ? Number(student.attendance) : 100;

    // 1. In-app notification
    const matchedUser = await dbQueryGet(db, 'SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [student.email]);
    const targetUserId = matchedUser?.id || student.id;

    await createNotification({
      userId: targetUserId,
      type: 'warning',
      title: '⚠️ Academic Attendance Warning',
      message: customMessage || `Your attendance rate has reached ${currentRate}%, which is below the institutional threshold of ${threshold}%. Please consult your academic counselor.`,
      link: 'attendance'
    });

    // 2. Dispatch official warning email
    await sendAttendanceWarningEmail({
      to: student.email,
      studentName: student.name,
      attendanceRate: currentRate,
      threshold,
      guardianEmail: student.guardian_phone?.includes('@') ? student.guardian_phone : undefined
    });

    // 3. Audit trail
    await logAudit(req, {
      action: 'ATTENDANCE_WARNING_DISPATCHED',
      entityType: 'STUDENT',
      entityId: studentId,
      details: {
        studentName: student.name,
        email: student.email,
        attendanceRate: currentRate,
        threshold
      }
    });

    return res.json({
      success: true,
      message: `Official attendance warning dispatched to ${student.name} (${student.email})`,
      studentId,
      attendanceRate: currentRate,
      threshold
    });
  } catch (err) {
    next(err);
  }
});

// -------------------------------------------------------------
// 5. COURSES & SYLLABI ROUTES (Protected & RBAC Enforced)
// -------------------------------------------------------------

app.get('/api/courses', authenticateToken, async (req, res) => {
  try {
    const rows = await dbQueryAll(
      db,
      `
        SELECT c.*, COALESCE(e.enrolled_count, 0) as enrolled
        FROM courses c
        LEFT JOIN (
          SELECT course_id, COUNT(*) as enrolled_count
          FROM course_enrollments
          GROUP BY course_id
        ) e ON c.id = e.course_id
        ORDER BY c.code ASC
      `
    );
    const courses = rows.map(c => ({
      ...c,
      credits: Number(c.credits || 3),
      capacity: Number(c.capacity || 40),
      enrolled: Number(c.enrolled || 0)
    }));
    return res.json({ courses });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch academic courses.' });
  }
});

// Authenticated: Retrieve enrolled course IDs for current scholar
app.get('/api/courses/my-enrollments', authenticateToken, async (req, res) => {
  try {
    let studentId = req.user.studentId;
    if (!studentId) {
      const studentMatch = await dbQueryGet(db, 'SELECT id FROM students WHERE LOWER(email) = LOWER(?)', [req.user.email]);
      studentId = studentMatch?.id;
    }
    if (!studentId) {
      return res.json({ enrolledCourseIds: [] });
    }

    const enrollments = await dbQueryAll(db, 'SELECT course_id FROM course_enrollments WHERE student_id = ?', [studentId]);
    return res.json({ enrolledCourseIds: enrollments.map(e => e.course_id) });
  } catch {
    return res.status(500).json({ error: 'Failed to retrieve course enrollments.' });
  }
});

// Authenticated: Enroll in a course module
app.post('/api/courses/:id/enroll', authenticateToken, async (req, res) => {
  try {
    const courseId = req.params.id;
    const course = await dbQueryGet(db, 'SELECT * FROM courses WHERE id = ?', [courseId]);
    if (!course) {
      return res.status(404).json({ error: 'Course module not found.' });
    }

    let studentId = req.body?.studentId;
    const isScholar = normalizeRole(req.user.role) === 'Scholar';
    if (!studentId || isScholar) {
      if (req.user.studentId) {
        studentId = req.user.studentId;
      } else {
        const studentMatch = await dbQueryGet(db, 'SELECT id FROM students WHERE LOWER(email) = LOWER(?)', [req.user.email]);
        studentId = studentMatch?.id;
      }
    }

    if (!studentId) {
      return res.status(400).json({ error: 'Valid enrolled scholar record required for enrollment.' });
    }

    // Check if already enrolled
    const existing = await dbQueryGet(db, 'SELECT id FROM course_enrollments WHERE student_id = ? AND course_id = ?', [studentId, courseId]);
    if (existing) {
      return res.status(409).json({ error: 'Scholar is already enrolled in this course module.' });
    }

    const enrollmentId = `ENR-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    await dbWithTransaction(db, async (tx) => {
      await tx.execute('INSERT INTO course_enrollments (id, student_id, course_id) VALUES (?, ?, ?)', [enrollmentId, studentId, courseId]);
      // Keep denormalized counter in sync
      await tx.execute('UPDATE courses SET enrolled = (SELECT COUNT(*) FROM course_enrollments WHERE course_id = ?) WHERE id = ?', [courseId, courseId]);
    });

    return res.json({
      success: true,
      message: `Successfully enrolled in ${course.code}: ${course.title}`,
      courseId,
      studentId
    });
  } catch (err) {
    console.error('Enroll course error:', err);
    return res.status(500).json({ error: 'Failed to enroll in course module.' });
  }
});

// Authenticated: Drop / unenroll from a course module
app.delete('/api/courses/:id/enroll', authenticateToken, async (req, res) => {
  try {
    const courseId = req.params.id;
    let studentId = req.body?.studentId;
    const isScholar = normalizeRole(req.user.role) === 'Scholar';
    if (!studentId || isScholar) {
      if (req.user.studentId) {
        studentId = req.user.studentId;
      } else {
        const studentMatch = await dbQueryGet(db, 'SELECT id FROM students WHERE LOWER(email) = LOWER(?)', [req.user.email]);
        studentId = studentMatch?.id;
      }
    }

    if (!studentId) {
      return res.status(400).json({ error: 'Valid scholar record required.' });
    }

    await dbWithTransaction(db, async (tx) => {
      await tx.execute('DELETE FROM course_enrollments WHERE course_id = ? AND student_id = ?', [courseId, studentId]);
      await tx.execute('UPDATE courses SET enrolled = (SELECT COUNT(*) FROM course_enrollments WHERE course_id = ?) WHERE id = ?', [courseId, courseId]);
    });

    return res.json({
      success: true,
      message: 'Successfully dropped course module.',
      courseId,
      studentId
    });
  } catch {
    return res.status(500).json({ error: 'Failed to unenroll from course module.' });
  }
});

// Admin & Faculty: View enrolled scholars roster for a course module
app.get('/api/courses/:id/roster', authenticateToken, requireRole('Admin', 'Faculty'), async (req, res) => {
  try {
    const courseId = req.params.id;
    const course = await dbQueryGet(db, 'SELECT id, code, title, capacity FROM courses WHERE id = ?', [courseId]);
    if (!course) {
      return res.status(404).json({ error: 'Course module not found.' });
    }

    const rawStudents = await dbQueryAll(
      db,
      `
        SELECT s.id, s.name, s.email, s.department, s.year, s.gpa, s.attendance, s.avatar, ce.enrolled_at
        FROM course_enrollments ce
        JOIN students s ON s.id = ce.student_id
        WHERE ce.course_id = ?
        ORDER BY s.name ASC
      `,
      [courseId]
    );
    const students = rawStudents.map(s => ({
      ...s,
      gpa: Number(s.gpa || 0),
      attendance: s.attendance !== null && s.attendance !== undefined ? Number(s.attendance) : 100
    }));

    return res.json({
      success: true,
      course,
      students,
      roster: students,
      enrolledCount: students.length
    });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch course roster.' });
  }
});

// Admin & Faculty: Manually enroll a scholar into a course module
app.post('/api/courses/:id/roster', authenticateToken, requireRole('Admin', 'Faculty'), validate(enrollStudentSchema), async (req, res, next) => {
  try {
    const courseId = req.params.id;
    const { studentId } = req.body;

    const course = await dbQueryGet(db, 'SELECT * FROM courses WHERE id = ?', [courseId]);
    if (!course) {
      return res.status(404).json({ error: 'Course module not found.' });
    }

    const student = await dbQueryGet(db, 'SELECT * FROM students WHERE id = ?', [studentId]);
    if (!student) {
      return res.status(404).json({ error: 'Scholar record not found.' });
    }

    const existing = await dbQueryGet(db, 'SELECT id FROM course_enrollments WHERE course_id = ? AND student_id = ?', [courseId, studentId]);
    if (existing) {
      return res.status(409).json({ error: 'Scholar is already enrolled in this course module.' });
    }

    const enrollmentId = `ENR-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    await dbWithTransaction(db, async (tx) => {
      await tx.execute('INSERT INTO course_enrollments (id, course_id, student_id) VALUES (?, ?, ?)', [enrollmentId, courseId, studentId]);
      await tx.execute('UPDATE courses SET enrolled = (SELECT COUNT(*) FROM course_enrollments WHERE course_id = ?) WHERE id = ?', [courseId, courseId]);
    });

    await logAudit(req, {
      action: 'COURSE_ROSTER_ENROLLED',
      entityType: 'COURSE',
      entityId: courseId,
      details: { studentId, courseCode: course.code, studentName: student.name }
    });

    await createNotification({
      userId: studentId,
      type: 'academic',
      title: 'Course Enrollment Added',
      message: `You have been officially enrolled in ${course.code} (${course.title}) by academic administration.`,
      link: 'courses'
    });

    return res.status(201).json({
      success: true,
      message: `Enrolled ${student.name} into ${course.code}`,
      courseId,
      studentId
    });
  } catch (err) {
    next(err);
  }
});

// Admin & Faculty: Remove scholar from course roster
app.delete('/api/courses/:id/roster/:studentId', authenticateToken, requireRole('Admin', 'Faculty'), async (req, res, next) => {
  try {
    const { id: courseId, studentId } = req.params;

    await dbWithTransaction(db, async (tx) => {
      await tx.execute('DELETE FROM course_enrollments WHERE course_id = ? AND student_id = ?', [courseId, studentId]);
      await tx.execute('UPDATE courses SET enrolled = (SELECT COUNT(*) FROM course_enrollments WHERE course_id = ?) WHERE id = ?', [courseId, courseId]);
    });

    await logAudit(req, {
      action: 'COURSE_ROSTER_REMOVED',
      entityType: 'COURSE',
      entityId: courseId,
      details: { studentId }
    });

    return res.json({
      success: true,
      message: 'Scholar removed from course section.',
      courseId,
      studentId
    });
  } catch (err) {
    next(err);
  }
});

// Admin-only: Register new course module
app.post('/api/courses', authenticateToken, requireRole('Admin'), validate(createCourseSchema), async (req, res, next) => {
  try {
    const { code, title, department, credits = 3, instructor, schedule, room, capacity = 40, level = 'Undergraduate', semester = 'Spring 2026' } = req.body;

    const upperCode = code.trim().toUpperCase();
    const existing = await dbQueryGet(db, 'SELECT id FROM courses WHERE code = ?', [upperCode]);
    if (existing) {
      return res.status(409).json({ error: 'A course module with this code already exists.' });
    }

    const id = `CRS-${Date.now().toString().slice(-6)}`;
    const instructorAvatar = generateInitialsAvatar(instructor.trim() || 'Faculty', 'faculty');

    await dbExecuteWrite(
      db,
      `
        INSERT INTO courses (
          id, code, title, department, credits, instructor, instructor_avatar,
          schedule, room, capacity, enrolled, level, semester
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id,
        upperCode,
        title.trim(),
        department,
        Number(credits) || 3,
        instructor.trim(),
        instructorAvatar,
        schedule?.trim() || 'Mon/Wed 10:00 - 11:30 AM',
        room?.trim() || 'Hall A-101',
        Number(capacity) || 40,
        0,
        level,
        semester
      ]
    );

    await logAudit(req, {
      action: 'COURSE_CREATED',
      entityType: 'COURSE',
      entityId: id,
      details: { code: upperCode, title: title.trim(), instructor: instructor.trim() }
    });

    const created = await dbQueryGet(db, 'SELECT * FROM courses WHERE id = ?', [id]);
    return res.status(201).json({ success: true, course: created });
  } catch (err) {
    next(err);
  }
});

// Admin-only: Remove course module
app.delete('/api/courses/:id', authenticateToken, requireRole('Admin'), async (req, res, next) => {
  try {
    const courseId = req.params.id;
    const existing = await dbQueryGet(db, 'SELECT id, code FROM courses WHERE id = ?', [courseId]);
    if (!existing) return res.status(404).json({ error: 'Course module not found.' });

    await dbExecuteWrite(db, 'DELETE FROM courses WHERE id = ?', [courseId]);

    await logAudit(req, {
      action: 'COURSE_DELETED',
      entityType: 'COURSE',
      entityId: courseId,
      details: { code: existing.code }
    });

    return res.json({ success: true, message: `Course ${existing.code} deleted successfully.` });
  } catch (err) {
    next(err);
  }
});

// -------------------------------------------------------------
// 6. CAMPUS BULLETINS & NOTICES ROUTES (Protected & RBAC Enforced)
// -------------------------------------------------------------

app.get('/api/notices', authenticateToken, async (req, res) => {
  try {
    const rows = await dbQueryAll(db, 'SELECT * FROM notices ORDER BY created_at DESC');
    const notices = rows.map(n => ({ ...n, date: formatDateValue(n.date) }));
    return res.json({ notices });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch notices.' });
  }
});

// Admin & Faculty only: Publish bulletin dispatch
app.post('/api/notices', authenticateToken, requireRole('Admin', 'Faculty'), validate(createNoticeSchema), async (req, res, next) => {
  try {
    const { title, content, category = 'Academic', priority = 'Normal', author } = req.body;

    const id = `NOT-${Date.now().toString().slice(-6)}`;
    const date = getISODate();

    await dbExecuteWrite(
      db,
      `
        INSERT INTO notices (id, title, content, category, priority, author, date)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id,
        title.trim(),
        content.trim(),
        category,
        priority,
        author?.trim() || req.user.name || 'Institutional Administration',
        date
      ]
    );

    await logAudit(req, {
      action: 'NOTICE_PUBLISHED',
      entityType: 'NOTICE',
      entityId: id,
      details: { title: title.trim(), category, priority }
    });

    const created = await dbQueryGet(db, 'SELECT * FROM notices WHERE id = ?', [id]);
    return res.status(201).json({ success: true, notice: created ? { ...created, date: formatDateValue(created.date) } : created });
  } catch (err) {
    next(err);
  }
});

// Admin & Faculty only: Delete notice
app.delete('/api/notices/:id', authenticateToken, requireRole('Admin', 'Faculty'), async (req, res, next) => {
  try {
    const noticeId = req.params.id;
    await dbExecuteWrite(db, 'DELETE FROM notices WHERE id = ?', [noticeId]);

    await logAudit(req, {
      action: 'NOTICE_DELETED',
      entityType: 'NOTICE',
      entityId: noticeId
    });

    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -------------------------------------------------------------
// 7. FINANCE & BURSARY INVOICES ROUTES (Protected & RBAC Enforced)
// -------------------------------------------------------------

// Read: Admins and Faculty can see all invoices; Scholars can only see their own invoices
app.get('/api/invoices', authenticateToken, async (req, res) => {
  try {
    const userCanonicalRole = req.user.canonicalRole || normalizeRole(req.user.role);

    let rawInvoices;
    if (userCanonicalRole === 'Scholar') {
      // Find matching scholar ID in students table
      const linkedStudent = await dbQueryGet(
        db,
        'SELECT id, name FROM students WHERE LOWER(email) = LOWER(?) OR LOWER(name) = LOWER(?)',
        [req.user.email, req.user.name]
      );
      const studentId = linkedStudent ? linkedStudent.id : req.user.id;
      const studentName = linkedStudent ? linkedStudent.name : req.user.name;

      rawInvoices = await dbQueryAll(
        db,
        `
          SELECT * FROM invoices
          WHERE student_id = ? OR LOWER(student_name) = LOWER(?)
          ORDER BY created_at DESC
        `,
        [studentId, studentName]
      );
    } else {
      rawInvoices = await dbQueryAll(db, 'SELECT * FROM invoices ORDER BY created_at DESC');
    }

    const invoices = rawInvoices.map(formatInvoice);
    return res.json({ invoices });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch financial invoices.' });
  }
});

// Admin-only: Create billing invoice
app.post('/api/invoices', authenticateToken, requireRole('Admin'), validate(createInvoiceSchema), async (req, res, next) => {
  try {
    const {
      studentId,
      student_id,
      amount,
      term,
      description,
      dueDate,
      due_date,
      status = 'Pending'
    } = req.body;

    const targetStudentId = studentId || student_id;
    const student = await dbQueryGet(db, 'SELECT id, name FROM students WHERE id = ?', [targetStudentId]);
    if (!student) {
      return res.status(404).json({ error: 'Selected scholar record was not found.' });
    }

    const id = `INV-${Date.now().toString().slice(-6)}`;
    const issueDate = getISODate();
    const finalDueDate = dueDate || due_date || getISODate(new Date(Date.now() + 30 * 86400000));
    const today = getISODate();
    const effectiveStatus = (status !== 'Paid' && finalDueDate < today) ? 'Overdue' : status;
    const finalTerm = (term || description || 'Spring 2026 Academic Term Tuition').trim();

    await dbWithTransaction(db, async (tx) => {
      await tx.execute(
        `
          INSERT INTO invoices (id, student_id, student_name, amount, term, status, issue_date, due_date)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [id, student.id, student.name, Number(amount), finalTerm, effectiveStatus, issueDate, finalDueDate]
      );

      await tx.execute(
        'UPDATE students SET tuition_status = ? WHERE id = ?',
        [effectiveStatus === 'Paid' ? 'Paid' : 'Pending', student.id]
      );
    });

    if (effectiveStatus === 'Overdue') {
      await scanInstitutionalAlerts({ force: true });
    }

    await logAudit(req, {
      action: 'INVOICE_GENERATED',
      entityType: 'INVOICE',
      entityId: id,
      details: { studentId: student.id, studentName: student.name, amount: Number(amount), status }
    });

    const created = await dbQueryGet(db, 'SELECT * FROM invoices WHERE id = ?', [id]);
    return res.status(201).json({ success: true, invoice: formatInvoice(created) });
  } catch (err) {
    next(err);
  }
});

// Admin-only: Toggle invoice payment status
app.patch('/api/invoices/:id/toggle', authenticateToken, requireRole('Admin'), async (req, res, next) => {
  try {
    const invId = req.params.id;
    const inv = await dbQueryGet(db, 'SELECT * FROM invoices WHERE id = ?', [invId]);
    if (!inv) return res.status(404).json({ error: 'Invoice not found.' });

    const newStatus = inv.status === 'Paid' ? 'Pending' : 'Paid';
    const paidDate = newStatus === 'Paid' ? getISODate() : null;

    await dbWithTransaction(db, async (tx) => {
      await tx.execute('UPDATE invoices SET status = ?, paid_date = ? WHERE id = ?', [newStatus, paidDate, invId]);

      const allStudentInvoices = await tx.queryAll('SELECT status FROM invoices WHERE student_id = ?', [inv.student_id]);
      const hasPending = allStudentInvoices.some(i => i.status === 'Pending' || i.status === 'Overdue');
      await tx.execute('UPDATE students SET tuition_status = ? WHERE id = ?', [hasPending ? 'Pending' : 'Paid', inv.student_id]);
    });

    await logAudit(req, {
      action: 'INVOICE_TOGGLED',
      entityType: 'INVOICE',
      entityId: invId,
      details: { newStatus, studentId: inv.student_id }
    });

    const updated = await dbQueryGet(db, 'SELECT * FROM invoices WHERE id = ?', [invId]);
    return res.json({ success: true, invoice: formatInvoice(updated), id: invId, status: newStatus, paidDate });
  } catch (err) {
    next(err);
  }
});

// Authenticated: Pay / Settle Invoice via Bursary Payment Gateway
app.post('/api/invoices/:id/pay', authenticateToken, validate(payInvoiceSchema), async (req, res, next) => {
  try {
    const invId = req.params.id;
    const inv = await dbQueryGet(db, 'SELECT * FROM invoices WHERE id = ?', [invId]);
    if (!inv) return res.status(404).json({ error: 'Invoice record was not found.' });

    if (inv.status === 'Paid') {
      return res.status(400).json({ error: 'This invoice has already been settled and marked Paid.' });
    }

    const isScholar = normalizeRole(req.user.role) === 'Scholar';
    if (isScholar) {
      const matchedStudent = await dbQueryGet(db, 'SELECT id FROM students WHERE LOWER(email) = LOWER(?)', [req.user.email]);
      const isOwner = (req.user.studentId === inv.student_id) || (matchedStudent?.id === inv.student_id);
      if (!isOwner) {
        return res.status(403).json({ error: 'Access restricted: You cannot pay another scholar\'s invoice.' });
      }
    }

    const { paymentMethod = 'Credit Card' } = req.body;
    const transactionId = `TXN-AURA-${Date.now().toString().slice(-8)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const receiptNumber = `RCP-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const paidDate = getISODate();

    await dbWithTransaction(db, async (tx) => {
      await tx.execute(
        `
          UPDATE invoices
          SET status = 'Paid', paid_date = ?, payment_method = ?, transaction_id = ?, receipt_number = ?
          WHERE id = ?
        `,
        [paidDate, paymentMethod, transactionId, receiptNumber, invId]
      );

      // Update scholar overall tuition status
      const pendingInvoices = await tx.queryGet("SELECT COUNT(*) as c FROM invoices WHERE student_id = ? AND status != 'Paid'", [inv.student_id]);
      if (Number(pendingInvoices?.c || 0) === 0) {
        await tx.execute("UPDATE students SET tuition_status = 'Paid' WHERE id = ?", [inv.student_id]);
      }
    });

    const student = await dbQueryGet(db, 'SELECT * FROM students WHERE id = ?', [inv.student_id]);

    // 1. In-App Notification
    const matchedUser = await dbQueryGet(db, 'SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [student?.email || '']);
    await createNotification({
      userId: matchedUser?.id || inv.student_id,
      type: 'finance',
      title: '💳 Bursary Payment Settled',
      message: `Your payment of $${Number(inv.amount).toLocaleString()} for ${inv.term || 'Tuition'} has been confirmed. Receipt #${receiptNumber}`,
      link: 'finance'
    });

    // 2. Email Receipt Dispatch
    if (student?.email || req.user.email) {
      await sendPaymentReceiptEmail({
        to: student?.email || req.user.email,
        studentName: inv.student_name,
        invoiceNumber: inv.id,
        amount: inv.amount,
        transactionId,
        paymentMethod
      });
    }

    // 3. Audit trail
    await logAudit(req, {
      action: 'INVOICE_PAID',
      entityType: 'INVOICE',
      entityId: invId,
      details: {
        studentId: inv.student_id,
        studentName: inv.student_name,
        amount: inv.amount,
        paymentMethod,
        transactionId,
        receiptNumber
      }
    });

    const updated = await dbQueryGet(db, 'SELECT * FROM invoices WHERE id = ?', [invId]);
    return res.json({
      success: true,
      message: 'Tuition invoice successfully settled.',
      invoice: formatInvoice(updated),
      receipt: {
        transactionId,
        receiptNumber,
        amount: Number(inv.amount || 0),
        paymentMethod,
        paidAt: new Date().toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
});

// Admin-only: Delete invoice
app.delete('/api/invoices/:id', authenticateToken, requireRole('Admin'), async (req, res, next) => {
  try {
    const invId = req.params.id;
    await dbExecuteWrite(db, 'DELETE FROM invoices WHERE id = ?', [invId]);

    await logAudit(req, {
      action: 'INVOICE_DELETED',
      entityType: 'INVOICE',
      entityId: invId
    });

    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// -------------------------------------------------------------
// 8. TELEMETRY & STATS ROUTE (Protected)
// -------------------------------------------------------------

app.get('/api/stats', authenticateToken, async (req, res) => {
  try {
    const activeFilter = "WHERE (semester IS NULL OR (semester NOT LIKE '1st Sem%' AND semester NOT LIKE '2nd Sem%'))";
    const totalStudentsRow = await dbQueryGet(db, `SELECT COUNT(*) as count FROM students ${activeFilter}`);
    const totalStudents = Number(totalStudentsRow?.count || 0);

    const gpaRow = await dbQueryGet(db, `SELECT ROUND(AVG(gpa), 2) as "avgGpa" FROM students ${activeFilter} AND gpa > 0`);
    const avgGpa = gpaRow?.avgGpa != null ? Number(gpaRow.avgGpa).toFixed(2) : '0.00';

    const attRow = await dbQueryGet(db, `SELECT ROUND(AVG(attendance)) as "avgAttendance" FROM students ${activeFilter}`);
    const avgAttendance = attRow?.avgAttendance != null ? Number(attRow.avgAttendance) : 0;

    const totalCoursesRow = await dbQueryGet(db, 'SELECT COUNT(*) as count FROM courses');
    const totalCourses = Number(totalCoursesRow?.count || 0);

    const atRiskRow = await dbQueryGet(db, `SELECT COUNT(*) as count FROM students ${activeFilter} AND (status = 'At Risk' OR gpa < 2.5 OR attendance < 75)`);
    const atRiskCount = Number(atRiskRow?.count || 0);

    const invoiceStats = await dbQueryGet(
      db,
      `
        SELECT
          COUNT(*) as "totalInvoices",
          COALESCE(SUM(amount), 0) as "totalBilled",
          COALESCE(SUM(CASE WHEN status = 'Paid' THEN amount ELSE 0 END), 0) as "totalCollected"
        FROM invoices
      `
    );

    const totalBilled = Number(invoiceStats?.totalBilled || 0);
    const totalCollected = Number(invoiceStats?.totalCollected || 0);
    const paidTuitionPercent = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

    const bucketRow = await dbQueryGet(
      db,
      `
        SELECT
          COALESCE(SUM(CASE WHEN gpa >= 3.8 THEN 1 ELSE 0 END), 0) AS tier1,
          COALESCE(SUM(CASE WHEN gpa >= 3.5 AND gpa < 3.8 THEN 1 ELSE 0 END), 0) AS tier2,
          COALESCE(SUM(CASE WHEN gpa >= 3.0 AND gpa < 3.5 THEN 1 ELSE 0 END), 0) AS tier3,
          COALESCE(SUM(CASE WHEN gpa < 3.0 THEN 1 ELSE 0 END), 0) AS tier4
        FROM students
      `
    );

    const gpaBuckets = [
      {
        label: '3.8 - 4.0',
        count: Number(bucketRow?.tier1 || 0),
        color: 'from-amber-400 to-yellow-500'
      },
      {
        label: '3.5 - 3.7',
        count: Number(bucketRow?.tier2 || 0),
        color: 'from-amber-500/80 to-amber-300'
      },
      {
        label: '3.0 - 3.4',
        count: Number(bucketRow?.tier3 || 0),
        color: 'from-zinc-400 to-zinc-600'
      },
      {
        label: '< 3.0',
        count: Number(bucketRow?.tier4 || 0),
        color: 'from-rose-400 to-red-500'
      }
    ];

    const rawHonorStudents = await dbQueryAll(
      db,
      `
        SELECT id, name, gpa, department, year, avatar, avatar as image, (department || ' • ' || year) as designation
        FROM students
        WHERE gpa >= 3.8
        ORDER BY gpa DESC
        LIMIT 5
      `
    );
    const honorStudents = rawHonorStudents.map(s => ({ ...s, gpa: Number(s.gpa || 0) }));

    const rawRecentNotices = await dbQueryAll(db, 'SELECT * FROM notices ORDER BY created_at DESC LIMIT 4');
    const recentNotices = rawRecentNotices.map(n => ({ ...n, date: formatDateValue(n.date) }));

    // Rich interactive telemetry breakdowns for Dashboard & Reports charts
    const rawDepartmentStats = await dbQueryAll(
      db,
      `
        SELECT
          COALESCE(NULLIF(TRIM(department), ''), 'Computer Science') AS department,
          COUNT(*) AS count,
          ROUND(AVG(CASE WHEN gpa > 0 THEN gpa END), 2) AS "avgGpa",
          ROUND(AVG(COALESCE(attendance, 100))) AS "avgAttendance"
        FROM students
        ${activeFilter}
        GROUP BY COALESCE(NULLIF(TRIM(department), ''), 'Computer Science')
        ORDER BY count DESC
      `
    );
    const departmentStats = rawDepartmentStats.map(d => ({
      department: d.department,
      count: Number(d.count || 0),
      avgGpa: d.avgGpa != null ? Number(d.avgGpa) : null,
      avgAttendance: d.avgAttendance != null ? Number(d.avgAttendance) : 0
    }));

    const rawAttendanceTrend = await dbQueryAll(
      db,
      `
        SELECT
          date,
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS present,
          SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) AS late,
          SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absent,
          ROUND(
            (SUM(CASE WHEN status = 'Present' THEN 1.0 WHEN status = 'Late' THEN 0.5 ELSE 0 END) / COUNT(*)) * 100
          ) AS rate
        FROM attendance
        GROUP BY date
        ORDER BY date DESC
        LIMIT 10
      `
    );
    const attendanceTrend = rawAttendanceTrend
      .map(r => ({
        date: formatDateValue(r.date),
        total: Number(r.total || 0),
        present: Number(r.present || 0),
        late: Number(r.late || 0),
        absent: Number(r.absent || 0),
        rate: Number(r.rate || 0)
      }))
      .reverse();

    const rawMonthlyTuition = await dbQueryAll(
      db,
      `
        SELECT
          COALESCE(NULLIF(substr(COALESCE(CAST(issue_date AS TEXT), ''), 1, 7), ''), '2026-01') AS month,
          COALESCE(SUM(CASE WHEN status = 'Paid' THEN amount ELSE 0 END), 0) AS collected,
          COALESCE(SUM(CASE WHEN status != 'Paid' THEN amount ELSE 0 END), 0) AS outstanding,
          COALESCE(SUM(amount), 0) AS billed,
          COUNT(*) AS count
        FROM invoices
        GROUP BY COALESCE(NULLIF(substr(COALESCE(CAST(issue_date AS TEXT), ''), 1, 7), ''), '2026-01')
        ORDER BY month ASC
        LIMIT 12
      `
    );
    const monthlyTuition = rawMonthlyTuition.map(m => ({
      month: m.month,
      collected: Number(m.collected || 0),
      outstanding: Number(m.outstanding || 0),
      billed: Number(m.billed || 0),
      count: Number(m.count || 0)
    }));

    return res.json({
      totalStudents,
      avgGpa,
      avgAttendance,
      totalCourses,
      atRiskCount,
      totalBilled,
      totalCollected,
      paidTuitionPercent,
      gpaBuckets,
      honorStudents,
      recentNotices,
      departmentStats,
      attendanceTrend,
      monthlyTuition
    });
  } catch (err) {
    console.error('Stats query error:', err);
    return res.status(500).json({ error: 'Failed to compute dashboard telemetry from database.' });
  }
});

// -------------------------------------------------------------
// 9. SYSTEM HEALTH, TELEMETRY METRICS & AUDIT LOGS
// -------------------------------------------------------------

// Public / LB Health Check Endpoint (System Telemetry & Dual-Dialect Database Ping)
app.get('/api/health', async (req, res) => {
  const database = await checkDatabaseHealth(db);
  const mem = process.memoryUsage();
  return res.json({
    status: database.status === 'connected' ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
    database,
    memory: {
      rssMb: Number((mem.rss / 1024 / 1024).toFixed(2)),
      heapUsedMb: Number((mem.heapUsed / 1024 / 1024).toFixed(2))
    }
  });
});

// Admin-only: Real-time telemetry metrics
app.get('/api/metrics', authenticateToken, requireRole('Admin'), (req, res) => {
  return res.json(getMetricsSnapshot(db));
});

// Admin-only: Paginated audit logs inspection
app.get('/api/audit-logs', authenticateToken, requireRole('Admin'), async (req, res, next) => {
  try {
    const { page, limit, action, search } = req.query;
    const result = await getAuditLogs({ page, limit, action, search });
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// -------------------------------------------------------------
// 10. NOTIFICATIONS CENTER ROUTES (Phase 5)
// -------------------------------------------------------------

// Authenticated: Get in-app notifications & unread count (runs throttled overdue/threshold scan)
app.get('/api/notifications', authenticateToken, async (req, res) => {
  await scanInstitutionalAlerts({ force: false });
  const primaryId = req.user.id;
  const altId = req.user.studentId || req.user.id;
  const data = await getUserNotifications(primaryId, altId);
  return res.json(data);
});

// Admin & Faculty: Trigger immediate institutional threshold & overdue invoice alert scan
app.post('/api/notifications/scan', authenticateToken, requireRole('Admin', 'Faculty'), async (req, res) => {
  const result = await scanInstitutionalAlerts({ force: true });
  const primaryId = req.user.id;
  const altId = req.user.studentId || req.user.id;
  const data = await getUserNotifications(primaryId, altId);
  return res.json({ success: true, ...result, ...data });
});

// Authenticated: Mark notification as read
app.patch('/api/notifications/:id/read', authenticateToken, async (req, res) => {
  const primaryId = req.user.id;
  const altId = req.user.studentId || req.user.id;
  const success = await markNotificationRead(req.params.id, primaryId, altId);
  return res.json({ success });
});

// Authenticated: Mark all notifications as read
app.post('/api/notifications/read-all', authenticateToken, async (req, res) => {
  const primaryId = req.user.id;
  const altId = req.user.studentId || req.user.id;
  const success = await markAllNotificationsRead(primaryId, altId);
  return res.json({ success });
});

// Authenticated: Delete a notification
app.delete('/api/notifications/:id', authenticateToken, async (req, res) => {
  const primaryId = req.user.id;
  const altId = req.user.studentId || req.user.id;
  const success = await deleteNotification(req.params.id, primaryId, altId);
  return res.json({ success });
});

// Admin-only: Dispatch campus broadcast or targeted notification
app.post('/api/notifications', authenticateToken, requireRole('Admin'), async (req, res) => {
  const { userId, type = 'info', title, message, link } = req.body;
  if (!title || !message) {
    return res.status(400).json({ error: 'Title and message are required.' });
  }

  const notif = await createNotification({ userId, type, title, message, link });
  await logAudit(req, {
    action: 'NOTIFICATION_BROADCAST',
    entityType: 'NOTIFICATION',
    entityId: notif?.id,
    details: { target: userId || 'BROADCAST', title, type }
  });

  return res.status(201).json({ success: true, notification: notif });
});

// -------------------------------------------------------------
// 11. EMAIL DISPATCH & OUTBOX AUDIT ROUTES (Phase 5)
// -------------------------------------------------------------

// Admin-only: Retrieve sent email logs
app.get('/api/admin/email-logs', authenticateToken, requireRole('Admin'), async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const logs = await dbQueryAll(db, 'SELECT * FROM email_logs ORDER BY sent_at DESC LIMIT ?', [limit]);
    return res.json({ success: true, logs });
  } catch {
    return res.status(500).json({ error: 'Failed to retrieve email logs.' });
  }
});

// Admin-only: Dispatch test email
app.post('/api/admin/email/test', authenticateToken, requireRole('Admin'), async (req, res) => {
  try {
    const targetEmail = req.body.to || req.user.email;
    const result = await sendEmail({
      to: targetEmail,
      subject: 'Aura Academy — System Telemetry Mail Verification',
      text: 'This is a test email dispatched from Aura Academy Campus Intelligence administration.',
      html: `
        <div style="font-family: sans-serif; background: #030712; color: #f8fafc; padding: 24px;">
          <h2 style="color: #6366f1;">Aura Academy Telemetry Ping</h2>
          <p>SMTP and Transactional Mail subsystem is operational.</p>
          <p>Timestamp: <strong>${new Date().toISOString()}</strong></p>
        </div>
      `,
      template: 'test_telemetry'
    });

    return res.json({ success: true, message: `Test email dispatched to ${targetEmail}`, result });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to dispatch test email: ' + err.message });
  }
});

// -------------------------------------------------------------
// 12. INSTITUTIONAL SYSTEM SETTINGS (Phase 5)
// -------------------------------------------------------------

// Authenticated: Read current global system configuration
app.get('/api/settings', authenticateToken, async (req, res, next) => {
  try {
    const settings = { ...(await getSettings()) };
    const isAdminUser = (req.user.canonicalRole || normalizeRole(req.user.role)) === 'Admin';
    if (!isAdminUser) {
      delete settings.faculty_invite_code;
    }
    return res.json({ success: true, settings });
  } catch (err) {
    next(err);
  }
});

// Admin-only: List Faculty / Teacher accounts
app.get('/api/admin/teachers', authenticateToken, requireRole('Admin'), async (req, res) => {
  try {
    const users = await dbQueryAll(db, 'SELECT id, name, email, role, avatar, created_at FROM users ORDER BY created_at DESC');
    const teachers = users.filter((u) => normalizeRole(u.role) === 'Faculty');
    return res.json({ success: true, teachers });
  } catch {
    return res.status(500).json({ error: 'Failed to load teacher accounts.' });
  }
});

// Admin-only: Provision a new Teacher / Faculty account
app.post('/api/admin/teachers', authenticateToken, requireRole('Admin'), validate(createTeacherSchema), async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await dbQueryGet(db, 'SELECT id FROM users WHERE LOWER(email) = ?', [normalizedEmail]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email address already exists.' });
    }

    const id = `USR-FAC-${Date.now().toString().slice(-6)}`;
    const canonical = normalizeRole(role) === 'Faculty' ? role.trim() : 'Faculty';
    const avatar = generateInitialsAvatar(name.trim(), canonical);
    const hashedPassword = await hashPassword(password);

    await dbExecuteWrite(
      db,
      `
        INSERT INTO users (id, name, email, password, role, avatar)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      [id, name.trim(), normalizedEmail, hashedPassword, canonical, avatar]
    );

    const teacher = { id, name: name.trim(), email: normalizedEmail, role: canonical, avatar };

    await logAudit(req, {
      action: 'TEACHER_PROVISIONED',
      entityType: 'USER',
      entityId: id,
      details: { email: normalizedEmail, role: canonical }
    });

    await sendWelcomeEmail({
      to: normalizedEmail,
      studentName: name.trim(),
      studentId: id,
      role: canonical
    });

    return res.status(201).json({ success: true, teacher });
  } catch (err) {
    next(err);
  }
});

// Admin-only: Remove a Teacher / Faculty account
app.delete('/api/admin/teachers/:id', authenticateToken, requireRole('Admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete your own account.' });
    }
    const target = await dbQueryGet(db, 'SELECT id, email, role FROM users WHERE id = ?', [id]);
    if (!target || normalizeRole(target.role) !== 'Faculty') {
      return res.status(404).json({ error: 'Teacher account not found.' });
    }
    await dbExecuteWrite(db, 'DELETE FROM users WHERE id = ?', [id]);
    await logAudit(req, {
      action: 'TEACHER_DELETED',
      entityType: 'USER',
      entityId: id,
      details: { email: target.email }
    });
    return res.json({ success: true, message: 'Teacher account removed.' });
  } catch (err) {
    next(err);
  }
});

// Admin-only: Update system configurations (re-evaluates institutional threshold alerts)
app.put('/api/settings', authenticateToken, requireRole('Admin'), validate(updateSettingsSchema), async (req, res, next) => {
  try {
    const updated = await updateSettings(req.body);
    const alertScan = await scanInstitutionalAlerts({ force: true });
    await logAudit(req, {
      action: 'SETTINGS_UPDATED',
      entityType: 'SETTINGS',
      details: req.body
    });
    return res.json({ success: true, settings: updated, alertsGenerated: alertScan.generatedCount });
  } catch (err) {
    next(err);
  }
});

// Admin-only: Trigger instant database backup from UI
app.post('/api/admin/backup', authenticateToken, requireRole('Admin'), async (req, res) => {
  try {
    const backupPath = await createDatabaseBackup();
    const stats = fs.statSync(backupPath);
    const sizeMb = (stats.size / 1024 / 1024).toFixed(3);
    const filename = path.basename(backupPath);

    await logAudit(req, {
      action: 'DATABASE_BACKUP_TRIGGERED',
      entityType: 'DATABASE',
      details: { filename, sizeMb }
    });

    return res.json({
      success: true,
      message: 'Atomic database snapshot created successfully.',
      filename,
      sizeMb,
      createdAt: new Date().toISOString()
    });
  } catch (err) {
    return res.status(500).json({ error: 'Backup generation failed: ' + err.message });
  }
});

// Centralized standardized error handler
app.use(errorHandler);

export default app;

