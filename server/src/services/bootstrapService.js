import bcrypt from 'bcryptjs';
import { getDbStatus } from '../config/db.js';
import { AdminUser } from '../models/AdminUser.js';
import { Profile } from '../models/Profile.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { Project } from '../models/Project.js';
import { RevokedToken } from '../models/RevokedToken.js';
import { DEFAULT_PROFILE, DEFAULT_SITE_SETTINGS } from '../data/defaultPortfolio.js';
import { DEFAULT_PROJECTS } from '../data/defaultProjects.js';
import { invalidatePortfolioCache } from './portfolioCache.js';

export async function ensureInitialData({ forceProjects = false } = {}) {
  if (!getDbStatus()) return;

  // Clean up expired revoked JWT tokens
  await RevokedToken.purgeExpired().catch(() => {});

  // Ensure default profile singleton
  const existingProfile = await Profile.findMain();
  if (!existingProfile) {
    await Profile.create(DEFAULT_PROFILE);
    console.log('[seed] Created default Profile record in PostgreSQL.');
  }

  // Ensure default site settings singleton
  const existingSettings = await SiteSettings.findMain();
  if (!existingSettings) {
    await SiteSettings.create(DEFAULT_SITE_SETTINGS);
    console.log('[seed] Created default SiteSettings record in PostgreSQL.');
  }

  // Ensure initial projects if empty or forced
  const projectCount = await Project.countDocuments();
  if (projectCount === 0 || forceProjects) {
    for (const item of DEFAULT_PROJECTS) {
      await Project.upsertBySlug(item, { overwrite: forceProjects });
    }
    console.log(`[seed] Ensured ${DEFAULT_PROJECTS.length} portfolio projects in PostgreSQL.`);
  }

  // Ensure initial admin user from environment variables
  const adminCount = await AdminUser.countDocuments();
  if (adminCount === 0) {
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD?.trim();
    const adminName = process.env.ADMIN_NAME?.trim() || DEFAULT_PROFILE.name;

    if (adminEmail && adminPassword && adminPassword.length >= 8) {
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      await AdminUser.create({
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: 'admin'
      });
      console.log(`[seed] Initialized admin account for ${adminEmail}.`);
    } else {
      console.warn(
        '[seed] No AdminUser exists yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ chars) in server/.env and restart or run `npm run seed`.'
      );
    }
  }

  invalidatePortfolioCache();
}
