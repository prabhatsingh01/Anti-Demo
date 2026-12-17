import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { AdminUser } from '../models/AdminUser.js';
import { getDbStatus } from '../config/db.js';
import {
  AUTH_COOKIE_NAME,
  clearAuthCookie,
  requireAdmin,
  revokeTokenString,
  setAuthCookie,
  setNoStoreHeaders,
  signAdminToken
} from '../middleware/auth.js';
import { isValidEmail } from '../utils/validators.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: 'Too many login attempts. Please try again in 15 minutes.' }
});

router.post('/login', loginLimiter, async (req, res, next) => {
  setNoStoreHeaders(res);
  try {
    if (!getDbStatus()) {
      return res.status(503).json({
        ok: false,
        message: 'PostgreSQL is not connected. Database connection is required for admin login.'
      });
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({
        ok: false,
        message: 'Please enter a valid email address and password.'
      });
    }

    const admin = await AdminUser.findByEmail(email);
    if (!admin) {
      return res.status(401).json({
        ok: false,
        message: 'Invalid email or password.'
      });
    }

    const matches = await bcrypt.compare(password, admin.passwordHash);
    if (!matches) {
      return res.status(401).json({
        ok: false,
        message: 'Invalid email or password.'
      });
    }

    const updatedAdmin = await AdminUser.updateLastLogin(admin.id);
    const token = signAdminToken(updatedAdmin, rememberMe);
    setAuthCookie(res, token, rememberMe);

    return res.json({
      ok: true,
      admin: {
        id: updatedAdmin.id,
        name: updatedAdmin.name,
        email: updatedAdmin.email,
        role: updatedAdmin.role,
        lastLoginAt: updatedAdmin.lastLoginAt
      }
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', async (req, res) => {
  setNoStoreHeaders(res);
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  await revokeTokenString(token);
  clearAuthCookie(res);
  return res.json({ ok: true, message: 'Logged out successfully.' });
});

router.get('/me', requireAdmin, (req, res) => {
  return res.json({
    ok: true,
    admin: {
      id: req.admin.id,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role,
      lastLoginAt: req.admin.lastLoginAt
    }
  });
});

router.put('/password', requireAdmin, async (req, res, next) => {
  try {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ ok: false, message: 'Current password and new password are required.' });
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ ok: false, message: 'New password must be between 8 and 128 characters.' });
    }

    const admin = await AdminUser.findById(req.admin.id, { includePassword: true });
    if (!admin) {
      return res.status(404).json({ ok: false, message: 'Admin user not found.' });
    }

    const valid = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!valid) {
      return res.status(401).json({ ok: false, message: 'Current password is incorrect.' });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ ok: false, message: 'New password must differ from current password.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const updated = await AdminUser.updatePassword(admin.id, passwordHash);

    await revokeTokenString(req.authToken);
    const freshToken = signAdminToken(updated, true);
    setAuthCookie(res, freshToken, true);

    return res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
