import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { Profile } from '../models/Profile.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { Project } from '../models/Project.js';
import { DEFAULT_PROFILE, DEFAULT_SITE_SETTINGS } from '../data/defaultPortfolio.js';
import { DEFAULT_PROJECTS } from '../data/defaultProjects.js';
import { getCachedPortfolio, setCachedPortfolio } from '../services/portfolioCache.js';

const router = Router();

function toPublicSettings(settings) {
  if (!settings) return settings;
  const { emailSignature: _sig, notifyOnInquiry: _notify, ...publicFields } = settings;
  return publicFields;
}

router.get('/', async (req, res, next) => {
  try {
    if (getDbStatus()) {
      let cached = getCachedPortfolio();
      if (!cached) {
        const [profile, settings, projects] = await Promise.all([
          Profile.findMain(),
          SiteSettings.findMain(),
          Project.findPublished()
        ]);

        cached = setCachedPortfolio({
          source: 'postgresql',
          profile: profile || DEFAULT_PROFILE,
          settings: toPublicSettings(settings || DEFAULT_SITE_SETTINGS),
          projects
        });
      }

      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      res.setHeader('ETag', cached.etag);

      if (req.headers['if-none-match'] === cached.etag) {
        return res.status(304).end();
      }

      return res.json(cached.payload);
    }

    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    return res.json({
      source: 'seed-fallback',
      profile: DEFAULT_PROFILE,
      settings: toPublicSettings(DEFAULT_SITE_SETTINGS),
      projects: DEFAULT_PROJECTS
    });
  } catch (err) {
    next(err);
  }
});

export default router;
