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
    home: 'Богдан Гніденко — React / Next.js розробник',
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
  hl: ['React / Next.js розробник', 'Vue.js · TypeScript', 'Full-Stack'],
  pitch:
    '4 роки комерційного досвіду з TypeScript. На хмарній POS-платформі, якою користуються 1' +
    NB +
    '000+ ресторанів і магазинів в Україні, я створив QR-меню / онлайн-магазин на Next.js і систему кухонних екранів (KDS) на React. Випускаю продукти від початку до кінця — FieldQuote уже в App Store і Google Play.',
  viewWork: 'Мої роботи',
  photoAlt: 'Місце для фото',
  istats: [
    { v: '4' + NB + 'роки', l: 'комерційного досвіду з TypeScript' },
    { v: '1' + NB + '000+', l: 'ресторанів і магазинів на POS, над яким я працював' },
    { v: '~7' + NB + 'днів', l: 'MVP FieldQuote з AI-агентами' },
  ],
  workTiles: [
    {
      lbl: 'SkyService POS',
      title: 'POS-термінал',
      text: 'Рендер каталогу з 1' + NB + '000+ позицій у POS-терміналі на Vue.js 3.',
      metric: '10–20' + NB + 'с → <1' + NB + 'с',
    },
    {
      lbl: 'Власні проєкти',
      title: 'FieldQuote',
      text: 'Офлайн-кошториси, інвойси та підпис клієнта для контракторів.',
      metric: 'В App Store і Google Play',
    },
  ],
  stackKey: ['React', 'Next.js', 'TypeScript', 'Vue.js 3', 'React Native', 'Node.js', 'PostgreSQL', 'Claude Code'],
  teaserLbl: 'Моя розробка',
  teaserTitle: 'Моя команда AI-агентів',
  teaserText: 'Оркестратор, розробники, пре-тестер і QA: у кожного одна роль, кожна зміна перевірена й протестована.',
  cHeadA: 'Відкритий до повної зайнятості, контракту та фрилансу —',
  cHeadB: 'віддалено.',
  cSub: 'Відповідаю протягом доби.',
  emailMe: 'Написати на email',
  allContacts: 'Усі контакти',
  workTitleA: 'Вибрані',
  workTitleB: 'роботи',
  workLead:
    '4 роки комерційного досвіду з TypeScript — від хмарного POS, яким користуються 1' +
    NB +
    '000+ ресторанів і магазинів в Україні, до власного мобільного застосунку.',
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
  ndaBody:
    'Клієнтські застосунки на React, React Native і TypeScript: функціонал, інтеграція з API, доставка; домени, DNS, SSL і хостинг на Cloudflare (Pages).',
  lProblem: 'Проблема',
  lSolution: 'Рішення',
  lResult: 'Результат',
  cases: [
    {
      title: 'QR-меню / онлайн-магазин',
      metric: 'Next.js · 1,5' + NB + 'року',
      p: 'Ресторанам і магазинам потрібна була вітрина для гостей: перегляд каталогу та замовлення.',
      s: 'Сторінки вітрини, каталог товарів і UI замовлення для гостя на Next.js, React і TypeScript, інтегровані з Node.js REST API.',
      r: 'Створено січ. 2025 – черв. 2026 для платформи, якою користуються 1' + NB + '000+ закладів в Україні.',
      tags: ['Next.js', 'React', 'TypeScript', 'REST API'],
      links: [{ label: 'Кейс', href: '' }],
    },
    {
      title: 'Kitchen Display System',
      metric: '100+ замовлень / день / заклад',
      p: 'Кухні потрібно бачити кожне замовлення на екрані одразу, як воно надходить.',
      s: 'Realtime-екрани замовлень на React через WebSockets.',
      r: 'Обробляє 100+ замовлень на день у кожному закладі.',
      tags: ['React', 'TypeScript', 'WebSockets'],
      links: [{ label: 'Кейс', href: '' }],
    },
    {
      title: 'Admin-панель і POS-термінал',
      metric: '10–20' + NB + 'с → <1' + NB + 'с',
      p:
        'Каталог POS з 1' +
        NB +
        '000+ позицій рендерився 10–20' +
        NB +
        'с, а в admin-частині потрібен був модуль marketplace.',
      s: 'Admin-панель і POS-термінал на Vue.js 3 (Composition API, Pinia, Vue Router), зокрема модуль marketplace від початку до кінця — PostgreSQL, REST API, admin UI. Перероблено рендер списків і реактивний потік даних.',
      r: 'Рендер каталогу з 1' + NB + '000+ позицій скорочено з 10–20' + NB + 'с до менш ніж 1' + NB + 'с.',
      tags: ['Vue.js 3', 'Pinia', 'Vue Router', 'PostgreSQL'],
      links: [{ label: 'Кейс', href: '' }],
    },
  ],
  aboutTitleA: 'Про',
  aboutTitleB: 'мене',
  prof: [
    { k: 'Зараз', v: 'FieldQuote — мій застосунок, уже в App Store і Google Play' },
    { k: 'Раніше', v: 'SkyService POS · трав. 2023 – черв. 2026 · заступник тімліда' },
    { k: 'Формат', v: 'Віддалено · повна зайнятість, контракт, фриланс' },
    { k: 'Мови', v: 'Англійська B2 · Українська — рідна' },
  ],
  expTitle: 'Досвід',
  jobs: [
    {
      role: 'React / React Native розробник',
      org: 'Фриланс і власні продукти',
      period: '2025 – дотепер',
      place: 'Віддалено',
      bullets: [
        'Власний продукт FieldQuote — уже в App Store і Google Play.',
        'Клієнтські застосунки під NDA на React, React Native і TypeScript; хостинг на Cloudflare (Pages).',
      ],
    },
    {
      role: 'Frontend / Full-Stack розробник',
      org: 'SkyService POS',
      period: 'трав. 2023 – черв. 2026',
      place: 'Віддалено',
      bullets: [
        'Розробив QR-меню / онлайн-магазин на Next.js, React і TypeScript (січ. 2025 – черв. 2026).',
        'Створив систему кухонних екранів (KDS) на React — realtime-екрани замовлень через WebSockets, 100+ замовлень на день у кожному закладі.',
        'Створив admin-панель і POS-термінал на Vue.js 3, зокрема модуль marketplace від початку до кінця.',
        'Скоротив час рендеру каталогу POS з 1' + NB + '000+ позицій з 10–20' + NB + 'с до менш ніж 1' + NB + 'с.',
        'Заступник тімліда в команді з чотирьох — замінював тімліда, робив code review, ухвалював щоденні технічні рішення.',
        'Замінив застарілий polling на async/await, усунувши race-condition баги; реалізував вхід через Google та Apple OAuth 2.0.',
      ],
    },
  ],
  aiEyebrow: 'AI-процес',
  aiTitleA: 'Як я будую',
  aiTitleB: 'з AI',
  aiLead:
    'Власна команда AI-агентів у Claude Code: PM / оркестратор планує роботу; backend-, frontend- і mobile-агенти її виконують; пре-тестер робить рев’ю, а QA-агент тестує.',
  stPlan: 'План',
  stBuild: 'Розробка',
  stReview: "Рев'ю",
  stTest: 'Тест',
  stShip: 'Перевірка',
  nPm: 'PM / Оркестратор',
  nBack: 'Backend-агент',
  nFront: 'Frontend-агент',
  nMobile: 'Mobile-агент',
  nSec: 'Пре-тестер',
  nQa: 'QA-агент',
  nDone: 'Перевірено QA-агентом',
  rail: 'Hooks і окремі правила роблять усіх агентів надійнішими й економнішими за токенами.',
  aiCards: [
    { k: 'Безпека', t: 'Агенти знайшли й виправили реальний баг: відсутню перевірку OAuth state / CSRF.' },
    {
      k: 'Автоматизація',
      t: 'Агент рутинної автоматизації перевіряє мою пошту й стежить за статусом проєктів.',
    },
    { k: 'Швидкість', t: 'MVP FieldQuote зайняв ~1' + NB + 'тиждень.' },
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
      description: 'Hooks, правила та робочі процеси агентів для реальних проєктів — застосовано до моєї команди агентів.',
      result: {
        text: 'Покращив роботу своїх агентів: hooks і окремі правила замість одного CLAUDE.md. Агенти витрачають менше токенів і працюють краще.',
        linkLabel: 'Переглянути команду агентів',
      },
    },
    'vertex-ai-gemini-api': {
      description:
        'Бейдж середнього рівня від Google Cloud: Gemini, генеративний ШІ, Python, Vertex AI.',
      skills: ['Gemini', 'Генеративний ШІ', 'Python', 'Vertex AI'],
    },
    'openai-ai-foundations': {
      description:
        'Основи LLM, написання промптів, задання контексту, оцінка відповідей, відповідальне використання AI.',
      skills: ['Основи AI та LLM', 'Написання промптів', 'Задання контексту', 'Оцінка відповідей', 'Відповідальне використання AI'],
    },
  },
  stackTitle: 'Стек',
  stack: [
    { name: 'React', items: ['React', 'Next.js', 'React Native', 'Expo', 'TypeScript', 'JavaScript (ES6+)', 'Керування станом', 'Форми'] },
    { name: 'Vue', items: ['Vue.js 3 (Composition API)', 'Pinia', 'Vuex', 'Vue Router'] },
    { name: 'Web', items: ['HTML5', 'CSS3 / SCSS', 'Адаптивний UI'] },
    { name: 'Backend', items: ['Node.js', 'Express', 'REST APIs', 'WebSockets', 'OAuth 2.0 / JWT'] },
    { name: 'Дані', items: ['PostgreSQL', 'SQL', 'Оптимізація запитів', 'Індексація'] },
    { name: 'AI-інструменти', items: ['Claude Code (команда агентів, hooks, rules)', 'Gemini API (Vertex AI)', 'ChatGPT'] },
    {
      name: 'Деплой та інструменти',
      items: ['Cloudflare (DNS, SSL, Pages)', 'Реліз в App Store і Google Play', 'Git', 'Vite', 'Webpack', 'npm', 'Postman', 'Chrome DevTools'],
    },
  ],
  cvPdf: 'Завантажити CV (PDF)',
  copy: '© 2026 Богдан Гніденко',
  langs: 'Англійська B2 · Українська — рідна',
} satisfies Dictionary;
