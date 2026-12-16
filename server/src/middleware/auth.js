import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { AdminUser } from '../models/AdminUser.js';
import { RevokedToken } from '../models/RevokedToken.js';
import { getDbStatus } from '../config/db.js';

export const AUTH_COOKIE_NAME = 'portfolio_admin_token';

// Generate an ephemeral CSPRNG secret only if JWT_SECRET is omitted during local setup.
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(48).toString('hex');

function getJwtSecret() {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!getJwtSecret._warned) {
    console.warn('[auth] JWT_SECRET is missing or short (<16 chars). Using an ephemeral runtime secret; configure JWT_SECRET in server/.env.');
    getJwtSecret._warned = true;
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

export function signAdminToken(admin, rememberMe = false) {
  const jti = crypto.randomUUID();
  const expiresIn = rememberMe ? '7d' : '12h';
  const payload = {
    sub: String(admin._id),
    email: admin.email,
    role: admin.role,
    sv: admin.sessionVersion || 1,
    jti
  };

  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function verifyAdminToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export function setAuthCookie(res, token, rememberMe = false) {
  const isProd = process.env.NODE_ENV === 'production';
  const options = {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/'
  };

  if (rememberMe) {
    options.maxAge = 7 * 24 * 60 * 60 * 1000;
  }

  res.cookie(AUTH_COOKIE_NAME, token, options);
}

export function clearAuthCookie(res) {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/'
  });
}

export function setNoStoreHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
}

export async function revokeTokenString(token) {
  if (!token || !getDbStatus()) return;
  try {
    const decoded = verifyAdminToken(token);
    if (decoded?.jti && decoded?.exp) {
      await RevokedToken.updateOne(
        { jti: decoded.jti },
        { $setOnInsert: { jti: decoded.jti, expiresAt: new Date(decoded.exp * 1000) } },
        { upsert: true }
      );
    }
  } catch {
    // Token already invalid or expired; nothing to revoke
  }
}

export async function requireAdmin(req, res, next) {
  setNoStoreHeaders(res);

  if (!getDbStatus()) {
    return res.status(503).json({
      ok: false,
      message: 'Database connection is required for admin authentication.'
    });
  }

  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ ok: false, message: 'Authentication required.' });
  }

  try {
    const decoded = verifyAdminToken(token);
    if (!decoded?.sub || !decoded?.jti) {
      clearAuthCookie(res);
      return res.status(401).json({ ok: false, message: 'Invalid session token.' });
    }

    const revoked = await RevokedToken.exists({ jti: decoded.jti });
    if (revoked) {
      clearAuthCookie(res);
      return res.status(401).json({ ok: false, message: 'Session has been logged out.' });
    }

    const admin = await AdminUser.findById(decoded.sub).select('-passwordHash').lean();
    if (!admin || admin.role !== 'admin') {
      clearAuthCookie(res);
      return res.status(401).json({ ok: false, message: 'Account is not authorized.' });
    }

    if ((admin.sessionVersion || 1) !== (decoded.sv || 1)) {
      clearAuthCookie(res);
      return res.status(401).json({ ok: false, message: 'Session expired. Please log in again.' });
    }

    req.admin = admin;
    req.authToken = token;
    next();
  } catch {
    clearAuthCookie(res);
    return res.status(401).json({ ok: false, message: 'Session expired or invalid.' });
  }
}
