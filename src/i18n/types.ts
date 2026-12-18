import type { CourseId } from '../data/courses';

/** Підтримувані мови інтерфейсу (код `ua` — внутрішній; у `<html lang>` він стає `uk`). */
export type Lang = 'en' | 'ua';

/** Сторінки сайту; кожна має власну адресу (див. src/data/routes.ts). */
export type PageId = 'home' | 'work' | 'about' | 'courses' | 'contact';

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

/** Рядок галереї робіт вау-головної: мітка, назва, опис і результат (частина результату в курсиві — `resultEm`). */
export interface WowRow {
  lbl: string;
  title: string;
  text: string;
  result: string;
  resultEm: string;
}

/** Тексти вау-головної (шість сцен макета wow-motion). */
export interface WowText {
  /** Підписи розділів 02–06 над заголовками сцен */
  chapters: [string, string, string, string, string];
  /** Заголовок сцени «Досвід»: звичайна частина і курсивне закінчення */
  manifestoA: string;
  manifestoEm: string;
  /** Підзаголовок сцени «Досвід» */
  lead: string;
  /** Три показники: значення для одометра і підпис */
  metrics: [StatItem, StatItem, StatItem];
  /** Підказка над галереєю робіт */
  worksHint: string;
  /** Три рядки галереї */
  rows: [WowRow, WowRow, WowRow];
  /** Підпис під телефонами FieldQuote */
  phoneCaption: string;
  /** Підказка біля сфери стеку */
  stackHint: string;
  /** Заголовок фіналу: три рядки і курсивне закінчення останнього */
  finalLines: [string, string, string];
  finalEm: string;
  /** Підтвердження на кнопці CV після кліку */
  cvDone: string;
}

/** Агент збірки: імʼя на плашці й у легенді. */
export type AsmAgentNames = [string, string, string, string, string];

/** Позиція напою в меню планшета на обкладинці SkyService POS. */
export interface AsmDrink {
  n: string;
  p: string;
}

/** Рядок кошторису в телефоні FieldQuote. */
export interface AsmEntry {
  n: string;
  meta: string;
  price: string;
}

/** Тексти головної «збирають п'ять агентів» (docs/design/agents-assemble.md). */
export interface AsmText {
  role: string;
  first: string;
  last: string;
  /** Опис героя: текст до ключового слова, ключове слово (оранжеве), текст після нього */
  leadA: string;
  leadKw: string;
  leadB: string;
  cv: string;
  cvFmt: string;
  work: string;
  langs: [string, string];
  /** Три показники: значення й підпис */
  metrics: [StatItem, StatItem, StatItem];
  worksA: string;
  worksEm: string;
  allWork: string;
  posP: string;
  fqP: string;
  ownLbl: string;
  agentsA: string;
  agentsEm: string;
  agentsP: string;
  how: string;
  stackH: string;
  /** Рядки стеку: назва групи */
  stackRows: [string, string, string, string];
  /** Рядки стеку: технології (4-й рядок мовозалежний) */
  stackVals: [string, string, string, string];
  contactH: string;
  allContacts: string;
  closeA: string;
  closeKw: string;
  email: string;
  cvClose: string;
  copy: string;
  replay: string;
  up: string;
  /** Вміст планшета POS */
  posMenu: string;
  posCats: [string, string, string, string];
  posDrinks: [AsmDrink, AsmDrink, AsmDrink, AsmDrink, AsmDrink, AsmDrink];
  posTable: string;
  posOrder: string;
  /** Рядки чека й підсумок: назва і сума */
  posLines: [AsmDrink, AsmDrink];
  posTotal: AsmDrink;
  posPay: string;
  /** Вміст телефона FieldQuote */
  fqSheet: string;
  fqMonth: string;
  fqEntries: [AsmEntry, AsmEntry, AsmEntry];
  /** Службова панель збірки */
  barRegion: string;
  barLive: string;
  barLiveShort: string;
  barPaused: string;
  barSkip: string;
  barDone: string;
  pause: string;
  resume: string;
  /** Імена п'яти агентів: Форма, Текст, Фото, Проєкти, Контакти */
  agents: AsmAgentNames;
  /** Підписи рамок за тактами (22 такти таймлайна) */
  labels: string[];
  /** Підпис SVG-портрета */
  photoAlt: string;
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

/** Тема меню гіда; порядок оголошення збігається з порядком плиток. */
export type GuideTopicId = 'experience' | 'ai' | 'projects' | 'skills' | 'courses' | 'contacts';

/** Репліки одного блоку розмови: кожна репліка — масив бульбашок. */
export type GuideSpeech = string[][];

/** Тексти гіда: інтерфейс панелі, назви тем і репліки. */
export interface GuideText {
  trigger: string;
  title: string;
  who: string;
  skip: string;
  mute: string;
  unmute: string;
  close: string;
  go: string;
  back: string;
  loading: string;
  /** Прощання персонажа після закриття */
  bye: string;
  topics: Record<GuideTopicId, string>;
  /** Розбиття на бульбашки в мовах різне, кількість реплік — однакова */
  lines: Record<GuideTopicId | 'greeting' | 'back', GuideSpeech>;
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
  navCourses: string;
  navContact: string;
  homeLabel: string;
  navPrimaryLabel: string;
  menuOpen: string;
  menuClose: string;
  langLabel: string;
  settingsLabel: string;
  cv: string;
  themeLabel: string;
  effectsLabel: string;
  effectsOn: string;
  effectsOff: string;
  fxSkip: string;
  /** Підказка прокрутки на першому екрані кіно-режиму */
  fxScroll: string;
  /** Напис у власному курсорі над карткою роботи */
  fxCursorOpen: string;
  /** Три слова сцени з телефоном, по одному на скриншот */
  fxPhoneWords: [string, string, string];
  /** Контурні слова фону за сторінками */
  fxWords: { home: string; work: string; about: string; courses: string; contact: string };
  /** Тексти сцен вау-головної */
  wow: WowText;
  /** Тексти головної зі збіркою агентами */
  asm: AsmText;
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
  stackTitle: string;
  stack: StackGroup[];
  cvPdf: string;
  copy: string;
  langs: string;
  guide: GuideText;
}
