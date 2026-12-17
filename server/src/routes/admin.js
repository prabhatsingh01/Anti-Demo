import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { query } from '../config/db.js';
import { requireAdmin } from '../middleware/auth.js';
import {
  UPLOADS_DIR,
  resolveUploadedFilename,
  uploadImageMiddleware,
  uploadResumeMiddleware
} from '../middleware/upload.js';
import { AdminUser } from '../models/AdminUser.js';
import { Project } from '../models/Project.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { Profile } from '../models/Profile.js';
import { Message } from '../models/Message.js';
import { EmailReply } from '../models/EmailReply.js';
import { Media } from '../models/Media.js';
import { DEFAULT_PROFILE, DEFAULT_SITE_SETTINGS } from '../data/defaultPortfolio.js';
import { getEmailConfigStatus, sendClientReplyEmail, verifySmtpConnection } from '../services/emailService.js';
import { invalidatePortfolioCache } from '../services/portfolioCache.js';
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

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isValidUuid(id) {
  return typeof id === 'string' && UUID_REGEX.test(id);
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
// 1. OVERVIEW / ANALYTICS (single-pass PostgreSQL conditional aggregations)
// ============================================================================
router.get('/overview', async (_req, res, next) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      projectStatsRes,
      inquiryStatsRes,
      emailStatsRes,
      projectsByCategoryRes,
      inquiriesByMonthRes,
      recentInquiriesRes,
      recentProjectsRes
    ] = await Promise.all([
      query(`
        SELECT
          COUNT(*)::int AS total_projects,
          COUNT(*) FILTER (WHERE published = TRUE)::int AS published_projects,
          COUNT(*) FILTER (WHERE featured = TRUE)::int AS featured_projects
        FROM projects
      `),
      query(`
        SELECT
          COUNT(*)::int AS total_inquiries,
          COUNT(*) FILTER (WHERE is_read = FALSE)::int AS unread_inquiries,
          COUNT(*) FILTER (WHERE reply_status = 'replied')::int AS replied_inquiries,
          COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_inquiries,
          COUNT(*) FILTER (WHERE status = 'contacted')::int AS contacted_inquiries,
          COUNT(*) FILTER (WHERE status = 'converted')::int AS converted_inquiries
        FROM messages
      `),
      query(`
        SELECT
          COUNT(*) FILTER (WHERE status = 'sent')::int AS sent_emails,
          COUNT(*) FILTER (WHERE status = 'failed')::int AS failed_emails
        FROM email_replies
      `),
      query(`
        SELECT category, COUNT(*)::int AS count
        FROM projects
        GROUP BY category
      `),
      query(
        `
        SELECT
          EXTRACT(YEAR FROM created_at)::int AS year,
          EXTRACT(MONTH FROM created_at)::int AS month,
          COUNT(*)::int AS inquiries,
          COUNT(*) FILTER (WHERE reply_status = 'replied')::int AS replied
        FROM messages
        WHERE created_at >= $1
        GROUP BY 1, 2
        ORDER BY 1 ASC, 2 ASC
      `,
        [sixMonthsAgo]
      ),
      query(`
        SELECT id, name, email, subject, company, is_read, status, reply_status, created_at
        FROM messages
        ORDER BY created_at DESC
        LIMIT 5
      `),
      query(`
        SELECT id, title, slug, category, category_label, featured, published, thumbnail_url, thumb_variant, updated_at
        FROM projects
        ORDER BY updated_at DESC
        LIMIT 5
      `)
    ]);

    const pStats = projectStatsRes.rows[0];
    const iStats = inquiryStatsRes.rows[0];
    const eStats = emailStatsRes.rows[0];
    const emailStatus = getEmailConfigStatus();

    return res.json({
      ok: true,
      stats: {
        totalProjects: pStats.total_projects,
        publishedProjects: pStats.published_projects,
        featuredProjects: pStats.featured_projects,
        totalInquiries: iStats.total_inquiries,
        unreadInquiries: iStats.unread_inquiries,
        repliedInquiries: iStats.replied_inquiries,
        pendingInquiries: iStats.pending_inquiries,
        contactedInquiries: iStats.contacted_inquiries,
        convertedInquiries: iStats.converted_inquiries,
        sentEmails: eStats.sent_emails,
        failedEmails: eStats.failed_emails
      },
      projectsByCategory: projectsByCategoryRes.rows.map((row) => ({
        category: row.category,
        count: row.count
      })),
      inquiriesByMonth: inquiriesByMonthRes.rows.map((row) => ({
        year: row.year,
        month: row.month,
        inquiries: row.inquiries,
        replied: row.replied
      })),
      recentInquiries: recentInquiriesRes.rows.map((r) => ({
        id: r.id,
        _id: r.id,
        name: r.name,
        email: r.email,
        subject: r.subject,
        company: r.company,
        isRead: Boolean(r.is_read),
        status: r.status,
        replyStatus: r.reply_status,
        createdAt: r.created_at
      })),
      recentProjects: recentProjectsRes.rows.map((r) => ({
        id: r.id,
        _id: r.id,
        title: r.title,
        slug: r.slug,
        category: r.category,
        categoryLabel: r.category_label,
        featured: Boolean(r.featured),
        published: Boolean(r.published),
        thumbnailUrl: r.thumbnail_url,
        thumbVariant: r.thumb_variant,
        updatedAt: r.updated_at
      })),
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
    const { search, category, published, featured } = req.query;

    const projects = await Project.findAdmin({
      category: typeof category === 'string' && VALID_PROJECT_CATEGORIES.includes(category) ? category : undefined,
      published: published === 'true' ? true : published === 'false' ? false : undefined,
      featured: featured === 'true' ? true : featured === 'false' ? false : undefined,
      search: typeof search === 'string' && search.trim() ? search.trim() : undefined
    });

    return res.json({ ok: true, projects });
  } catch (err) {
    next(err);
  }
});

