# Оновлення контенту сайту під нове CV

- **Task id:** cv-content-update
- **Services:** web (frontend)
- **Infra changes:** no
- **QA:** skip (користувач обрав «не потрібен»; лишаються претестер і verify)

## 1. Goal
Замінити весь контент портфоліо (EN і UA) на дані нового CV Богдана Гніденка, а файл для завантаження — на нове PDF. Дизайн, структура сторінок і компоненти не змінюються.

Джерело правди: PDF `/Users/bohdanhnidenko/Downloads/Bohdan_Hnidenko_Developer_CV.pdf` (розробник читає його, напр. через Read з `pages`). Контекст: `.pipeline/cv-content-update/context.md`.

## 2. Service changes

### web (frontend)
- **PDF:** скопіювати бінарно (`cp`) `~/Downloads/Bohdan_Hnidenko_Developer_CV.pdf` → `public/cv.pdf`. `CV_FILENAME` у `src/data/contacts.ts` → `Bohdan_Hnidenko_Developer_CV.pdf`; синхронно оновити всі місця з назвою (`e2e/cv-download.spec.ts`, `e2e/portfolio-pages.spec.ts`, `src/App.test.tsx`, `docs/specs/cv-download.md`, `e2e/*.cases.md`).
- **Позиціонування:** «React / Next.js Developer · Vue.js · TypeScript · Full-Stack». Hero (`hl`, `pitch`, статуси), `stackKey`, `istats`, `prof`, `OWN_APP_TAGS` (React Native / Expo / TypeScript / Offline-first лишаються для FieldQuote), `index.html` (`<title>`, `<meta description>`, inline-скрипт для UA title) і `titles.home` в обох словниках — узгоджено.
- **Факти з CV:** 4 роки комерційного досвіду в TypeScript; SkyService POS (1 000+ закладів в Україні; трав. 2023 – черв. 2026; deputy team lead у команді з 4); QR-меню / онлайн-магазин на Next.js (1,5 року, січ. 2025 – черв. 2026); KDS на React через WebSockets (100+ замовлень/день на заклад); admin-панель і POS-термінал на Vue.js 3 (Composition API, Pinia, Vue Router) з модулем marketplace (PostgreSQL, REST, admin UI); каталог 1 000+ позицій 10–20 с → <1 с; заміна polling на async/await без race condition; Google і Apple OAuth 2.0. FieldQuote (App Store, Google Play, fieldquote.org) і клієнтські проєкти під NDA (React, React Native, TS, Cloudflare Pages). Стек, мови (англійська B2, українська — рідна, також Footer `langs`), інструменти — з розділів CV. Кількість кейсів SkyService (3), плиток (2), `istats` (3), кроків AiFlow (5) не міняти — переписати тексти й теги під CV (KDS — React, не Vue/Vuex).
- **AI-секція** (`aiEyebrow`…`aiCards`, `rail`, `AI_TOOLS`): тексти з розділу AI-ASSISTED ENGINEERING (команда агентів PM/orchestrator, backend/frontend/mobile, pre-tester, QA; знайдений пропущений OAuth state / CSRF; hooks і rules після курсу Claude Code in Action; агент рутини, MVP FieldQuote ~1 тиждень). `AI_TOOLS` = Claude Code, Gemini (Vertex AI), ChatGPT.
- **Курси:** три сертифікати лишаються (`claude-code-in-action`, `openai-ai-foundations`, `vertex-ai-gemini-api`); описи, skills і result звірити з CV (Vertex AI: Intermediate · Gemini, Generative AI, Python, Vertex AI). URL і дати не вигадувати і не міняти без підстав у CV.
- **Контакти:** якщо значення в CV (email, LinkedIn, GitHub, Telegram `@Bohdan_Hnidenko`) відрізняються від `src/data/contacts.ts` / `ContactPage.tsx` — привести до CV; телефон на сайт не додавати.
- **Освіта** (KNUBA, Cursor Education) на сайті НЕ показується; нової секції немає.
- **Порядок:** кожен текст даємо обома мовами (EN і UA), ключі `Dictionary` збігаються. Нічого не вигадувати поза CV; цифри — точно як у CV.
- **Тести:** оновити vitest (`src/App.test.tsx`, `src/i18n/dictionary.test.ts`, інші зачеплені) під нові тексти; узгодити e2e-очікування (`e2e/portfolio-pages.spec.ts`, `fieldquote-*.spec.ts`, `favicon-initials.spec.ts`, `cv-download.spec.ts`, `*.cases.md`), включно з уже застарілими (AI Chat, «My projects», «Verified» тощо) — привести до реального коду. e2e і браузер НЕ запускати.
- **Required `data-testid`:** нових немає; наявні (`hero-name`, `job`, `ai-card`, `stack-row`, `course-<id>`, `cv-hero`, `cv-header`, `cv-contact`, `band-primary` тощо) не міняти.
- **Не чіпати:** `dist/`, стилі (SCSS), структуру компонентів, `README`.

