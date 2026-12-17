import { query } from '../config/db.js';

function mapProfile(row) {
  if (!row) return null;
  return {
    key: row.key,
    brandInitials: row.brand_initials,
    name: row.name,
    professionalTitle: row.professional_title,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    email: row.email,
    phone: row.phone,
    location: row.location,
    availabilityText: row.availability_text,
    skills: Array.isArray(row.skills) ? row.skills : [],
    socialLinks: row.social_links || { github: '', linkedin: '', twitter: '', website: '' },
    resumeUrl: row.resume_url,
    resumeOriginalName: row.resume_original_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export const Profile = {
  async findMain() {
    const { rows } = await query('SELECT * FROM profiles WHERE key = $1 LIMIT 1', ['main']);
    return mapProfile(rows[0]);
  },

  async create(data) {
    const { rows } = await query(
      `INSERT INTO profiles (
         key, brand_initials, name, professional_title, avatar_url, bio, email, phone,
         location, availability_text, skills, social_links, resume_url, resume_original_name
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12::jsonb, $13, $14)
       ON CONFLICT (key) DO UPDATE SET
         brand_initials = EXCLUDED.brand_initials,
         name = EXCLUDED.name,
         professional_title = EXCLUDED.professional_title,
         avatar_url = EXCLUDED.avatar_url,
         bio = EXCLUDED.bio,
         email = EXCLUDED.email,
         phone = EXCLUDED.phone,
         location = EXCLUDED.location,
         availability_text = EXCLUDED.availability_text,
         skills = EXCLUDED.skills,
         social_links = EXCLUDED.social_links,
         resume_url = EXCLUDED.resume_url,
         resume_original_name = EXCLUDED.resume_original_name,
         updated_at = NOW()
       RETURNING *`,
      [
        data.key || 'main',
        data.brandInitials || 'PS',
        data.name,
        data.professionalTitle || '',
        data.avatarUrl || '',
        data.bio || '',
        (data.email || '').toLowerCase(),
        data.phone || '',
        data.location || '',
        data.availabilityText || '',
        JSON.stringify(data.skills || []),
        JSON.stringify(data.socialLinks || {}),
        data.resumeUrl || '',
        data.resumeOriginalName || ''
      ]
    );
    return mapProfile(rows[0]);
  },

  async upsertMain(update) {
    return this.create({ ...update, key: 'main' });
  },

  async patchMain(fields) {
    const current = await this.findMain();
    if (!current) return null;
    return this.upsertMain({ ...current, ...fields });
  }
};
