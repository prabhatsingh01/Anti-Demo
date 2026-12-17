import crypto from 'node:crypto';
import { query } from '../config/db.js';

function mapMedia(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    filename: row.filename,
    originalName: row.original_name,
    mimeType: row.mime_type,
    size: row.size,
    url: row.url,
    category: row.category,
    uploadedBy: row.uploaded_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export const Media = {
  async create(data) {
    const id = crypto.randomUUID();
    const { rows } = await query(
      `INSERT INTO media (id, filename, original_name, mime_type, size, url, category, file_data, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, filename, original_name, mime_type, size, url, category, uploaded_by, created_at, updated_at`,
      [
        id,
        data.filename,
        data.originalName,
        data.mimeType,
        data.size,
        data.url,
        data.category || 'general',
        data.fileData || null,
        data.uploadedBy || null
      ]
    );
    return mapMedia(rows[0]);
  },

  async createMany(items) {
    const results = [];
    for (const item of items) {
      results.push(await this.create(item));
    }
    return results;
  },

  async findRecent(limit = 100) {
    const { rows } = await query(
      `SELECT id, filename, original_name, mime_type, size, url, category, uploaded_by, created_at, updated_at
       FROM media
       ORDER BY created_at DESC
       LIMIT $1`,
      [limit]
    );
    return rows.map(mapMedia);
  },

  async findFileByFilename(filename) {
    const { rows } = await query(
      'SELECT filename, mime_type, file_data FROM media WHERE filename = $1 LIMIT 1',
      [filename]
    );
    return rows[0] || null;
  },

  async deleteById(id) {
    const { rows } = await query(
      'DELETE FROM media WHERE id = $1 RETURNING id, filename, original_name, mime_type, size, url, category, uploaded_by, created_at, updated_at',
      [id]
    );
    return mapMedia(rows[0]);
  }
};
