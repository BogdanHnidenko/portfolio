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
    home: 'Bohdan Hnidenko — React / Next.js Developer',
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
  hl: ['React / Next.js Developer', 'Vue.js · TypeScript', 'Full-Stack'],
  pitch:
    '4 years of commercial TypeScript experience. On a cloud POS platform used by 1,000+ restaurants and stores across Ukraine I built the QR menu / online store with Next.js and the kitchen display system with React. I ship products end to end — FieldQuote is live on the App Store and Google Play.',
  viewWork: 'View work',
  photoAlt: 'Photo placeholder',
  istats: [
    { v: '4' + NB + 'yrs', l: 'commercial TypeScript experience' },
    { v: '1,000+', l: 'restaurants and stores on the POS I worked on' },
    { v: '~1' + NB + 'week', l: 'FieldQuote MVP with my AI agents' },
  ],
  workTiles: [
    {
      lbl: 'SkyService POS',
      title: 'POS terminal',
      text: 'Catalog render for 1,000+ items in the Vue.js 3 POS terminal.',
      metric: '10–20' + NB + 's → <1' + NB + 's',
    },
    {
      lbl: 'Own projects',
      title: 'FieldQuote',
      text: 'Offline-first quotes, invoices and client signatures for contractors.',
      metric: 'On App Store & Google Play',
    },
  ],
  stackKey: ['React', 'Next.js', 'TypeScript', 'Vue.js 3', 'React Native', 'Node.js', 'PostgreSQL', 'Claude Code'],
  teaserLbl: 'Built by me',
  teaserTitle: 'My own team of AI agents',
  teaserText: 'Orchestrator, builders, pre-tester and QA: one job each, every change reviewed and tested.',
  cHeadA: 'Open to full-time, contract and freelance',
  cHeadB: 'remote work.',
  cSub: 'I reply within a day.',
  emailMe: 'Email me',
  allContacts: 'All contacts',
  workTitleA: 'Selected',
  workTitleB: 'work',
  workLead:
    '4 years of commercial TypeScript — from a cloud POS used by 1,000+ restaurants and stores across Ukraine to my own mobile app.',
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
  ndaBody:
    'Client apps built with React, React Native and TypeScript: features, API integration, delivery; domains, DNS, SSL and hosting on Cloudflare (Pages).',
  lProblem: 'Problem',
  lSolution: 'Solution',
  lResult: 'Result',
  cases: [
    {
      title: 'QR menu / online store',
      metric: 'Next.js · 1.5' + NB + 'yrs',
      p: 'Restaurants and stores needed a guest-facing storefront for browsing the catalog and ordering.',
      s: 'Storefront pages, product catalog and guest ordering UI built with Next.js, React and TypeScript, integrated with the Node.js REST API.',
      r: 'Built Jan 2025 – Jun 2026 for a platform used by 1,000+ venues across Ukraine.',
      tags: ['Next.js', 'React', 'TypeScript', 'REST API'],
      links: [{ label: 'Case study', href: '' }],
    },
    {
      title: 'Kitchen Display System',
      metric: '100+ orders / day / venue',
      p: 'Kitchens need every order on screen as it comes in.',
      s: 'Realtime order screens built in React over WebSockets.',
      r: 'Handles 100+ orders a day per venue.',
      tags: ['React', 'TypeScript', 'WebSockets'],
      links: [{ label: 'Case study', href: '' }],
    },
    {
      title: 'Admin panel & POS terminal',
      metric: '10–20' + NB + 's → <1' + NB + 's',
      p:
        'A POS catalog of 1,000+ items took 10–20' +
        NB +
        's to render, and the admin side had to include a marketplace module.',
      s: 'Admin panel and POS terminal on Vue.js 3 (Composition API, Pinia, Vue Router), incl. the marketplace module end to end — PostgreSQL, REST API, admin UI. Redesigned list rendering and reactive data flow.',
      r: 'Catalog render for 1,000+ items cut from 10–20' + NB + 's to under 1' + NB + 's.',
      tags: ['Vue.js 3', 'Pinia', 'Vue Router', 'PostgreSQL'],
      links: [{ label: 'Case study', href: '' }],
    },
  ],
  aboutTitleA: 'About',
  aboutTitleB: 'me',
  prof: [
    { k: 'Now', v: 'FieldQuote — my own app, live on App Store & Google Play' },
    { k: 'Before', v: 'SkyService POS · May 2023 – Jun 2026 · deputy team lead' },
    { k: 'Format', v: 'Remote · full-time, contract, freelance' },
    { k: 'Languages', v: 'English B2 · Ukrainian native' },
  ],
  expTitle: 'Experience',
  jobs: [
    {
      role: 'React / React Native Developer',
      org: 'Freelance & Own Products',
      period: '2025 – Present',
      place: 'Remote',
      bullets: [
        'Own product FieldQuote — live on the App Store and Google Play.',
        'Client apps under NDA with React, React Native and TypeScript; Cloudflare (Pages) hosting.',
      ],
    },
    {
      role: 'Frontend / Full-Stack Developer',
      org: 'SkyService POS',
      period: 'May 2023 – Jun 2026',
      place: 'Remote',
      bullets: [
        'Developed the QR menu / online store with Next.js, React and TypeScript (Jan 2025 – Jun 2026).',
        'Built the kitchen display system (KDS) in React — realtime order screens over WebSockets, 100+ orders a day per venue.',
        'Built the admin panel and POS terminal with Vue.js 3, incl. the marketplace module end to end.',
        'Cut POS catalog render time for 1,000+ items from 10–20' + NB + 's to under 1' + NB + 's.',
        'Deputy team lead in a team of four — covered for the team lead, reviewed code, made day-to-day technical decisions.',
        'Replaced legacy polling with async/await, eliminating race-condition bugs; implemented Google and Apple OAuth 2.0 sign-in.',
      ],
    },
  ],
  aiEyebrow: 'AI Workflow',
  aiTitleA: 'How I build',
  aiTitleB: 'with AI',
  aiLead:
    'My own team of AI agents in Claude Code: a PM / orchestrator plans the work; backend, frontend and mobile agents implement it; a pre-tester reviews and a QA agent tests.',
  stPlan: 'Plan',
  stBuild: 'Build',
  stReview: 'Review',
  stTest: 'Test',
  stShip: 'Verify',
  nPm: 'PM / Orchestrator',
  nBack: 'Backend agent',
  nFront: 'Frontend agent',
  nMobile: 'Mobile agent',
  nSec: 'Pre-tester',
  nQa: 'QA agent',
  nDone: 'Verified by the QA agent',
  rail: 'Hooks and dedicated rules keep every agent reliable and token-efficient.',
  aiCards: [
    { k: 'Security', t: 'The agents caught and fixed a real bug: a missing OAuth state / CSRF check.' },
    {
      k: 'Automation',
      t: 'A routine-automation agent checks my email and monitors project status.',
    },
    { k: 'Speed', t: 'FieldQuote’s MVP took ~1' + NB + 'week.' },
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
      description: 'Hooks, rules and agent workflows for real projects — applied to my agent team.',
      result: {
        text: 'Improved my agent team: hooks and dedicated rules instead of a single CLAUDE.md. Agents spend fewer tokens and work better.',
        linkLabel: 'See the agent team',
      },
    },
    'vertex-ai-gemini-api': {
      description:
        'Intermediate Google Cloud skill badge: Gemini, Generative AI, Python, Vertex AI.',
      skills: ['Gemini', 'Generative AI', 'Python', 'Vertex AI'],
    },
    'openai-ai-foundations': {
      description:
        'LLM fundamentals, prompt writing, context setting, output evaluation, responsible AI use.',
      skills: ['AI and LLM fundamentals', 'Prompt writing', 'Context setting', 'Output evaluation', 'Responsible AI use'],
    },
  },
  stackTitle: 'Stack',
  stack: [
    { name: 'React', items: ['React', 'Next.js', 'React Native', 'Expo', 'TypeScript', 'JavaScript (ES6+)', 'State management', 'Forms'] },
    { name: 'Vue', items: ['Vue.js 3 (Composition API)', 'Pinia', 'Vuex', 'Vue Router'] },
    { name: 'Web', items: ['HTML5', 'CSS3 / SCSS', 'Responsive UI'] },
    { name: 'Backend', items: ['Node.js', 'Express', 'REST APIs', 'WebSockets', 'OAuth 2.0 / JWT'] },
    { name: 'Data', items: ['PostgreSQL', 'SQL', 'Query optimization', 'Indexing'] },
    { name: 'AI tools', items: ['Claude Code (agent team, hooks, rules)', 'Gemini API (Vertex AI)', 'ChatGPT'] },
    {
      name: 'Deploy & Tools',
      items: ['Cloudflare (DNS, SSL, Pages)', 'App Store & Google Play release', 'Git', 'Vite', 'Webpack', 'npm', 'Postman', 'Chrome DevTools'],
    },
  ],
  cvPdf: 'Download CV (PDF)',
  copy: '© 2026 Bohdan Hnidenko',
  langs: 'English B2 · Ukrainian native',
} satisfies Dictionary;