## 3. Contracts
Немає (статичний сайт без API).

## 4. Infra / deploy
Немає. Deploy не виконується.

## 5. Acceptance criteria
1. AC-1: `public/cv.pdf` байт-у-байт збігається з `~/Downloads/Bohdan_Hnidenko_Developer_CV.pdf`; `CV_FILENAME` = `Bohdan_Hnidenko_Developer_CV.pdf` у коді й тестах.
2. AC-2: Hero, `pitch`, `titles.home`, `index.html` title/description описують «React / Next.js Developer · Vue.js · TypeScript · Full-Stack» (EN і UA).
3. AC-3: Кейси SkyService (3) відображають QR-меню на Next.js, KDS на React (WebSockets, 100+ замовлень/день), admin/POS на Vue 3 з marketplace; цифри 1 000+ закладів і 10–20 с → <1 с, deputy lead команди з 4.
4. AC-4: У стеку/тегах немає застарілих тверджень (KDS на Vue/Vuex, «React Native — головна технологія»); мови: англійська B2, українська — рідна.
5. AC-5: AI-секція відповідає розділу AI-ASSISTED ENGINEERING; `AI_TOOLS` = Claude Code, Gemini, ChatGPT.
6. AC-6: Три курси зі своїми даними відображаються; освіта на сайті відсутня.
7. AC-7: Словники en/ua мають однакові ключі; `npm run lint`, `npx tsc --noEmit -p tsconfig.app.json`, `npx vitest run` проходять; усі коментарі в коді українською.

## 6. Test focus (for QA)
QA вимкнено (`qa=none`). Для претестера/verify: зміни лише в текстах, даних, PDF і тестах; ризик — розсинхрон en/ua і застарілі очікування тестів.

## 7. Decisions (questions answered by the user)
| # | Question | Answer | Asked by | Date |
|---|---|---|---|---|
| 1 | Тестувальник? | Не потрібен | PM | 2026-12-09 |
| 2 | PDF | Завантажується саме `Bohdan_Hnidenko_Developer_CV.pdf` (нове CV) | PM | 2026-12-09 |
| 3 | Позиціонування | Як у CV (React / Next.js, Vue.js · TS, Full-Stack) | PM | 2026-12-09 |
| 4 | Освіта | Не показувати | PM | 2026-12-09 |
| 5 | Кейси та AI-секція | Переписати під CV | PM | 2026-12-09 |
| 6 | Тести | Оновити unit, e2e-тексти узгодити (без запуску) | PM | 2026-12-09 |
| 7 | Дати роботи, мови, 4 роки TS | Беремо з CV (трав. 2023 – черв. 2026; B2; 4 роки TS) | PM (assumed: у CV вказано) | 2026-12-09 |

## 8. Out of scope
Нова секція освіти, зміни дизайну/стилів, нові сторінки, og/twitter-метатеги, запуск e2e, deploy.
