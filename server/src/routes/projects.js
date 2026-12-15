import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { Project } from '../models/Project.js';
import { DEFAULT_PROJECTS } from '../data/defaultProjects.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { category } = req.query;
    const validCategories = ['web-app', 'ui-ux', 'api'];
    const hasFilter = typeof category === 'string' && validCategories.includes(category);

    if (getDbStatus()) {
      const filter = hasFilter ? { category } : {};
      const dbProjects = await Project.find(filter).sort({ order: 1, createdAt: 1 }).lean();

      if (dbProjects.length > 0) {
        return res.json({ source: 'mongodb', projects: dbProjects });
      }
    }

    const fallbackProjects = hasFilter
      ? DEFAULT_PROJECTS.filter((p) => p.category === category)
      : DEFAULT_PROJECTS;

    return res.json({ source: 'seed-fallback', projects: fallbackProjects });
  } catch (err) {
    next(err);
  }
});

export default router;
