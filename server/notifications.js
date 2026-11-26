import db from './db.js';
import { logger } from './logger.js';
import { getSettings } from './settings.js';
import { normalizeRole } from './auth.js';
import {
  isPostgresEnabled,
  queryAll as adapterQueryAll,
  queryGet as adapterQueryGet,
  executeWrite as adapterExecuteWrite
} from './postgres-adapter.js';

let lastScanAtMs = 0;
let schedulerStarted = false;

function formatUtcCutoff(windowHours = 12) {
  const cutoff = new Date(Date.now() - Math.max(0, windowHours) * 3600_000);
  return cutoff.toISOString().replace('T', ' ').slice(0, 19);
}

/**
 * Creates a notification in the database.
 * Runs through PostgreSQL adapter when DATABASE_URL is configured, or synchronously on SQLite locally.
 */
export function createNotification({ userId = null, type = 'info', title, message, link = null }) {
  const id = `NOTIF-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const sql = `
    INSERT INTO notifications (id, user_id, type, title, message, link, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `;

  if (isPostgresEnabled()) {
    return (async () => {
      try {
        await adapterExecuteWrite(db, sql, [id, userId, type, title, message, link]);
        logger.info(`[Notification] Created: [${type.toUpperCase()}] "${title}" -> ${userId || 'BROADCAST'}`);
        return { id, userId, type, title, message, link, is_read: 0 };
      } catch (err) {
        logger.error('Failed to create notification', { error: err.message });
        return null;
      }
    })();
  }

  try {
    db.prepare(sql).run(id, userId, type, title, message, link);
    logger.info(`[Notification] Created: [${type.toUpperCase()}] "${title}" -> ${userId || 'BROADCAST'}`);
    return { id, userId, type, title, message, link, is_read: 0 };
  } catch (err) {
    logger.error('Failed to create notification', { error: err.message });
    return null;
  }
}

/**
 * Checks if a matching unread/recent notification already exists to prevent alert spam.
 * Uses standard portable SQL (`created_at >= ?` with ISO cutoff) compatible with both SQLite and PostgreSQL.
 */
function buildRecentNotificationQuery({ userId = null, type, title, windowHours = 12 }) {
  const cutoffIso = formatUtcCutoff(windowHours);
  if (userId === null || userId === undefined || userId === '') {
    return {
      sql: `
        SELECT id FROM notifications
        WHERE type = ?
          AND title = ?
          AND user_id IS NULL
          AND created_at >= ?
        LIMIT 1
      `,
      params: [type, title, cutoffIso]
    };
  }
  return {
    sql: `
      SELECT id FROM notifications
      WHERE type = ?
        AND title = ?
        AND user_id = ?
        AND created_at >= ?
      LIMIT 1
    `,
    params: [type, title, userId, cutoffIso]
  };
}

function hasRecentNotification({ userId = null, type, title, windowHours = 12 }) {
  if (!windowHours || windowHours <= 0) return false;
  try {
    const { sql, params } = buildRecentNotificationQuery({ userId, type, title, windowHours });
    const row = db.prepare(sql).get(...params);
    return Boolean(row);
  } catch {
    return false;
  }
}

async function hasRecentNotificationAsync({ userId = null, type, title, windowHours = 12 }) {
  if (!windowHours || windowHours <= 0) return false;
  try {
    const { sql, params } = buildRecentNotificationQuery({ userId, type, title, windowHours });
    const row = await adapterQueryGet(db, sql, params);
    return Boolean(row);
  } catch {
    return false;
  }
}

function createDeduplicatedNotification({ userId = null, type = 'info', title, message, link = null, windowHours = 12 }) {
  if (hasRecentNotification({ userId, type, title, windowHours })) {
    return null;
  }
  return createNotification({ userId, type, title, message, link });
}

async function createDeduplicatedNotificationAsync({ userId = null, type = 'info', title, message, link = null, windowHours = 12 }) {
  if (await hasRecentNotificationAsync({ userId, type, title, windowHours })) {
    return null;
  }
  return createNotification({ userId, type, title, message, link });
}

function getStaffRecipients() {
  try {
    const users = db.prepare('SELECT id, role FROM users').all();
    return users.filter((u) => {
      const canonical = normalizeRole(u.role);
      return canonical === 'Admin' || canonical === 'Faculty';
    });
  } catch {
    return [];
  }
}

async function getStaffRecipientsAsync() {
  try {
    const users = await adapterQueryAll(db, 'SELECT id, role FROM users');
    return users.filter((u) => {
      const canonical = normalizeRole(u.role);
      return canonical === 'Admin' || canonical === 'Faculty';
    });
  } catch {
    return [];
  }
}

function findLinkedUserId(student) {
  if (!student) return null;
  try {
    if (student.email) {
      const byEmail = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(student.email);
      if (byEmail) return byEmail.id;
    }
    return null;
  } catch {
    return null;
  }
}

async function findLinkedUserIdAsync(student) {
  if (!student?.email) return null;
  try {
    const byEmail = await adapterQueryGet(db, 'SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [student.email]);
    return byEmail ? byEmail.id : null;
  } catch {
    return null;
  }
}

/**
 * Evaluates a single scholar against AdminSettings thresholds
 * (attendance_warning_threshold & honor_roll_gpa_threshold) and generates deduplicated alerts.
 */
export async function evaluateStudentThresholdAlerts(studentId) {
  const generated = [];
  if (!studentId) return generated;

  try {
    const student = await adapterQueryGet(db, 'SELECT * FROM students WHERE id = ?', [studentId]);
    if (!student) return generated;

    const settings = await getSettings();
    const attendanceThreshold = Number(settings.attendance_warning_threshold) || 75;
    const honorGpaThreshold = Number(settings.honor_roll_gpa_threshold) || 3.5;

    const rate = student.attendance !== undefined && student.attendance !== null ? Number(student.attendance) : 100;
    const gpa = Number(student.gpa || 0);
    const linkedUserId = await findLinkedUserIdAsync(student);
    const staff = await getStaffRecipientsAsync();

    if (rate < attendanceThreshold) {
      if (linkedUserId) {
        const personal = await createDeduplicatedNotificationAsync({
          userId: linkedUserId,
          type: 'warning',
          title: `Attendance Below ${attendanceThreshold}% Threshold`,
          message: `Your attendance rate is currently ${Math.round(rate)}%, below the ${attendanceThreshold}% requirement.`,
          link: 'attendance'
        });
        if (personal) generated.push(personal);
      }

      for (const sUser of staff) {
        const alert = await createDeduplicatedNotificationAsync({
          userId: sUser.id,
          type: 'warning',
          title: `Attendance Alert: ${student.name}`,
          message: `${student.name} (${student.id}) dropped to ${Math.round(rate)}% attendance (threshold: ${attendanceThreshold}%).`,
          link: 'attendance'
        });
        if (alert) generated.push(alert);
      }
    }

    if (gpa > 0 && gpa >= honorGpaThreshold) {
      if (linkedUserId) {
        const personal = await createDeduplicatedNotificationAsync({
          userId: linkedUserId,
          type: 'academic',
          title: `Honor Roll Threshold Achieved`,
          message: `Congratulations! Your cumulative GPA reached ${gpa.toFixed(2)} (threshold: ${honorGpaThreshold.toFixed(2)}).`,
          link: 'gradebook'
        });
        if (personal) generated.push(personal);
      }

      for (const sUser of staff) {
        const alert = await createDeduplicatedNotificationAsync({
          userId: sUser.id,
          type: 'academic',
          title: `Honor Roll Qualifier: ${student.name}`,
          message: `${student.name} (${student.id}) achieved ${gpa.toFixed(2)} GPA, crossing the ${honorGpaThreshold.toFixed(2)} honor roll threshold.`,
          link: 'gradebook'
        });
        if (alert) generated.push(alert);
      }
    }
  } catch (err) {
    logger.error('Failed to evaluate student threshold alerts', { studentId, error: err.message });
  }

  return generated;
}

/**
 * Scans campus records for overdue invoices and threshold crossings.
 * Supports both local SQLite and async PostgreSQL adapter execution.
 */
async function scanInstitutionalAlertsPg() {
  let generatedCount = 0;
  let overdueMarked = 0;

  try {
    const today = new Date().toISOString().split('T')[0];
    const staff = await getStaffRecipientsAsync();

    const markResult = await adapterExecuteWrite(db, `
      UPDATE invoices
      SET status = 'Overdue'
      WHERE status = 'Pending'
        AND due_date IS NOT NULL
        AND CAST(due_date AS TEXT) != ''
        AND CAST(due_date AS TEXT) < ?
    `, [today]);
    overdueMarked = markResult?.changes || 0;

    const overdueInvoices = await adapterQueryAll(db, `
      SELECT * FROM invoices
      WHERE status = 'Overdue'
      ORDER BY due_date ASC
      LIMIT 25
    `);

    for (const inv of overdueInvoices) {
      const student = await adapterQueryGet(db, 'SELECT id, name, email FROM students WHERE id = ?', [inv.student_id]);
      const linkedUserId = await findLinkedUserIdAsync(student);

      if (linkedUserId) {
        const scholarAlert = await createDeduplicatedNotificationAsync({
          userId: linkedUserId,
          type: 'finance',
          title: `Overdue Bursary Invoice: ${inv.id}`,
          message: `Invoice ${inv.id} ($${Number(inv.amount || 0).toLocaleString()}) due on ${inv.due_date || today} is overdue. Please settle in Finance.`,
          link: 'finance'
        });
        if (scholarAlert) generatedCount++;
      }

      for (const sUser of staff) {
        const staffAlert = await createDeduplicatedNotificationAsync({
          userId: sUser.id,
          type: 'finance',
          title: `Overdue Invoice: ${inv.id}`,
          message: `${inv.student_name || student?.name || inv.student_id} has an overdue balance of $${Number(inv.amount || 0).toLocaleString()} (due ${inv.due_date || today}).`,
          link: 'finance'
        });
        if (staffAlert) generatedCount++;
      }
    }

    const settings = await getSettings();
    const attendanceThreshold = Number(settings.attendance_warning_threshold) || 75;
    const honorGpaThreshold = Number(settings.honor_roll_gpa_threshold) || 3.5;

    const belowAttendance = await adapterQueryAll(db, `
      SELECT id, name, email, attendance FROM students
      WHERE attendance IS NOT NULL AND attendance < ?
    `, [attendanceThreshold]);

    const honorQualifiers = await adapterQueryAll(db, `
      SELECT id, name, email, gpa FROM students
      WHERE gpa IS NOT NULL AND gpa > 0 AND gpa >= ?
    `, [honorGpaThreshold]);

    for (const st of belowAttendance) {
      const linkedUserId = await findLinkedUserIdAsync(st);
      if (linkedUserId) {
        const n = await createDeduplicatedNotificationAsync({
          userId: linkedUserId,
          type: 'warning',
          title: `Attendance Below ${attendanceThreshold}% Threshold`,
          message: `Your current attendance (${Math.round(st.attendance)}%) is below the institutional minimum of ${attendanceThreshold}%.`,
          link: 'attendance'
        });
        if (n) generatedCount++;
      }
    }

    for (const st of honorQualifiers) {
      const linkedUserId = await findLinkedUserIdAsync(st);
      if (linkedUserId) {
        const n = await createDeduplicatedNotificationAsync({
          userId: linkedUserId,
          type: 'academic',
          title: `Honor Roll Threshold Achieved`,
          message: `Your GPA of ${Number(st.gpa).toFixed(2)} qualifies under the ${honorGpaThreshold.toFixed(2)} Honor Roll standard.`,
          link: 'gradebook'
        });
        if (n) generatedCount++;
      }
    }
  } catch (err) {
    logger.error('Institutional alert scan (PostgreSQL) failed', { error: err.message });
  }

  return { skipped: false, generatedCount, overdueMarked };
}

export async function scanInstitutionalAlerts({ force = false, cooldownMs = 60_000 } = {}) {
  const now = Date.now();
  if (!force && now - lastScanAtMs < cooldownMs) {
    return { skipped: true, generatedCount: 0, overdueMarked: 0 };
  }
  lastScanAtMs = now;

  if (isPostgresEnabled()) {
    return scanInstitutionalAlertsPg();
  }

  let generatedCount = 0;
  let overdueMarked = 0;

  try {
    const today = new Date().toISOString().split('T')[0];
    const staff = getStaffRecipients();

    // 1. Auto-transition Pending invoices past due_date -> Overdue (ANSI SQL compatible with SQLite & PostgreSQL)
    const markResult = db.prepare(`
      UPDATE invoices
      SET status = 'Overdue'
      WHERE status = 'Pending'
        AND due_date IS NOT NULL
        AND CAST(due_date AS TEXT) != ''
        AND CAST(due_date AS TEXT) < ?
    `).run(today);
    overdueMarked = markResult?.changes || 0;

    // 2. Emit overdue invoice alerts (linked scholar + staff)
    const overdueInvoices = db.prepare(`
      SELECT * FROM invoices
      WHERE status = 'Overdue'
      ORDER BY due_date ASC
      LIMIT 25
    `).all();

    for (const inv of overdueInvoices) {
      const student = db.prepare('SELECT id, name, email FROM students WHERE id = ?').get(inv.student_id);
      const linkedUserId = findLinkedUserId(student);

      if (linkedUserId) {
        const scholarAlert = createDeduplicatedNotification({
          userId: linkedUserId,
          type: 'finance',
          title: `Overdue Bursary Invoice: ${inv.id}`,
          message: `Invoice ${inv.id} ($${Number(inv.amount || 0).toLocaleString()}) due on ${inv.due_date || today} is overdue. Please settle in Finance.`,
          link: 'finance'
        });
        if (scholarAlert) generatedCount++;
      }

      for (const sUser of staff) {
        const staffAlert = createDeduplicatedNotification({
          userId: sUser.id,
          type: 'finance',
          title: `Overdue Invoice: ${inv.id}`,
          message: `${inv.student_name || student?.name || inv.student_id} has an overdue balance of $${Number(inv.amount || 0).toLocaleString()} (due ${inv.due_date || today}).`,
          link: 'finance'
        });
        if (staffAlert) generatedCount++;
      }
    }

    // 3. Evaluate AdminSettings thresholds across cohort
    const settings = await getSettings();
    const attendanceThreshold = Number(settings.attendance_warning_threshold) || 75;
    const honorGpaThreshold = Number(settings.honor_roll_gpa_threshold) || 3.5;

    const belowAttendance = db.prepare(`
      SELECT id, name, email, attendance FROM students
      WHERE attendance IS NOT NULL AND attendance < ?
    `).all(attendanceThreshold);

    const honorQualifiers = db.prepare(`
      SELECT id, name, email, gpa FROM students
      WHERE gpa IS NOT NULL AND gpa > 0 AND gpa >= ?
    `).all(honorGpaThreshold);

    // Individual scholar alerts for linked accounts
    for (const st of belowAttendance) {
      const linkedUserId = findLinkedUserId(st);
      if (linkedUserId) {
        const n = createDeduplicatedNotification({
          userId: linkedUserId,
          type: 'warning',
          title: `Attendance Below ${attendanceThreshold}% Threshold`,
          message: `Your current attendance (${Math.round(st.attendance)}%) is below the institutional minimum of ${attendanceThreshold}%.`,
          link: 'attendance'
        });
        if (n) generatedCount++;
      }
    }

    for (const st of honorQualifiers) {
      const linkedUserId = findLinkedUserId(st);
      if (linkedUserId) {
        const n = createDeduplicatedNotification({
          userId: linkedUserId,
          type: 'academic',
          title: `Honor Roll Threshold Achieved`,
          message: `Your GPA of ${Number(st.gpa).toFixed(2)} qualifies under the ${honorGpaThreshold.toFixed(2)} Honor Roll standard.`,
          link: 'gradebook'
        });
        if (n) generatedCount++;
      }
    }

    // Consolidated staff digest when threshold settings change or scan runs
    if (belowAttendance.length > 0) {
      for (const sUser of staff) {
        const n = createDeduplicatedNotification({
          userId: sUser.id,
          type: 'warning',
          title: `Attendance Threshold Watch (${attendanceThreshold}%)`,
          message: `${belowAttendance.length} scholar(s) currently fall below the ${attendanceThreshold}% attendance warning threshold.`,
          link: 'attendance',
          windowHours: force ? 0 : 12
        });
        if (n) generatedCount++;
      }
    }

    if (honorQualifiers.length > 0) {
      for (const sUser of staff) {
        const n = createDeduplicatedNotification({
          userId: sUser.id,
          type: 'academic',
          title: `Honor Roll Standing Summary (${honorGpaThreshold.toFixed(2)}+ GPA)`,
          message: `${honorQualifiers.length} scholar(s) meet the ${honorGpaThreshold.toFixed(2)} GPA honor roll threshold.`,
          link: 'reports',
          windowHours: force ? 0 : 12
        });
        if (n) generatedCount++;
      }
    }
  } catch (err) {
    logger.error('Institutional alert scan failed', { error: err.message });
  }

  return { skipped: false, generatedCount, overdueMarked };
}

/**
 * Starts background scheduled checks for overdue invoices and academic threshold alerts.
 */
export function startAlertScheduler(intervalMs = 5 * 60 * 1000) {
  if (schedulerStarted || process.env.VITEST === 'true') return;
  schedulerStarted = true;
  const timer = setInterval(() => {
    scanInstitutionalAlerts({ force: false });
  }, intervalMs);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
}

/**
 * Fetches notifications for a user (including global broadcasts and linked student ID).
 */
export function getUserNotifications(userId, altUserId = null) {
  const primary = userId || '';
  const secondary = altUserId || primary;
  const sql = `
    SELECT * FROM notifications
    WHERE user_id IS NULL OR user_id = ? OR user_id = ?
    ORDER BY created_at DESC
    LIMIT 50
  `;

  if (isPostgresEnabled()) {
    return (async () => {
      try {
        const rows = await adapterQueryAll(db, sql, [primary, secondary]);
        const unreadCount = rows.filter((r) => Number(r.is_read) === 0).length;
        return { notifications: rows, unreadCount };
      } catch (err) {
        logger.error('Failed to fetch user notifications', { error: err.message });
        return { notifications: [], unreadCount: 0 };
      }
    })();
  }

  try {
    const rows = db.prepare(sql).all(primary, secondary);
    const unreadCount = rows.filter(r => r.is_read === 0).length;
    return { notifications: rows, unreadCount };
  } catch (err) {
    logger.error('Failed to fetch user notifications', { error: err.message });
    return { notifications: [], unreadCount: 0 };
  }
}

/**
 * Marks a notification as read.
 */
export function markNotificationRead(id, userId, altUserId = null) {
  const primary = userId || '';
  const secondary = altUserId || primary;
  const sql = `
    UPDATE notifications
    SET is_read = 1
    WHERE id = ? AND (user_id IS NULL OR user_id = ? OR user_id = ?)
  `;

  if (isPostgresEnabled()) {
    return (async () => {
      try {
        const res = await adapterExecuteWrite(db, sql, [id, primary, secondary]);
        return res.changes > 0;
      } catch (err) {
        logger.error('Failed to mark notification as read', { error: err.message });
        return false;
      }
    })();
  }

  try {
    const res = db.prepare(sql).run(id, primary, secondary);
    return res.changes > 0;
  } catch (err) {
    logger.error('Failed to mark notification as read', { error: err.message });
    return false;
  }
}

/**
 * Marks all notifications as read for a given user.
 */
export function markAllNotificationsRead(userId, altUserId = null) {
  const primary = userId || '';
  const secondary = altUserId || primary;
  const sql = `
    UPDATE notifications
    SET is_read = 1
    WHERE user_id IS NULL OR user_id = ? OR user_id = ?
  `;

  if (isPostgresEnabled()) {
    return (async () => {
      try {
        await adapterExecuteWrite(db, sql, [primary, secondary]);
        return true;
      } catch (err) {
        logger.error('Failed to mark all notifications as read', { error: err.message });
        return false;
      }
    })();
  }

  try {
    db.prepare(sql).run(primary, secondary);
    return true;
  } catch (err) {
    logger.error('Failed to mark all notifications as read', { error: err.message });
    return false;
  }
}

/**
 * Deletes a notification.
 */
export function deleteNotification(id, userId, altUserId = null) {
  const primary = userId || '';
  const secondary = altUserId || primary;
  const sql = `
    DELETE FROM notifications
    WHERE id = ? AND (user_id IS NULL OR user_id = ? OR user_id = ?)
  `;

  if (isPostgresEnabled()) {
    return (async () => {
      try {
        const res = await adapterExecuteWrite(db, sql, [id, primary, secondary]);
        return res.changes > 0;
      } catch (err) {
        logger.error('Failed to delete notification', { error: err.message });
        return false;
      }
    })();
  }

  try {
    const res = db.prepare(sql).run(id, primary, secondary);
    return res.changes > 0;
  } catch (err) {
    logger.error('Failed to delete notification', { error: err.message });
    return false;
  }
}
