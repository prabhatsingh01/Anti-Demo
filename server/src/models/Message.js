import crypto from 'node:crypto';
import { query } from '../config/db.js';

function mapMessage(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    company: row.company,
    subject: row.subject,
    message: row.message,
    isRead: Boolean(row.is_read),
    status: row.status,
    replyStatus: row.reply_status,
    lastRepliedAt: row.last_replied_at,
    deliveryProvider: row.delivery_provider,
    forwarded: Boolean(row.forwarded),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export const Message = {
  async create(data) {
    const id = crypto.randomUUID();
    const { rows } = await query(
      `INSERT INTO messages (
         id, name, email, phone, company, subject, message,
         is_read, status, reply_status, delivery_provider, forwarded
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [
        id,
        data.name,
        data.email.toLowerCase(),
        data.phone || '',
        data.company || '',
        data.subject,
        data.message,
        Boolean(data.isRead),
        data.status || 'pending',
        data.replyStatus || 'not_replied',
        data.deliveryProvider || 'postgresql',
        Boolean(data.forwarded)
      ]
    );
    return mapMessage(rows[0]);
  },

  async findById(id) {
    const { rows } = await query('SELECT * FROM messages WHERE id = $1 LIMIT 1', [id]);
    return mapMessage(rows[0]);
  },

  async findPaged({ status, isRead, replyStatus, dateFrom, dateTo, search, page = 1, limit = 25 } = {}) {
    const conditions = [];
    const params = [];

    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    if (typeof isRead === 'boolean') {
      params.push(isRead);
      conditions.push(`is_read = $${params.length}`);
    }
    if (replyStatus) {
      params.push(replyStatus);
      conditions.push(`reply_status = $${params.length}`);
    }
    if (dateFrom) {
      params.push(dateFrom);
      conditions.push(`created_at >= $${params.length}`);
    }
    if (dateTo) {
      params.push(dateTo);
      conditions.push(`created_at <= $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(name ILIKE $${idx} OR email ILIKE $${idx} OR subject ILIKE $${idx} OR company ILIKE $${idx})`
      );
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;
    const limitParamIdx = params.length + 1;
    const offsetParamIdx = params.length + 2;

    const [listRes, countRes, unreadRes] = await Promise.all([
      query(
        `SELECT * FROM messages ${where} ORDER BY created_at DESC LIMIT $${limitParamIdx} OFFSET $${offsetParamIdx}`,
        [...params, limit, offset]
      ),
      query(`SELECT COUNT(*)::int AS total FROM messages ${where}`, params),
      query('SELECT COUNT(*)::int AS unread FROM messages WHERE is_read = FALSE')
    ]);

    return {
      inquiries: listRes.rows.map(mapMessage),
      total: countRes.rows[0].total,
      unreadCount: unreadRes.rows[0].unread
    };
  },

  async updateFields(id, updates) {
    const sets = [];
    const params = [id];

    if (typeof updates.isRead === 'boolean') {
      params.push(updates.isRead);
      sets.push(`is_read = $${params.length}`);
    }
    if (updates.status !== undefined) {
      params.push(updates.status);
      sets.push(`status = $${params.length}`);
    }
    if (updates.replyStatus !== undefined) {
      params.push(updates.replyStatus);
      sets.push(`reply_status = $${params.length}`);
    }
    if (updates.lastRepliedAt !== undefined) {
      params.push(updates.lastRepliedAt);
      sets.push(`last_replied_at = $${params.length}`);
    }

    if (sets.length === 0) return this.findById(id);

    sets.push('updated_at = NOW()');
    const { rows } = await query(
      `UPDATE messages SET ${sets.join(', ')} WHERE id = $1 RETURNING *`,
      params
    );
    return mapMessage(rows[0]);
  },

  async deleteById(id) {
    const { rows } = await query('DELETE FROM messages WHERE id = $1 RETURNING id', [id]);
    return rows[0] || null;
  }
};
