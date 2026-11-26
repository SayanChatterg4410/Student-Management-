import { describe, it, expect, beforeAll, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import pg from 'pg';
import request from 'supertest';
import app from '../server/app.js';
import db from '../server/db.js';
import { generateToken } from '../server/auth.js';
import { logAudit, getAuditLogs } from '../server/audit.js';
import { getSettings, updateSettings } from '../server/settings.js';
import { sendEmail } from '../server/email.js';
import {
  convertPlaceholders,
  translateSqlForPostgres,
  queryAll,
  queryGet,
  withTransaction,
  checkDatabaseHealth
} from '../server/postgres-adapter.js';

describe('Production API Test Suite (Phase 4)', () => {
  let adminToken;
  let scholarToken;
  let testStudentId;

  beforeAll(() => {
    // Generate valid test JWTs
    const adminUser = db.prepare("SELECT id, name, email, role FROM users WHERE role LIKE '%Admin%' OR role LIKE '%Director%' LIMIT 1").get();
    const fallbackAdmin = adminUser || { id: 'USR-ADMIN-TEST', name: 'Admin Test', email: 'admin@test.edu', role: 'System Administrator' };
    adminToken = generateToken(fallbackAdmin);

    const scholarUser = db.prepare("SELECT id, name, email, role FROM users WHERE role = 'Scholar' LIMIT 1").get();
    const fallbackScholar = scholarUser || { id: 'USR-SCHOLAR-TEST', name: 'Scholar Test', email: 'scholar@test.edu', role: 'Scholar' };
    scholarToken = generateToken(fallbackScholar);
  });

  // 1. Health & Telemetry Endpoint
  describe('GET /api/health', () => {
    it('should return 200 with system telemetry and connected database', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'healthy');
      expect(res.body.database).toHaveProperty('status', 'connected');
      expect(typeof res.body.database.latencyMs).toBe('number');
      expect(res.body).toHaveProperty('memory');
      expect(res.body.memory).toHaveProperty('rssMb');
    });
  });

  // 2. Zod Validation & Standardized API Errors
  describe('Zod Validation & Error Standardization', () => {
    it('should reject invalid email format with standardized VALIDATION_ERROR', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'not-a-valid-email', password: '123' });

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('success', false);
      expect(res.body).toHaveProperty('code', 'VALIDATION_ERROR');
      expect(res.body).toHaveProperty('error');
      expect(Array.isArray(res.body.details)).toBe(true);
      expect(res.body).toHaveProperty('requestId');
      expect(res.body).toHaveProperty('timestamp');
    });

    it('should reject student creation with missing required fields', async () => {
      const res = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'A' }); // Missing email, department, year

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
      expect(res.body.details.length).toBeGreaterThan(0);
    });
  });

  // 3. Authentication & RBAC Enforcement
  describe('Authentication & RBAC', () => {
    it('should reject unauthenticated access with 401', async () => {
      const res = await request(app).get('/api/students');
      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error');
    });

    it('should reject scholar attempting Admin-only mutation with 403', async () => {
      const res = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${scholarToken}`)
        .send({
          name: 'Unauthorized Scholar Create',
          email: 'unauth@test.edu',
          department: 'Computer Science',
          year: '1st Year'
        });

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('insufficient permissions');
    });
  });

  // 4. Server-Side Pagination & Filtering
  describe('Server-Side Pagination & Filtering', () => {
    it('should return paginated slice and total record count', async () => {
      const res = await request(app)
        .get('/api/students?page=1&limit=2')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('total');
      expect(res.body).toHaveProperty('page', 1);
      expect(res.body).toHaveProperty('limit', 2);
      expect(res.body).toHaveProperty('totalPages');
      expect(res.body).toHaveProperty('hasMore');
      expect(Array.isArray(res.body.students)).toBe(true);
      expect(res.body.students.length).toBeLessThanOrEqual(2);
    });

    it('should filter records by department and search keyword', async () => {
      const res = await request(app)
        .get('/api/students?department=Computer Science&search=sayan')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('students');
      for (const s of res.body.students) {
        expect(s.department).toBe('Computer Science');
      }
    });
  });

  // 5. Student CRUD Lifecycle & Audit Logging
  describe('Student CRUD & Audit Trail', () => {
    const uniqueEmail = `test.scholar.${Date.now()}@aura.edu`;

    it('should create a new student and generate audit log', async () => {
      const res = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Elena Rostova',
          email: uniqueEmail,
          department: 'Computer Science',
          year: '1st Year',
          bio: 'Autonomous robotics researcher.'
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('student');
      testStudentId = res.body.student.id;
      expect(testStudentId).toMatch(/^STU-2026-\d+/);

      // Verify Audit Log was recorded
      const auditLog = db.prepare("SELECT * FROM audit_logs WHERE action = 'STUDENT_CREATED' AND entity_id = ?").get(testStudentId);
      expect(auditLog).toBeDefined();
      expect(auditLog.entity_type).toBe('STUDENT');
    });

    it('should update the student and generate audit log', async () => {
      expect(testStudentId).toBeDefined();

      const res = await request(app)
        .put(`/api/students/${testStudentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Elena Rostova-Petrov',
          status: 'Active'
        });

      expect(res.status).toBe(200);
      expect(res.body.student.name).toBe('Elena Rostova-Petrov');

      // Verify Audit Log was recorded
      const auditLog = db.prepare("SELECT * FROM audit_logs WHERE action = 'STUDENT_UPDATED' AND entity_id = ?").get(testStudentId);
      expect(auditLog).toBeDefined();
    });

    it('should delete the student and generate audit log', async () => {
      expect(testStudentId).toBeDefined();

      const res = await request(app)
        .delete(`/api/students/${testStudentId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);

      // Verify Audit Log was recorded
      const auditLog = db.prepare("SELECT * FROM audit_logs WHERE action = 'STUDENT_DELETED' AND entity_id = ?").get(testStudentId);
      expect(auditLog).toBeDefined();
    });
  });

  // 6. Audit Logs Endpoint
  describe('GET /api/audit-logs', () => {
    it('should return paginated audit logs for Admin', async () => {
      const res = await request(app)
        .get('/api/audit-logs?page=1&limit=5')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('logs');
      expect(res.body).toHaveProperty('total');
      expect(res.body.total).toBeGreaterThan(0);
      expect(Array.isArray(res.body.logs)).toBe(true);
    });
  });

  // 7. Phase 5 — Feature Upgrades Integration Tests
  describe('Phase 5 Feature Upgrades', () => {
    let studentForPhase5;
    let courseForPhase5;
    let invoiceForPhase5;
    let notificationId;

    beforeAll(() => {
      // Find or insert student for phase 5 tests
      studentForPhase5 = db.prepare("SELECT * FROM students LIMIT 1").get();
      if (!studentForPhase5) {
        db.prepare(`
          INSERT INTO students (id, name, email, department, year, gpa, attendance, status, guardian_name, tuition_status)
          VALUES ('STU-2026-9999', 'Phase5 Test Scholar', 'p5test@aura.edu', 'Computer Science', '3rd Year', 3.85, 68, 'Active', 'Guardian Test', 'Pending')
        `).run();
        studentForPhase5 = db.prepare("SELECT * FROM students WHERE id = 'STU-2026-9999'").get();
      }

      // Find or insert course
      courseForPhase5 = db.prepare("SELECT * FROM courses LIMIT 1").get();
      if (!courseForPhase5) {
        db.prepare(`
          INSERT INTO courses (id, code, title, credits, department, instructor, schedule, room, capacity, enrolled)
          VALUES ('CRS-P5-01', 'CS999', 'Advanced Quantum Computing', 4, 'Computer Science', 'Dr. Test', 'Mon/Wed 10:00 AM', 'Room 101', 30, 0)
        `).run();
        courseForPhase5 = db.prepare("SELECT * FROM courses WHERE id = 'CRS-P5-01'").get();
      }

      // Find or insert invoice
      const testInvId = `INV-P5-${Date.now()}`;
      db.prepare(`
        INSERT INTO invoices (id, student_id, student_name, term, amount, status, issue_date, due_date)
        VALUES (?, ?, ?, 'Spring 2026', 4500, 'Pending', '2026-01-15', '2026-04-15')
      `).run(testInvId, studentForPhase5.id, studentForPhase5.name);
      invoiceForPhase5 = db.prepare("SELECT * FROM invoices WHERE id = ?").get(testInvId);
    });

    // 7.1 PDF Official Transcripts Payload
    it('GET /api/students/:id/transcript should return certified transcript metadata', async () => {
      const res = await request(app)
        .get(`/api/students/${studentForPhase5.id}/transcript`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body).toHaveProperty('transcript');
      expect(res.body.transcript.scholar.id).toBe(studentForPhase5.id);
      expect(res.body.transcript).toHaveProperty('coursework');
      expect(res.body.transcript.academicSummary).toHaveProperty('verificationHash');
      expect(res.body.transcript.academicSummary).toHaveProperty('standing');
      expect(res.body.transcript.institution).toHaveProperty('name');
    });

    // 7.1b Grade Evaluation Uniqueness & Score Update
    it('POST /api/students/:id/grades prevents duplicate subject selection and PATCH /api/grades/:id allows changing marks', async () => {
      const uniqueCode = 'CA-301';
      // Ensure clean slate for this subject on test scholar
      db.prepare('DELETE FROM grades WHERE student_id = ? AND UPPER(TRIM(course_code)) = ?').run(studentForPhase5.id, uniqueCode);

      const createRes = await request(app)
        .post(`/api/students/${studentForPhase5.id}/grades`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: uniqueCode,
          title: 'Data Science',
          score: 76
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.success).toBe(true);
      expect(createRes.body.grade.code).toBe(uniqueCode);
      expect(createRes.body.grade.score).toBe(76);
      const gradeId = createRes.body.grade.id;

      // Second POST for same subject on same student must be rejected (409)
      const duplicateRes = await request(app)
        .post(`/api/students/${studentForPhase5.id}/grades`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: uniqueCode,
          title: 'Data Science',
          score: 92
        });

      expect(duplicateRes.status).toBe(409);

      // PATCH /api/grades/:id updates the marks while keeping subject locked
      const updateRes = await request(app)
        .patch(`/api/grades/${gradeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ score: 94 });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.success).toBe(true);
      expect(updateRes.body.grade.id).toBe(gradeId);
      expect(updateRes.body.grade.code).toBe(uniqueCode);
      expect(updateRes.body.grade.score).toBe(94);
      expect(updateRes.body.grade.grade).toBe('A');

      // Cleanup created test grade
      await request(app)
        .delete(`/api/grades/${gradeId}`)
        .set('Authorization', `Bearer ${adminToken}`);
    });

    // 7.2 Attendance Warning Dispatch
    it('POST /api/attendance/warnings/dispatch should trigger in-app alert and email notification', async () => {
      const res = await request(app)
        .post('/api/attendance/warnings/dispatch')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          studentId: studentForPhase5.id,
          threshold: 75,
          customMessage: 'Attendance has fallen below the 75% threshold.'
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body).toHaveProperty('message');
      expect(res.body).toHaveProperty('attendanceRate');

      // Verify notification in database
      const notif = db.prepare("SELECT * FROM notifications WHERE type = 'warning' ORDER BY created_at DESC LIMIT 1").get();
      expect(notif).toBeDefined();
      expect(notif.type).toBe('warning');
      notificationId = notif.id;
    });

    // 7.3 Course Roster Enrollment & Drops
    it('POST /api/courses/:id/roster and GET /api/courses/:id/roster should manage section enrollment', async () => {
      // First ensure not enrolled
      db.prepare("DELETE FROM course_enrollments WHERE course_id = ? AND student_id = ?").run(courseForPhase5.id, studentForPhase5.id);

      // Enroll student
      const enrollRes = await request(app)
        .post(`/api/courses/${courseForPhase5.id}/roster`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ studentId: studentForPhase5.id });

      expect(enrollRes.status).toBe(201);
      expect(enrollRes.body.success).toBe(true);

      // Check roster
      const rosterRes = await request(app)
        .get(`/api/courses/${courseForPhase5.id}/roster`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(rosterRes.status).toBe(200);
      expect(Array.isArray(rosterRes.body.roster)).toBe(true);
      const enrolledStudent = rosterRes.body.roster.find((r) => r.id === studentForPhase5.id);
      expect(enrolledStudent).toBeDefined();

      // Drop student
      const dropRes = await request(app)
        .delete(`/api/courses/${courseForPhase5.id}/roster/${studentForPhase5.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(dropRes.status).toBe(200);
      expect(dropRes.body.success).toBe(true);
    });

    // 7.4 Payment Gateway Settlement
    it('POST /api/invoices/:id/pay should settle invoice and issue receipt metadata', async () => {
      const res = await request(app)
        .post(`/api/invoices/${invoiceForPhase5.id}/pay`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          paymentMethod: 'Credit Card',
          notes: 'Test settlement verification'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.invoice.status).toBe('Paid');
      expect(res.body.invoice.transaction_id).toBeDefined();
      expect(res.body.invoice.receipt_number).toBeDefined();
    });

    // 7.5 In-App Notifications Management
    it('GET /api/notifications and PATCH /api/notifications/:id/read should manage notifications', async () => {
      const getRes = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(getRes.status).toBe(200);
      expect(Array.isArray(getRes.body.notifications)).toBe(true);
      expect(getRes.body).toHaveProperty('unreadCount');

      if (notificationId) {
        const patchRes = await request(app)
          .patch(`/api/notifications/${notificationId}/read`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect(patchRes.status).toBe(200);
        expect(patchRes.body).toHaveProperty('success');
      }
    });

    // 7.6 System Settings & Email Outbox
    it('GET /api/settings and PUT /api/settings should read and update institution settings', async () => {
      const getRes = await request(app)
        .get('/api/settings')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body).toHaveProperty('settings');
      expect(getRes.body.settings).toHaveProperty('institution_name');

      const putRes = await request(app)
        .put('/api/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          institution_name: 'Aura Institute of Technology',
          active_semester: 'Fall 2026'
        });

      expect(putRes.status).toBe(200);
      expect(putRes.body.settings.institution_name).toBe('Aura Institute of Technology');
      expect(putRes.body.settings.active_semester).toBe('Fall 2026');
    });

    it('POST /api/admin/email/test should dispatch test email and record in outbox', async () => {
      const res = await request(app)
        .post('/api/admin/email/test')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          recipient: 'director@aura-academy.edu'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const logsRes = await request(app)
        .get('/api/admin/email-logs')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(logsRes.status).toBe(200);
      expect(Array.isArray(logsRes.body.logs)).toBe(true);
      expect(logsRes.body.logs.length).toBeGreaterThan(0);
    });
  });

  // 8. Phase 6 — Functional Gaps & 3rd Sem Section Attendance Register
  describe('Phase 6 Functional Gaps & 3rd Sem Section Register', () => {
    it('GET /api/attendance/sections should return exact Sec-A and Sec-B sheets and 43 records each', async () => {
      const res = await request(app)
        .get('/api/attendance/sections')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.sections).toHaveLength(2);
      const secA = res.body.sections.find((s) => s.section === 'Sec-A');
      const secB = res.body.sections.find((s) => s.section === 'Sec-B');
      expect(secA.total_classes).toBe(50);
      expect(secA.ca301_total).toBe(10);
      expect(secA.ca302_total).toBe(11);
      expect(secA.ca303_total).toBeNull();
      expect(secB.total_classes).toBe(67);
      expect(secB.ca303_total).toBe(14);

      const secARows = res.body.records.filter((r) => r.section === 'Sec-A');
      const secBRows = res.body.records.filter((r) => r.section === 'Sec-B');
      expect(secARows).toHaveLength(43);
      expect(secBRows).toHaveLength(43);

      const akash = secARows.find((r) => r.student_name === 'AKASH KARMAKAR');
      expect(akash.total_attended).toBe(30);
      expect(akash.percentage).toBe(60);

      const bablie = secARows.find((r) => r.student_name === 'BABLIE RAJ');
      expect(bablie.is_flagged_name).toBe(1);

      const sayan = secBRows.find((r) => r.student_name === 'SAYAN CHATTERJEE');
      expect(sayan.total_attended).toBe(37);
      expect(sayan.percentage).toBe(55);
    });

    it('GET /api/attendance/my-history should return real summary and matched section record', async () => {
      const res = await request(app)
        .get('/api/attendance/my-history')
        .set('Authorization', `Bearer ${scholarToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('history');
      expect(res.body).toHaveProperty('summary');
      expect(res.body).toHaveProperty('enrolledCourses');
    });

    it('PUT /api/users/:id/avatar should persist avatar across /api/auth/me', async () => {
      const adminUser = db.prepare("SELECT id, avatar FROM users WHERE role LIKE '%Admin%' OR role LIKE '%Director%' LIMIT 1").get();
      if (!adminUser) return;
      const originalAvatar = adminUser.avatar;
      const newAvatar = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E";

      const updateRes = await request(app)
        .put(`/api/users/${adminUser.id}/avatar`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ avatar: newAvatar });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.success).toBe(true);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.user.avatar).toBe(newAvatar);

      // Restore original avatar
      if (originalAvatar) {
        db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(originalAvatar, adminUser.id);
      }
    });

    it('POST /api/auth/forgot-password and reset-password should reset password cleanly', async () => {
      const testEmail = `reset.test.${Date.now()}@aura.edu`;
      const regRes = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Reset Flow Scholar',
          email: testEmail,
          password: 'oldPassword123'
        });
      expect(regRes.status).toBe(201);
      const userId = regRes.body.user.id;

      const forgotRes = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: testEmail });
      expect(forgotRes.status).toBe(200);
      expect(forgotRes.body.success).toBe(true);
      expect(forgotRes.body.devResetCode).toBeDefined();

      const resetRes = await request(app)
        .post('/api/auth/reset-password')
        .send({
          email: testEmail,
          code: forgotRes.body.devResetCode,
          newPassword: 'newPassword456'
        });
      expect(resetRes.status).toBe(200);
      expect(resetRes.body.success).toBe(true);

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: testEmail, password: 'newPassword456' });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.success).toBe(true);

      // Clean up test user and auto-created student
      db.prepare('DELETE FROM students WHERE LOWER(email) = LOWER(?)').run(testEmail);
      db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    });

    it('should allow Teacher/Faculty registration with valid facultyCode and Admin teacher provisioning', async () => {
      const teacherEmail = `teacher.test.${Date.now()}@aura.edu`;

      // 1. Reject Teacher registration with wrong code
      const badReg = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Dr. Bad Code',
          email: teacherEmail,
          password: 'teacherPass123',
          role: 'Faculty',
          facultyCode: 'WRONG-CODE'
        });
      expect(badReg.status).toBe(403);

      // 2. Accept Teacher registration with valid facultyCode
      const goodReg = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Prof. Valid Teacher',
          email: teacherEmail,
          password: 'teacherPass123',
          role: 'Faculty',
          facultyCode: 'AURA-FACULTY-2026'
        });
      expect(goodReg.status).toBe(201);
      expect(goodReg.body.user.role).toBe('Faculty');
      expect(goodReg.body.user.studentId).toBeNull();
      const teacherToken = goodReg.body.token;
      const teacherId = goodReg.body.user.id;

      // 3. Authenticated password change via PUT /api/auth/password
      const pwRes = await request(app)
        .put('/api/auth/password')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({
          currentPassword: 'teacherPass123',
          newPassword: 'teacherPass456'
        });
      expect(pwRes.status).toBe(200);
      expect(pwRes.body.success).toBe(true);

      // 4. Admin lists and deletes teacher account
      const listRes = await request(app)
        .get('/api/admin/teachers')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.teachers.some((t) => t.id === teacherId)).toBe(true);

      const delRes = await request(app)
        .delete(`/api/admin/teachers/${teacherId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);
    });

    it('should filter students and section attendance by semester (1st, 2nd, 3rd, 4th)', async () => {
      const [s1, s2, s3, s4] = await Promise.all([
        request(app).get('/api/students?semester=1st%20Sem&limit=all').set('Authorization', `Bearer ${adminToken}`),
        request(app).get('/api/students?semester=2nd%20Sem&limit=all').set('Authorization', `Bearer ${adminToken}`),
        request(app).get('/api/students?semester=3rd%20Sem&limit=all').set('Authorization', `Bearer ${adminToken}`),
        request(app).get('/api/students?semester=4th%20Sem&limit=all').set('Authorization', `Bearer ${adminToken}`)
      ]);

      expect(s1.status).toBe(200);
      expect(s1.body.total).toBe(86);
      expect(s2.body.total).toBe(86);
      expect(s3.body.total).toBe(86);
      expect(s4.body.total).toBe(0);

      const sec1 = await request(app)
        .get('/api/attendance/sections?semester=1st%20Sem')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(sec1.status).toBe(200);
      expect(sec1.body.sections).toHaveLength(2);
      expect(sec1.body.records).toHaveLength(86);

      // Verify subject-based department filter returns enrolled 3rd Sem scholars
      const subjRes = await request(app)
        .get('/api/students?department=Data%20Science&semester=3rd%20Sem&limit=all')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(subjRes.status).toBe(200);
      expect(subjRes.body.total).toBe(86);
      expect(subjRes.body.students[0].enrolledSubjects).toContain('Data Science');

      // Verify Daily Roll Call updates attendance incrementally from section baseline (does not jump 38% -> 100%)
      const baselineRow = db.prepare('SELECT attendance, status FROM students WHERE id = ?').get('STU-3SEM-A002');
      const testDate = '2099-01-15';
      const rollRes = await request(app)
        .post('/api/attendance')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ date: testDate, studentId: 'STU-3SEM-A002', status: 'Present' });
      expect(rollRes.status).toBe(200);
      expect(rollRes.body.attendanceRate).toBeLessThan(45);
      expect(rollRes.body.attendanceRate).toBeGreaterThanOrEqual(baselineRow.attendance);

      // Cleanup test roll-call record & restore baseline attendance
      db.prepare('DELETE FROM attendance WHERE date = ? AND student_id = ?').run(testDate, 'STU-3SEM-A002');
      db.prepare('UPDATE students SET attendance = ?, status = ? WHERE id = ?').run(baselineRow.attendance, baselineRow.status, 'STU-3SEM-A002');
      db.prepare('DELETE FROM notifications WHERE message LIKE ?').run('%STU-3SEM-A002%');
    });
  });

  describe('Phase 7 Security Headers, Stats Telemetry & Automated Alerts', () => {
    it('should include Helmet security headers and telemetry breakdown in /api/stats', async () => {
      const healthRes = await request(app).get('/api/health');
      expect(healthRes.status).toBe(200);
      expect(healthRes.headers['x-content-type-options']).toBe('nosniff');
      expect(healthRes.headers['content-security-policy']).toBeDefined();

      const statsRes = await request(app)
        .get('/api/stats')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(statsRes.status).toBe(200);
      expect(Array.isArray(statsRes.body.departmentStats)).toBe(true);
      expect(Array.isArray(statsRes.body.attendanceTrend)).toBe(true);
      expect(Array.isArray(statsRes.body.monthlyTuition)).toBe(true);
    });

    it('should auto-generate threshold alerts and overdue invoice alerts cleanly', async () => {
      const scanRes = await request(app)
        .post('/api/notifications/scan')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(scanRes.status).toBe(200);
      expect(scanRes.body.success).toBe(true);
      expect(Array.isArray(scanRes.body.notifications)).toBe(true);

      const beforeStu = db.prepare('SELECT tuition_status FROM students WHERE id = ?').get('STU-2026-001');

      const overdueRes = await request(app)
        .post('/api/invoices')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          studentId: 'STU-2026-001',
          amount: 250,
          description: 'Overdue Verification Fee',
          dueDate: '2020-01-01',
          status: 'Pending'
        });
      expect(overdueRes.status).toBe(201);
      expect(overdueRes.body.invoice.status).toBe('Overdue');

      const notifRes = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(notifRes.status).toBe(200);
      expect(
        notifRes.body.notifications.some(
          (n) => n.type === 'finance' && n.title.includes(overdueRes.body.invoice.id)
        )
      ).toBe(true);

      // Cleanup test invoice, notifications & restore student tuition_status
      db.prepare('DELETE FROM notifications WHERE title LIKE ?').run(`%${overdueRes.body.invoice.id}%`);
      db.prepare('DELETE FROM invoices WHERE id = ?').run(overdueRes.body.invoice.id);
      if (beforeStu) {
        db.prepare('UPDATE students SET tuition_status = ? WHERE id = ?').run(beforeStu.tuition_status, 'STU-2026-001');
      }
    });

    it('should bypass auth rate limit outside production and throttle failed logins in production only', async () => {
      const originalEnv = process.env.NODE_ENV;
      const testEmail = `ratelimit-${Date.now()}@aura-academy.edu`;
      const testPass = 'RateLimitPass123!';
      try {
        // Provision an isolated test user via non-prod register so credentials are self-contained
        const regRes = await request(app)
          .post('/api/auth/register')
          .send({ name: 'Rate Limit Probe', email: testEmail, password: testPass, role: 'Scholar' });
        expect(regRes.status).toBe(201);

        // 1. Non-production environment: >10 failed logins from the same IP are never blocked
        process.env.NODE_ENV = 'test';
        for (let i = 0; i < 12; i++) {
          const res = await request(app)
            .post('/api/auth/login')
            .set('X-Forwarded-For', '198.51.100.21')
            .send({ email: testEmail, password: 'wrong-password' });
          expect(res.status).toBe(401);
        }

        // 2. Production environment: valid logins are skipped (skipSuccessfulRequests: true)
        process.env.NODE_ENV = 'production';
        for (let i = 0; i < 11; i++) {
          const okRes = await request(app)
            .post('/api/auth/login')
            .set('X-Forwarded-For', '198.51.100.22')
            .send({ email: testEmail, password: testPass });
          expect(okRes.status).toBe(200);
        }

        // 3. Production environment: 10 failed logins allowed, 11th returns 429 RATE_LIMIT_EXCEEDED
        for (let i = 0; i < 10; i++) {
          const failRes = await request(app)
            .post('/api/auth/login')
            .set('X-Forwarded-For', '198.51.100.23')
            .send({ email: testEmail, password: 'wrong-password' });
          expect(failRes.status).toBe(401);
        }
        const blockedLogin = await request(app)
          .post('/api/auth/login')
          .set('X-Forwarded-For', '198.51.100.23')
          .send({ email: testEmail, password: 'wrong-password' });
        expect(blockedLogin.status).toBe(429);
        expect(blockedLogin.body.code).toBe('RATE_LIMIT_EXCEEDED');

        // 4. Production environment: /api/auth/forgot-password enforces recovery limiter
        for (let i = 0; i < 10; i++) {
          const forgotRes = await request(app)
            .post('/api/auth/forgot-password')
            .set('X-Forwarded-For', '198.51.100.24')
            .send({ email: 'unknown@aura-academy.edu' });
          expect(forgotRes.status).toBe(200);
        }
        const blockedForgot = await request(app)
          .post('/api/auth/forgot-password')
          .set('X-Forwarded-For', '198.51.100.24')
          .send({ email: 'unknown@aura-academy.edu' });
        expect(blockedForgot.status).toBe(429);
        expect(blockedForgot.body.code).toBe('RATE_LIMIT_EXCEEDED');
      } finally {
        process.env.NODE_ENV = originalEnv;
        db.prepare('DELETE FROM audit_logs WHERE user_email = ?').run(testEmail);
        db.prepare('DELETE FROM students WHERE LOWER(email) = LOWER(?)').run(testEmail);
        db.prepare('DELETE FROM users WHERE LOWER(email) = LOWER(?)').run(testEmail);
      }
    });

    it('should provide PostgreSQL schema parity through migration 013 and adapter translation', async () => {
      const schemaSql = fs.readFileSync(
        path.resolve(process.cwd(), 'server/migrations/postgres_schema.sql'),
        'utf-8'
      );

      // Verify schema covers migrations 006-013 and omits SQLite-only keywords
      expect(schemaSql).toContain('CREATE TABLE IF NOT EXISTS password_resets');
      expect(schemaSql).toContain('CREATE TABLE IF NOT EXISTS section_attendance_sheets');
      expect(schemaSql).toContain('CREATE TABLE IF NOT EXISTS section_attendance_records');
      expect(schemaSql).toContain('ADD COLUMN IF NOT EXISTS section');
      expect(schemaSql).toContain('ADD COLUMN IF NOT EXISTS exam_roll_no');
      expect(schemaSql).toContain('ADD COLUMN IF NOT EXISTS transaction_id');
      expect(schemaSql).toContain("'faculty_invite_code'");
      expect(schemaSql).toContain("'SHEET-1SEM-SECA'");
      expect(schemaSql).toContain("'SHEET-3SEM-SECB'");
      expect(schemaSql).toContain("'CRS-CA391'");
      expect(schemaSql).not.toMatch(/\bINSERT\s+OR\s+IGNORE\b/i);
      expect(schemaSql).not.toMatch(/\bAUTOINCREMENT\b/i);

      // Verify placeholder converter preserves '?' inside quoted literals
      const converted = convertPlaceholders("SELECT 'What?' AS q, id FROM students WHERE section = ? AND semester = ?");
      expect(converted).toBe("SELECT 'What?' AS q, id FROM students WHERE section = $1 AND semester = $2");

      // Verify dialect translator converts SQLite datetime/date/upsert idioms cleanly
      const translated = translateSqlForPostgres(
        "INSERT OR IGNORE INTO notifications (id) VALUES (?); SELECT * FROM notifications WHERE datetime(created_at) >= datetime('now', '-12 hours')"
      );
      expect(translated).toContain('ON CONFLICT DO NOTHING');
      expect(translated).toContain("NOW() - INTERVAL '12 hours'");
      expect(translated).toContain('$1');

      // Verify dual-mode adapter executes queries cleanly on local SQLite fallback
      const countRow = await queryGet(db, 'SELECT COUNT(*) as total FROM section_attendance_sheets');
      expect(countRow.total).toBe(6);

      const sheets = await queryAll(db, 'SELECT semester, section FROM section_attendance_sheets ORDER BY semester, section');
      expect(sheets).toHaveLength(6);

      const health = await checkDatabaseHealth(db);
      expect(health.type).toBe('sqlite');
      expect(health.status).toBe('connected');
      expect(typeof health.latencyMs).toBe('number');
    });

    it('should issue offline SVG initials avatars instead of Unsplash URLs for new students and fallback helpers', async () => {
      const { generateInitialsAvatar, getSafeAvatar } = await import('../src/lib/avatar.js');
      const svgUri = generateInitialsAvatar('Elena Rostova', 'scholar');
      expect(svgUri.startsWith('data:image/svg+xml')).toBe(true);
      expect(decodeURIComponent(svgUri)).toContain('ER');
      expect(getSafeAvatar('https://images.unsplash.com/photo-1534528741775?w=150', 'Ayan Ghosh', 'scholar')).not.toContain('unsplash.com');

      const created = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Offline Avatar Scholar',
          email: `offline-avatar-${Date.now()}@aura.edu`,
          department: 'Computer Science',
          year: '1st Year'
        });

      expect(created.status).toBe(201);
      expect(created.body.student.avatar).toMatch(/^data:image\/svg\+xml/);
      expect(created.body.student.avatar).not.toContain('unsplash.com');

      db.prepare('DELETE FROM students WHERE id = ?').run(created.body.student.id);
    });

    it('should route remaining backend modules and CRUD endpoints asynchronously without direct db.prepare', async () => {
      // 1. Verify no direct db.prepare / db.transaction calls remain in async-routed modules
      const routedFiles = [
        'server/app.js',
        'server/audit.js',
        'server/settings.js',
        'server/email.js',
        'server/auth.js'
      ];
      for (const relPath of routedFiles) {
        const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf-8');
        expect(src, `${relPath} should not call db.prepare`).not.toMatch(/\bdb\.prepare\s*\(/);
        expect(src, `${relPath} should not call db.transaction`).not.toMatch(/\bdb\.transaction\s*\(/);
      }

      // 2. Verify withTransaction rolls back atomically across async awaits on SQLite fallback
      const txNoticeId = `NOT-TX-ROLLBACK-${Date.now()}`;
      await expect(
        withTransaction(db, async (tx) => {
          await tx.execute(
            'INSERT INTO notices (id, title, content, category, priority, author, date) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [txNoticeId, 'Rollback Test', 'Should be rolled back', 'System', 'Normal', 'Test', '2026-01-01']
          );
          await Promise.resolve();
          throw new Error('Intentional transaction abort');
        })
      ).rejects.toThrow('Intentional transaction abort');

      const rolledBack = await queryGet(db, 'SELECT id FROM notices WHERE id = ?', [txNoticeId]);
      expect(rolledBack).toBeNull();

      // 3. Verify PostgreSQL routing across auth, audit, settings, email, stats, and CRUD when DATABASE_URL is configured
      const prevDbUrl = process.env.DATABASE_URL;
      const recordedPgQueries = [];
      const mockPgRespond = (sql) => {
        if (/FROM users WHERE id = \$1/i.test(sql)) {
          return { rows: [{ id: 'USR-PG-ADMIN', name: 'PG Admin', email: 'pgadmin@aura.edu', role: 'System Administrator', avatar: 'data:image/svg+xml,' }], rowCount: 1 };
        }
        if (/FROM system_settings/i.test(sql)) {
          return { rows: [{ key: 'institution_name', value: 'Aura PG University' }, { key: 'attendance_warning_threshold', value: '80' }], rowCount: 2 };
        }
        if (/COUNT\(\*\) as count FROM audit_logs/i.test(sql)) {
          return { rows: [{ count: '3' }], rowCount: 1 };
        }
        if (/FROM audit_logs/i.test(sql)) {
          return { rows: [{ id: 'AUD-PG-1', action: 'SETTINGS_UPDATED', details: '{"theme":"dark"}' }], rowCount: 1 };
        }
        if (/COUNT\(\*\) as count FROM students/i.test(sql)) {
          return { rows: [{ count: '1' }], rowCount: 1 };
        }
        if (/ROUND\(AVG\(gpa\), 2\) as "avgGpa"/i.test(sql)) {
          return { rows: [{ avgGpa: '3.75' }], rowCount: 1 };
        }
        if (/ROUND\(AVG\(attendance\)\) as "avgAttendance"/i.test(sql)) {
          return { rows: [{ avgAttendance: '92' }], rowCount: 1 };
        }
        if (/FROM students\s+WHERE 1=1/i.test(sql)) {
          return { rows: [{ id: 'STU-PG-1', name: 'Ada Lovelace', gpa: '3.95', attendance: 98, department: 'Computer Science', year: '2nd Year', semester: '3rd Sem' }], rowCount: 1 };
        }
        if (/FROM invoices/i.test(sql) && /GROUP BY/i.test(sql)) {
          return { rows: [{ month: '2026-01', collected: '2500.00', outstanding: '2500.00', billed: '5000.00', count: '2' }], rowCount: 1 };
        }
        if (/FROM invoices/i.test(sql) && /SUM\(amount\)/i.test(sql)) {
          return { rows: [{ totalInvoices: '2', totalBilled: '5000.00', totalCollected: '2500.00' }], rowCount: 1 };
        }
        if (/FROM attendance/i.test(sql) && /GROUP BY date/i.test(sql)) {
          return { rows: [{ date: new Date(2026, 0, 15), total: '10', present: '9', late: '1', absent: '0', rate: '95' }], rowCount: 1 };
        }
        if (/FROM courses c/i.test(sql)) {
          return { rows: [{ id: 'CRS-PG-1', code: 'CA-301', title: 'Data Science', credits: 4, capacity: 90, enrolled: '86' }], rowCount: 1 };
        }
        return { rows: [], rowCount: 1 };
      };

      const querySpy = vi.spyOn(pg.Pool.prototype, 'query').mockImplementation(async (sql, params = []) => {
        recordedPgQueries.push({ sql, params });
        return mockPgRespond(sql);
      });
      const connectSpy = vi.spyOn(pg.Pool.prototype, 'connect').mockImplementation(async () => ({
        query: async (sql, params = []) => {
          recordedPgQueries.push({ sql, params, tx: true });
          return mockPgRespond(sql);
        },
        release: () => {}
      }));

      try {
        process.env.DATABASE_URL = 'postgresql://aura:secret@127.0.0.1:5432/aura_test';
        const pgAdminToken = generateToken({ id: 'USR-PG-ADMIN', name: 'PG Admin', email: 'pgadmin@aura.edu', role: 'System Administrator' });

        // Settings read + transactional update
        const loadedSettings = await getSettings();
        expect(loadedSettings.institution_name).toBe('Aura PG University');
        const updatedSettings = await updateSettings({ institution_name: 'Aura PG University' });
        expect(updatedSettings.institution_name).toBe('Aura PG University');
        expect(recordedPgQueries.some((q) => q.tx && q.sql === 'BEGIN')).toBe(true);
        expect(recordedPgQueries.some((q) => q.tx && q.sql === 'COMMIT')).toBe(true);
        expect(recordedPgQueries.some((q) => /ON CONFLICT\(key\) DO UPDATE/i.test(q.sql) && q.sql.includes('$1'))).toBe(true);

        // Audit write & paginated query (bigint string count -> Number)
        await logAudit({ user: { id: 'USR-PG-ADMIN', email: 'pgadmin@aura.edu', role: 'Admin' }, headers: {}, ip: '127.0.0.1' }, {
          action: 'PG_TEST',
          entityType: 'SYSTEM',
          details: { ok: true }
        });
        const auditRes = await getAuditLogs({ page: 1, limit: 10 });
        expect(auditRes.total).toBe(3);
        expect(auditRes.logs[0].details).toEqual({ theme: 'dark' });

        // Email log write
        const mailRes = await sendEmail({ to: 'pgadmin@aura.edu', subject: 'PG Probe', text: 'Hello PG' });
        expect(mailRes.success).toBe(true);
        expect(recordedPgQueries.some((q) => /INSERT INTO email_logs/i.test(q.sql) && q.sql.includes('$1'))).toBe(true);

        // HTTP endpoints routed through authenticateToken + PG Pool
        const [studentsRes, statsRes, coursesRes] = await Promise.all([
          request(app).get('/api/students').set('Authorization', `Bearer ${pgAdminToken}`),
          request(app).get('/api/stats').set('Authorization', `Bearer ${pgAdminToken}`),
          request(app).get('/api/courses').set('Authorization', `Bearer ${pgAdminToken}`)
        ]);

        expect(studentsRes.status).toBe(200);
        expect(studentsRes.body.total).toBe(1);
        expect(studentsRes.body.students[0].gpa).toBe(3.95);

        expect(statsRes.status).toBe(200);
        expect(statsRes.body.avgGpa).toBe('3.75');
        expect(statsRes.body.avgAttendance).toBe(92);
        expect(statsRes.body.totalBilled).toBe(5000);
        expect(statsRes.body.paidTuitionPercent).toBe(50);
        expect(statsRes.body.attendanceTrend[0].date).toBe('2026-01-15');
        expect(statsRes.body.monthlyTuition[0].collected).toBe(2500);

        expect(coursesRes.status).toBe(200);
        expect(coursesRes.body.courses[0].enrolled).toBe(86);
      } finally {
        if (prevDbUrl === undefined) {
          delete process.env.DATABASE_URL;
        } else {
          process.env.DATABASE_URL = prevDbUrl;
        }
        querySpy.mockRestore();
        connectSpy.mockRestore();
      }
    });
  });
});
