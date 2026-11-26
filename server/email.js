import nodemailer from 'nodemailer';
import db from './db.js';
import { logger } from './logger.js';
import { executeWrite } from './postgres-adapter.js';

/**
 * Institutional Email & Dispatch Service
 * Supports SMTP transport when configured via environment variables,
 * with fallback to an audit-logged simulated transactional mailbox.
 */

const smtpHost = process.env.SMTP_HOST;
const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const fromEmail = process.env.SMTP_FROM || 'Aura Academy Registrar <noreply@aura-academy.edu>';

let transporter = null;
if (smtpHost && smtpUser) {
  try {
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    });
    logger.info('SMTP Mailer transport configured', { host: smtpHost, port: smtpPort });
  } catch (err) {
    logger.warn('Failed to configure SMTP transport, using simulated mailer', { error: err.message });
  }
}

/**
 * Core send helper
 */
export async function sendEmail({ to, subject, html, text, template = 'custom', details = null }) {
  const id = `EML-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  let status = 'sent';
  let errorMsg = null;

  try {
    if (transporter) {
      await transporter.sendMail({
        from: fromEmail,
        to,
        subject,
        text: text || subject,
        html
      });
    }
  } catch (err) {
    status = 'failed';
    errorMsg = err.message;
    logger.error('Email delivery error', { to, subject, error: err.message });
  }

  // Always log into email_logs table for audit & admin inspection
  try {
    const preview = (text || html || '').replace(/<[^>]*>?/gm, '').substring(0, 160);
    const detailString = JSON.stringify({
      error: errorMsg,
      customDetails: details,
      simulated: !transporter
    });

    await executeWrite(
      db,
      `
        INSERT INTO email_logs (id, to_email, subject, template, status, body_preview, details, sent_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `,
      [id, to, subject, template, status, preview, detailString]
    );
  } catch (dbErr) {
    logger.error('Failed to record email log to database', { error: dbErr.message });
  }

  logger.info(`[Email Dispatch] [${status.toUpperCase()}] ${subject} -> ${to}`, {
    emailId: id,
    template,
    simulated: !transporter
  });

  return { success: status === 'sent', emailId: id, simulated: !transporter };
}

/**
 * 1. Attendance Warning Email (Official Notice to Scholar & Guardian)
 */
export async function sendAttendanceWarningEmail({ to, studentName, attendanceRate, threshold = 75, guardianEmail }) {
  const subject = `[URGENT] Academic Attendance Warning — ${studentName} (${attendanceRate}%)`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #030712; color: #f8fafc; padding: 24px; margin: 0;">
      <div style="max-width: 600px; margin: 0 auto; background: #0f172a; border: 1px solid #dc2626; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
        <div style="background: linear-gradient(135deg, #7f1d1d, #450a0a); padding: 24px; text-align: center; border-bottom: 1px solid rgba(220,38,38,0.3);">
          <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #fecaca; letter-spacing: 0.1em; text-transform: uppercase;">AURA ACADEMY</h1>
          <p style="margin: 4px 0 0 0; font-size: 11px; color: #fca5a5; letter-spacing: 0.15em;">OFFICE OF THE REGISTRAR & DEAN OF STUDENTS</p>
        </div>
        <div style="padding: 28px; line-height: 1.6;">
          <h2 style="margin-top: 0; color: #ef4444; font-size: 18px;">⚠️ Official Attendance Warning Notice</h2>
          <p>Dear <strong>${studentName}</strong> and Family,</p>
          <p>This automated formal correspondence is to inform you that your cumulative class attendance record has fallen below institutional minimums:</p>
          
          <div style="background: #1e293b; border-radius: 8px; padding: 16px; margin: 20px 0; border-left: 4px solid #ef4444;">
            <div style="font-size: 14px; color: #94a3b8;">Recorded Attendance Rate:</div>
            <div style="font-size: 28px; font-weight: 900; color: #ef4444;">${attendanceRate}%</div>
            <div style="font-size: 12px; color: #cbd5e1; margin-top: 4px;">Institutional Minimum Requirement: <strong>${threshold}%</strong></div>
          </div>

          <p style="color: #cbd5e1; font-size: 13px;">
            Under university academic regulations, scholars maintaining less than ${threshold}% attendance are at risk of exam debarment and forfeiture of course credits for the active semester.
          </p>

          <p style="color: #cbd5e1; font-size: 13px;">
            <strong>Required Action:</strong> Please contact your respective Academic Counselor and Faculty Advisors immediately to regularize pending absences.
          </p>

          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #334155; font-size: 11px; color: #64748b; text-align: center;">
            Aura Academy • Department of Academic Records & Attendance Telemetry<br/>
            This is an automated institutional notification.
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  const recipients = [to];
  if (guardianEmail && guardianEmail !== to) recipients.push(guardianEmail);

  return sendEmail({
    to: recipients.join(', '),
    subject,
    html,
    text: `URGENT: Official Attendance Warning for ${studentName}. Attendance is ${attendanceRate}%, which is below the required ${threshold}%.`,
    template: 'attendance_warning',
    details: { studentName, attendanceRate, threshold }
  });
}

/**
 * 2. Bursary Payment Receipt & Tax Invoice Email
 */
export async function sendPaymentReceiptEmail({ to, studentName, invoiceNumber, amount, transactionId, paymentMethod }) {
  const subject = `[Receipt] Bursary Payment Confirmed — ${invoiceNumber} ($${amount})`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #030712; color: #f8fafc; padding: 24px; margin: 0;">
      <div style="max-width: 600px; margin: 0 auto; background: #0b1329; border: 1px solid #10b981; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #064e3b, #022c22); padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #6ee7b7; letter-spacing: 0.1em; text-transform: uppercase;">AURA ACADEMY</h1>
          <p style="margin: 4px 0 0 0; font-size: 11px; color: #a7f3d0; letter-spacing: 0.15em;">BURSARY & TREASURY CLEARANCE RECEIPT</p>
        </div>
        <div style="padding: 28px; line-height: 1.6;">
          <div style="display: inline-block; background: #065f46; color: #6ee7b7; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 20px; margin-bottom: 12px;">
            PAYMENT SETTLED & VERIFIED
          </div>
          <h2 style="margin: 4px 0 16px 0; color: #f8fafc; font-size: 20px;">Official Payment Confirmation</h2>
          <p>Dear <strong>${studentName}</strong>,</p>
          <p>Your payment has been successfully cleared by institutional bursary services. Below are your transaction details:</p>
          
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background: #111e3b; border-radius: 8px; overflow: hidden;">
            <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 12px; color: #94a3b8; font-size: 13px;">Invoice Reference:</td><td style="padding: 12px; font-weight: 700; color: #f8fafc; font-size: 13px; text-align: right;">${invoiceNumber}</td></tr>
            <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 12px; color: #94a3b8; font-size: 13px;">Amount Paid:</td><td style="padding: 12px; font-weight: 900; color: #10b981; font-size: 16px; text-align: right;">$${Number(amount).toLocaleString()} USD</td></tr>
            <tr style="border-bottom: 1px solid #1e293b;"><td style="padding: 12px; color: #94a3b8; font-size: 13px;">Payment Method:</td><td style="padding: 12px; font-weight: 600; color: #f8fafc; font-size: 13px; text-align: right;">${paymentMethod || 'Campus Gateway / Credit Card'}</td></tr>
            <tr><td style="padding: 12px; color: #94a3b8; font-size: 13px;">Transaction ID:</td><td style="padding: 12px; font-family: monospace; font-size: 12px; color: #cbd5e1; text-align: right;">${transactionId || 'TXN-AURA-' + Date.now()}</td></tr>
          </table>

          <p style="color: #cbd5e1; font-size: 13px;">
            Your academic tuition clearance status has been marked as <strong>PAID</strong> in the institutional student information system.
          </p>

          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #1e293b; font-size: 11px; color: #64748b; text-align: center;">
            Office of Bursary Services • Aura Academy<br/>
            Keep this receipt for personal taxation and enrollment records.
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to,
    subject,
    html,
    text: `Payment Confirmation: Invoice ${invoiceNumber} for $${amount} has been successfully settled. Transaction ID: ${transactionId}`,
    template: 'payment_receipt',
    details: { studentName, invoiceNumber, amount, transactionId, paymentMethod }
  });
}

/**
 * 3. Welcome / Scholar Credentials Email
 */
export async function sendWelcomeEmail({ to, studentName, studentId, role = 'Scholar' }) {
  const subject = `Welcome to Aura Academy — Your Scholar Portal is Active (${studentId})`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #030712; color: #f8fafc; padding: 24px; margin: 0;">
      <div style="max-width: 600px; margin: 0 auto; background: #0b1329; border: 1px solid #6366f1; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #312e81, #1e1b4b); padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #c7d2fe; letter-spacing: 0.1em; text-transform: uppercase;">AURA ACADEMY</h1>
          <p style="margin: 4px 0 0 0; font-size: 11px; color: #a5b4fc; letter-spacing: 0.15em;">WELCOME TO CAMPUS INTELLIGENCE</p>
        </div>
        <div style="padding: 28px; line-height: 1.6;">
          <h2 style="margin-top: 0; color: #818cf8; font-size: 18px;">Welcome, ${studentName}!</h2>
          <p>Your institutional portal profile as <strong>${role}</strong> has been provisioned and is ready for use.</p>
          
          <div style="background: #111e3b; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <div style="font-size: 12px; color: #94a3b8;">Institutional Identifier:</div>
            <div style="font-size: 22px; font-weight: 800; font-family: monospace; color: #38bdf8;">${studentId}</div>
            <div style="font-size: 12px; color: #94a3b8; margin-top: 8px;">Registered Email:</div>
            <div style="font-size: 14px; font-weight: 600; color: #f8fafc;">${to}</div>
          </div>

          <p style="color: #cbd5e1; font-size: 13px;">
            You can now download your official PDF transcripts, view your digital QR student ID card, register for courses, and manage bursary fees.
          </p>

          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #1e293b; font-size: 11px; color: #64748b; text-align: center;">
            Aura Academy • Admissions & Student Life
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to,
    subject,
    html,
    text: `Welcome to Aura Academy, ${studentName}! Your Scholar ID is ${studentId}.`,
    template: 'welcome',
    details: { studentName, studentId, role }
  });
}

/**
 * 4. Institutional Password Reset Verification Code Email
 */
export async function sendPasswordResetEmail({ to, userName, resetCode, expiresMinutes = 15 }) {
  const subject = `Aura Academy — Password Reset Verification Code (${resetCode})`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #030712; color: #f8fafc; padding: 24px; margin: 0;">
      <div style="max-width: 600px; margin: 0 auto; background: #0b1329; border: 1px solid #0099ff; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #0c2d57, #07111f); padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #38bdf8; letter-spacing: 0.1em; text-transform: uppercase;">AURA ACADEMY</h1>
          <p style="margin: 4px 0 0 0; font-size: 11px; color: #93c5fd; letter-spacing: 0.15em;">IDENTITY & ACCESS GOVERNANCE</p>
        </div>
        <div style="padding: 28px; line-height: 1.6;">
          <h2 style="margin-top: 0; color: #f8fafc; font-size: 18px;">Password Reset Request</h2>
          <p>Hello <strong>${userName || 'Scholar'}</strong>,</p>
          <p>Use the verification code below to reset your Aura Academy portal password. This code expires in <strong>${expiresMinutes} minutes</strong>.</p>
          <div style="background: #111e3b; border: 1px solid rgba(56,189,248,0.35); border-radius: 10px; padding: 18px; margin: 20px 0; text-align: center;">
            <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.15em;">Verification Code</div>
            <div style="font-size: 32px; font-weight: 800; font-family: monospace; letter-spacing: 0.25em; color: #38bdf8; margin-top: 6px;">${resetCode}</div>
          </div>
          <p style="color: #94a3b8; font-size: 12px;">If you did not request a password reset, you can safely ignore this message.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to,
    subject,
    html,
    text: `Aura Academy Password Reset Code: ${resetCode} (valid for ${expiresMinutes} minutes).`,
    template: 'password_reset',
    details: { userName, expiresMinutes }
  });
}
