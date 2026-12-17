import crypto from 'node:crypto';
import { query } from '../config/db.js';

function mapProject(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    categoryLabel: row.category_label,
    thumbVariant: row.thumb_variant,
    thumbnailUrl: row.thumbnail_url,
    images: Array.isArray(row.images) ? row.images : [],
    shortDescription: row.short_description,
    summary: row.summary,
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    techStack: Array.isArray(row.tech_stack) ? row.tech_stack : [],
    liveUrl: row.live_url,
    githubUrl: row.github_url,
    actionLabel: row.action_label,
    actionUrl: row.action_url,
    completionDate: row.completion_date,
    featured: Boolean(row.featured),
    published: Boolean(row.published),
    order: row.display_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export const Project = {
  async countDocuments() {
    const { rows } = await query('SELECT COUNT(*)::int AS count FROM projects');
    return rows[0].count;
  },

  async findPublished({ category } = {}) {
    const params = [];
    let sql = 'SELECT * FROM projects WHERE published = TRUE';
    if (category) {
      params.push(category);
      sql += ' AND category = $1';
    }
    sql += ' ORDER BY featured DESC, display_order ASC, created_at DESC';
    const { rows } = await query(sql, params);
    return rows.map(mapProject);
  },

  async findAdmin({ category, published, featured, search } = {}) {
    const conditions = [];
    const params = [];

    if (category) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    if (typeof published === 'boolean') {
      params.push(published);
      conditions.push(`published = $${params.length}`);
    }
    if (typeof featured === 'boolean') {
      params.push(featured);
      conditions.push(`featured = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(title ILIKE $${idx} OR short_description ILIKE $${idx} OR tech_stack::text ILIKE $${idx})`
      );
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT * FROM projects ${where} ORDER BY featured DESC, display_order ASC, created_at DESC`;
    const { rows } = await query(sql, params);
    return rows.map(mapProject);
  },

  async findById(id) {
    const { rows } = await query('SELECT * FROM projects WHERE id = $1 LIMIT 1', [id]);
    return mapProject(rows[0]);
  },

  async slugExists(slug, excludeId = null) {
    if (excludeId) {
      const { rows } = await query(
        'SELECT 1 FROM projects WHERE slug = $1 AND id <> $2 LIMIT 1',
        [slug, excludeId]
      );
      return rows.length > 0;
    }
    const { rows } = await query('SELECT 1 FROM projects WHERE slug = $1 LIMIT 1', [slug]);
    return rows.length > 0;
  },

  async create(data) {
    const id = crypto.randomUUID();
    const { rows } = await query(
      `INSERT INTO projects (
         id, slug, title, category, category_label, thumb_variant, thumbnail_url, images,
         short_description, summary, highlights, tech_stack, live_url, github_url,
         action_label, action_url, completion_date, featured, published, display_order
       )
       VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8::jsonb,
         $9, $10, $11::jsonb, $12::jsonb, $13, $14,
         $15, $16, $17, $18, $19, $20
       )
       RETURNING *`,
      [
        id,
        data.slug,
        data.title,
        data.category || 'web-app',
        data.categoryLabel,
        data.thumbVariant || 'pulse',
        data.thumbnailUrl || '',
        JSON.stringify(data.images || []),
        data.shortDescription,
        data.summary,
        JSON.stringify(data.highlights || []),
        JSON.stringify(data.techStack || []),
        data.liveUrl || '',
        data.githubUrl || '',
        data.actionLabel || 'Live',
        data.actionUrl || '#contact',
        data.completionDate || null,
        Boolean(data.featured),
        data.published === undefined ? true : Boolean(data.published),
        Number.isFinite(Number(data.order)) ? Number(data.order) : 0
      ]
    );
    return mapProject(rows[0]);
  },

  async upsertBySlug(data, { overwrite = false } = {}) {
    const id = crypto.randomUUID();
    const sql = overwrite
      ? `INSERT INTO projects (
           id, slug, title, category, category_label, thumb_variant, thumbnail_url, images,
           short_description, summary, highlights, tech_stack, live_url, github_url,
           action_label, action_url, completion_date, featured, published, display_order
         )
         VALUES (
           $1, $2, $3, $4, $5, $6, $7, $8::jsonb,
           $9, $10, $11::jsonb, $12::jsonb, $13, $14,
           $15, $16, $17, $18, $19, $20
         )
         ON CONFLICT (slug) DO UPDATE SET
           title = EXCLUDED.title,
           category = EXCLUDED.category,
           category_label = EXCLUDED.category_label,
           thumb_variant = EXCLUDED.thumb_variant,
           thumbnail_url = EXCLUDED.thumbnail_url,
           images = EXCLUDED.images,
           short_description = EXCLUDED.short_description,
           summary = EXCLUDED.summary,
           highlights = EXCLUDED.highlights,
           tech_stack = EXCLUDED.tech_stack,
           live_url = EXCLUDED.live_url,
           github_url = EXCLUDED.github_url,
           action_label = EXCLUDED.action_label,
           action_url = EXCLUDED.action_url,
           completion_date = EXCLUDED.completion_date,
           featured = EXCLUDED.featured,
           published = EXCLUDED.published,
           display_order = EXCLUDED.display_order,
           updated_at = NOW()
         RETURNING *`
      : `INSERT INTO projects (
           id, slug, title, category, category_label, thumb_variant, thumbnail_url, images,
           short_description, summary, highlights, tech_stack, live_url, github_url,
           action_label, action_url, completion_date, featured, published, display_order
         )
         VALUES (
           $1, $2, $3, $4, $5, $6, $7, $8::jsonb,
           $9, $10, $11::jsonb, $12::jsonb, $13, $14,
           $15, $16, $17, $18, $19, $20
         )
         ON CONFLICT (slug) DO NOTHING
         RETURNING *`;

    const { rows } = await query(sql, [
      id,
      data.slug,
      data.title,
      data.category || 'web-app',
      data.categoryLabel,
      data.thumbVariant || 'pulse',
      data.thumbnailUrl || '',
      JSON.stringify(data.images || []),
      data.shortDescription,
      data.summary,
      JSON.stringify(data.highlights || []),
      JSON.stringify(data.techStack || []),
      data.liveUrl || '',
      data.githubUrl || '',
      data.actionLabel || 'Live',
      data.actionUrl || '#contact',
      data.completionDate || null,
      Boolean(data.featured),
      data.published === undefined ? true : Boolean(data.published),
      Number.isFinite(Number(data.order)) ? Number(data.order) : 0
    ]);
    return mapProject(rows[0]);
  },

  async updateById(id, data) {
    const { rows } = await query(
      `UPDATE projects SET
         slug = $2,
         title = $3,
         category = $4,
         category_label = $5,
         thumb_variant = $6,
         thumbnail_url = $7,
         images = $8::jsonb,
         short_description = $9,
         summary = $10,
         highlights = $11::jsonb,
         tech_stack = $12::jsonb,
         live_url = $13,
         github_url = $14,
         action_label = $15,
         action_url = $16,
         completion_date = $17,
         featured = $18,
         published = $19,
         display_order = $20,
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        data.slug,
        data.title,
        data.category || 'web-app',
        data.categoryLabel,
        data.thumbVariant || 'pulse',
        data.thumbnailUrl || '',
        JSON.stringify(data.images || []),
        data.shortDescription,
        data.summary,
        JSON.stringify(data.highlights || []),
        JSON.stringify(data.techStack || []),
        data.liveUrl || '',
        data.githubUrl || '',
        data.actionLabel || 'Live',
        data.actionUrl || '#contact',
        data.completionDate || null,
        Boolean(data.featured),
        data.published === undefined ? true : Boolean(data.published),
        Number.isFinite(Number(data.order)) ? Number(data.order) : 0
      ]
    );
    return mapProject(rows[0]);
  },

  async toggleField(id, field) {
    const col = field === 'featured' ? 'featured' : 'published';
    const { rows } = await query(
      `UPDATE projects
       SET ${col} = NOT ${col}, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    return mapProject(rows[0]);
  },

  async deleteById(id) {
    const { rows } = await query('DELETE FROM projects WHERE id = $1 RETURNING id', [id]);
    return rows[0] || null;
  }
};
