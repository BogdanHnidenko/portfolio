# Design: Профіль за новим резюме + розширений AI-блок

- **Task id:** resume-profile-sync
- **Platforms:** web
- **Mockup:** `docs/design/resume-profile-sync/mockup.html` (світла тема; темна через `prefers-color-scheme`). Знімки: `.pipeline/resume-profile-sync/design-shots/mockup-{390,768,1280}.png`, `mockup-dark-1280-dark.png`.

## Summary
Рекрутер або клієнт відкриває About і за 10 секунд має зрозуміти: хто я (Summary), що я довів цифрами (Key results) і що я реально будую з AI (три проєкти з доказом і посиланням). Головна дія не змінюється: CV / контакт у `CtaBand`.
Візуальна ідея: **«заява → цифри → докази»** — спокійний великий абзац, чотири картки з великими числами, AI-картки з синьою плашкою-доказом. Усе в наявній мові: `.card`, `.lbl`, `.tag`, `.lnk`, ромбик `.grpDot`, оранжевий = результат, синій = AI / «перевірено».
Що було не так: AI-картки «Security / Automation / Speed» — один рядок тексту без назви, доказу й посилання; немає жодного зведеного блоку з цифрами, цифри розкидані по тексту досвіду.

## Tokens
Нових токенів немає. Нових компонентів-примітивів немає; нові лише класи сторінки About (`AboutPage.module.scss`).
| Role | Token / value | Where used | New? |
|---|---|---|---|
| Текст заяви, значення результатів, заголовки карток | `--text` | Summary, `.resV`, `.aiH`, `.certT` | no |
| Пояснення, одиниці | `--muted` | `.resT`, `.resU`, `.aiP` | no |
| Лейбли, «було» | `--faint` | `.lbl`, `.resPre`, `.certI` | no |
| Маркер «результат» | `--accent2` (ромбик `.grpDot`) | результати 1–3 | no |
| Маркер AI | `--accent` (ромбик), лейбл `--accent-text` | результат 4, лейбли AI-карток | no |
| Плашка-доказ / печатка сертифіката | фон `--accent-soft`, рамка `color-mix(in oklab, var(--accent) 22%, transparent)` (печатка 25%), іконка `--accent-text` | `.proof`, `.seal` | no |
| Поверхні | `.card` (radius 24, `--surface`, `--line`, `--shadow`) | результати, AI-картки, toolbox | no |

Типографіка (Geist / Geist Mono, нових шрифтів немає):
- Summary `.summary`: 24/1.5, вага 450, letter-spacing −0.018em, `--text`, max-width 34em (≈ 760 px); телефон 19/1.55.
- Значення результату `.resV`: 48/1.0, 600, −0.045em, `font-variant-numeric: tabular-nums`, `nowrap`; телефон 44. Одиниця `.resU`: 22 px, 500, −0.02em, `--muted`, відступ зліва 6.
- «Було» `.resPre`: mono 13/1, 500, `--faint`.
- Пояснення результату `.resT`: 15/1.5 `--muted`.
- Заголовок AI-картки `.aiH`: 20/1.25, 600, −0.028em, `text-wrap: balance`. Текст `.aiP`: 15.5/1.55 `--muted`. Доказ `.proof`: 14/1.45 `--text`.
- Сертифікат `.certT`: 14.5/1.35, 500, максимум 2 рядки (`-webkit-line-clamp: 2`); видавець `.certI` mono 11.5/1.2 `--faint`.
Відступи: 6 / 8 / 10 / 12 / 14 / 16 / 24 / 28 / 56. Радіуси: картки 24, плашка-доказ 12, теги 8, печатка 50%. Іконки: наявні `CheckIcon` (16 у доказі, 14 у печатці), `ArrowUpRightIcon` 14, `ArrowRightIcon` 15.

## Screens

### About `/about` — порядок секцій
```
шапка (без змін, pitch коротший)
01 Summary          .sec, padding-bottom 56          data-testid="section-summary"
02 Key results      .sec, border-top 0, padding-top 0 data-testid="section-results"
03 Experience       (без змін, id="experience")
04 AI-Assisted Eng. (id="ai", перероблена)
05 Stack            (без змін, id="stack") + CtaBand
```
Номери `SectionEyebrow` стають 01–05 (зараз 01–03 хардкодом). Summary і Key results візуально — один блок: між абзацом і надзаголовком 02 рівно 56 px (телефон 40), лінії між ними немає.

