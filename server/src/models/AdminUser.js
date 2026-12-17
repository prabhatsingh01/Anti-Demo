import crypto from 'node:crypto';
import { query } from '../config/db.js';

function mapAdminUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    sessionVersion: row.session_version,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function toPublicAdmin(row) {
  const mapped = mapAdminUser(row);
  if (!mapped) return null;
  const { passwordHash: _ignored, ...rest } = mapped;
  return rest;
}

export const AdminUser = {
  async countDocuments() {
    const { rows } = await query('SELECT COUNT(*)::int AS count FROM admin_users');
    return rows[0].count;
  },

  async findByEmail(email) {
    const { rows } = await query(
      'SELECT * FROM admin_users WHERE email = $1 LIMIT 1',
      [String(email || '').trim().toLowerCase()]
    );
    return mapAdminUser(rows[0]);
  },

  async findById(id, { includePassword = false } = {}) {
    const { rows } = await query('SELECT * FROM admin_users WHERE id = $1 LIMIT 1', [id]);
    return includePassword ? mapAdminUser(rows[0]) : toPublicAdmin(rows[0]);
  },

  async create({ name, email, passwordHash, role = 'admin' }) {
    const id = crypto.randomUUID();
    const { rows } = await query(
      `INSERT INTO admin_users (id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [id, name.trim(), email.trim().toLowerCase(), passwordHash, role]
    );
    return mapAdminUser(rows[0]);
  },

  async updateLastLogin(id) {
    const { rows } = await query(
      `UPDATE admin_users
       SET last_login_at = NOW(), updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    return mapAdminUser(rows[0]);
  },

  async updateName(id, name) {
    const { rows } = await query(
      `UPDATE admin_users
       SET name = $2, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, name.trim()]
    );
    return toPublicAdmin(rows[0]);
  },

  async updatePassword(id, passwordHash) {
    const { rows } = await query(
      `UPDATE admin_users
       SET password_hash = $2, session_version = session_version + 1, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, passwordHash]
    );
    return mapAdminUser(rows[0]);
  }
};
