export const DEFAULT_PROJECTS = [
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
    completionDate: new Date('2025-11-15'),
    featured: true,
    published: true,
    order: 1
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
    completionDate: new Date('2025-08-20'),
    featured: true,
    published: true,
    order: 2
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
    completionDate: new Date('2025-05-10'),
    featured: false,
    published: true,
    order: 3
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
    completionDate: new Date('2025-02-18'),
    featured: false,
    published: true,
    order: 4
  }
];
