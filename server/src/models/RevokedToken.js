import { query } from '../config/db.js';

export const RevokedToken = {
  async upsert(jti, expiresAt) {
    await query(
      `INSERT INTO revoked_tokens (jti, expires_at)
       VALUES ($1, $2)
       ON CONFLICT (jti) DO NOTHING`,
      [jti, expiresAt]
    );
  },

  async isRevoked(jti) {
    const { rows } = await query(
      'SELECT 1 FROM revoked_tokens WHERE jti = $1 AND expires_at > NOW() LIMIT 1',
      [jti]
    );
    return rows.length > 0;
  },

  async purgeExpired() {
    await query('DELETE FROM revoked_tokens WHERE expires_at <= NOW()');
  }
};
