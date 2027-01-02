import { NB } from './nb';
import type { Dictionary } from './types';

/**
 * Українські тексти сайту, дослівно з `COPY.ua` макета (docs/design/portfolio.dc.html).
 * Тексти сторінки курсів (`course*`) — з docs/design/courses-tab.md і docs/specs/courses-tab.md.
 * Профіль, досвід, стек, Summary, результати, AI-картки й плитка агентів — з docs/specs/resume-profile-sync.md
 * і docs/design/resume-profile-sync.md; позиціонування й факти про AI-агентів — з docs/specs/cv-and-lang.md
 * (джерело фактів — резюме `public/cv.pdf`).
 * Перенесено лише ключі, які використовує розмітка; додано заголовки вкладок (`titles`), пункт меню `navHome`
 * і службові підписи доступності (`navPrimaryLabel`, `langToggle`).
 * Порожній `href` у посиланнях кейсу — заглушка (`#top` у макеті): таке посилання не показується.
 */
export const ua = {
  titles: {
    home: 'Богдан Гніденко — AI Automation / AI Agent розробник · Python · Node.js · TypeScript',
    work: 'Роботи — Богдан Гніденко',
    about: 'Про мене — Богдан Гніденко',
    ai: 'AI — Богдан Гніденко',
    contact: 'Контакти — Богдан Гніденко',
  },
  navHome: 'Головна',
  navWork: 'Роботи',
  navAbout: 'Про мене',
  navAi: 'AI',
  navContact: 'Контакти',
  homeLabel: 'Богдан Гніденко — головна',
  navPrimaryLabel: 'Основна навігація',
  langToggle: 'UA, перемкнути на англійську',
  cv: 'Завантажити CV',
  themeLabel: 'Змінити тему',
  skip: 'Перейти до змісту',
  status: 'Відкритий до віддаленої роботи',
  name: 'Богдан Гніденко',
  nameWords: ['Богдан', 'Гніденко'],
  hl: ['AI Automation / AI Agent розробник', 'Python', 'Node.js', 'TypeScript'],
  pitch:
    'AI-агенти й автоматизації на основі 3,5+ років комерційної full-stack розробки на React, Next.js і Vue.js. Роблю продукти від початку до релізу — від POS для 1' +
    NB +
    '000+ закладів до власного застосунку в обох сторах.',
  viewWork: 'Мої роботи',
  photoAlt: 'Місце для фото',
  istats: [
    { v: '3,5+' + NB + 'роки', l: 'комерційного досвіду' },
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
  stackKey: ['Python', 'AI-агенти', 'React', 'Next.js', 'TypeScript', 'Vue.js 3', 'React Native', 'Node.js', 'PostgreSQL', 'Claude Code'],
  teaserLbl: 'Моя розробка',
  teaserTitle: 'Мої власні AI-агенти',
  teaserText: 'Команда в Claude Code, що планує, робить дизайн, пише, перевіряє й тестує, і щоденний агент, що сортує мій Gmail у Telegram.',
  teaserMetric: '7 агентів · Gmail → Telegram',
  cHeadA: 'Відкритий до повної зайнятості, контракту та фрилансу —',
  cHeadB: 'віддалено.',
  cSub: 'Відповідаю протягом доби.',
  emailMe: 'Написати на email',
  allContacts: 'Усі контакти',
  workTitleA: 'Вибрані',
  workTitleB: 'роботи',
  workLead:
    '3,5+ роки комерційної розробки — від хмарного POS, яким користуються 1' +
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
  appScreensNav: 'Екрани застосунку',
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
  summaryTitle: 'Коротко',
  summary:
    'Роблю AI-агентів і автоматизації: Python-агент щодня сортує мою пошту, а мій публічний multi-agent kit для Claude Code доводить задачу від специфікації до протестованого коду. ' +
    'React / Next.js розробник із full-stack досвідом і 3,5+ роками комерційної роботи — 2 роки React, з них 1,5 на Next.js, паралельно з Vue.js 3. Три роки я робив софт, на якому щозміни працюють 1' +
    NB +
    '000+ ресторанів і магазинів України: QR-меню для гостей, екран кухні й POS за касою. Паралельно випустив власний застосунок за підпискою, FieldQuote, в App Store і Google Play. TypeScript по обидва боки API; віддалено.',
  resultsTitle: 'Ключові результати',
  results: [
    {
      k: 'Каталог POS',
      pre: '10–20' + NB + 'с' + NB + '→',
      v: '<1',
      u: 'с',
      t: 'Завантаження 1' + NB + '000+ позицій на слабких терміналах після переписаного рендеру списків.',
    },
    { k: 'Екран кухні', v: '100+', t: 'Замовлень на день на заклад — одразу на екрани кухні через WebSockets.' },
    { k: 'POS-платформа', v: '1' + NB + '000+', t: 'Ресторанів і магазинів України працюють на софті, який я робив.' },
    { k: 'MVP FieldQuote', v: '~1', u: 'тиждень', t: 'З моєю командою AI-агентів замість 1–2' + NB + 'місяців.' },
  ],
  expTitle: 'Досвід',
  jobs: [
    {
      role: 'React / React Native розробник',
      org: 'Фриланс і власні продукти',
      period: 'лист. 2025 – дотепер',
      place: 'Віддалено · паралельно зі SkyService до черв. 2026',
      bullets: [
        'Самостійно випустив FieldQuote в App Store і Google Play — застосунок для кошторисів та інвойсів для контракторів на React Native, Expo і TypeScript з місячною та річною підписками.',
        'Зробив MVP приблизно за тиждень замість 1–2 місяців зі своєю командою агентів у Claude Code — offline-first сховище, PDF 5 мовами, е-підписи, quote → invoice в один дотик; QA-агент проганяє e2e-тести й робить скриншот кожної розбіжності.',
        'Клієнтські проєкти (під NDA): розробив вебзастосунки й мобільні застосунки на React, React Native і TypeScript; налаштовував домени, DNS, SSL і хостинг на Cloudflare Pages.',
      ],
    },
    {
      role: 'Frontend / Full-Stack розробник',
      org: 'SkyService POS',
      period: 'трав. 2023 – черв. 2026',
      place: 'Віддалено',
      bullets: [
        'Розробив QR-меню та онлайн-магазин для гостей на Next.js (App Router, Server Components) і TypeScript (січ. 2025 – черв. 2026): SSR віддає все меню, щойно гість сканує QR-код, ISR оновлює описи й фото страв, SSG і кешування віддають статичні сторінки; замовлення працюють через Node.js REST API.',
        'Створив realtime-систему кухонних екранів (KDS) на React і Zustand: нові замовлення потрапляють на екрани кухні через WebSockets одразу після оформлення — 100+ замовлень на день у кожному закладі, без ручного оновлення.',
        'Скоротив завантаження каталогу POS з 1' + NB + '000+ позицій з 10–20' + NB + 'с до менш ніж 1' + NB + 'с на слабких терміналах, переписавши рендер списків і реактивний потік даних у Vue.js.',
        'Створив admin-панель і POS-термінал на Vue.js 3 (Composition API, Pinia) з unit-тестами Vitest на розрахунки кошика й замовлень, а також модуль marketplace — схема PostgreSQL, REST API з валідацією, admin UI.',
        'Інтегрував сторонні POS API з пагінацією та структурованою обробкою помилок.',
        'Писав невеликі Python-скрипти для перерахунку даних і працював над API на Python поряд із Node.js.',
        'Усунув повторюваний клас race-condition багів, замінивши polling за таймером на async/await на колбеках; повністю реалізував вхід через Google та Apple OAuth 2.0.',
        'Був заступником тімліда в команді з чотирьох — замінював тімліда, робив code review, ухвалював щоденні технічні рішення.',
      ],
    },
  ],
  aiEyebrow: 'Розробка з AI',
  aiTitleA: 'Як я будую',
  aiTitleB: 'з AI',
  aiLead:
    'Власна команда AI-агентів у Claude Code: PM / оркестратор планує роботу; design-агент готує дизайн інтерфейсу; backend-, frontend- і mobile-агенти її виконують; пре-тестер робить рев’ю, а QA-агент тестує.',
  stPlan: 'План',
  stBuild: 'Розробка',
  stReview: "Рев'ю",
  stTest: 'Тест',
  stShip: 'Перевірка',
  nPm: 'PM / Оркестратор',
  nDesign: 'Design-агент',
  nBack: 'Backend-агент',
  nFront: 'Frontend-агент',
  nMobile: 'Mobile-агент',
  nSec: 'Пре-тестер',
  nQa: 'QA-агент',
  nDone: 'Перевірено QA-агентом',
  rail: 'Hooks і окремі правила роблять усіх агентів надійнішими й економнішими за токенами.',
  aiCards: [
    {
      k: 'Команда агентів',
      title: 'Команда агентів у Claude Code',
      text: 'PM та агенти backend, frontend, mobile, design, reviewer і tester — у кожного одна задача. Hooks і scoped rules замість одного CLAUDE.md зменшили витрату токенів. Має власний installer і локальний MCP-сервер; скрипт не дає закомітити, доки не пройдено review, тести й перевірки, а hooks обмежують кожному агенту доступ до файлів і виклики інструментів.',
      proof: 'Reviewer знайшов відсутню перевірку OAuth state (CSRF) ще до релізу.',
      tags: ['Claude Code', 'Hooks', 'Scoped rules'],
      link: 'Репозиторій на GitHub',
    },
    {
      k: 'Автоматизація',
      title: 'Щоденний агент Gmail → Telegram',
      text: 'Python-скрипт на моєму AWS-сервері збирає листи й готує дані. Luna від OpenAI лише сортує їх, і дайджест приходить у Telegram.',
      proof: 'Ділить листи на термінові, робочі й фінанси; захищений від prompt injection. Стан у SQLite не дає надіслати дайджест двічі.',
      tags: ['Python', 'OpenAI Luna', 'Telegram Bot API'],
      link: 'Репозиторій на GitHub',
    },
    {
      k: 'Продукт',
      title: 'MVP FieldQuote за ~1' + NB + 'тиждень',
      text: 'З командою агентів замість 1–2 місяців: offline-first, PDF 5 мовами, е-підписи, quote → invoice в один дотик.',
      proof: 'QA-агент проганяє e2e-тести й робить скриншот кожної розбіжності.',
      tags: ['React Native', 'Expo', 'TypeScript'],
      link: 'Дивитись FieldQuote',
    },
  ],
  tools: 'Інструменти',
  certsTitle: 'Сертифікати',
  allCourses: 'Усі курси й сертифікати',
  newTabAria: '{label} (відкриється в новій вкладці)',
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
    'openai-scope-ai-solutions': {
      description:
        'Пошук можливостей для ШІ в робочих процесах, зіставлення потенційної цінності з вимогами до впровадження, формулювання проблеми та плану рішення.',
      skills: ['Оцінка можливостей ШІ', 'Аналіз робочих процесів', 'Формулювання проблеми', 'Планування рішення'],
    },
    'openai-ai-foundations': {
      description:
        'Основи LLM, написання промптів, задання контексту, оцінка відповідей, відповідальне використання AI.',
      skills: ['Основи AI та LLM', 'Написання промптів', 'Задання контексту', 'Оцінка відповідей', 'Відповідальне використання AI'],
    },
  },
  aiPage: {
    titleA: 'AI у',
    titleB: 'моїй роботі',
    lead: 'Дві агентні системи, які я зробив і використовую сам, що я з ними випустив і AI-курси, які за цим стоять.',
    jumpAgents: 'Агенти',
    jumpCourses: 'Курси та сертифікати',
    agentsEyebrow: 'Агенти',
    agentsTitleA: 'Агенти, яких я зробив',
    agentsTitleB: 'для себе',
    coursesEyebrow: 'Курси',
    repo: 'Репозиторій на GitHub',
    team: {
      k: 'Команда розробки',
      title: 'Сім агентів, які розробляють разом зі мною',
      text: 'Команда працює в Claude Code. Оркестратор планує, design-агент готує дизайн інтерфейсу, троє розробників пишуть код, пре-тестер робить рев’ю, QA-агент тестує.',
    },
    built: {
      k: 'Зроблено з цими агентами',
      value: '~1',
      unit: 'тиждень',
      title: 'FieldQuote: від нуля до MVP',
      text: 'Мій застосунок для контракторів: кошториси, інвойси та підписи клієнтів, навіть офлайн. Уже в обох сторах.',
      more: 'Дізнатись більше про FieldQuote',
    },
    gmail: {
      k: 'Щоденна автоматизація',
      title: 'Дайджест Gmail → Telegram',
      text: 'Щодня сортує мою пошту за групами й надсилає результат у Telegram. Я робив його двічі, і друга версія працює зовсім інакше.',
    },
    story: [
      {
        k: 'Раніше',
        title: 'Запланований чат у Claude Code',
        text: 'Усе виконувала модель Sonnet 5.5. Haiku не вистачало контексту на такий обсяг даних, та й пошту я йому не надто довіряв.',
      },
      {
        k: 'Переїзд',
        title: 'Власний сервер',
        text: 'Я розгорнув на своєму сервері Hermes Agent, harness-систему для агентів, і переробив дайджест уже там.',
      },
      {
        k: 'Тепер',
        title: 'Спочатку Python, потім модель',
        text: 'Python-скрипт збирає листи й готує потрібні мені дані. Luna від OpenAI лише переглядає їх і сортує за моїми групами.',
      },
    ],
    compare: {
      tokensTitle: 'Вхідні токени за запуск',
      costTitle: 'Оцінка вартості API за запуск',
      before: 'Claude (хмара) + Sonnet',
      after: 'Python + Luna',
      cached: 'переважно кешовані',
      inputOnly: 'лише вхідні токени',
      note: 'Це приблизні оцінки з моїх запусків, а не бенчмарк: моделі й довжина входу різні. {cost} враховує лише вхідні токени.',
    },
    safety: {
      title: 'Лист не може ним командувати',
      text: 'Я додав захист від prompt injection, щоб лист із кодом чи промптом усередині не міг мені нашкодити.',
      items: [
        'Пошта відкривається лише на читання',
        'Python чистить і обрізає кожен лист та приховує одноразові коди',
        'Модель мусить відповідати у строгому форматі JSON',
        'Код перевіряє відповідь, перш ніж я її побачу',
      ],
    },
  },
  workAgentsNote: 'Зроблено з моєю командою AI-агентів.',
  workAgentsLink: 'Познайомитися з агентами',
  stackTitle: 'Стек',
  stack: [
    {
      name: 'React',
      items: ['React', 'Next.js (App Router, Server Components, SSR, ISR, SSG)', 'Zustand', 'React Native', 'Expo', 'TypeScript', 'JavaScript (ES6+)', 'hooks'],
    },
    { name: 'Vue', items: ['Vue.js 3 (Composition API)', 'Pinia', 'Vuex', 'Vue Router'] },
    { name: 'Web', items: ['HTML5', 'CSS3 / SCSS', 'Адаптивний UI'] },
    { name: 'Backend', items: ['Python', 'Node.js', 'Express', 'REST APIs', 'Інтеграції API', 'WebSockets', 'OAuth 2.0 / JWT'] },
    { name: 'Тестування', items: ['Vitest (unit-тести)', 'End-to-end тести'] },
    { name: 'Дані', items: ['PostgreSQL', 'SQLite', 'SQL', 'Оптимізація запитів', 'Індексація'] },
    { id: 'ai', name: 'AI-інструменти', items: ['Claude Code (agents, hooks, rules)', 'Gemini API (Vertex AI)', 'ChatGPT', 'AI-агенти', 'Мультиагентні процеси', 'Інтеграція LLM (OpenAI, Claude)', 'Prompt engineering', 'MCP', 'Hermes Agent', 'Захист від prompt injection', 'Telegram Bot API'] },
    {
      name: 'Деплой та інструменти',
      items: ['Cloudflare (DNS, SSL, Pages)', 'Реліз в App Store і Google Play', 'Git', 'Vite', 'Webpack', 'npm', 'Postman', 'Docker', 'AWS (хостинг серверів)'],
    },
  ],
  cvPdf: 'Завантажити CV (PDF)',
  copy: '© 2026 Богдан Гніденко',
  langs: 'Англійська B2 · Українська — рідна',
  build: {
    dock: 'Агенти збирають сторінку',
    dockShort: 'Агенти збирають',
    skip: 'Пропустити',
    done: 'готово',
    verbs: { design: 'розмічає', frontend: 'ставить', qa: 'перевіряє' },
    blocks: {
      title: 'заголовок',
      role: 'роль',
      intro: 'вступ',
      cta: 'кнопки',
      stats: 'цифри',
      photo: 'фото',
      card: 'картку',
      section: 'секцію',
      profile: 'профіль',
      email: 'пошту',
      contact: 'контакт',
    },
  },
} satisfies Dictionary;
