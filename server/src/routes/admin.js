import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { requireAdmin } from '../middleware/auth.js';
import { UPLOADS_DIR, uploadImageMiddleware, uploadResumeMiddleware } from '../middleware/upload.js';
import { AdminUser } from '../models/AdminUser.js';
import { Project } from '../models/Project.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { Profile } from '../models/Profile.js';
import { Message } from '../models/Message.js';
import { EmailReply } from '../models/EmailReply.js';
import { Media } from '../models/Media.js';
import { DEFAULT_PROFILE, DEFAULT_SITE_SETTINGS } from '../data/defaultPortfolio.js';
import { getEmailConfigStatus, sendClientReplyEmail, verifySmtpConnection } from '../services/emailService.js';
import { isValidEmail, sanitizeText, sanitizeUrl, slugify } from '../utils/validators.js';

const router = Router();

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: 'Rate limit exceeded. Please slow down.' }
});

router.use(adminLimiter);
router.use(requireAdmin);

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const VALID_PROJECT_CATEGORIES = ['web-app', 'ui-ux', 'api', 'mobile', 'other'];
const VALID_THUMB_VARIANTS = ['pulse', 'nova', 'relay', 'atlas', 'custom'];

function getCategoryLabel(cat, customLabel) {
  const cleaned = sanitizeText(customLabel, 60);
  if (cleaned) return cleaned;
  const map = {
    'web-app': 'Web App',
    'ui-ux': 'UI / Design',
    api: 'API & Tools',
    mobile: 'Mobile App',
    other: 'Other'
  };
  return map[cat] || 'Web App';
}