### 01 Summary
- `SectionEyebrow index="01"` + `<p class="summary">` з `margin-top: 28px` (телефон 22). Один абзац, без виділень усередині.
- Copy EN (`summaryTitle`: «Summary»; `summary`): «React / Next.js developer with full-stack experience and 3.5+ years of commercial work — 2 years of React, 1.5 of them on Next.js, alongside Vue.js 3. For three years I built software that 1,000+ Ukrainian restaurants and shops run every shift: the guests’ QR menu, the kitchen screen and the POS behind the counter. In parallel I shipped my own subscription app, FieldQuote, to the App Store and Google Play. TypeScript on both sides of the API; remote.» (дослівно з резюме)
- Copy UA (`summaryTitle`: «Коротко»): «React / Next.js розробник із full-stack досвідом і 3,5+ роками комерційної роботи — 2 роки React, з них 1,5 на Next.js, паралельно з Vue.js 3. Три роки я робив софт, на якому щозміни працюють 1 000+ ресторанів і магазинів України: QR-меню для гостей, екран кухні й POS за касою. Паралельно випустив власний застосунок за підпискою, FieldQuote, в App Store і Google Play. TypeScript по обидва боки API; віддалено.» (`1 000+` — через `NB`, як в `istats`).
- Новий короткий `pitch` у шапці (щоб не дублювати Summary), EN: «3.5+ years of commercial React, Next.js and Vue.js. I ship products end to end — from a POS used by 1,000+ venues to my own app in both stores.» UA: «3,5+ роки комерційної розробки на React, Next.js і Vue.js. Роблю продукти від початку до релізу — від POS для 1 000+ закладів до власного застосунку в обох сторах.» (Home `hero-pitch` бере той самий `pitch`.)

### 02 Key results
- Сітка `.results`: 4 колонки, gap 16, `margin-top: 28px` від надзаголовка. ≤1100 (`tablet`): 2 колонки. ≤720 (`phone`): 1 колонка, gap 12, `margin-top: 22px`.
- Картка `.card.res` (`data-testid="result-item"`, елемент `<article>`): padding 24 (телефон 22), flex-колонка gap 12, `min-height: 232px` (телефон — без мінімуму).
  1. `.resK`: ромбик `.grpDot` 8 px + `.lbl` (gap 10). Ромбик оранжевий у 1–3, синій (`--accent`) у 4-й (AI).
  2. `.resVal` (`margin-top: 8px`, колонка gap 6): рядок `.resPre` **завжди присутній** (порожній = нерозривний пробіл, висота 13), щоб числа в усіх картках стояли на одній лінії; далі `.resV` з необовʼязковою `.resU`.
  3. `.resT` з `margin-top: auto` — притиснутий донизу.
- Дані (новий ключ словника, кортеж з 4: `results: [{ k, pre?, v, u?, t }]`, заголовок `resultsTitle`):

| # | k EN / UA | pre | v | u EN / UA | t EN | t UA |
|---|---|---|---|---|---|---|
| 1 | POS catalog / Каталог POS | `10–20 s →` / `10–20 с →` | `<1` | s / с | Load time for 1,000+ items on low-end terminals after I rewrote list rendering in Vue.js. | Завантаження 1 000+ позицій на слабких терміналах після переписаного рендеру списків. |
| 2 | Kitchen display / Екран кухні | — | `100+` | — | Orders a day per venue, pushed to kitchen screens over WebSockets. | Замовлень на день на заклад — одразу на екрани кухні через WebSockets. |
| 3 | POS platform / POS-платформа | — | `1,000+` / `1 000+` | — | Restaurants and stores across Ukraine run the software I built. | Ресторанів і магазинів України працюють на софті, який я робив. |
| 4 | FieldQuote MVP / MVP FieldQuote | — | `~1` | week / тиждень | Built with my AI agent team instead of 1–2 months. | З моєю командою AI-агентів замість 1–2 місяців. |
`resultsTitle`: «Key results» / «Ключові результати». Між числом і одиницею в `pre` — `NB`. Скрінрідер: `.resV` + `.resU` читаються разом («<1 s»), окремого `aria-label` не треба.

