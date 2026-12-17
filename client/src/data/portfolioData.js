export const PROFILE = {
  brandInitials: 'PS',
  name: 'Prabhat Singh',
  professionalTitle: 'PERN Stack & UI Engineer',
  avatarUrl: '',
  bio: "I'm a full-stack developer who cares equally about database clarity under the hood and smooth UI craft in the browser.",
  email: 'prabhatsinghc01@example.com',
  phone: '',
  location: 'Noida, UP',
  availabilityText: 'Available for freelance & full-time roles',
  skills: ['PostgreSQL', 'Express.js', 'React 18', 'Node.js', 'TypeScript', 'REST APIs', 'Design Systems', 'Docker'],
  socialLinks: {
    github: 'https://github.com',
    linkedin: 'https://linkedin.com',
    twitter: 'https://x.com',
    website: ''
  },
  resumeUrl: '',
  roles: ['PERN Stack Developer', 'React UI Engineer', 'Express API Architect', 'Design Systems Builder'],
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
    title: 'Node, Express & PostgreSQL',
    subtitle: 'Full-stack APIs & relational modeling',
    accent: 'indigo',
    bars: [
      { label: 'Node.js & Express REST APIs', level: 92 },
      { label: 'PostgreSQL & SQL Optimization', level: 90 },
      { label: 'Auth, Validation & Webhooks', level: 88 }
    ],
    tags: ['PostgreSQL', 'Express', 'Node.js', 'REST / JWT']
  },
  {
    id: 'workflow',
    title: 'Cloud, Testing & Tooling',
    subtitle: 'CI/CD, observability & design handoff',
    accent: 'amber',
    bars: [
      { label: 'Git & GitHub Actions', level: 93 },
      { label: 'UI Prototyping (Figma)', level: 87 },
      { label: 'Docker, Neon & Edge Deploy', level: 84 }
    ],
    tags: ['PostgreSQL', 'Docker', 'Playwright', 'Vercel']
  }
];

export const DEFAULT_SITE_SETTINGS = {
  siteTitle: 'Prabhat Singh — PERN Stack Portfolio',
  siteDescription:
    'Personal portfolio of Prabhat Singh — PERN Stack Developer & UI Engineer building fast, accessible full-stack web applications.',
  seoTitle: 'Prabhat Singh — PERN Stack Developer & UI Engineer',
  seoDescription:
    'Full-stack web applications, design systems, and REST APIs built with PostgreSQL, Express, React, and Node.js.',
  heroBadge: PROFILE.availabilityText,
  heroHeading: 'Building fast, thoughtful PERN web experiences that scale.',
  heroSubtitle: 'Focused on PostgreSQL data modeling, Express REST APIs, and responsive React interfaces.',
  heroRoles: PROFILE.roles,
  heroMetrics: PROFILE.metrics,
  aboutEyebrow: 'About Me',
  aboutHeading: 'Bridging engineering rigor with visual craft',
  aboutSubtitle: 'I turn complex product ideas into intuitive, high-performing full-stack experiences.',
  aboutLead:
    "I'm a full-stack developer who cares equally about database clarity under the hood and smooth UI craft in the browser.",
  aboutParagraphs: [
    "Over the past four years, I've designed and shipped PERN stack web platforms, telemetry dashboards, and Express/PostgreSQL APIs for startups and product teams. I enjoy simplifying messy workflows into fast, maintainable applications.",
    "When I'm not coding, I experiment with micro-interactions, refine React component libraries, and write notes on API reliability and front-end accessibility."
  ],
  aboutExperienceLabel: '4+ Years PERN Stack',
  aboutSpecialtyLabel: 'React Apps & REST APIs',
  aboutPillars: [
    {
      title: 'Full-Stack Speed',
      description: 'Lean React bundles, indexed PostgreSQL queries, and smooth 60fps transitions.'
    },
    {
      title: 'Human-Centered UI',
      description: 'Keyboard accessible, responsive layouts with clear hierarchy and thoughtful feedback.'
    }
  ],
  skillsHeading: 'Technologies I work with',
  skillsSubtitle: 'A PERN-centered toolkit focused on reliability, developer ergonomics, and modern web standards.',
  skillCategories: SKILL_CATEGORIES,
  services: [],
  experience: [],
  education: [],
  socialLinks: PROFILE.socialLinks,
  resumeUrl: '',
  contactHeading: "Let's build something together",
  contactSubtitle: 'Send an enquiry directly — saved securely in the database and delivered to my inbox.',
  contactLead:
    'I typically reply within 24 hours. Open to PERN stack engineering, React UI architecture, and select freelance engagements.',
  contactEmail: PROFILE.email,
  contactPhone: '',
  contactLocation: PROFILE.location,
  footerText: 'Built with PostgreSQL, Express, React & Node.js.',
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
      'A high-throughput SaaS telemetry dashboard built with React, Node.js, and PostgreSQL window/aggregation queries so product teams can inspect live traffic and latency percentiles without page reloads.',
    highlights: [
      'Streamed live metrics via WebSockets with automatic reconnect and frame batching.',
      'Designed responsive CSS Grid widget layouts supporting desktop, tablet, and mobile.',
      'Achieved 99 Lighthouse Performance score with lean React rendering.'
    ],
    techStack: ['React', 'Node.js', 'PostgreSQL', 'WebSockets'],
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
      'Express & PostgreSQL contact-form relay with schema validation, spam honeypot checks, and external email forwarding.',
    summary:
      'A full-stack contact and webhook relay powered by Express and PostgreSQL that validates client submissions, filters automated spam, stores inquiries reliably, and forwards notifications via Message APIs.',
    highlights: [
      'Implemented strict field validation, honeypot filtering, and clean JSON error codes.',
      'Persisted inquiries to PostgreSQL with optional SMTP/Web3Forms email forwarding.',
      'Maintained sub-25ms median API response latency.'
    ],
    techStack: ['Express', 'PostgreSQL', 'Node.js', 'REST API'],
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
      'Keyboard-first PERN project board with column triage, optimistic React state updates, and instant markdown export.',
    summary:
      'A collaborative sprint planning board tailored for fast keyboard triage, PostgreSQL-backed persistence, and clean markdown standup exports.',
    highlights: [
      'Added keyboard shortcuts alongside responsive multi-column card organization.',
      'Synced board state with Express REST endpoints and indexed PostgreSQL tables.',
      'Exported sprint summaries directly to formatted Markdown in one click.'
    ],
    techStack: ['React', 'Express', 'PostgreSQL', 'PWA'],
    liveUrl: '',
    githubUrl: '',
    actionLabel: 'Demo',
    actionUrl: '#contact',
    featured: false,
    published: true
  }
];