function parseStringArray(input, maxItems = 30, maxLen = 180) {
  const arr = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(',')
      : [];
  return arr
    .map((item) => sanitizeText(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

// ============================================================================
// 1. OVERVIEW / ANALYTICS
// ============================================================================
router.get('/overview', async (_req, res, next) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      totalProjects,
      publishedProjects,
      featuredProjects,
      totalInquiries,
      unreadInquiries,
      repliedInquiries,
      pendingInquiries,
      contactedInquiries,
      convertedInquiries,
      sentEmails,
      failedEmails,
      projectsByCategoryAgg,
      inquiriesByMonthAgg,
      recentInquiries,
      recentProjects
    ] = await Promise.all([
      Project.countDocuments(),
      Project.countDocuments({ published: true }),
      Project.countDocuments({ featured: true }),
      Message.countDocuments(),
      Message.countDocuments({ isRead: false }),
      Message.countDocuments({ replyStatus: 'replied' }),
      Message.countDocuments({ status: 'pending' }),
      Message.countDocuments({ status: 'contacted' }),
      Message.countDocuments({ status: 'converted' }),
      EmailReply.countDocuments({ status: 'sent' }),
      EmailReply.countDocuments({ status: 'failed' }),
      Project.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Message.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            inquiries: { $sum: 1 },
            replied: {
              $sum: { $cond: [{ $eq: ['$replyStatus', 'replied'] }, 1, 0] }
            }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),
      Message.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('name email subject company isRead status replyStatus createdAt')
        .lean(),
      Project.find()
        .sort({ updatedAt: -1 })
        .limit(5)
        .select('title slug category categoryLabel featured published thumbnailUrl thumbVariant updatedAt')
        .lean()
    ]);

    const emailStatus = getEmailConfigStatus();

    return res.json({
      ok: true,
      stats: {
        totalProjects,
        publishedProjects,
        featuredProjects,
        totalInquiries,
        unreadInquiries,
        repliedInquiries,
        pendingInquiries,
        contactedInquiries,
        convertedInquiries,
        sentEmails,
        failedEmails
      },
      projectsByCategory: projectsByCategoryAgg.map((row) => ({
        category: row._id,
        count: row.count
      })),
      inquiriesByMonth: inquiriesByMonthAgg.map((row) => ({
        year: row._id.year,
        month: row._id.month,
        inquiries: row.inquiries,
        replied: row.replied
      })),
      recentInquiries,
      recentProjects,
      emailConfigured: emailStatus.configured
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 2. PROJECT MANAGEMENT
// ============================================================================
router.get('/projects', async (req, res, next) => {
  try {
    const filter = {};
    const { search, category, published, featured } = req.query;

    if (typeof category === 'string' && VALID_PROJECT_CATEGORIES.includes(category)) {
      filter.category = category;
    }
    if (published === 'true' || published === 'false') {
      filter.published = published === 'true';
    }
    if (featured === 'true' || featured === 'false') {
      filter.featured = featured === 'true';
    }
    if (typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: regex }, { shortDescription: regex }, { techStack: regex }];
    }

    const projects = await Project.find(filter)
      .sort({ featured: -1, order: 1, createdAt: -1 })
      .lean();

    return res.json({ ok: true, projects });
  } catch (err) {
    next(err);
  }
});

async function buildUniqueSlug(desiredSlug, excludeId = null) {
  let base = slugify(desiredSlug) || `project-${Date.now()}`;
  let candidate = base;
  let counter = 1;

  while (true) {
    const query = excludeId ? { slug: candidate, _id: { $ne: excludeId } } : { slug: candidate };
    const exists = await Project.exists(query);
    if (!exists) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }
}

function validateAndNormalizeProject(body) {
  const errors = {};
  const title = sanitizeText(body?.title, 140);
  const shortDescription = sanitizeText(body?.shortDescription, 400);
  const summary = sanitizeText(body?.summary, 4000) || shortDescription;
  const category = VALID_PROJECT_CATEGORIES.includes(body?.category) ? body.category : 'web-app';
  const categoryLabel = getCategoryLabel(category, body?.categoryLabel);
  const thumbVariant = VALID_THUMB_VARIANTS.includes(body?.thumbVariant) ? body.thumbVariant : 'pulse';

  if (title.length < 2) errors.title = 'Project title must be at least 2 characters.';
  if (shortDescription.length < 10) errors.shortDescription = 'Short description must be at least 10 characters.';

  const thumbnailUrl = sanitizeUrl(body?.thumbnailUrl);
  if (body?.thumbnailUrl && !thumbnailUrl) {
    errors.thumbnailUrl = 'Thumbnail URL must be a valid http(s) or uploaded image path.';
  }

  const rawImages = Array.isArray(body?.images) ? body.images : [];
  const images = rawImages.map((u) => sanitizeUrl(u)).filter(Boolean).slice(0, 12);

  const liveUrl = sanitizeUrl(body?.liveUrl, { allowHash: false });
  if (body?.liveUrl && !liveUrl) {
    errors.liveUrl = 'Live project URL must start with http:// or https://';
  }

  const githubUrl = sanitizeUrl(body?.githubUrl, { allowHash: false });
  if (body?.githubUrl && !githubUrl) {
    errors.githubUrl = 'GitHub URL must start with http:// or https://';
  }

  const actionUrl = sanitizeUrl(body?.actionUrl) || liveUrl || githubUrl || '#contact';
  const actionLabel = sanitizeText(body?.actionLabel, 40) || (liveUrl ? 'Live' : githubUrl ? 'Code' : 'Live');

  let completionDate = null;
  if (body?.completionDate) {
    const parsed = new Date(body.completionDate);
    if (Number.isNaN(parsed.getTime())) {
      errors.completionDate = 'Invalid completion date.';
    } else {
      completionDate = parsed;
    }
  }

  const highlights = parseStringArray(body?.highlights, 15, 240);
  const techStack = parseStringArray(body?.techStack, 20, 50);

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      title,
      category,
      categoryLabel,
      thumbVariant: thumbnailUrl ? 'custom' : thumbVariant,
      thumbnailUrl,
      images,
      shortDescription,
      summary,
      highlights,
      techStack,
      liveUrl,
      githubUrl,
      actionLabel,
      actionUrl,
      completionDate,
      featured: Boolean(body?.featured),
      published: body?.published === undefined ? true : Boolean(body.published),
      order: Number.isFinite(Number(body?.order)) ? Number(body.order) : 0
    }
  };
}

