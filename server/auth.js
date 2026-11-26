import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import db from './db.js';
import { queryGet } from './postgres-adapter.js';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'aura_fallback_jwt_secret_key_2026_unsecure_replace_immediately';

/**
 * Hash a plain text password using bcrypt
 */
export async function hashPassword(plainPassword) {
  if (!plainPassword || typeof plainPassword !== 'string') {
    throw new Error('Valid password string is required for hashing.');
  }
  const saltRounds = 10;
  return await bcrypt.hash(plainPassword, saltRounds);
}

/**
 * Compare plain text password with bcrypt hash
 */
export async function comparePassword(plainPassword, hashedPassword) {
  if (!plainPassword || !hashedPassword) return false;
  return await bcrypt.compare(plainPassword, hashedPassword);
}

/**
 * Generate a signed JSON Web Token for an authenticated user
 */
export function generateToken(user) {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

/**
 * Normalize role string to canonical categories: 'Admin' | 'Faculty' | 'Scholar'
 */
export function normalizeRole(role) {
  if (!role) return 'Scholar';
  const r = role.toLowerCase();
  if (r.includes('admin') || r.includes('director') || r.includes('dean')) {
    return 'Admin';
  }
  if (r.includes('faculty') || r.includes('teacher') || r.includes('instructor') || r.includes('prof')) {
    return 'Faculty';
  }
  return 'Scholar';
}

/**
 * Express middleware to authenticate JWT from Authorization header
 */
export async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;

  if (!token) {
    return res.status(401).json({
      error: 'Authentication required. Missing Bearer token in Authorization header.'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    // Verify user still exists in the institutional database
    const user = await queryGet(db, 'SELECT id, name, email, role, avatar FROM users WHERE id = ?', [decoded.id]);
    if (!user) {
      return res.status(401).json({ error: 'User session invalid. Account not found.' });
    }

    req.user = user;
    req.user.canonicalRole = normalizeRole(user.role);
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session has expired. Please sign in again.' });
    }
    return res.status(403).json({ error: 'Invalid authentication token.' });
  }
}

/**
 * Express middleware factory to enforce Role-Based Access Control (RBAC)
 * Admins always have access as superusers.
 */
export function requireRole(...allowedRoles) {
  const normalizedAllowed = allowedRoles.map(normalizeRole);

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const userCanonicalRole = req.user.canonicalRole || normalizeRole(req.user.role);

    // Institutional Administrators retain superuser privileges across all resources
    if (userCanonicalRole === 'Admin') {
      return next();
    }

    if (normalizedAllowed.includes(userCanonicalRole)) {
      return next();
    }

    return res.status(403).json({
      error: `Access denied: insufficient permissions. Role '${req.user.role}' is not authorized for this operation.`
    });
  };
}
