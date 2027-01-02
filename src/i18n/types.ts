import type { CourseId } from '../data/courses';

/** Підтримувані мови інтерфейсу (код `ua` — внутрішній; у `<html lang>` він стає `uk`). */
export type Lang = 'en' | 'ua';

/** Сторінки сайту; кожна має власну адресу (див. src/data/routes.ts). */
export type PageId = 'home' | 'work' | 'about' | 'ai' | 'contact';

/** Показник у плитці-інтро на Home: значення і підпис. */
export interface StatItem {
  v: string;
  l: string;
}

/** Плитка роботи на Home: мітка, заголовок, опис і метрика. */
export interface WorkTileItem {
  lbl: string;
  title: string;
  text: string;
  metric: string;
}

/** Посилання в картці кейсу; порожній `href` означає «ще немає URL» — таке посилання не рендериться. */
export interface CaseLink {
  label: string;
  href: string;
}

/** Кейс на сторінці Work: проблема / рішення / результат, теги й посилання. */
export interface CaseItem {
  title: string;
  metric: string;
  p: string;
  s: string;
  r: string;
  tags: string[];
  links: CaseLink[];
}

/** Рядок анкети на About: ключ і значення. */
export interface ProfileRow {
  k: string;
  v: string;
}

/** Посада в таймлайні досвіду. */
export interface JobItem {
  role: string;
  org: string;
  period: string;
  place: string;
  bullets: string[];
}

/** Картка AI-проєкту: лейбл, назва, опис, доказ, технології та підпис посилання (адреса — у компоненті). */
export interface AiCardItem {
  k: string;
  title: string;
  text: string;
  /** Конкретний факт, що підтверджує роботу проєкту; показується окремою плашкою */
  proof: string;
  /** Власні назви технологій, однакові для всіх мов */
  tags: string[];
  link: string;
}

/** Картка ключового результату: лейбл, значення «було» (необовʼязкове), число, одиниця та пояснення. */
export interface ResultItem {
  k: string;
  /** Значення «було» над числом («10–20 s →») */
  pre?: string;
  v: string;
  /** Одиниця виміру дрібнішим шрифтом поруч із числом */
  u?: string;
  t: string;
}

/** Рядок стеку: назва категорії і технології. */
export interface StackGroup {
  name: string;
  items: string[];
  /** Позначає групу AI-інструментів: її пункти показує ще й блок інструментів у секції AI */
  id?: 'ai';
}

/** Перекладні тексти одного курсу; необовʼязкові частини, яких немає, не показуються. */
export interface CourseText {
  description: string;
  skills?: string[];
  /** Що зроблено й покращено завдяки курсу; `linkLabel` потрібен, лише коли в даних курсу є посилання */
  result?: { text: string; linkLabel?: string };
}

/** Підписи (alt) скриншотів FieldQuote у трьох телефонах сцени на Work. */
export interface AppScreenAlts {
  left: string;
  center: string;
  right: string;
}

/** Крок історії Gmail-агента: коли це було, назва етапу й пояснення. */
export interface AgentStoryStep {
  k: string;
  title: string;
  text: string;
}

/** Тексти сторінки AI: шапка, команда розробки, Gmail-агент і заголовок секції курсів. */
export interface AiPageText {
  titleA: string;
  titleB: string;
  lead: string;
  jumpAgents: string;
  jumpCourses: string;
  agentsEyebrow: string;
  agentsTitleA: string;
  agentsTitleB: string;
  coursesEyebrow: string;
  /** Підпис кнопки репозиторію, спільний для обох агентів */
  repo: string;
  team: { k: string; title: string; text: string };
  /** Панель «Зроблено з цими агентами»: число й одиниця показуються великим шрифтом */
  built: { k: string; value: string; unit: string; title: string; text: string; more: string };
  gmail: { k: string; title: string; text: string };
  story: [AgentStoryStep, AgentStoryStep, AgentStoryStep];
  compare: {
    tokensTitle: string;
    costTitle: string;
    before: string;
    after: string;
    cached: string;
    inputOnly: string;
    /** Примітка під графіками; `{cost}` — вартість після переїзду */
    note: string;
  };
  safety: { title: string; text: string; items: [string, string, string, string] };
}