router.post('/projects', async (req, res, next) => {
  try {
    const { isValid, errors, data } = validateAndNormalizeProject(req.body);
    if (!isValid) {
      return res.status(400).json({ ok: false, message: 'Validation failed.', errors });
    }

    const slug = await buildUniqueSlug(req.body?.slug || data.title);
    const project = await Project.create({ ...data, slug });
    return res.status(201).json({ ok: true, project });
  } catch (err) {
    next(err);
  }
});

router.put('/projects/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid project ID.' });
    }

    const existing = await Project.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ ok: false, message: 'Project not found.' });
    }

    const { isValid, errors, data } = validateAndNormalizeProject(req.body);
    if (!isValid) {
      return res.status(400).json({ ok: false, message: 'Validation failed.', errors });
    }

    const slug = await buildUniqueSlug(req.body?.slug || existing.slug || data.title, existing._id);
    Object.assign(existing, data, { slug });
    await existing.save();

    return res.json({ ok: true, project: existing });
  } catch (err) {
    next(err);
  }
});

router.patch('/projects/:id/toggle', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid project ID.' });
    }

    const { field } = req.body || {};
    if (field !== 'published' && field !== 'featured') {
      return res.status(400).json({ ok: false, message: 'Field must be "published" or "featured".' });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ ok: false, message: 'Project not found.' });
    }

    project[field] = !project[field];
    await project.save();

    return res.json({ ok: true, project });
  } catch (err) {
    next(err);
  }
});

router.delete('/projects/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid project ID.' });
    }

    const deleted = await Project.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'Project not found.' });
    }

    return res.json({ ok: true, message: 'Project deleted.' });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 3. SECURE MEDIA UPLOADS (IMAGES & RESUME PDF)
// ============================================================================
router.post('/upload/image', (req, res, next) => {
  uploadImageMiddleware.array('files', 6)(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ ok: false, message: err.message || 'Image upload failed.' });
    }

    try {
      const files = req.files || [];
      if (files.length === 0) {
        return res.status(400).json({ ok: false, message: 'No image file provided.' });
      }

      const category = ['project', 'profile', 'general'].includes(req.body?.category)
        ? req.body.category
        : 'project';

      const docs = await Media.insertMany(
        files.map((file) => ({
          filename: file.filename,
          originalName: sanitizeText(file.originalname, 200),
          mimeType: file.mimetype,
          size: file.size,
          url: `/uploads/${file.filename}`,
          category,
          uploadedBy: req.admin._id
        }))
      );

      return res.status(201).json({
        ok: true,
        files: docs.map((d) => ({
          id: d._id,
          url: d.url,
          filename: d.filename,
          originalName: d.originalName,
          size: d.size,
          mimeType: d.mimeType
        }))
      });
    } catch (uploadErr) {
      next(uploadErr);
    }
  });
});

router.post('/upload/resume', (req, res, next) => {
  uploadResumeMiddleware.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ ok: false, message: err.message || 'Resume upload failed.' });
    }

    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ ok: false, message: 'No PDF file provided.' });
      }

      const doc = await Media.create({
        filename: file.filename,
        originalName: sanitizeText(file.originalname, 200),
        mimeType: file.mimetype,
        size: file.size,
        url: `/uploads/${file.filename}`,
        category: 'resume',
        uploadedBy: req.admin._id
      });

      return res.status(201).json({
        ok: true,
        file: {
          id: doc._id,
          url: doc.url,
          filename: doc.filename,
          originalName: doc.originalName,
          size: doc.size
        }
      });
    } catch (uploadErr) {
      next(uploadErr);
    }
  });
});

router.get('/media', async (_req, res, next) => {
  try {
    const items = await Media.find().sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ ok: true, media: items });
  } catch (err) {
    next(err);
  }
});

router.delete('/media/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid media ID.' });
    }

    const media = await Media.findByIdAndDelete(req.params.id);
    if (!media) {
      return res.status(404).json({ ok: false, message: 'Media record not found.' });
    }

    const safeBase = path.basename(media.filename);
    const fullPath = path.join(UPLOADS_DIR, safeBase);
    await fs.unlink(fullPath).catch(() => {});

    return res.json({ ok: true, message: 'Media deleted.' });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 4. WEBSITE CONTENT & SETTINGS MANAGEMENT