### 04 AI-Assisted Engineering (`#ai`)
- `aiEyebrow`: «AI-Assisted Engineering» / «Розробка з AI». `aiTitleA/B`, `aiLead`, `AiFlow` — без змін.
- **AI-картки** `.aiCards` (3 колонки, gap 16, `margin-top: 16px`; ≤900 одна колонка) — `.card.aiCard` (`data-testid="ai-card"`): padding 28 (телефон 22), flex-колонка gap 14:
  1. Лейбл: синій ромбик + `.lbl` кольору `--accent-text` (gap 10).
  2. `h3.aiH` (margin-top 2).
  3. `p.aiP`.
  4. `.proof`: flex gap 10, padding 12/14, radius 12, `CheckIcon` 16 `--accent-text` зліва (margin-top 1).
  5. `.tags` з 3 наявними `.tag`.
  6. Посилання `.lnk` (`data-testid="ai-card-link"`), `margin: auto 0 -8px -10px` — притиснуте донизу, текст вирівняний по лівому краю картки. Зовнішнє: `ArrowUpRightIcon` 14 + `externalLinkProps`; внутрішнє: `RouteLink` + `ArrowRightIcon` 15.
- Тексти карток (новий тип елемента `aiCards`: `{ k, title, text, proof, tags, link }`; теги — власні назви, однакові для мов):

| # | k | title | text | proof | tags | link |
|---|---|---|---|---|---|---|
| 1 EN | Agent team | A team of agents in Claude Code | PM, backend, frontend, mobile, reviewer and tester — one job each. Hooks and scoped rules instead of one CLAUDE.md cut token use. | The reviewer caught a missing OAuth state check (CSRF) before release. | Claude Code · Hooks · Scoped rules | «Repository on GitHub» → `AGENTS_REPO_HREF` |
| 1 UA | Команда агентів | Команда агентів у Claude Code | PM, backend, frontend, mobile, reviewer і tester — у кожного одна задача. Hooks і scoped rules замість одного CLAUDE.md зменшили витрату токенів. | Reviewer знайшов відсутню перевірку OAuth state (CSRF) ще до релізу. | ↑ | «Репозиторій на GitHub» |
| 2 EN | Automation | Daily Gmail → Telegram agent | A Claude Code scheduled task reads my inbox through MCP and sends the sorted mail to Telegram. | Sorts mail into urgent, work and finance, with prompt-injection safeguards. | Claude Code · MCP · Telegram Bot API | «Repository on GitHub» → `GMAIL_AGENT_REPO_HREF` (нова константа в `contacts.ts`) |
| 2 UA | Автоматизація | Щоденний агент Gmail → Telegram | Scheduled task у Claude Code читає мою пошту через MCP і надсилає відсортовані листи в Telegram. | Ділить листи на термінові, робочі й фінанси; захищений від prompt injection. | ↑ | «Репозиторій на GitHub» |
| 3 EN | Product | FieldQuote MVP in ~1 week | Built with the agent team instead of 1–2 months: offline-first storage, PDFs in 5 languages, e-signatures, one-tap quote → invoice. | A QA agent runs end-to-end tests and screenshots every mismatch. | React Native · Expo · TypeScript | «See FieldQuote» → `/work#work-apps` (внутрішнє) |
| 3 UA | Продукт | MVP FieldQuote за ~1 тиждень | З командою агентів замість 1–2 місяців: offline-first, PDF 5 мовами, е-підписи, quote → invoice в один дотик. | QA-агент проганяє e2e-тести й робить скриншот кожної розбіжності. | ↑ | «Дивитись FieldQuote» |
`~1` + `NB` + week/тиждень. aria-label зовнішніх посилань: «{label} (opens in a new tab)» / «{label} (відкриється в новій вкладці)».