/** Іменники блоків у статусах агентів під час збірки сторінки. */
export type BuildBlockId = 'title' | 'role' | 'intro' | 'cta' | 'stats' | 'photo' | 'card' | 'section' | 'profile' | 'email' | 'contact';

/** Тексти збірки сторінки агентами. */
export interface BuildText {
  /** Назва процесу в капсулі */
  dock: string;
  /** Коротка назва для телефона */
  dockShort: string;
  /** Кнопка пропуску */
  skip: string;
  /** Статус агента, який завершив */
  done: string;
  /** Дія кожної ролі */
  verbs: Record<'design' | 'frontend' | 'qa', string>;
  /** Над чим працює агент */
  blocks: Record<BuildBlockId, string>;
}

/**
 * Повний набір текстів сайту однією мовою.
 * Обидві мови мають реалізувати цей інтерфейс, тож набір ключів у en і ua завжди однаковий.
 */
export interface Dictionary {
  titles: Record<PageId, string>;
  navHome: string;
  navWork: string;
  navAbout: string;
  navAi: string;
  navContact: string;
  homeLabel: string;
  navPrimaryLabel: string;
  /** Підпис кнопки мови: видимий код поточної мови і дія, яку зробить клік */
  langToggle: string;
  cv: string;
  themeLabel: string;
  skip: string;
  status: string;
  name: string;
  nameWords: string[];
  hl: string[];
  pitch: string;
  viewWork: string;
  photoAlt: string;
  istats: [StatItem, StatItem, StatItem];
  workTiles: [WorkTileItem, WorkTileItem];
  stackKey: string[];
  teaserLbl: string;
  teaserTitle: string;
  teaserText: string;
  teaserMetric: string;
  cHeadA: string;
  cHeadB: string;
  cSub: string;
  emailMe: string;
  allContacts: string;
  workTitleA: string;
  workTitleB: string;
  workLead: string;
  g1: string;
  g1Meta: string;
  g2: string;
  appsOwn: string;
  appsClient: string;
  appLive: string;
  featTitle: string;
  featBody: string;
  appStoreCta: string;
  googlePlayCta: string;
  appScreenAlts: AppScreenAlts;
  /** Назва групи точок-перемикачів екранів (aria-label) */
  appScreensNav: string;
  ndaTitle: string;
  ndaBody: string;
  lProblem: string;
  lSolution: string;
  lResult: string;
  cases: [CaseItem, CaseItem, CaseItem];
  aboutTitleA: string;
  aboutTitleB: string;
  prof: ProfileRow[];
  summaryTitle: string;
  summary: string;
  resultsTitle: string;
  results: [ResultItem, ResultItem, ResultItem, ResultItem];
  expTitle: string;
  jobs: JobItem[];
  aiEyebrow: string;
  aiTitleA: string;
  aiTitleB: string;
  aiLead: string;
  stPlan: string;
  stBuild: string;
  stReview: string;
  stTest: string;
  stShip: string;
  nPm: string;
  nDesign: string;
  nBack: string;
  nFront: string;
  nMobile: string;
  nSec: string;
  nQa: string;
  nDone: string;
  rail: string;
  aiCards: [AiCardItem, AiCardItem, AiCardItem];
  tools: string;
  certsTitle: string;
  allCourses: string;
  /** `{label}` замінюється на підпис зовнішнього посилання, щоб скрінрідер попереджав про нову вкладку */
  newTabAria: string;
  coursesTitleA: string;
  coursesTitleB: string;
  coursesLead: string;
  courseIssued: string;
  courseValidUntil: string;
  courseSkills: string;
  courseResult: string;
  courseCertificate: string;
  /** `{title}` замінюється на назву курсу, щоб кнопки сертифікатів відрізнялися для скрінрідера */
  courseCertificateAria: string;
  courses: Record<CourseId, CourseText>;
  aiPage: AiPageText;
  /** Примітка під FieldQuote на Work і посилання з неї на агентів */
  workAgentsNote: string;
  workAgentsLink: string;
  stackTitle: string;
  stack: StackGroup[];
  cvPdf: string;
  copy: string;
  langs: string;
  /** Збірка сторінки агентами */
  build: BuildText;
}
