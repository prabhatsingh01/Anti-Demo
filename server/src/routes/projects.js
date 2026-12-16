import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { Project } from '../models/Project.js';
import { DEFAULT_PROJECTS } from '../data/defaultProjects.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { category } = req.query;
    const validCategories = ['web-app', 'ui-ux', 'api', 'mobile', 'other'];
    const hasFilter = typeof category === 'string' && validCategories.includes(category);

    if (getDbStatus()) {
      const filter = hasFilter ? { published: true, category } : { published: true };
      const dbProjects = await Project.find(filter)
        .sort({ featured: -1, order: 1, createdAt: -1 })
        .lean();

      return res.json({ source: 'mongodb', projects: dbProjects });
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
