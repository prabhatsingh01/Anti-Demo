export async function ensureSchema(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id UUID PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'admin',
      session_version INTEGER NOT NULL DEFAULT 1,
      last_login_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS revoked_tokens (
      jti VARCHAR(120) PRIMARY KEY,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires_at ON revoked_tokens (expires_at);

    CREATE TABLE IF NOT EXISTS profiles (
      key VARCHAR(40) PRIMARY KEY DEFAULT 'main',
      brand_initials VARCHAR(4) NOT NULL DEFAULT 'PS',
      name VARCHAR(120) NOT NULL,
      professional_title VARCHAR(160) NOT NULL DEFAULT 'PERN Stack & UI Engineer',
      avatar_url TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      email VARCHAR(255) NOT NULL DEFAULT '',
      phone VARCHAR(40) NOT NULL DEFAULT '',
      location VARCHAR(120) NOT NULL DEFAULT '',
      availability_text VARCHAR(160) NOT NULL DEFAULT 'Available for freelance & full-time roles',
      skills JSONB NOT NULL DEFAULT '[]'::jsonb,
      social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
      resume_url TEXT NOT NULL DEFAULT '',
      resume_original_name VARCHAR(255) NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key VARCHAR(40) PRIMARY KEY DEFAULT 'main',
      data JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS projects (
      id UUID PRIMARY KEY,
      slug VARCHAR(120) UNIQUE NOT NULL,
      title VARCHAR(140) NOT NULL,
      category VARCHAR(20) NOT NULL DEFAULT 'web-app',
      category_label VARCHAR(60) NOT NULL,
      thumb_variant VARCHAR(20) NOT NULL DEFAULT 'pulse',
      thumbnail_url TEXT NOT NULL DEFAULT '',
      images JSONB NOT NULL DEFAULT '[]'::jsonb,
      short_description VARCHAR(400) NOT NULL,
      summary TEXT NOT NULL,
      highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
      tech_stack JSONB NOT NULL DEFAULT '[]'::jsonb,
      live_url TEXT NOT NULL DEFAULT '',
      github_url TEXT NOT NULL DEFAULT '',
      action_label VARCHAR(40) NOT NULL DEFAULT 'Live',
      action_url TEXT NOT NULL DEFAULT '#contact',
      completion_date TIMESTAMPTZ,
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      published BOOLEAN NOT NULL DEFAULT TRUE,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_projects_published_order
      ON projects (published, featured DESC, display_order ASC, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_projects_category ON projects (category);

    CREATE TABLE IF NOT EXISTS messages (
      id UUID PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(255) NOT NULL,
      phone VARCHAR(40) NOT NULL DEFAULT '',
      company VARCHAR(120) NOT NULL DEFAULT '',
      subject VARCHAR(160) NOT NULL,
      message TEXT NOT NULL,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      reply_status VARCHAR(20) NOT NULL DEFAULT 'not_replied',
      last_replied_at TIMESTAMPTZ,
      delivery_provider VARCHAR(40) NOT NULL DEFAULT 'postgresql',
      forwarded BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_messages_status_read ON messages (status, is_read, reply_status);
    CREATE INDEX IF NOT EXISTS idx_messages_email ON messages (email);

    CREATE TABLE IF NOT EXISTS email_replies (
      id UUID PRIMARY KEY,
      inquiry_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      to_email VARCHAR(255) NOT NULL,
      to_name VARCHAR(120) NOT NULL DEFAULT '',
      subject VARCHAR(200) NOT NULL,
      body_text TEXT NOT NULL,
      body_html TEXT NOT NULL DEFAULT '',
      status VARCHAR(20) NOT NULL,
      provider VARCHAR(40) NOT NULL DEFAULT 'smtp',
      provider_message_id TEXT NOT NULL DEFAULT '',
      error_message TEXT NOT NULL DEFAULT '',
      idempotency_key VARCHAR(120) UNIQUE,
      sent_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
      sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_email_replies_inquiry_created
      ON email_replies (inquiry_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_email_replies_status_created
      ON email_replies (status, created_at DESC);

    CREATE TABLE IF NOT EXISTS media (
      id UUID PRIMARY KEY,
      filename VARCHAR(255) UNIQUE NOT NULL,
      original_name VARCHAR(255) NOT NULL,
      mime_type VARCHAR(120) NOT NULL,
      size INTEGER NOT NULL,
      url TEXT NOT NULL,
      category VARCHAR(20) NOT NULL DEFAULT 'general',
      file_data BYTEA,
      uploaded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE media ADD COLUMN IF NOT EXISTS file_data BYTEA;
    CREATE INDEX IF NOT EXISTS idx_media_created_at ON media (created_at DESC);
  `);
}
