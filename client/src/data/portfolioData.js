export const PROFILE = {
  brandInitials: 'PS',
  name: 'Prabhat Singh',
  roleTitle: 'MERN Stack & UI Engineer',
  email: 'prabhatsinghc01@example.com',
  location: 'Noida,UP',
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

export const FALLBACK_PROJECTS = [
  {
    slug: 'pulsemetrics',
    title: 'PulseMetrics Analytics',
    category: 'web-app',
    categoryLabel: 'Web App',
    thumbVariant: 'pulse',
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
    actionLabel: 'Live',
    actionUrl: '#contact'
  },
  {
    slug: 'nova',
    title: 'Nova Design System',
    category: 'ui-ux',
    categoryLabel: 'UI / Design',
    thumbVariant: 'nova',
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
    actionLabel: 'Docs',
    actionUrl: '#contact'
  },
  {
    slug: 'relayhook',
    title: 'RelayHook Message Gateway',
    category: 'api',
    categoryLabel: 'API & Tools',
    thumbVariant: 'relay',
    shortDescription:
      'Express & MongoDB contact-form relay with schema validation, spam honeypot checks, and free external email forwarding.',
    summary:
      'A full-stack contact and webhook relay powered by Express and Mongoose that validates client submissions, filters automated spam, stores inquiries in MongoDB, and forwards notifications via free Message APIs.',
    highlights: [
      'Implemented strict field validation, honeypot filtering, and clean JSON error codes.',
      'Persisted inquiries to MongoDB with optional Web3Forms/FormSubmit email forwarding.',
      'Maintained sub-50ms median API response latency.'
    ],
    techStack: ['Express', 'MongoDB', 'Node.js', 'REST API'],
    actionLabel: 'Try Live',
    actionUrl: '#contact'
  },
  {
    slug: 'atlas',
    title: 'Atlas Sprint Planner',
    category: 'web-app',
    categoryLabel: 'Web App',
    thumbVariant: 'atlas',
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
    actionLabel: 'Demo',
    actionUrl: '#contact'
  }
];