- **Toolbox** (замість рядка `.tools` з кнопкою репозиторію): `.toolbox` — рамка `--line`, radius 24, `--surface`, `--shadow`, без ховер-підйому, `margin-top: 16px`; сітка `minmax(0,5fr) minmax(0,7fr)`; ≤900 — одна колонка, розділювач стає горизонтальним.
  - Ліва колонка `.tbCol` (`data-testid="ai-tools"`, padding 28 / телефон 22, gap 16): `.lbl` «Tools» / «Інструменти» + теги у стилі стеку (34 px, padding 0 13, 13 px, `--text`, фон `--surface`): «Claude Code (agents, hooks, rules)», «Gemini API (Vertex AI)», «ChatGPT» (з `stack` групи AI, не хардкод `AI_TOOLS`).
  - Права колонка (`border-left: 1px solid var(--line)`; `data-testid="ai-certs"`): `.lbl` «Certificates» / «Сертифікати»; список `.certs` (border-top `--line`), рядок `a.cert` (`data-testid="ai-cert-link"`) — сітка `28px | 1fr | 16px`, gap 12, `min-height: 56px`, padding 8/8/8/0, border-bottom `--line`: печатка `.seal` 28 px (коло, `--accent-soft`, `CheckIcon` 14), назва курсу + видавець, `ArrowUpRightIcon` 14 `--faint`. Дані — `COURSES` з `src/data/courses.ts` (новіші першими), URL — `certificateUrl`, `aria-label` — наявний `courseCertificateAria`.
  - Під списком `RouteLink.lnk` (`data-testid="ai-courses-link"`) → `/courses`: «All courses & certificates» / «Усі курси й сертифікати» + `ArrowRightIcon` 15, `margin: -4px 0 -8px -10px`.
- Кнопка `ai-repo-link` прибирається: репозиторій тепер у картці 1 (`ai-card-link`).

### Home — AI-плитка (`home-ai-tile`)
- Розмір, колір, лейбл, стрілка — без змін (`.tW.tAi`). Додається `.metric` унизу, як у плитках робіт; правило `.tAi > :last-child { margin-top: 0 }` прибрати, щоб метрика притискалась донизу (`.tW > :last-child { margin-top: auto }`), і метрики трьох плиток стали на одну лінію.
- EN: `teaserLbl` «Built by me» (без змін); `teaserTitle` «My own AI agents»; `teaserText` «A Claude Code team that plans, builds, reviews and tests — plus a daily agent that sorts my Gmail into Telegram.»; новий `teaserMetric` «6 agents · Gmail → Telegram».
- UA: `teaserLbl` «Моя розробка»; `teaserTitle` «Мої власні AI-агенти»; `teaserText` «Команда в Claude Code, що планує, пише, перевіряє й тестує, і щоденний агент, що сортує мій Gmail у Telegram.»; `teaserMetric` «6 агентів · Gmail → Telegram».

### New `data-testid`
Зі специфікації: `section-summary`, `section-results`, `result-item` ×4, `ai-card` ×3, `ai-card-link` ×3, `ai-cert-link` ×3, `ai-courses-link`. Додатково (нове): `ai-certs` (права колонка toolbox). Видаляється: `ai-repo-link`.

## States
Статичний контент: loading / empty / error немає.
- `.card` (результати, AI-картки): ховер — рамка `--line2`, підйом −2 px (наявна поведінка). Toolbox — без підйому.
- `.lnk`: ховер — фон `--surface2`, текст і стрілка `--accent2-text`, стрілка зсув 3 px. Фокус: `outline: 2px solid var(--accent); outline-offset: 2px` (як на сайті).
- `a.cert`: ховер — фон `--surface2`, стрілка `--accent2-text` і зсув (2, −2). Фокус — той самий outline.
- Довгий текст: назва сертифіката максимум 2 рядки з «…»; повна назва — в `aria-label`. Значення результатів `nowrap`, одиниці окремим спаном (найвужча внутрішня ширина картки ≈ 195 px на 1101 px; найдовше значення «~1 тиждень» ≈ 145 px — вміщується).
- Обидві теми — перевірено на макеті (dark 1280).

## Motion
Лише наявне: `.reveal` на нових картках і абзаці Summary (scroll-driven, тільки при `prefers-reduced-motion: no-preference`); ховер 200–350 ms `$ease-out`. Нових анімацій немає.

