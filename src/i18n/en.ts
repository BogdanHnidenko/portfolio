import { NB } from './nb';
import type { Dictionary } from './types';

/**
 * Англійські тексти сайту, дослівно з `COPY.en` макета (docs/design/portfolio.dc.html).
 * Тексти плитки агентів (`teaser*`) — з docs/design/remove-ai-chat.md, сторінки курсів (`course*`, `aiRepo`) —
 * з docs/design/courses-tab.md і docs/specs/courses-tab.md.
 * Перенесено лише ключі, які використовує розмітка; додано заголовки вкладок (`titles`), пункт меню `navHome`
 * і службові підписи доступності (`navPrimaryLabel`, `langLabel`, `menuOpen`, `menuClose`).
 * Порожній `href` у посиланнях кейсу — заглушка (`#top` у макеті): таке посилання не показується.
 */
export const en = {
  titles: {
    home: 'Bohdan Hnidenko — Full-Stack Developer',
    work: 'Work — Bohdan Hnidenko',
    about: 'About — Bohdan Hnidenko',
    courses: 'Courses — Bohdan Hnidenko',
    contact: 'Contact — Bohdan Hnidenko',
  },
  navHome: 'Home',
  navWork: 'Work',
  navAbout: 'About',
  navCourses: 'Courses',
  navContact: 'Contact',
  homeLabel: 'Bohdan Hnidenko — home',
  navPrimaryLabel: 'Primary',
  menuOpen: 'Open menu',
  menuClose: 'Close menu',
  langLabel: 'Language',
  cv: 'Download CV',
  themeLabel: 'Toggle color theme',
  skip: 'Skip to content',
  status: 'Open to remote work · Worldwide',
  name: 'Bohdan Hnidenko',
  nameWords: ['Bohdan', 'Hnidenko'],
  hl: ['Full-Stack Developer', 'React Native', 'AI Agent Workflows'],
  pitch:
    '4 years shipping production products — from a cloud POS used by 1,000+ venues to my own mobile apps. I build end to end with my own team of AI agents.',
  viewWork: 'View work',
  photoAlt: 'Photo placeholder',
  istats: [
    { v: '4' + NB + 'yrs', l: 'commercial experience' },
    { v: '1,000+', l: 'venues on the POS I worked on' },
    { v: '~1' + NB + 'week', l: 'app MVP with my AI agents' },
  ],
  workTiles: [
    {
      lbl: 'SkyService POS',
      title: 'POS terminal',
      text: 'Catalog render for 1,000+ items on low-end POS devices.',
      metric: '10–20' + NB + 's → <1' + NB + 's',
    },
    {
      lbl: 'Own projects',
      title: 'FieldQuote',
      text: 'Offline-first quotes, invoices and client signatures for contractors.',
      metric: 'On App Store & Google Play',
    },
  ],
  stackKey: ['React Native', 'Expo', 'TypeScript', 'Vue.js 3', 'Node.js', 'PostgreSQL', 'WebSockets', 'Claude Code'],
  teaserLbl: 'Built by me',
  teaserTitle: 'My own team of AI agents',
  teaserText: 'Orchestrator, builders, security pre-tester and QA: one job each, every change verified.',
  cHeadA: 'Open to full-time, contract and freelance',
  cHeadB: 'remote work.',
  cSub: 'I reply within a day.',
  emailMe: 'Email me',
  allContacts: 'All contacts',
  workTitleA: 'Selected',
  workTitleB: 'work',
  workLead: '4 years shipping production products — from a cloud POS used by 1,000+ venues to my own mobile apps.',
  g1: 'SkyService POS',
  g1Meta: 'May 2023 – Jun 2026',
  g2: 'Mobile apps',
  appsOwn: 'Own projects',
  appsClient: 'Client products',
  appLive: 'On App Store & Google Play',
  featTitle: 'FieldQuote',
  featBody:
    'Quote on site. Get paid before you leave. An offline-first iOS & Android app for solo contractors: estimates, invoices, PDFs and client signatures right on the job.',
  appStoreCta: 'Download on the App Store',
  googlePlayCta: 'Get it on Google Play',
  appScreenAlts: {
    left: 'FieldQuote — estimate screen',
    center: 'FieldQuote — home screen',
    right: 'FieldQuote — preview and client signature',
  },
  ndaTitle: 'Client apps under NDA',
  ndaBody: 'Cross-platform React Native / Expo apps delivered to client requirements.',
  lProblem: 'Problem',
  lSolution: 'Solution',
  lResult: 'Result',
  cases: [
    {
      title: 'POS terminal',
      metric: '10–20' + NB + 's → <1' + NB + 's',
      p:
        'A catalog of 1,000+ items took 10–20' +
        NB +
        's to render on low-end POS devices, while ordering and payments had to stay realtime.',
      s: 'Realtime ordering and payments over WebSockets; catalog rendering reworked for low-end hardware.',
      r: 'Catalog render for 1,000+ items cut from 10–20' + NB + 's to under 1' + NB + 's.',
      tags: ['Vue.js 3', 'TypeScript', 'Vuex/Pinia', 'WebSockets'],
      links: [{ label: 'Case study', href: '' }],
    },
    {
      title: 'Kitchen Display System',
      metric: '100+ orders / day / venue',
      p: 'Kitchens need every order on screen as it comes in, in sync with the POS.',
      s: 'Realtime KDS screens with stop-list management and POS sync.',
      r: 'Handles 100+ orders a day per venue in realtime.',
      tags: ['Vue.js', 'Vuex', 'WebSockets'],
      links: [{ label: 'Case study', href: '' }],
    },
    {
      title: 'Marketplace module',
      metric: 'DB → API → UI',
      p: 'Products had to be managed in one place and connected to third-party POS systems.',
      s: 'PostgreSQL + Node.js / Express REST API + UI: product CRUD with server-side validation and an image upload pipeline.',
      r: 'One REST backend with third-party POS API integrations.',
      tags: ['Node.js', 'Express', 'PostgreSQL', 'REST'],
      links: [{ label: 'Case study', href: '' }],
    },
  ],
  aboutTitleA: 'About',
  aboutTitleB: 'me',
  prof: [
    { k: 'Now', v: 'FieldQuote — my own app, live on App Store & Google Play' },
    { k: 'Before', v: 'SkyService POS · 2023–2026 · deputy team lead' },
    { k: 'Format', v: 'Remote · full-time, contract, freelance' },
    { k: 'Languages', v: 'English B1 · Ukrainian native' },
  ],
  expTitle: 'Experience',
  jobs: [
    {
      role: 'React Native Developer',
      org: 'Freelance & Own Products',
      period: '2025 – Present',
      place: 'Remote',
      bullets: ['Own product FieldQuote — live on the App Store and Google Play.', 'Cross-platform client apps under NDA.'],
    },
    {
      role: 'Frontend / Full-Stack Developer',
      org: 'SkyService POS',
      period: 'May 2023 – Jun 2026',
      place: 'Remote',
      bullets: [
        'Deputy team lead in a team of four.',
        'Realtime POS & KDS.',
        'Google and Apple OAuth.',
        'Replaced legacy polling with callback-driven handling and async/await, eliminating a class of race-condition bugs.',
      ],
    },
  ],
  aiEyebrow: 'AI Workflow',
  aiTitleA: 'How I build',
  aiTitleB: 'with AI',
  aiLead:
    'A team of role-based Claude Code agents, one job each. Every change ends verified on a real device or in the browser.',
  stPlan: 'Plan',
  stBuild: 'Build',
  stReview: 'Review',
  stTest: 'Test',
  stShip: 'Verify',
  nPm: 'PM / Orchestrator',
  nBack: 'Backend agent',
  nFront: 'Frontend agent',
  nMobile: 'Mobile agent',
  nSec: 'Security pre-tester',
  nQa: 'QA agent',
  nDone: 'Verified on device / in browser',
  rail: 'CLAUDE.md rules keep the code consistent across every agent.',
  aiCards: [
    { k: 'Security', t: 'Caught a missing OAuth state / CSRF check in Google sign-in before release.' },
    {
      k: 'Automation',
      t: 'Routine agent checks my email, monitors project status and alerts me when something goes down.',
    },
    { k: 'Speed', t: 'App MVP in ~1' + NB + 'week instead of 1–2' + NB + 'months.' },
  ],
  tools: 'Tools',
  aiRepo: 'Agent team repository on GitHub',
  coursesTitleA: 'Courses &',
  coursesTitleB: 'certificates',
  coursesLead: 'What I study, with certificates you can verify, and what each course changed in my work.',
  courseIssued: 'Issued',
  courseValidUntil: 'Valid until',
  courseSkills: 'Skills',
  courseResult: 'What I built with it',
  courseCertificate: 'View certificate',
  courseCertificateAria: 'View certificate: {title} (opens in a new tab)',
  courses: {
    'claude-code-in-action': {
      description: 'A course on working with Claude Code in real projects.',
      result: {
        text: 'Improved my agent team: hooks and dedicated rules instead of a single CLAUDE.md. Agents spend fewer tokens and work better.',
        linkLabel: 'See the agent team',
      },
    },
    'vertex-ai-gemini-api': {
      description:
        'Intermediate Google Cloud skill badge: building generative AI applications with the Gemini API on Vertex AI.',
      skills: ['Gemini', 'Generative AI', 'Python', 'Vertex AI'],
    },
    'openai-ai-foundations': {
      description:
        'Basics of AI, large language models and ChatGPT: clear instructions, useful context, reviewing outputs and responsible use.',
      skills: ['AI and LLM fundamentals', 'Prompt writing', 'Context setting', 'Output evaluation', 'Responsible AI use'],
    },
  },
  stackTitle: 'Stack',
  stack: [
    { name: 'Mobile', items: ['React Native', 'Expo', 'TypeScript'] },
    { name: 'Frontend', items: ['React', 'Vue.js 3', 'Pinia', 'Vuex', 'Vue Router'] },
    { name: 'Backend', items: ['Node.js', 'Express', 'REST APIs', 'WebSockets', 'OAuth 2.0'] },
    { name: 'Data', items: ['PostgreSQL', 'Query optimization', 'Indexing'] },
    { name: 'AI', items: ['Claude Code agent team', 'Gemini', 'ChatGPT'] },
    { name: 'Tooling', items: ['Git', 'Vite', 'Webpack', 'Postman'] },
  ],
  cvPdf: 'Download CV (PDF)',
  copy: '© 2026 Bohdan Hnidenko',
  langs: 'English B1 · Ukrainian native',
} satisfies Dictionary;
