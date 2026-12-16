import mongoose from 'mongoose';

const metricSchema = new mongoose.Schema(
  {
    value: { type: String, trim: true, default: '' },
    label: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const pillarSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const skillBarSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: '' },
    level: { type: Number, min: 0, max: 100, default: 80 }
  },
  { _id: false }
);

const skillCategorySchema = new mongoose.Schema(
  {
    id: { type: String, trim: true, default: 'category' },
    title: { type: String, trim: true, default: '' },
    subtitle: { type: String, trim: true, default: '' },
    accent: { type: String, enum: ['sky', 'indigo', 'amber'], default: 'sky' },
    bars: [skillBarSchema],
    tags: [{ type: String, trim: true }]
  },
  { _id: false }
);

const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    icon: { type: String, trim: true, default: 'code' }
  },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    role: { type: String, trim: true, default: '' },
    company: { type: String, trim: true, default: '' },
    period: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const educationSchema = new mongoose.Schema(
  {
    degree: { type: String, trim: true, default: '' },
    institution: { type: String, trim: true, default: '' },
    period: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const footerLinkSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: '' },
    url: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },

    // General & SEO
    siteTitle: { type: String, trim: true, default: 'Prabhat Singh — MERN Stack Portfolio' },
    siteDescription: {
      type: String,
      trim: true,
      default: 'Personal portfolio of Prabhat Singh — MERN Stack Developer & UI Engineer building fast, accessible full-stack web applications.'
    },
    seoTitle: { type: String, trim: true, default: 'Prabhat Singh — MERN Stack Developer & UI Engineer' },
    seoDescription: {
      type: String,
      trim: true,
      default: 'Full-stack web applications, design systems, and REST APIs built with MongoDB, Express, React, and Node.js.'
    },

    // Hero
    heroBadge: { type: String, trim: true, default: 'Available for freelance & full-time roles' },
    heroHeading: { type: String, trim: true, default: 'Building fast, thoughtful MERN web experiences that scale.' },
    heroSubtitle: {
      type: String,
      trim: true,
      default: 'Focused on MongoDB data modeling, Express REST APIs, and responsive React interfaces.'
    },
    heroRoles: [{ type: String, trim: true }],
    heroMetrics: [metricSchema],

    // About
    aboutEyebrow: { type: String, trim: true, default: 'About Me' },
    aboutHeading: { type: String, trim: true, default: 'Bridging engineering rigor with visual craft' },
    aboutSubtitle: {
      type: String,
      trim: true,
      default: 'I turn complex product ideas into intuitive, high-performing full-stack experiences.'
    },
    aboutLead: {
      type: String,
      trim: true,
      default: "I'm a full-stack developer who cares equally about database clarity under the hood and smooth UI craft in the browser."
    },
    aboutParagraphs: [{ type: String, trim: true }],
    aboutExperienceLabel: { type: String, trim: true, default: '4+ Years MERN Stack' },
    aboutSpecialtyLabel: { type: String, trim: true, default: 'React Apps & REST APIs' },
    aboutPillars: [pillarSchema],

    // Skills
    skillsHeading: { type: String, trim: true, default: 'Technologies I work with' },
    skillsSubtitle: {
      type: String,
      trim: true,
      default: 'A MERN-centered toolkit focused on reliability, developer ergonomics, and modern web standards.'
    },
    skillCategories: [skillCategorySchema],

    // Services, Experience, Education
    services: [serviceSchema],
    experience: [experienceSchema],
    education: [educationSchema],

    // Contact, Social, Resume, Footer
    socialLinks: {
      github: { type: String, trim: true, default: 'https://github.com' },
      linkedin: { type: String, trim: true, default: 'https://linkedin.com' },
      twitter: { type: String, trim: true, default: 'https://x.com' },
      website: { type: String, trim: true, default: '' }
    },
    resumeUrl: { type: String, trim: true, default: '' },
    contactHeading: { type: String, trim: true, default: "Let's build something together" },
    contactSubtitle: {
      type: String,
      trim: true,
      default: 'Send an enquiry directly — saved securely and delivered to my inbox.'
    },
    contactLead: {
      type: String,
      trim: true,
      default: 'I typically reply within 24 hours. Open to MERN stack engineering, React UI architecture, and select freelance engagements.'
    },
    contactEmail: { type: String, trim: true, lowercase: true, default: 'prabhatsinghc01@example.com' },
    contactPhone: { type: String, trim: true, default: '' },
    contactLocation: { type: String, trim: true, default: 'Noida, UP' },

    footerText: {
      type: String,
      trim: true,
      default: 'Built with MongoDB, Express, React & Node.js.'
    },
    footerLinks: [footerLinkSchema],

    // Admin Email Preferences
    emailSignature: {
      type: String,
      trim: true,
      default: 'Best regards,\nPrabhat Singh\nMERN Stack & UI Engineer'
    },
    notifyOnInquiry: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema);