// ============================================================================
router.get('/content', async (_req, res, next) => {
  try {
    let settings = await SiteSettings.findOne({ key: 'main' }).lean();
    if (!settings) {
      settings = await SiteSettings.create(DEFAULT_SITE_SETTINGS);
    }
    return res.json({ ok: true, settings });
  } catch (err) {
    next(err);
  }
});

router.put('/content', async (req, res, next) => {
  try {
    const body = req.body || {};
    const update = {
      siteTitle: sanitizeText(body.siteTitle, 140) || DEFAULT_SITE_SETTINGS.siteTitle,
      siteDescription: sanitizeText(body.siteDescription, 500),
      seoTitle: sanitizeText(body.seoTitle, 140),
      seoDescription: sanitizeText(body.seoDescription, 320),

      heroBadge: sanitizeText(body.heroBadge, 140),
      heroHeading: sanitizeText(body.heroHeading, 240),
      heroSubtitle: sanitizeText(body.heroSubtitle, 400),
      heroRoles: parseStringArray(body.heroRoles, 12, 80),
      heroMetrics: (Array.isArray(body.heroMetrics) ? body.heroMetrics : [])
        .map((m) => ({
          value: sanitizeText(m?.value, 30),
          label: sanitizeText(m?.label, 60)
        }))
        .filter((m) => m.value && m.label)
        .slice(0, 6),

      aboutEyebrow: sanitizeText(body.aboutEyebrow, 60),
      aboutHeading: sanitizeText(body.aboutHeading, 200),
      aboutSubtitle: sanitizeText(body.aboutSubtitle, 300),
      aboutLead: sanitizeText(body.aboutLead, 400),
      aboutParagraphs: (Array.isArray(body.aboutParagraphs) ? body.aboutParagraphs : [])
        .map((p) => sanitizeText(p, 1500))
        .filter(Boolean)
        .slice(0, 8),
      aboutExperienceLabel: sanitizeText(body.aboutExperienceLabel, 80),
      aboutSpecialtyLabel: sanitizeText(body.aboutSpecialtyLabel, 80),
      aboutPillars: (Array.isArray(body.aboutPillars) ? body.aboutPillars : [])
        .map((p) => ({
          title: sanitizeText(p?.title, 80),
          description: sanitizeText(p?.description, 280)
        }))
        .filter((p) => p.title)
        .slice(0, 6),

      skillsHeading: sanitizeText(body.skillsHeading, 140),
      skillsSubtitle: sanitizeText(body.skillsSubtitle, 300),
      skillCategories: (Array.isArray(body.skillCategories) ? body.skillCategories : [])
        .map((cat, idx) => ({
          id: sanitizeText(cat?.id, 40) || `cat-${idx + 1}`,
          title: sanitizeText(cat?.title, 100),
          subtitle: sanitizeText(cat?.subtitle, 140),
          accent: ['sky', 'indigo', 'amber'].includes(cat?.accent) ? cat.accent : 'sky',
          bars: (Array.isArray(cat?.bars) ? cat.bars : [])
            .map((b) => ({
              label: sanitizeText(b?.label, 100),
              level: Math.min(100, Math.max(0, Number(b?.level) || 0))
            }))
            .filter((b) => b.label)
            .slice(0, 8),
          tags: parseStringArray(cat?.tags, 16, 50)
        }))
        .filter((cat) => cat.title)
        .slice(0, 9),

      services: (Array.isArray(body.services) ? body.services : [])
        .map((s) => ({
          title: sanitizeText(s?.title, 100),
          description: sanitizeText(s?.description, 400),
          icon: sanitizeText(s?.icon, 40) || 'code'
        }))
        .filter((s) => s.title)
        .slice(0, 12),

      experience: (Array.isArray(body.experience) ? body.experience : [])
        .map((e) => ({
          role: sanitizeText(e?.role, 120),
          company: sanitizeText(e?.company, 120),
          period: sanitizeText(e?.period, 60),
          description: sanitizeText(e?.description, 600)
        }))
        .filter((e) => e.role || e.company)
        .slice(0, 15),

      education: (Array.isArray(body.education) ? body.education : [])
        .map((ed) => ({
          degree: sanitizeText(ed?.degree, 140),
          institution: sanitizeText(ed?.institution, 140),
          period: sanitizeText(ed?.period, 60),
          description: sanitizeText(ed?.description, 600)
        }))
        .filter((ed) => ed.degree || ed.institution)
        .slice(0, 10),

      socialLinks: {
        github: sanitizeUrl(body.socialLinks?.github, { allowHash: false, allowRelativeUploads: false }),
        linkedin: sanitizeUrl(body.socialLinks?.linkedin, { allowHash: false, allowRelativeUploads: false }),
        twitter: sanitizeUrl(body.socialLinks?.twitter, { allowHash: false, allowRelativeUploads: false }),
        website: sanitizeUrl(body.socialLinks?.website, { allowHash: false, allowRelativeUploads: false })
      },
      resumeUrl: sanitizeUrl(body.resumeUrl),

      contactHeading: sanitizeText(body.contactHeading, 160),
      contactSubtitle: sanitizeText(body.contactSubtitle, 300),
      contactLead: sanitizeText(body.contactLead, 400),
      contactEmail: isValidEmail(body.contactEmail) ? body.contactEmail.trim().toLowerCase() : '',
      contactPhone: sanitizeText(body.contactPhone, 40),
      contactLocation: sanitizeText(body.contactLocation, 120),

      footerText: sanitizeText(body.footerText, 300),
      footerLinks: (Array.isArray(body.footerLinks) ? body.footerLinks : [])
        .map((l) => ({
          label: sanitizeText(l?.label, 40),
          url: sanitizeUrl(l?.url)
        }))
        .filter((l) => l.label && l.url)
        .slice(0, 8),

      emailSignature: sanitizeText(body.emailSignature, 500),
      notifyOnInquiry: body.notifyOnInquiry === undefined ? true : Boolean(body.notifyOnInquiry)
    };

    const settings = await SiteSettings.findOneAndUpdate(
      { key: 'main' },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    // Keep overlapping fields in Profile synced when changed from Website Content
    const profileSync = {};
    if (update.contactEmail) profileSync.email = update.contactEmail;
    if (body.contactPhone !== undefined) profileSync.phone = update.contactPhone;
    if (update.contactLocation) profileSync.location = update.contactLocation;
    if (body.resumeUrl !== undefined) profileSync.resumeUrl = update.resumeUrl;
    if (body.socialLinks !== undefined) profileSync.socialLinks = update.socialLinks;

    if (Object.keys(profileSync).length > 0) {
      await Profile.findOneAndUpdate({ key: 'main' }, { $set: profileSync });
    }

    return res.json({ ok: true, settings });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 5. PROFILE MANAGEMENT
// ============================================================================
router.get('/profile', async (req, res, next) => {
  try {
    let profile = await Profile.findOne({ key: 'main' }).lean();
    if (!profile) {
      profile = await Profile.create(DEFAULT_PROFILE);
    }
    return res.json({
      ok: true,
      profile,
      account: {
        email: req.admin.email,
        name: req.admin.name,
        lastLoginAt: req.admin.lastLoginAt
      }
    });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = sanitizeText(body.name, 120);
    if (name.length < 2) {
      return res.status(400).json({ ok: false, message: 'Profile name must be at least 2 characters.' });
    }

    const email = sanitizeText(body.email, 160).toLowerCase();
    if (email && !isValidEmail(email)) {
      return res.status(400).json({ ok: false, message: 'Please provide a valid email address.' });
    }

    const avatarUrl = sanitizeUrl(body.avatarUrl);
    if (body.avatarUrl && !avatarUrl) {
      return res.status(400).json({ ok: false, message: 'Invalid profile picture URL.' });
    }

    const resumeUrl = sanitizeUrl(body.resumeUrl);
    if (body.resumeUrl && !resumeUrl) {
      return res.status(400).json({ ok: false, message: 'Invalid resume URL.' });
    }

    const update = {
      brandInitials:
        sanitizeText(body.brandInitials, 4).toUpperCase() ||
        name
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase(),
      name,
      professionalTitle: sanitizeText(body.professionalTitle, 160),
      avatarUrl,
      bio: sanitizeText(body.bio, 2000),
      email: email || DEFAULT_PROFILE.email,
      phone: sanitizeText(body.phone, 40),
      location: sanitizeText(body.location, 120),
      availabilityText: sanitizeText(body.availabilityText, 160),
      skills: parseStringArray(body.skills, 40, 50),
      socialLinks: {
        github: sanitizeUrl(body.socialLinks?.github, { allowHash: false, allowRelativeUploads: false }),
        linkedin: sanitizeUrl(body.socialLinks?.linkedin, { allowHash: false, allowRelativeUploads: false }),
        twitter: sanitizeUrl(body.socialLinks?.twitter, { allowHash: false, allowRelativeUploads: false }),
        website: sanitizeUrl(body.socialLinks?.website, { allowHash: false, allowRelativeUploads: false })
      },
      resumeUrl,
      resumeOriginalName: sanitizeText(body.resumeOriginalName, 200)
    };

    const profile = await Profile.findOneAndUpdate(
      { key: 'main' },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    await AdminUser.findByIdAndUpdate(req.admin._id, { name });

    await SiteSettings.findOneAndUpdate(
      { key: 'main' },
      {
        $set: {
          contactEmail: update.email,
          contactPhone: update.phone,
          contactLocation: update.location,
          socialLinks: update.socialLinks,
          resumeUrl: update.resumeUrl
        }
      }
    );

    return res.json({ ok: true, profile });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 6. CLIENT INQUIRY & MESSAGE MANAGEMENT
// ============================================================================
router.get('/inquiries', async (req, res, next) => {
  try {
    const { search, status, isRead, replyStatus, dateFrom, dateTo } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 25));

    const filter = {};
    if (typeof status === 'string' && ['pending', 'contacted', 'converted', 'archived'].includes(status)) {
      filter.status = status;
    }
    if (isRead === 'true' || isRead === 'false') {
      filter.isRead = isRead === 'true';
    }
    if (typeof replyStatus === 'string' && ['not_replied', 'replied', 'failed'].includes(replyStatus)) {
      filter.replyStatus = replyStatus;
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) {
        const dFrom = new Date(dateFrom);
        if (!Number.isNaN(dFrom.getTime())) filter.createdAt.$gte = dFrom;
      }
      if (dateTo) {
        const dTo = new Date(dateTo);
        if (!Number.isNaN(dTo.getTime())) {
          dTo.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = dTo;
        }
      }
      if (Object.keys(filter.createdAt).length === 0) delete filter.createdAt;
    }
    if (typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { subject: regex }, { company: regex }];
    }

    const [inquiries, total, unreadCount] = await Promise.all([
      Message.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Message.countDocuments(filter),
      Message.countDocuments({ isRead: false })
    ]);

    return res.json({
      ok: true,
      inquiries,
      total,
      unreadCount,
      page,
      pages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (err) {
    next(err);
  }
});

router.get('/inquiries/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid inquiry ID.' });
    }

    const inquiry = await Message.findById(req.params.id).lean();
    if (!inquiry) {
      return res.status(404).json({ ok: false, message: 'Inquiry not found.' });
    }

    const replies = await EmailReply.find({ inquiryId: inquiry._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ ok: true, inquiry, replies });
  } catch (err) {
    next(err);
  }
});

router.patch('/inquiries/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid inquiry ID.' });
    }

    const updates = {};
    if (typeof req.body?.isRead === 'boolean') {
      updates.isRead = req.body.isRead;
    }
    if (['pending', 'contacted', 'converted', 'archived'].includes(req.body?.status)) {
      updates.status = req.body.status;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ ok: false, message: 'No valid update fields provided.' });
    }

    const inquiry = await Message.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true }
    ).lean();

    if (!inquiry) {
      return res.status(404).json({ ok: false, message: 'Inquiry not found.' });
    }

    return res.json({ ok: true, inquiry });
  } catch (err) {
    next(err);
  }
});