## Accessibility
- Контраст (обидві теми): `--muted` на `--surface` 7.93 / 7.92; `--faint` 5.83 / 5.77; `--accent-text` на плашці-доказі 6.45 (light) / 8.01 (dark); `--text` на плашці 16.7.
- Цілі: `.lnk` 44 px, `a.cert` ≥ 56 px.
- Семантика: результати — `<article>` з текстом у DOM у порядку «лейбл → значення → пояснення»; AI-картки — `<article>` з `<h3>`; сертифікати — `<ul>` з посиланнями. Порядок фокусу: 3 посилання карток → 3 сертифікати → «All courses».
- Колір не єдиний носій змісту: синій/оранжевий ромбик дублюється текстом лейбла.

## Visual acceptance
- V-1: На About після шапки йдуть `section-summary` (надзаголовок «01 Summary» / «01 Коротко») і `section-results` («02 Key results»), далі Experience «03», AI «04», Stack «05».
- V-2: Абзац Summary на 1280 — 24 px, колір `--text`, ширина рядка ≤ 760 px; на 390 — 19 px.
- V-3: Між абзацом Summary і надзаголовком «02» 56 px і немає горизонтальної лінії.
- V-4: На 1280 чотири `result-item` в один ряд (gap 16, radius 24); на 768 — 2×2; на 390 — одна колонка. Великі числа 48 px (телефон 44), у всіх картках ряду стоять на одній горизонталі; одиниця «s / week» дрібніша (22 px) і сіра.
- V-5: Перший результат показує «10–20 s →» дрібним моноширинним над «<1 s»; ромбики результатів 1–3 оранжеві, 4-го — синій.
- V-6: Секція AI має надзаголовок «AI-Assisted Engineering» / «Розробка з AI», схему з 5 кроків і 3 `ai-card` в один ряд на 1280 (одна колонка ≤ 900); кожна картка має заголовок 20 px, синю плашку-доказ з галочкою, 3 теги і посилання `ai-card-link` внизу.
- V-7: Під картками — панель radius 24 з двома колонками (5:7): ліворуч «Tools» з 3 тегами 34 px, праворуч «Certificates» з 3 рядками `ai-cert-link` (синя кругла печатка 28 px, назва, видавець, стрілка) і посиланням `ai-courses-link` на `/courses`; ≤ 900 колонки одна під одною.
- V-8: Кнопки `ai-repo-link` на сторінці немає.
- V-9: На Home `home-ai-tile` має заголовок «My own AI agents» / «Мої власні AI-агенти», згадує Gmail → Telegram, а внизу — плашку `.metric` «6 agents · Gmail → Telegram», що стоїть на одній лінії з метриками двох плиток робіт (1280).
- V-10: На 320, 390, 768, 1280, 1920 в обох мовах і темах немає горизонтального скролу; текст у картках не обрізаний (крім назви сертифіката на 3-му рядку з «…»).

## Open points
- ASSUMPTION: `h2` AI-секції («How I build with AI») і `aiLead` лишаються; змінюється лише назва секції в надзаголовку.
- ASSUMPTION: посилання 3-ї картки веде на `/work#work-apps` (сторінка FieldQuote з обома сторами), а не назовні.
- ASSUMPTION: кнопка `ai-repo-link` прибирається (дублює посилання 1-ї картки); e2e/тести, що її шукають, оновити.
- ASSUMPTION: в UA десяткові через кому («3,5+», «1,5»), тисячі через `NB` («1 000+») — як у наявному `ua.ts`; у EN «3.5+», «1,000+».
- ASSUMPTION: короткий новий `pitch` (текст вище) — пропозиція дизайнера; без нових фактів.
- Тип словника: `aiCards` змінює форму (`{ k, title, text, proof, tags, link }`), нові `summaryTitle`, `summary`, `resultsTitle`, `results` (кортеж 4), `teaserMetric`, `certsTitle`, `allCourses`; `AI_TOOLS` в `AboutPage.tsx` замінити на пункти з групи AI у `stack`.
- NEW_DEPENDENCY: немає.