async function buildUniqueSlug(desiredSlug, excludeId = null) {
  const base = slugify(desiredSlug) || `project-${Date.now()}`;
  let candidate = base;
  let counter = 1;

  while (true) {
    const exists = await Project.slugExists(candidate, excludeId);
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

  const thumbnailUrl = sanitizeUrl(body?.thumbnailUrl, { allowHash: false });
  if (body?.thumbnailUrl && !thumbnailUrl) {
    errors.thumbnailUrl = 'Thumbnail URL must be a valid http(s) or uploaded image path.';
  }

  const rawImages = Array.isArray(body?.images) ? body.images : [];
  const images = rawImages.map((u) => sanitizeUrl(u, { allowHash: false })).filter(Boolean).slice(0, 12);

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
    invalidatePortfolioCache();
    return res.status(201).json({ ok: true, project });
  } catch (err) {
    next(err);
  }
});

router.put('/projects/:id', async (req, res, next) => {
  try {
    if (!isValidUuid(req.params.id)) {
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

    const slug = await buildUniqueSlug(req.body?.slug || existing.slug || data.title, existing.id);
    const project = await Project.updateById(existing.id, { ...data, slug });
    invalidatePortfolioCache();

    return res.json({ ok: true, project });
  } catch (err) {
    next(err);
  }
});

router.patch('/projects/:id/toggle', async (req, res, next) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid project ID.' });
    }

    const { field } = req.body || {};
    if (field !== 'published' && field !== 'featured') {
      return res.status(400).json({ ok: false, message: 'Field must be "published" or "featured".' });
    }

    const project = await Project.toggleField(req.params.id, field);
    if (!project) {
      return res.status(404).json({ ok: false, message: 'Project not found.' });
    }

    invalidatePortfolioCache();
    return res.json({ ok: true, project });
  } catch (err) {
    next(err);
  }
});