router.delete('/inquiries/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid inquiry ID.' });
    }

    const deleted = await Message.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'Inquiry not found.' });
    }

    await EmailReply.deleteMany({ inquiryId: req.params.id });
    return res.json({ ok: true, message: 'Inquiry deleted.' });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 7. CLIENT EMAIL REPLIES & COMMUNICATION LOGS
// ============================================================================
router.get('/email-status', (_req, res) => {
  return res.json({ ok: true, ...getEmailConfigStatus() });
});

router.post('/email-verify', async (_req, res) => {
  const result = await verifySmtpConnection();
  return res.status(result.ok ? 200 : 400).json(result);
});

router.post('/inquiries/:id/reply', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid inquiry ID.' });
    }

    const inquiry = await Message.findById(req.params.id);
    if (!inquiry) {
      return res.status(404).json({ ok: false, message: 'Inquiry not found.' });
    }

    if (!isValidEmail(inquiry.email)) {
      return res.status(400).json({ ok: false, message: 'Inquiry does not have a valid recipient email.' });
    }

    const subject = sanitizeText(req.body?.subject, 200) || `Re: ${inquiry.subject}`;
    const bodyText = sanitizeText(req.body?.message, 10000);
    const idempotencyKey = sanitizeText(req.body?.idempotencyKey, 120);

    if (bodyText.length < 2) {
      return res.status(400).json({ ok: false, message: 'Reply message cannot be empty.' });
    }

    // Prevent accidental duplicate submissions
    if (idempotencyKey) {
      const existing = await EmailReply.findOne({ idempotencyKey }).lean();
      if (existing) {
        return res.status(existing.status === 'sent' ? 200 : 409).json({
          ok: existing.status === 'sent',
          duplicate: true,
          reply: existing,
          message:
            existing.status === 'sent'
              ? 'This reply was already delivered.'
              : 'This reply attempt was already recorded as failed.'
        });
      }
    }

    const settings = await SiteSettings.findOne({ key: 'main' }).lean();
    const signature = settings?.emailSignature || DEFAULT_SITE_SETTINGS.emailSignature;
    const portfolioTitle = settings?.siteTitle || DEFAULT_SITE_SETTINGS.siteTitle;

    const sendResult = await sendClientReplyEmail({
      toEmail: inquiry.email,
      toName: inquiry.name,
      subject,
      bodyText,
      originalInquiry: { subject: inquiry.subject, message: inquiry.message },
      signature,
      portfolioTitle
    });

    const replyRecord = await EmailReply.create({
      inquiryId: inquiry._id,
      toEmail: inquiry.email,
      toName: inquiry.name,
      subject,
      bodyText,
      bodyHtml: sendResult.bodyHtml || '',
      status: sendResult.ok ? 'sent' : 'failed',
      provider: sendResult.provider,
      providerMessageId: sendResult.messageId || '',
      errorMessage: sendResult.error || '',
      idempotencyKey: idempotencyKey || undefined,
      sentBy: req.admin._id,
      sentAt: new Date()
    });

    inquiry.isRead = true;
    if (sendResult.ok) {
      inquiry.replyStatus = 'replied';
      inquiry.lastRepliedAt = new Date();
      if (inquiry.status === 'pending') {
        inquiry.status = 'contacted';
      }
    } else if (inquiry.replyStatus !== 'replied') {
      inquiry.replyStatus = 'failed';
    }
    await inquiry.save();

    if (!sendResult.ok) {
      return res.status(sendResult.configured ? 502 : 503).json({
        ok: false,
        configured: sendResult.configured,
        reply: replyRecord,
        inquiry,
        message: sendResult.error
      });
    }

    return res.status(201).json({
      ok: true,
      configured: true,
      reply: replyRecord,
      inquiry,
      message: `Email reply successfully delivered to ${inquiry.email}.`
    });
  } catch (err) {
    next(err);
  }
});

router.get('/emails', async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status === 'sent' || status === 'failed') {
      filter.status = status;
    }
    if (typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ toEmail: regex }, { toName: regex }, { subject: regex }];
    }

    const emails = await EmailReply.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('inquiryId', 'name email subject status')
      .lean();

    const emailStatus = getEmailConfigStatus();
    return res.json({ ok: true, emails, emailConfig: emailStatus });
  } catch (err) {
    next(err);
  }
});

export default router;
