# Профіль за новим резюме + розширений AI-блок

- **Task id:** resume-profile-sync
- **Services:** web (frontend)
- **Infra changes:** no
- **QA:** skip (вирішив власник: тестувальник не потрібен)

## 1. Goal
Відвідувач (рекрутер, клієнт) бачить на сайті те саме, що в новому резюме `React / Next.js Developer`, і добре помічає AI-досвід.

**Джерело фактів:** `~/Downloads/Bohdan_Hnidenko_React_Nextjs_Developer_CV.pdf` (14.12.2026). Тексти брати з нього, не вигадувати фактів. Зібраний контекст по коду: `.pipeline/resume-profile-sync/context.md`.

## 2. Service changes

### web (frontend)
Усі тексти EN і UA, лише через `src/i18n`.

**Маршрути та меню** не змінюються. Якорі `/about#ai`, `/about#stack`, `id="experience"` лишаються.

**Тексти під резюме (Home, About, `index.html`):**
- Заголовок: React / Next.js Developer · TypeScript · Vue.js · Node.js (hero, `<title>`, meta description).
- Стаж: `3.5+` років комерційного досвіду замість «4» скрізь, де він згаданий (2 роки React, з них 1.5 на Next.js).
- `jobs[0]`: період `Nov 2025 – Present` / `лист. 2025 – дотепер`; пункти: FieldQuote (соло, App Store і Google Play, React Native / Expo / TypeScript, місячна й річна підписки), MVP за ~тиждень замість 1–2 місяців з командою агентів (offline-first, PDF 5 мовами, е-підписи, quote → invoice в один дотик, QA-агент робить e2e і знімає кожну розбіжність), клієнтські проєкти під NDA (вебзастосунки й мобільні, домени, DNS, SSL, Cloudflare Pages).
- `jobs[1]`: усі 6 пунктів SkyService POS з резюме (QR-меню на Next.js з SSR/ISR/SSG; KDS на React + Zustand + WebSockets; каталог 1,000+ позицій з 10–20 с до <1 с; адмінка й POS на Vue.js 3 + Vitest + marketplace на PostgreSQL; race conditions + Google/Apple OAuth 2.0; заступник тімліда в команді з 4).
- Стек (About і плитка Home): групи й пункти з розділу SKILLS резюме, зокрема група Testing.

**Нові блоки на About** (порядок: шапка → Summary → Ключові результати → Досвід → AI → Stack → CTA):
- **Summary:** абзац із розділу SUMMARY резюме. Не дублює дослівно `pitch` у шапці (pitch скоротити).
- **Ключові результати:** 4 цифри: `10–20 с → <1 с` (каталог POS, 1,000+ позицій), `100+` замовлень на день на заклад (KDS), `1,000+` закладів на POS-платформі, `~1 тиждень` на MVP FieldQuote.
- **AI-Assisted Engineering** (наявна секція `#ai`, перероблена й розширена):
  - нова назва секції (EN «AI-Assisted Engineering», UA «Розробка з AI»);
  - схема агентів `AiFlow` лишається (5 кроків);
  - 3 картки проєктів замість Security / Automation / Speed:
    1. Команда агентів у Claude Code: PM, backend, frontend, mobile, reviewer, tester; reviewer знайшов відсутню перевірку OAuth `state` (CSRF) до релізу; hooks і scoped rules замість одного `CLAUDE.md` зменшили витрату токенів. Посилання: наявний `AGENTS_REPO_HREF`.
    2. Щоденний агент Gmail → Telegram: Claude Code scheduled task, MCP, Telegram Bot API; сортує пошту на термінове, робочу й фінанси; захист від prompt injection. Посилання: `https://github.com/BogdanHnidenko/daily-gmail-agent` (константа в `src/data/contacts.ts`).
    3. FieldQuote MVP за ~тиждень з агентами. Посилання: наявне на FieldQuote.
  - AI-інструменти: Claude Code (agents, hooks, rules), Gemini API (Vertex AI), ChatGPT;
  - AI-сертифікати: 3 компактні посилання на перевірку з `src/data/courses.ts` (не дублювати URL) і перехід на `/courses`.
- **AI-плитка на Home:** згадує і команду агентів, і Gmail → Telegram агента; веде на `/about#ai`, як зараз.

**CV:** замінити `public/cv.pdf` на PDF із «Джерело фактів» (байт у байт). `CV_HREF` і `CV_FILENAME` не змінюються.

**States:** статичний сайт; стани loading / error / empty не з'являються. Обидві теми, обидві мови, ширини 320–1920 без горизонтального скролу.

**Required `data-testid`:** `section-summary`, `section-results`, `result-item` (4), `ai-card` (3, як зараз), `ai-card-link` (3), `ai-cert-link` (3), `ai-courses-link`, `ai-certs`. `ai-repo-link` прибирається (посилання на репозиторій тепер у картці 1). Інших наявних testid не перейменовувати. Дизайн: `docs/design/resume-profile-sync.md`.

**Тести:** оновити unit-тести (`src/**/*.test.ts(x)`), які перевіряють змінені тексти й довжини масивів; додати перевірки нових блоків. Наявні заборонені слова в `dictionary.test.ts` лишаються чинними.

## 3. Contracts
Немає (бекенду нема).

## 4. Infra / deploy
Без змін.

## 5. Acceptance criteria
1. AC-1: заголовок і стаж (`3.5+`) на Home, About, у `<title>` і meta description відповідають резюме; «4 роки / 4 yrs» ніде не лишилося.
2. AC-2: досвід на About містить пункти з резюме, `jobs[0]` починається з `Nov 2025`.
3. AC-3: на About є `section-summary` і `section-results` із 4 `result-item`, у вказаному порядку, EN і UA.
4. AC-4: секція `#ai` має нову назву, схему агентів, 3 картки з робочими посиланнями, інструменти, 3 посилання на сертифікати й перехід на `/courses`.
5. AC-5: стек відповідає розділу SKILLS резюме.
6. AC-6: кнопки CV віддають новий PDF.
7. AC-7: номер телефону не з'являється в текстах сайту (лише всередині PDF).
8. AC-8: lint, typecheck, unit-тести, build і перевірка коментарів проходять.
9. AC-9 (дизайн): виконано всі пункти V-1…V-10 з `docs/design/resume-profile-sync.md`; секції About пронумеровані 01–05.

## 6. Test focus (for QA)
Тестувальник не запускається. Власнику перевірити очима: About і Home в обох мовах і темах, на телефоні.

## 7. Decisions (questions answered by the user)
| # | Question | Answer | Asked by | Date |
|---|---|---|---|---|
| 1 | Як показати AI-частину? | Переробити й розширити наявну секцію | PM | 2026-12-14 |
| 2 | Які ще блоки додати? | Summary та Ключові результати на About | PM | 2026-12-14 |
| 3 | Замінити CV PDF (з номером телефону)? | Так, замінити | PM | 2026-12-14 |
| 4 | Тестувальник? | Не потрібен | PM | 2026-12-14 |
| 5 | «4 роки» на сайті чи «3.5+» з резюме? | 3.5+ (assumed) | PM | 2026-12-14 |
| 6 | Назва файлу при скачуванні | Без змін (assumed) | PM | 2026-12-14 |

## 8. Out of scope
- Освіта (не обрана власником).
- Нові сторінки й пункти меню.
- Застарілі e2e-тести в `e2e/` (посилання на `/work#work-own` тощо).
