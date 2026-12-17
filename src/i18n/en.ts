import { NB } from './nb';
import type { Dictionary } from './types';

/**
 * Англійські тексти сайту, дослівно з `COPY.en` макета (docs/design/portfolio.dc.html).
 * Тексти сторінки курсів (`course*`) — з docs/design/courses-tab.md і docs/specs/courses-tab.md.
 * Профіль, досвід, стек, Summary, результати, AI-картки й плитка агентів — з docs/specs/resume-profile-sync.md
 * і docs/design/resume-profile-sync.md (джерело фактів — резюме `public/cv.pdf`).
 * Перенесено лише ключі, які використовує розмітка; додано заголовки вкладок (`titles`), пункт меню `navHome`
 * і службові підписи доступності (`navPrimaryLabel`, `langLabel`, `menuOpen`, `menuClose`).
 * Порожній `href` у посиланнях кейсу — заглушка (`#top` у макеті): таке посилання не показується.
 */
export const en = {
  titles: {
    home: 'Bohdan Hnidenko — React / Next.js Developer · TypeScript · Vue.js · Node.js',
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
  effectsLabel: 'Motion effects',
  effectsOn: 'Effects on',
  effectsOff: 'Effects off',
  fxSkip: 'Click or press any key to skip',
  fxWords: { home: 'Build & ship', work: 'Selected work', about: 'About me', courses: 'Learning', contact: 'Let\'s talk' },
  skip: 'Skip to content',
  status: 'Open to remote work · Worldwide',
  name: 'Bohdan Hnidenko',
  nameWords: ['Bohdan', 'Hnidenko'],
  hl: ['React / Next.js Developer', 'TypeScript', 'Vue.js', 'Node.js'],
  pitch:
    '3.5+ years of commercial React, Next.js and Vue.js. I ship products end to end — from a POS used by 1,000+ venues to my own app in both stores.',
  viewWork: 'View work',
  photoAlt: 'Photo placeholder',
  istats: [
    { v: '3.5+' + NB + 'yrs', l: 'commercial experience' },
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
  teaserTitle: 'My own AI agents',
  teaserText: 'A Claude Code team that plans, builds, reviews and tests — plus a daily agent that sorts my Gmail into Telegram.',
  teaserMetric: '6 agents · Gmail → Telegram',
  cHeadA: 'Open to full-time, contract and freelance',
  cHeadB: 'remote work.',
  cSub: 'I reply within a day.',
  emailMe: 'Email me',
  allContacts: 'All contacts',
  workTitleA: 'Selected',
  workTitleB: 'work',
  workLead:
    '3.5+ years of commercial work — from a cloud POS used by 1,000+ restaurants and stores across Ukraine to my own mobile app.',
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
  summaryTitle: 'Summary',
  summary:
    'React / Next.js developer with full-stack experience and 3.5+ years of commercial work — 2 years of React, 1.5 of them on Next.js, alongside Vue.js 3. For three years I built software that 1,000+ Ukrainian restaurants and shops run every shift: the guests’ QR menu, the kitchen screen and the POS behind the counter. In parallel I shipped my own subscription app, FieldQuote, to the App Store and Google Play. TypeScript on both sides of the API; remote.',
  resultsTitle: 'Key results',
  results: [
    {
      k: 'POS catalog',
      pre: '10–20' + NB + 's' + NB + '→',
      v: '<1',
      u: 's',
      t: 'Load time for 1,000+ items on low-end terminals after I rewrote list rendering in Vue.js.',
    },
    { k: 'Kitchen display', v: '100+', t: 'Orders a day per venue, pushed to kitchen screens over WebSockets.' },
    { k: 'POS platform', v: '1,000+', t: 'Restaurants and stores across Ukraine run the software I built.' },
    { k: 'FieldQuote MVP', v: '~1', u: 'week', t: 'Built with my AI agent team instead of 1–2' + NB + 'months.' },
  ],
  expTitle: 'Experience',
  jobs: [
    {
      role: 'React / React Native Developer',
      org: 'Freelance & Own Products',
      period: 'Nov 2025 – Present',
      place: 'Remote',
      bullets: [
        'Shipped FieldQuote solo to the App Store and Google Play — a quoting and invoicing app for contractors in React Native, Expo and TypeScript, monetized with monthly and annual subscriptions.',
        'Built the MVP in about a week instead of 1–2 months with my Claude Code agent team — offline-first storage, PDFs in 5 languages, e-signatures, one-tap quote-to-invoice; a QA agent runs end-to-end tests and screenshots every mismatch.',
        'Client projects (under NDA): built web and mobile apps in React, React Native and TypeScript; set up domains, DNS, SSL and Cloudflare Pages hosting.',
      ],
    },
    {
      role: 'Frontend / Full-Stack Developer',
      org: 'SkyService POS',
      period: 'May 2023 – Jun 2026',
      place: 'Remote',
      bullets: [
        'Built the guest-facing QR menu and online store on Next.js (App Router, Server Components) and TypeScript (Jan 2025 – Jun 2026): SSR renders the full menu the moment a guest scans the QR code, ISR refreshes dish descriptions and photos, SSG and caching serve static pages; ordering runs on the Node.js REST API.',
        'Built the realtime kitchen display system (KDS) in React and Zustand, pushing new orders to kitchen screens over WebSockets the moment they’re placed — 100+ orders a day per venue, no manual refresh.',
        'Cut POS catalog load for 1,000+ items from 10–20' + NB + 's to under 1' + NB + 's on low-end terminals by rewriting list rendering and the reactive data flow in Vue.js.',
        'Built the admin panel and POS terminal in Vue.js 3 (Composition API, Pinia) with Vitest unit tests on cart and order calculations, plus the marketplace module — PostgreSQL schema, validated REST API, admin UI.',
        'Removed a recurring class of race-condition bugs by replacing timer-based polling with callback-driven async/await; added Google and Apple OAuth 2.0 sign-in end to end.',
        'Acted as deputy team lead in a team of four — covered for the lead, reviewed code, made day-to-day technical calls.',
      ],
    },
  ],
  aiEyebrow: 'AI-Assisted Engineering',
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
    {
      k: 'Agent team',
      title: 'A team of agents in Claude Code',
      text: 'PM, backend, frontend, mobile, reviewer and tester — one job each. Hooks and scoped rules instead of one CLAUDE.md cut token use.',
      proof: 'The reviewer caught a missing OAuth state check (CSRF) before release.',
      tags: ['Claude Code', 'Hooks', 'Scoped rules'],
      link: 'Repository on GitHub',
    },
    {
      k: 'Automation',
      title: 'Daily Gmail → Telegram agent',
      text: 'A Claude Code scheduled task reads my inbox through MCP and sends the sorted mail to Telegram.',
      proof: 'Sorts mail into urgent, work and finance, with prompt-injection safeguards.',
      tags: ['Claude Code', 'MCP', 'Telegram Bot API'],
      link: 'Repository on GitHub',
    },
    {
      k: 'Product',
      title: 'FieldQuote MVP in ~1' + NB + 'week',
      text: 'Built with the agent team instead of 1–2 months: offline-first storage, PDFs in 5 languages, e-signatures, one-tap quote → invoice.',
      proof: 'A QA agent runs end-to-end tests and screenshots every mismatch.',
      tags: ['React Native', 'Expo', 'TypeScript'],
      link: 'See FieldQuote',
    },
  ],
  tools: 'Tools',
  certsTitle: 'Certificates',
  allCourses: 'All courses & certificates',
  newTabAria: '{label} (opens in a new tab)',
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
    'openai-scope-ai-solutions': {
      description:
        'Identifying AI opportunities in workflows, comparing potential value with implementation requirements, and framing a problem statement and solution plan.',
      skills: ['AI opportunity assessment', 'Workflow analysis', 'Problem framing', 'Solution planning'],
    },
    'openai-ai-foundations': {
      description:
        'LLM fundamentals, prompt writing, context setting, output evaluation, responsible AI use.',
      skills: ['AI and LLM fundamentals', 'Prompt writing', 'Context setting', 'Output evaluation', 'Responsible AI use'],
    },
  },
  stackTitle: 'Stack',
  stack: [
    {
      name: 'React',
      items: ['React', 'Next.js (App Router, Server Components, SSR, ISR, SSG)', 'Zustand', 'React Native', 'Expo', 'TypeScript', 'JavaScript (ES6+)', 'hooks'],
    },
    { name: 'Vue', items: ['Vue.js 3 (Composition API)', 'Pinia', 'Vuex', 'Vue Router'] },
    { name: 'Web', items: ['HTML5', 'CSS3 / SCSS', 'Responsive UI'] },
    { name: 'Backend', items: ['Node.js', 'Express', 'REST APIs', 'WebSockets', 'OAuth 2.0 / JWT'] },
    { name: 'Testing', items: ['Vitest (unit tests)', 'End-to-end tests'] },
    { name: 'Data', items: ['PostgreSQL', 'SQL', 'Query optimization', 'Indexing'] },
    { id: 'ai', name: 'AI tools', items: ['Claude Code (agents, hooks, rules)', 'Gemini API (Vertex AI)', 'ChatGPT'] },
    {
      name: 'Deploy & Tools',
      items: ['Cloudflare (DNS, SSL, Pages)', 'App Store & Google Play release', 'Git', 'Vite', 'Webpack', 'npm', 'Postman'],
    },
  ],
  cvPdf: 'Download CV (PDF)',
  copy: '© 2026 Bohdan Hnidenko',
  langs: 'English B2 · Ukrainian native',
} satisfies Dictionary;
