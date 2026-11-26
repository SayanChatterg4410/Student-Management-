import crypto from 'crypto';
import db from './db.js';
import { logger } from './logger.js';
import { queryAll, queryGet, executeWrite } from './postgres-adapter.js';

/**
 * Record an immutable audit log entry
 * @param {import('express').Request} req - Express request
 * @param {Object} options
 * @param {string} options.action - Action identifier e.g. 'STUDENT_CREATED', 'GRADE_RECORDED'
 * @param {string} options.entityType - 'STUDENT' | 'GRADE' | 'ATTENDANCE' | 'COURSE' | 'NOTICE' | 'INVOICE' | 'AUTH'
 * @param {string} [options.entityId] - Target entity identifier
 * @param {Object|string} [options.details] - Relevant change context or diff
 * @param {string} [options.userId] - Optional override if not in req.user
 * @param {string} [options.userEmail] - Optional override if not in req.user
 * @param {string} [options.userRole] - Optional override if not in req.user
 */
export async function logAudit(req, {
  action,
  entityType,
  entityId = null,
  details = null,
  userId = null,
  userEmail = null,
  userRole = null
}) {
  try {
    const id = `AUD-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const effectiveUserId = userId || req?.user?.id || 'ANONYMOUS';
    const effectiveEmail = userEmail || req?.user?.email || null;
    const effectiveRole = userRole || req?.user?.role || 'Guest';

    const ipAddress = req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
                      req?.ip ||
                      req?.socket?.remoteAddress ||
                      '127.0.0.1';

    const userAgent = req?.headers?.['user-agent'] || 'Unknown';
    const serializedDetails = details ? (typeof details === 'string' ? details : JSON.stringify(details)) : null;

    await executeWrite(
      db,
      `
        INSERT INTO audit_logs (id, user_id, user_email, user_role, action, entity_type, entity_id, ip_address, user_agent, details)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id,
        effectiveUserId,
        effectiveEmail,
        effectiveRole,
        action,
        entityType,
        entityId,
        ipAddress,
        userAgent.slice(0, 500),
        serializedDetails
      ]
    );

    logger.info(`[Audit] ${action} on ${entityType}:${entityId || 'N/A'} by ${effectiveEmail || effectiveUserId}`, {
      action,
      entityType,
      entityId,
      userId: effectiveUserId
    });
  } catch (err) {
    logger.error('Failed to write audit log record:', { error: err.message, action, entityType });
  }
}

/**
 * Retrieve paginated audit logs for administrator view
 */
export async function getAuditLogs({ page = 1, limit = 20, action = '', search = '' } = {}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const offset = (pageNum - 1) * limitNum;

  let baseSql = 'WHERE 1=1';
  const params = [];

  if (action && action.trim()) {
    baseSql += ' AND action = ?';
    params.push(action.trim());
  }

  if (search && search.trim()) {
    baseSql += ' AND (LOWER(user_email) LIKE ? OR LOWER(entity_id) LIKE ? OR LOWER(details) LIKE ?)';
    const s = `%${search.trim().toLowerCase()}%`;
    params.push(s, s, s);
  }

  const countRow = await queryGet(db, `SELECT COUNT(*) as count FROM audit_logs ${baseSql}`, params);
  const total = countRow ? Number(countRow.count) : 0;

  const logs = await queryAll(
    db,
    `
      SELECT id, user_id, user_email, user_role, action, entity_type, entity_id, ip_address, user_agent, details, created_at
      FROM audit_logs
      ${baseSql}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `,
    [...params, limitNum, offset]
  );

  const formattedLogs = logs.map(l => {
    let parsedDetails = null;
    if (l.details) {
      try {
        parsedDetails = JSON.parse(l.details);
      } catch {
        parsedDetails = l.details;
      }
    }
    return { ...l, details: parsedDetails };
  });

  return {
    logs: formattedLogs,
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum) || 1
  };
}
