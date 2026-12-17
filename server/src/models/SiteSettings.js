import { query } from '../config/db.js';

function mapSettings(row) {
  if (!row) return null;
  const data = row.data && typeof row.data === 'object' ? row.data : {};
  return {
    key: row.key,
    ...data,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export const SiteSettings = {
  async findMain() {
    const { rows } = await query('SELECT * FROM site_settings WHERE key = $1 LIMIT 1', ['main']);
    return mapSettings(rows[0]);
  },

  async create(settingsData) {
    const payload = { ...settingsData };
    delete payload.key;
    delete payload.createdAt;
    delete payload.updatedAt;

    const { rows } = await query(
      `INSERT INTO site_settings (key, data)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (key) DO UPDATE SET
         data = EXCLUDED.data,
         updated_at = NOW()
       RETURNING *`,
      ['main', JSON.stringify(payload)]
    );
    return mapSettings(rows[0]);
  },

  async upsertMain(settingsData) {
    return this.create(settingsData);
  },

  async patchMain(fields) {
    const current = await this.findMain();
    if (!current) return null;
    return this.upsertMain({ ...current, ...fields });
  }
};
