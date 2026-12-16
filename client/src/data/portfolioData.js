export const PROFILE = {
  brandInitials: 'PS',
  name: 'Prabhat Singh',
  professionalTitle: 'MERN Stack & UI Engineer',
  avatarUrl: '',
  bio: "I'm a full-stack developer who cares equally about database clarity under the hood and smooth UI craft in the browser.",
  email: 'prabhatsinghc01@example.com',
  phone: '',
  location: 'Noida, UP',
  availabilityText: 'Available for freelance & full-time roles',
  skills: ['MongoDB', 'Express.js', 'React 18', 'Node.js', 'TypeScript', 'REST APIs', 'Design Systems', 'Docker'],
  socialLinks: {
    github: 'https://github.com',
    linkedin: 'https://linkedin.com',
    twitter: 'https://x.com',
    website: ''
  },
  resumeUrl: '',
  roles: ['MERN Stack Developer', 'React UI Engineer', 'Express API Architect', 'Design Systems Builder'],
  metrics: [
    { value: '4+', label: 'Years Building' },
    { value: '28+', label: 'Projects Delivered' },
    { value: '99%', label: 'Lighthouse Score' }
  ]
};

export const SKILL_CATEGORIES = [
  {
    id: 'frontend',
    title: 'React & Modern UI',
    subtitle: 'Component architecture & accessibility',
    accent: 'sky',
    bars: [
      { label: 'React 18 / Hooks / State', level: 95 },
      { label: 'HTML5, CSS Grid & Animations', level: 94 },
      { label: 'JavaScript (ES6+) / TypeScript', level: 92 }
    ],
    tags: ['React', 'Vite', 'Next.js', 'WCAG A11y']
  },
  {
    id: 'backend',
    title: 'Node, Express & MongoDB',
    subtitle: 'Full-stack APIs & data modeling',
    accent: 'indigo',
    bars: [
      { label: 'Node.js & Express REST APIs', level: 92 },
      { label: 'MongoDB & Mongoose Schemas', level: 90 },
      { label: 'Auth, Validation & Webhooks', level: 88 }
    ],
    tags: ['MongoDB', 'Express', 'Node.js', 'REST / JWT']
  },
  {
    id: 'workflow',
    title: 'Cloud, Testing & Tooling',
    subtitle: 'CI/CD, observability & design handoff',
    accent: 'amber',
    bars: [
      { label: 'Git & GitHub Actions', level: 93 },
      { label: 'UI Prototyping (Figma)', level: 87 },
      { label: 'Docker, Atlas & Edge Deploy', level: 84 }
    ],
    tags: ['MongoDB Atlas', 'Docker', 'Playwright', 'Vercel']
  }
];

export const DEFAULT_SITE_SETTINGS = {
  siteTitle: 'Prabhat Singh — MERN Stack Portfolio',
  siteDescription:
    'Personal portfolio of Prabhat Singh — MERN Stack Developer & UI Engineer building fast, accessible full-stack web applications.',
  seoTitle: 'Prabhat Singh — MERN Stack Developer & UI Engineer',
  seoDescription:
    'Full-stack web applications, design systems, and REST APIs built with MongoDB, Express, React, and Node.js.',
  heroBadge: PROFILE.availabilityText,
  heroHeading: 'Building fast, thoughtful MERN web experiences that scale.',
  heroSubtitle: 'Focused on MongoDB data modeling, Express REST APIs, and responsive React interfaces.',
  heroRoles: PROFILE.roles,
  heroMetrics: PROFILE.metrics,
  aboutEyebrow: 'About Me',
  aboutHeading: 'Bridging engineering rigor with visual craft',
  aboutSubtitle: 'I turn complex product ideas into intuitive, high-performing full-stack experiences.',
  aboutLead:
    "I'm a full-stack developer who cares equally about database clarity under the hood and smooth UI craft in the browser.",
  aboutParagraphs: [
    "Over the past four years, I've designed and shipped MERN stack web platforms, telemetry dashboards, and Express/MongoDB APIs for startups and product teams. I enjoy simplifying messy workflows into fast, maintainable applications.",
    "When I'm not coding, I experiment with micro-interactions, refine React component libraries, and write notes on API reliability and front-end accessibility."
  ],
  aboutExperienceLabel: '4+ Years MERN Stack',
  aboutSpecialtyLabel: 'React Apps & REST APIs',
  aboutPillars: [
    {
      title: 'Full-Stack Speed',
      description: 'Lean React bundles, indexed MongoDB queries, and smooth 60fps transitions.'
    },
    {
      title: 'Human-Centered UI',
      description: 'Keyboard accessible, responsive layouts with clear hierarchy and thoughtful feedback.'
    }
  ],
  skillsHeading: 'Technologies I work with',
  skillsSubtitle: 'A MERN-centered toolkit focused on reliability, developer ergonomics, and modern web standards.',
  skillCategories: SKILL_CATEGORIES,
  services: [],
  experience: [],
  education: [],
  socialLinks: PROFILE.socialLinks,
  resumeUrl: '',
  contactHeading: "Let's build something together",
  contactSubtitle: 'Send an enquiry directly — saved securely in the database and delivered to my inbox.',
  contactLead:
    'I typically reply within 24 hours. Open to MERN stack engineering, React UI architecture, and select freelance engagements.',
  contactEmail: PROFILE.email,
  contactPhone: '',
  contactLocation: PROFILE.location,
  footerText: 'Built with MongoDB, Express, React & Node.js.',
  footerLinks: [
    { label: 'Top', url: '#home' },
    { label: 'About', url: '#about' },
    { label: 'Projects', url: '#projects' },
    { label: 'Contact', url: '#contact' }
  ]
};

