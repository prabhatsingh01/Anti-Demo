import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { Project } from '../models/Project.js';
import { DEFAULT_PROJECTS } from '../data/defaultProjects.js';
import { getCachedProjects, setCachedProjects } from '../services/portfolioCache.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { category } = req.query;
    const validCategories = ['web-app', 'ui-ux', 'api', 'mobile', 'other'];
    const hasFilter = typeof category === 'string' && validCategories.includes(category);
    const cacheKey = hasFilter ? category : 'all';

    if (getDbStatus()) {
      let cached = getCachedProjects(cacheKey);
      if (!cached) {
        const dbProjects = await Project.findPublished({ category: hasFilter ? category : undefined });
        cached = setCachedProjects(cacheKey, { source: 'postgresql', projects: dbProjects });
      }

      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      res.setHeader('ETag', cached.etag);

      if (req.headers['if-none-match'] === cached.etag) {
        return res.status(304).end();
      }

      return res.json(cached.payload);
    }

    const fallbackProjects = hasFilter
      ? DEFAULT_PROJECTS.filter((p) => p.category === category && p.published !== false)
      : DEFAULT_PROJECTS.filter((p) => p.published !== false);

    return res.json({ source: 'seed-fallback', projects: fallbackProjects });
  } catch (err) {
    next(err);
  }
});

export default router;
