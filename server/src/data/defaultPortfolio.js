export const DEFAULT_PROFILE = {
  key: 'main',
  brandInitials: 'PS',
  name: 'Prabhat Singh',
  professionalTitle: 'MERN Stack & UI Engineer',
  avatarUrl: '',
  bio: "I'm a full-stack developer who cares equally about database clarity under the hood and smooth UI craft in the browser. Over the past four years, I've designed and shipped MERN stack web platforms, telemetry dashboards, and Express/MongoDB APIs for startups and product teams.",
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
  resumeOriginalName: ''
};

export const DEFAULT_SITE_SETTINGS = {
  key: 'main',
  siteTitle: 'Prabhat Singh — MERN Stack Portfolio',
  siteDescription:
    'Personal portfolio of Prabhat Singh — MERN Stack Developer & UI Engineer building fast, accessible full-stack web applications.',
  seoTitle: 'Prabhat Singh — MERN Stack Developer & UI Engineer',
  seoDescription:
    'Full-stack web applications, design systems, and REST APIs built with MongoDB, Express, React, and Node.js.',

  heroBadge: 'Available for freelance & full-time roles',
  heroHeading: 'Building fast, thoughtful MERN web experiences that scale.',
  heroSubtitle: 'Focused on MongoDB data modeling, Express REST APIs, and responsive React interfaces.',
  heroRoles: ['MERN Stack Developer', 'React UI Engineer', 'Express API Architect', 'Design Systems Builder'],
  heroMetrics: [
    { value: '4+', label: 'Years Building' },
    { value: '28+', label: 'Projects Delivered' },
    { value: '99%', label: 'Lighthouse Score' }
  ],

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
  skillCategories: [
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
  ],

  services: [
    {
      title: 'Full-Stack MERN Development',
      description: 'End-to-end web applications powered by MongoDB schemas, Express REST APIs, and responsive React frontends.',
      icon: 'layers'
    },
    {
      title: 'UI Systems & Frontend Craft',
      description: 'Accessible, themeable component libraries and high-conversion SaaS dashboards with clean micro-interactions.',
      icon: 'layout'
    },
    {
      title: 'API Design & Optimization',
      description: 'Secure authentication, database indexing, third-party webhooks, and resilient backend architecture.',
      icon: 'server'
    }
  ],

  experience: [
    {
      role: 'Senior MERN Stack Engineer',
      company: 'Freelance & Product Consulting',
      period: '2024 — Present',
      description: 'Architecting full-stack SaaS dashboards, custom CMS platforms, and scalable Express/MongoDB APIs for startups.'
    },
    {
      role: 'Full-Stack React & Node Developer',
      company: 'Digital Product Studio',
      period: '2022 — 2024',
      description: 'Led frontend component architecture and backend data modeling across multi-tenant client web apps.'
    }
  ],

  education: [
    {
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'Dr. A.P.J. Abdul Kalam Technical University',
      period: '2018 — 2022',
      description: 'Focused on software engineering, database systems, web technologies, and distributed computing.'
    }
  ],

  socialLinks: {
    github: 'https://github.com',
    linkedin: 'https://linkedin.com',
    twitter: 'https://x.com',
    website: ''
  },
  resumeUrl: '',

  contactHeading: "Let's build something together",
  contactSubtitle: 'Send an enquiry directly — saved securely in the database and delivered to my inbox.',
  contactLead:
    'I typically reply within 24 hours. Open to MERN stack engineering, React UI architecture, and select freelance engagements.',
  contactEmail: 'prabhatsinghc01@example.com',
  contactPhone: '',
  contactLocation: 'Noida, UP',

  footerText: 'Built with MongoDB, Express, React & Node.js.',
  footerLinks: [
    { label: 'Top', url: '#home' },
    { label: 'About', url: '#about' },
    { label: 'Projects', url: '#projects' },
    { label: 'Contact', url: '#contact' }
  ],
  emailSignature: 'Best regards,\nPrabhat Singh\nMERN Stack & UI Engineer',
  notifyOnInquiry: true
};