router.delete('/projects/:id', async (req, res, next) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid project ID.' });
    }

    const deleted = await Project.deleteById(req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'Project not found.' });
    }

    invalidatePortfolioCache();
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

      const docs = await Media.createMany(
        files.map((file) => {
          const filename = resolveUploadedFilename(file, 'image');
          return {
            filename,
            originalName: sanitizeText(file.originalname, 200),
            mimeType: file.mimetype,
            size: file.size,
            url: `/uploads/${filename}`,
            category,
            fileData: file.buffer || null,
            uploadedBy: req.admin.id
          };
        })
      );

      return res.status(201).json({
        ok: true,
        files: docs.map((d) => ({
          id: d.id,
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

      const filename = resolveUploadedFilename(file, 'resume');
      const doc = await Media.create({
        filename,
        originalName: sanitizeText(file.originalname, 200),
        mimeType: file.mimetype,
        size: file.size,
        url: `/uploads/${filename}`,
        category: 'resume',
        fileData: file.buffer || null,
        uploadedBy: req.admin.id
      });

      return res.status(201).json({
        ok: true,
        file: {
          id: doc.id,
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
    const items = await Media.findRecent(100);
    return res.json({ ok: true, media: items });
  } catch (err) {
    next(err);
  }
});

router.delete('/media/:id', async (req, res, next) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid media ID.' });
    }

    const media = await Media.deleteById(req.params.id);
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
    let settings = await SiteSettings.findMain();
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
    const existingSettings = await SiteSettings.findMain();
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

      emailSignature:
        body.emailSignature === undefined
          ? existingSettings?.emailSignature ?? DEFAULT_SITE_SETTINGS.emailSignature
          : sanitizeText(body.emailSignature, 500),
      notifyOnInquiry:
        body.notifyOnInquiry === undefined
          ? existingSettings?.notifyOnInquiry ?? true
          : Boolean(body.notifyOnInquiry)
    };

    const settings = await SiteSettings.upsertMain(update);

    // Keep overlapping fields in Profile synced when changed from Website Content
    const profileSync = {};
    if (update.contactEmail) profileSync.email = update.contactEmail;
    if (body.contactPhone !== undefined) profileSync.phone = update.contactPhone;
    if (update.contactLocation) profileSync.location = update.contactLocation;
    if (body.resumeUrl !== undefined) profileSync.resumeUrl = update.resumeUrl;
    if (body.socialLinks !== undefined) profileSync.socialLinks = update.socialLinks;

    if (Object.keys(profileSync).length > 0) {
      await Profile.patchMain(profileSync);
    }

    invalidatePortfolioCache();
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
    let profile = await Profile.findMain();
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

    const avatarUrl = sanitizeUrl(body.avatarUrl, { allowHash: false });
    if (body.avatarUrl && !avatarUrl) {
      return res.status(400).json({ ok: false, message: 'Invalid profile picture URL.' });
    }

    const resumeUrl = sanitizeUrl(body.resumeUrl, { allowHash: false });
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

    const profile = await Profile.upsertMain(update);
    await AdminUser.updateName(req.admin.id, name);
    await SiteSettings.patchMain({
      contactEmail: update.email,
      contactPhone: update.phone,
      contactLocation: update.location,
      socialLinks: update.socialLinks,
      resumeUrl: update.resumeUrl
    });

    invalidatePortfolioCache();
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

    let parsedDateFrom = null;
    let parsedDateTo = null;
    if (dateFrom) {
      const d = new Date(dateFrom);
      if (!Number.isNaN(d.getTime())) parsedDateFrom = d;
    }
    if (dateTo) {
      const d = new Date(dateTo);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        parsedDateTo = d;
      }
    }

    const { inquiries, total, unreadCount } = await Message.findPaged({
      status: typeof status === 'string' && ['pending', 'contacted', 'converted', 'archived'].includes(status) ? status : undefined,
      isRead: isRead === 'true' ? true : isRead === 'false' ? false : undefined,
      replyStatus: typeof replyStatus === 'string' && ['not_replied', 'replied', 'failed'].includes(replyStatus) ? replyStatus : undefined,
      dateFrom: parsedDateFrom,
      dateTo: parsedDateTo,
      search: typeof search === 'string' && search.trim() ? search.trim() : undefined,
      page,
      limit
    });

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
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid inquiry ID.' });
    }

    const inquiry = await Message.findById(req.params.id);
    if (!inquiry) {
      return res.status(404).json({ ok: false, message: 'Inquiry not found.' });
    }

    const replies = await EmailReply.findByInquiryId(inquiry.id);
    return res.json({ ok: true, inquiry, replies });
  } catch (err) {
    next(err);
  }
});

router.patch('/inquiries/:id', async (req, res, next) => {
  try {
    if (!isValidUuid(req.params.id)) {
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

    const inquiry = await Message.updateFields(req.params.id, updates);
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
    if (!isValidUuid(req.params.id)) {
      return res.status(400).json({ ok: false, message: 'Invalid inquiry ID.' });
    }

    const deleted = await Message.deleteById(req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'Inquiry not found.' });
    }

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
    if (!isValidUuid(req.params.id)) {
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
      const existing = await EmailReply.findByIdempotencyKey(idempotencyKey);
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

    const settings = await SiteSettings.findMain();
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
      inquiryId: inquiry.id,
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
      sentBy: req.admin.id,
      sentAt: new Date()
    });

    const inquiryUpdates = { isRead: true };
    if (sendResult.ok) {
      inquiryUpdates.replyStatus = 'replied';
      inquiryUpdates.lastRepliedAt = new Date();
      if (inquiry.status === 'pending') {
        inquiryUpdates.status = 'contacted';
      }
    } else if (inquiry.replyStatus !== 'replied') {
      inquiryUpdates.replyStatus = 'failed';
    }
    const updatedInquiry = await Message.updateFields(inquiry.id, inquiryUpdates);

    if (!sendResult.ok) {
      return res.status(sendResult.configured ? 502 : 503).json({
        ok: false,
        configured: sendResult.configured,
        reply: replyRecord,
        inquiry: updatedInquiry,
        message: sendResult.error
      });
    }

    return res.status(201).json({
      ok: true,
      configured: true,
      reply: replyRecord,
      inquiry: updatedInquiry,
      message: `Email reply successfully delivered to ${inquiry.email}.`
    });
  } catch (err) {
    next(err);
  }
});

router.get('/emails', async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const emails = await EmailReply.findRecent({
      status: status === 'sent' || status === 'failed' ? status : undefined,
      search: typeof search === 'string' && search.trim() ? search.trim() : undefined,
      limit: 100
    });

    const emailStatus = getEmailConfigStatus();
    return res.json({ ok: true, emails, emailConfig: emailStatus });
  } catch (err) {
    next(err);
  }
});

export default router;