export const FALLBACK_PROJECTS = [
  {
    slug: 'pulsemetrics',
    title: 'PulseMetrics Analytics',
    category: 'web-app',
    categoryLabel: 'Web App',
    thumbVariant: 'pulse',
    thumbnailUrl: '',
    images: [],
    shortDescription:
      'Real-time SaaS telemetry dashboard featuring customizable KPI widgets, dark-mode charts, and sub-second filtering.',
    summary:
      'A high-throughput SaaS telemetry dashboard built with React, Node.js, and MongoDB aggregation pipelines so product teams can inspect live traffic and latency percentiles without page reloads.',
    highlights: [
      'Streamed live metrics via WebSockets with automatic reconnect and frame batching.',
      'Designed responsive CSS Grid widget layouts supporting desktop, tablet, and mobile.',
      'Achieved 99 Lighthouse Performance score with lean React rendering.'
    ],
    techStack: ['React', 'Node.js', 'MongoDB', 'WebSockets'],
    liveUrl: '',
    githubUrl: '',
    actionLabel: 'Live',
    actionUrl: '#contact',
    featured: true,
    published: true
  },
  {
    slug: 'nova',
    title: 'Nova Design System',
    category: 'ui-ux',
    categoryLabel: 'UI / Design',
    thumbVariant: 'nova',
    thumbnailUrl: '',
    images: [],
    shortDescription:
      'Zero-dependency token library and 35+ WCAG AA accessible React UI primitives built for multi-brand web products.',
    summary:
      'A multi-theme design token architecture and accessible React component library built to unify typography, spacing, and interactive patterns across web products.',
    highlights: [
      'Defined semantic CSS custom properties for effortless dark/light mode theming.',
      'Built 35+ keyboard-navigable React components tested against WCAG 2.1 AA contrast rules.',
      'Reduced front-end styling duplication by 45% across client repositories.'
    ],
    techStack: ['React', 'CSS Tokens', 'ARIA', 'Vite'],
    liveUrl: '',
    githubUrl: '',
    actionLabel: 'Docs',
    actionUrl: '#contact',
    featured: true,
    published: true
  },
  {
    slug: 'relayhook',
    title: 'RelayHook Message Gateway',
    category: 'api',
    categoryLabel: 'API & Tools',
    thumbVariant: 'relay',
    thumbnailUrl: '',
    images: [],
    shortDescription:
      'Express & MongoDB contact-form relay with schema validation, spam honeypot checks, and external email forwarding.',
    summary:
      'A full-stack contact and webhook relay powered by Express and Mongoose that validates client submissions, filters automated spam, stores inquiries in MongoDB, and forwards notifications via Message APIs.',
    highlights: [
      'Implemented strict field validation, honeypot filtering, and clean JSON error codes.',
      'Persisted inquiries to MongoDB with optional SMTP/Web3Forms email forwarding.',
      'Maintained sub-50ms median API response latency.'
    ],
    techStack: ['Express', 'MongoDB', 'Node.js', 'REST API'],
    liveUrl: '',
    githubUrl: '',
    actionLabel: 'Try Live',
    actionUrl: '#contact',
    featured: false,
    published: true
  },
  {
    slug: 'atlas',
    title: 'Atlas Sprint Planner',
    category: 'web-app',
    categoryLabel: 'Web App',
    thumbVariant: 'atlas',
    thumbnailUrl: '',
    images: [],
    shortDescription:
      'Keyboard-first MERN project board with column triage, optimistic React state updates, and instant markdown export.',
    summary:
      'A collaborative sprint planning board tailored for fast keyboard triage, MongoDB-backed persistence, and clean markdown standup exports.',
    highlights: [
      'Added keyboard shortcuts alongside responsive multi-column card organization.',
      'Synced board state with Express REST endpoints and MongoDB collections.',
      'Exported sprint summaries directly to formatted Markdown in one click.'
    ],
    techStack: ['React', 'Express', 'MongoDB', 'PWA'],
    liveUrl: '',
    githubUrl: '',
    actionLabel: 'Demo',
    actionUrl: '#contact',
    featured: false,
    published: true
  }
];
