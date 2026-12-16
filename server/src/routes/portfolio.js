import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { Profile } from '../models/Profile.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { Project } from '../models/Project.js';
import { DEFAULT_PROFILE, DEFAULT_SITE_SETTINGS } from '../data/defaultPortfolio.js';
import { DEFAULT_PROJECTS } from '../data/defaultProjects.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    if (getDbStatus()) {
      const [profile, settings, projects] = await Promise.all([
        Profile.findOne({ key: 'main' }).lean(),
        SiteSettings.findOne({ key: 'main' }).lean(),
        Project.find({ published: true }).sort({ featured: -1, order: 1, createdAt: -1 }).lean()
      ]);

      return res.json({
        source: 'mongodb',
        profile: profile || DEFAULT_PROFILE,
        settings: settings || DEFAULT_SITE_SETTINGS,
        projects
      });
    }

    return res.json({
      source: 'seed-fallback',
      profile: DEFAULT_PROFILE,
      settings: DEFAULT_SITE_SETTINGS,
      projects: DEFAULT_PROJECTS
    });
  } catch (err) {
    next(err);
  }
});

export default router;
