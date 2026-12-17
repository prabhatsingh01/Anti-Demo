import crypto from 'node:crypto';
import { query } from '../config/db.js';

function mapEmailReply(row) {
  if (!row) return null;
  const mapped = {
    id: row.id,
    _id: row.id,
    inquiryId: row.inquiry_id,
    toEmail: row.to_email,
    toName: row.to_name,
    subject: row.subject,
    bodyText: row.body_text,
    bodyHtml: row.body_html,
    status: row.status,
    provider: row.provider,
    providerMessageId: row.provider_message_id,
    errorMessage: row.error_message,
    idempotencyKey: row.idempotency_key || undefined,
    sentBy: row.sent_by,
    sentAt: row.sent_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };

  if (row.inq_id) {
    mapped.inquiryId = {
      id: row.inq_id,
      _id: row.inq_id,
      name: row.inq_name,
      email: row.inq_email,
      subject: row.inq_subject,
      status: row.inq_status
    };
  }

  return mapped;
}

export const EmailReply = {
  async findByIdempotencyKey(key) {
    const { rows } = await query(
      'SELECT * FROM email_replies WHERE idempotency_key = $1 LIMIT 1',
      [key]
    );
    return mapEmailReply(rows[0]);
  },

  async findByInquiryId(inquiryId) {
    const { rows } = await query(
      'SELECT * FROM email_replies WHERE inquiry_id = $1 ORDER BY created_at DESC',
      [inquiryId]
    );
    return rows.map(mapEmailReply);
  },

  async create(data) {
    const id = crypto.randomUUID();
    const { rows } = await query(
      `INSERT INTO email_replies (
         id, inquiry_id, to_email, to_name, subject, body_text, body_html,
         status, provider, provider_message_id, error_message, idempotency_key, sent_by, sent_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING *`,
      [
        id,
        data.inquiryId,
        data.toEmail.toLowerCase(),
        data.toName || '',
        data.subject,
        data.bodyText,
        data.bodyHtml || '',
        data.status,
        data.provider || 'smtp',
        data.providerMessageId || '',
        data.errorMessage || '',
        data.idempotencyKey || null,
        data.sentBy || null,
        data.sentAt || new Date()
      ]
    );
    return mapEmailReply(rows[0]);
  },

  async findRecent({ status, search, limit = 100 } = {}) {
    const conditions = [];
    const params = [];

    if (status) {
      params.push(status);
      conditions.push(`er.status = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(`(er.to_email ILIKE $${idx} OR er.to_name ILIKE $${idx} OR er.subject ILIKE $${idx})`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(limit);

    const { rows } = await query(
      `SELECT er.*,
              m.id AS inq_id,
              m.name AS inq_name,
              m.email AS inq_email,
              m.subject AS inq_subject,
              m.status AS inq_status
       FROM email_replies er
       LEFT JOIN messages m ON m.id = er.inquiry_id
       ${where}
       ORDER BY er.created_at DESC
       LIMIT $${params.length}`,
      params
    );
    return rows.map(mapEmailReply);
  }
};
