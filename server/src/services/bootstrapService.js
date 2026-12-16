import bcrypt from 'bcryptjs';
import { getDbStatus } from '../config/db.js';
import { AdminUser } from '../models/AdminUser.js';
import { Profile } from '../models/Profile.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { Project } from '../models/Project.js';
import { Message } from '../models/Message.js';
import { DEFAULT_PROFILE, DEFAULT_SITE_SETTINGS } from '../data/defaultPortfolio.js';
import { DEFAULT_PROJECTS } from '../data/defaultProjects.js';

export async function ensureInitialData({ forceProjects = false } = {}) {
  if (!getDbStatus()) return;

  // Ensure default profile singleton
  const existingProfile = await Profile.findOne({ key: 'main' }).lean();
  if (!existingProfile) {
    await Profile.create(DEFAULT_PROFILE);
    console.log('[seed] Created default Profile document in MongoDB.');
  }

  // Ensure default site settings singleton
  const existingSettings = await SiteSettings.findOne({ key: 'main' }).lean();
  if (!existingSettings) {
    await SiteSettings.create(DEFAULT_SITE_SETTINGS);
    console.log('[seed] Created default SiteSettings document in MongoDB.');
  }

  // Ensure initial projects if empty or forced
  const projectCount = await Project.countDocuments();
  if (projectCount === 0 || forceProjects) {
    for (const item of DEFAULT_PROJECTS) {
      await Project.findOneAndUpdate(
        { slug: item.slug },
        forceProjects ? item : { $setOnInsert: item },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }
    console.log(`[seed] Ensured ${DEFAULT_PROJECTS.length} portfolio projects in MongoDB.`);
  }

  // Backfill new CMS fields on any legacy MongoDB documents
  await Project.updateMany({ published: { $exists: false } }, { $set: { published: true } });
  await Message.updateMany({ isRead: { $exists: false } }, { $set: { isRead: false } });
  await Message.updateMany({ status: { $exists: false } }, { $set: { status: 'pending' } });
  await Message.updateMany({ replyStatus: { $exists: false } }, { $set: { replyStatus: 'not_replied' } });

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
}
