import { NB } from './nb';
import type { Dictionary } from './types';

/**
 * Українські тексти сайту, дослівно з `COPY.ua` макета (docs/design/portfolio.dc.html).
 * Тексти плитки агентів (`teaser*`) — з docs/design/remove-ai-chat.md, сторінки курсів (`course*`, `aiRepo`) —
 * з docs/design/courses-tab.md і docs/specs/courses-tab.md.
 * Перенесено лише ключі, які використовує розмітка; додано заголовки вкладок (`titles`), пункт меню `navHome`
 * і службові підписи доступності (`navPrimaryLabel`, `langLabel`, `menuOpen`, `menuClose`).
 * Порожній `href` у посиланнях кейсу — заглушка (`#top` у макеті): таке посилання не показується.
 */
export const ua = {
  titles: {
    home: 'Богдан Гніденко — Full-Stack розробник',
    work: 'Роботи — Богдан Гніденко',
    about: 'Про мене — Богдан Гніденко',
    courses: 'Курси — Богдан Гніденко',
    contact: 'Контакти — Богдан Гніденко',
  },
  navHome: 'Головна',
  navWork: 'Роботи',
  navAbout: 'Про мене',
  navCourses: 'Курси',
  navContact: 'Контакти',
  homeLabel: 'Богдан Гніденко — головна',
  navPrimaryLabel: 'Основна навігація',
  menuOpen: 'Відкрити меню',
  menuClose: 'Закрити меню',
  langLabel: 'Мова',
  cv: 'Завантажити CV',
  themeLabel: 'Змінити тему',
  skip: 'Перейти до змісту',
  status: 'Відкритий до віддаленої роботи',
  name: 'Богдан Гніденко',
  nameWords: ['Богдан', 'Гніденко'],
  hl: ['Full-Stack розробник', 'React Native', 'Робота з AI-агентами'],
  pitch:
    '4 роки випускаю продакшн-продукти — від хмарного POS, яким користуються 1' +
    NB +
    '000+ закладів, до власних мобільних застосунків. Будую від початку до кінця з власною командою AI-агентів.',
  viewWork: 'Мої роботи',
  photoAlt: 'Місце для фото',
  istats: [
    { v: '4' + NB + 'роки', l: 'комерційного досвіду' },
    { v: '1' + NB + '000+', l: 'закладів на POS, над яким я працював' },
    { v: '~7' + NB + 'днів', l: 'MVP застосунку з AI-агентами' },
  ],
  workTiles: [
    {
      lbl: 'SkyService POS',
      title: 'POS-термінал',
      text: 'Рендер каталогу з 1' + NB + '000+ позицій на слабких POS-пристроях.',
      metric: '10–20' + NB + 'с → <1' + NB + 'с',
    },
    {
      lbl: 'Власні проєкти',
      title: 'FieldQuote',
      text: 'Офлайн-кошториси, інвойси та підпис клієнта для контракторів.',
      metric: 'В App Store і Google Play',
    },
  ],
  stackKey: ['React Native', 'Expo', 'TypeScript', 'Vue.js 3', 'Node.js', 'PostgreSQL', 'WebSockets', 'Claude Code'],
  teaserLbl: 'Моя розробка',
  teaserTitle: 'Моя команда AI-агентів',
  teaserText: 'Оркестратор, розробники, security пре-тестер і QA: у кожного одна роль, кожна зміна перевірена.',
  cHeadA: 'Відкритий до повної зайнятості, контракту та фрилансу —',
  cHeadB: 'віддалено.',
  cSub: 'Відповідаю протягом доби.',
  emailMe: 'Написати на email',
  allContacts: 'Усі контакти',
  workTitleA: 'Вибрані',
  workTitleB: 'роботи',
  workLead:
    '4 роки випускаю продакшн-продукти — від хмарного POS, яким користуються 1' +
    NB +
    '000+ закладів, до власних мобільних застосунків.',
  g1: 'SkyService POS',
  g1Meta: 'трав. 2023 – черв. 2026',
  g2: 'Мобільні застосунки',
  appsOwn: 'Власні проєкти',
  appsClient: 'Клієнтські продукти',
  appLive: 'В App Store і Google Play',
  featTitle: 'FieldQuote',
  featBody:
    'Кошторис на обʼєкті — оплата ще до відʼїзду. Офлайн-застосунок для iOS та Android для контракторів-одинаків: кошториси, інвойси, PDF і підпис клієнта просто на місці.',
  appStoreCta: 'Завантажити в App Store',
  googlePlayCta: 'Завантажити з Google Play',
  appScreenAlts: {
    left: 'FieldQuote — екран кошторису',
    center: 'FieldQuote — головний екран',
    right: 'FieldQuote — перегляд і підпис клієнта',
  },
  ndaTitle: 'Клієнтські застосунки під NDA',
  ndaBody: 'Кросплатформні застосунки на React Native / Expo, створені за вимогами клієнтів.',
  lProblem: 'Проблема',
  lSolution: 'Рішення',
  lResult: 'Результат',
  cases: [
    {
      title: 'POS-термінал',
      metric: '10–20' + NB + 'с → <1' + NB + 'с',
      p:
        'Каталог з 1' +
        NB +
        '000+ позицій рендерився 10–20' +
        NB +
        'с на слабких POS-пристроях, а замовлення й оплати мали лишатися realtime.',
      s: 'Realtime-замовлення та оплати через WebSockets; рендер каталогу перероблено під слабке залізо.',
      r: 'Рендер каталогу з 1' + NB + '000+ позицій скорочено з 10–20' + NB + 'с до менш ніж 1' + NB + 'с.',
      tags: ['Vue.js 3', 'TypeScript', 'Vuex/Pinia', 'WebSockets'],
      links: [{ label: 'Кейс', href: '' }],
    },
    {
      title: 'Kitchen Display System',
      metric: '100+ замовлень / день / заклад',
      p: 'Кухні потрібно бачити кожне замовлення одразу, синхронно з POS.',
      s: 'Realtime-екрани KDS з керуванням стоп-листом і синхронізацією з POS.',
      r: 'Обробляє 100+ замовлень на день у кожному закладі в реальному часі.',
      tags: ['Vue.js', 'Vuex', 'WebSockets'],
      links: [{ label: 'Кейс', href: '' }],
    },
    {
      title: 'Модуль маркетплейсу',
      metric: 'БД → API → UI',
      p: 'Товарами треба було керувати в одному місці та підключити сторонні POS-системи.',
      s: 'PostgreSQL + Node.js / Express REST API + UI: CRUD товарів із серверною валідацією та пайплайном завантаження зображень.',
      r: 'Єдиний REST-бекенд з інтеграціями сторонніх POS API.',
      tags: ['Node.js', 'Express', 'PostgreSQL', 'REST'],
      links: [{ label: 'Кейс', href: '' }],
    },
  ],
  aboutTitleA: 'Про',
  aboutTitleB: 'мене',
  prof: [
    { k: 'Зараз', v: 'FieldQuote — мій застосунок, уже в App Store і Google Play' },
    { k: 'Раніше', v: 'SkyService POS · 2023–2026 · заступник тімліда' },
    { k: 'Формат', v: 'Віддалено · повна зайнятість, контракт, фриланс' },
    { k: 'Мови', v: 'Англійська B1 · Українська — рідна' },
  ],
  expTitle: 'Досвід',
  jobs: [
    {
      role: 'React Native розробник',
      org: 'Фриланс і власні продукти',
      period: '2025 – дотепер',
      place: 'Віддалено',
      bullets: ['Власний продукт FieldQuote — уже в App Store і Google Play.', 'Кросплатформні клієнтські застосунки під NDA.'],
    },
    {
      role: 'Frontend / Full-Stack розробник',
      org: 'SkyService POS',
      period: 'трав. 2023 – черв. 2026',
      place: 'Віддалено',
      bullets: [
        'Заступник тімліда в команді з чотирьох.',
        'Realtime POS і KDS.',
        'Google та Apple OAuth.',
        'Замінив застарілий polling на обробку через колбеки та async/await, усунувши цілий клас race-condition багів.',
      ],
    },
  ],
  aiEyebrow: 'AI-процес',
  aiTitleA: 'Як я будую',
  aiTitleB: 'з AI',
  aiLead:
    'Команда агентів Claude Code з чіткими ролями, у кожного одна задача. Кожна зміна завершується перевіркою на реальному пристрої або в браузері.',
  stPlan: 'План',
  stBuild: 'Розробка',
  stReview: "Рев'ю",
  stTest: 'Тест',
  stShip: 'Перевірка',
  nPm: 'PM / Оркестратор',
  nBack: 'Backend-агент',
  nFront: 'Frontend-агент',
  nMobile: 'Mobile-агент',
  nSec: 'Security пре-тестер',
  nQa: 'QA-агент',
  nDone: 'Перевірено на пристрої / в браузері',
  rail: 'Правила CLAUDE.md тримають код узгодженим для всіх агентів.',
  aiCards: [
    { k: 'Безпека', t: 'Виявив відсутню перевірку OAuth state / CSRF у Google sign-in ще до релізу.' },
    {
      k: 'Автоматизація',
      t: 'Рутинний агент перевіряє мою пошту, стежить за статусом проєктів і сповіщає, коли щось падає.',
    },
    { k: 'Швидкість', t: 'MVP застосунку за ~1' + NB + 'тиждень замість 1–2' + NB + 'місяців.' },
  ],
  tools: 'Інструменти',
  aiRepo: 'Репозиторій команди агентів на GitHub',
  coursesTitleA: 'Курси та',
  coursesTitleB: 'сертифікати',
  coursesLead: 'Що я вивчаю: сертифікати, які можна перевірити, і що кожен курс змінив у моїй роботі.',
  courseIssued: 'Видано',
  courseValidUntil: 'Діє до',
  courseSkills: 'Навички',
  courseResult: 'Що я зробив завдяки курсу',
  courseCertificate: 'Переглянути сертифікат',
  courseCertificateAria: 'Переглянути сертифікат: {title} (відкриється в новій вкладці)',
  courses: {
    'claude-code-in-action': {
      description: 'Курс про роботу з Claude Code у реальних проєктах.',
      result: {
        text: 'Покращив роботу своїх агентів: hooks і окремі правила замість одного CLAUDE.md. Агенти витрачають менше токенів і працюють краще.',
        linkLabel: 'Переглянути команду агентів',
      },
    },
    'vertex-ai-gemini-api': {
      description:
        'Бейдж середнього рівня від Google Cloud: створення застосунків із генеративним ШІ за допомогою Gemini API у Vertex AI.',
      skills: ['Gemini', 'Генеративний ШІ', 'Python', 'Vertex AI'],
    },
    'openai-ai-foundations': {
      description:
        'Основи AI, великих мовних моделей і ChatGPT: чіткі інструкції, корисний контекст, перевірка відповідей і відповідальне використання.',
      skills: ['Основи AI та LLM', 'Написання промптів', 'Задання контексту', 'Оцінка відповідей', 'Відповідальне використання AI'],
    },
  },
  stackTitle: 'Стек',
  stack: [
    { name: 'Мобільна', items: ['React Native', 'Expo', 'TypeScript'] },
    { name: 'Frontend', items: ['React', 'Vue.js 3', 'Pinia', 'Vuex', 'Vue Router'] },
    { name: 'Backend', items: ['Node.js', 'Express', 'REST APIs', 'WebSockets', 'OAuth 2.0'] },
    { name: 'Дані', items: ['PostgreSQL', 'Оптимізація запитів', 'Індексація'] },
    { name: 'AI', items: ['Команда агентів Claude Code', 'Gemini', 'ChatGPT'] },
    { name: 'Інструменти', items: ['Git', 'Vite', 'Webpack', 'Postman'] },
  ],
  cvPdf: 'Завантажити CV (PDF)',
  copy: '© 2026 Богдан Гніденко',
  langs: 'Англійська B1 · Українська — рідна',
} satisfies Dictionary;
