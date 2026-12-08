# Design: прибрати AI Chat, виділити команду агентів, додати курс Anthropic

- **Task id:** remove-ai-chat
- **Platforms:** web
- **Mockup:** `docs/design/remove-ai-chat/mockup.html` (EN, світла/темна за системою; `?lang=ua&theme=dark` для перевірки), `docs/design/remove-ai-chat/mockup-ua-dark.html` (той самий макет, за замовчуванням UA + dark). Інтро і фото в макеті спрощені: вони не змінюються.

## Summary
Рекрутер або замовник гортає головну за 10–20 секунд. Він має одразу побачити: дві реальні роботи і третя плитка того ж рангу — «власна команда AI-агентів», з підтвердженням (курс Anthropic). Ідея: **плитка агентів стає третьою роботою в ряду, але єдиною синьою** — синій на сайті вже означає «AI / перевірено» (AiFlow на About), тож вона виділяється кольором ролі, а не новим стилем.
Що було не так: AI Chat (закинутий проєкт) займав місце поруч із реальними роботами, а агенти були в другорядному ряду; курсу ніде не було.

## Tokens
Нових токенів немає. Нові лише комбінації наявних (позначено NEW).
| Role | Token / value | Where used | New? |
|---|---|---|---|
| Акцент AI (рамка плитки/картки) | `color-mix(in oklab, var(--accent) 28%, transparent)` | `.tAi`, `.aiCourse` border | NEW комбінація (така сама формула вже є в `.mf.done` з 50%) |
| Акцент AI на ховер | `color-mix(in oklab, var(--accent) 50%, transparent)` | `a.tAi:hover` border | NEW комбінація |
| Тонування фону | `radial-gradient(130% 100% at 100% 0%, var(--accent-soft), transparent 62%), var(--surface)` | `.tAi` | NEW комбінація (як `.tIntro`, але синя і з правого верхнього кута) |
| Тонування фону картки курсу | `radial-gradient(90% 140% at 100% 0%, var(--accent-soft), transparent 60%), var(--surface)` | `.aiCourse` | NEW комбінація |
| Лейбл «Built by me» | `--accent-text`; ромбик 7×7, radius 2, rotate 45°, `--accent` | `.tAi` лейбл | ні (форма як `.grpDot`, колір синій) |
| Кружок/печатка з галочкою | фон `--accent-soft`, рамка `color-mix(--accent 35%)`, іконка `--accent-text` | `home-ai-course`, `ai-course` | ні |
| Текст, приглушений, тихий | `--text`, `--muted`, `--faint` | усі тексти | ні |
| Ховер стрілки | `--accent2` (як у всіх плитках) | `.arrC` | ні |

Типографіка: усе з наявних ролей — `.lbl`, `.tH` 22/1.2 600, `.tP` 15.5/1.55, mono 12/1.3 500 (мета курсу), `.h3.sm`-розмір 20/1.18 600 (заголовок курсу), 16/1.6 `--muted` (текст курсу). Іконка — наявна `CheckIcon` (16 px на плитці, 24 px у картці About). Без нових шрифтів і залежностей.

## Screens

### Головна `/` — bento
```
≥1101:  [ Intro 7          ][ Photo 5     ]
        [ POS 4 ][ FieldQuote 4 ][ Agents 4 ★ ]
        [ Stack 12 — смуга: STACK · теги … · (↗) ]
        [ CTA 8            ][ Contact 4   ]
901–1100 і 721–900 (narrow — менші паддінги):
        [ Intro 7 ][ Photo 5 ]
        [ POS 4 ][ FieldQuote 4 ][ Agents 4 ]
        [ Stack 6 ][ Contact 6 ]
        [ CTA 12 ]                (як зараз, через order)
≤720:   усе по 12 у DOM-порядку: Intro, Photo, POS, FieldQuote, Agents, Stack, Contact, CTA
```
- **Плитки робіт:** лишаються дві (`home-work-tile`: POS, FieldQuote) без змін. Порядок у DOM: POS, FieldQuote, потім `home-ai-tile` (FieldQuote лишається з індексом 1).
- **Плитка агентів `home-ai-tile`** (`RouteLink` → `/about#ai`, без змін адреси): класи `tile tW tAi` — тобто той самий розмір/сітка, що й роботи (`span 4`, `min-height: 250px`, padding 28 / 22 на narrow), плюс:
  - border-color: `color-mix(in oklab, var(--accent) 28%, transparent)`; hover: 50%; підйом −3px як у всіх `a.tile`.
  - background: `radial-gradient(130% 100% at 100% 0%, var(--accent-soft), transparent 62%), var(--surface)`.
  - Верх `.tTop`: лейбл `.lbl` кольору `--accent-text` з ромбиком перед текстом (inline-flex, gap 8; ромбик 7×7, radius 2, rotate 45°, фон `--accent`, `aria-hidden`) + `TileArrow`.
  - `h2.tH` — заголовок; `p.tP` — один рядок опису (2–3 рядки у 4-колонковій плитці).
  - Низ — **згадка курсу `home-ai-course`** (`div`, НЕ посилання, бо вся плитка — посилання): `margin-top: auto; display:flex; align-items:center; gap:12px; padding-top:16px; border-top:1px solid var(--line)`.
    - Кружок 32×32, radius 50%, фон `--accent-soft`, рамка 1px `color-mix(in oklab, var(--accent) 35%, transparent)`, `CheckIcon` 16 px кольору `--accent-text`, `aria-hidden`.
    - Два рядки (flex column, gap 4, `min-width:0`): назва `Claude Code in action` — 14/1.3 500 `--text`; мета — mono 12/1.3 500 `--faint`.
  - Міні-схема `miniFlow` (5 чипів) на головній **більше не рендериться**: у 4-колонковій плитці вона не вміщається; повна схема лишається на About (AiFlow). Стилі `.miniFlow`/`.mf` і ключ словника `miniFlow` можна видалити (вживався лише на головній).
- **Stack `home-stack-tile`:** DOM без змін (`.tTop` з лейблом і стрілкою, потім `.tags`). Лише на ≥1101 — горизонтальна смуга на 12 колонок:
  `.tStack { grid-column: span 12; flex-direction: row; align-items: center; gap: 24px; padding: 22px 28px }`, `.tStack .tTop { display: contents }`, лейбл `flex:0 0 auto; min-width:72px`, `.tags { flex:1 1 auto; order:1 }`, `.arrC { order:2; flex:0 0 auto }`.
  На `tablet` (≤1100) повертається поточний вигляд: `flex-direction: column; align-items: stretch; gap: 14px; padding: 28px` (22 на narrow), `.tTop { display:flex }`, `grid-column: span 6`.
- **CTA і Contact:** без змін (8 + 4 на десктопі; правила `tablet`/`phone` без змін).
- **Responsive:** `.tAi { grid-column: span 8 }` і `.tAi` у правилі `tablet` (`span 12`) прибрати — тепер `.tAi` бере сітку з `.tW` (span 4, на phone span 12 через `.tW`). Перевірити, що жоден брейкпоінт не лишає порожнього місця.
- **Copy:**
  | Ключ (пропозиція) | EN | UA |
  |---|---|---|
  | `teaserLbl` | Built by me | Моя розробка |
  | `teaserTitle` | My own team of AI agents | Моя команда AI-агентів |
  | `teaserText` (новий) | Orchestrator, builders, security pre-tester and QA: one job each, every change verified. | Оркестратор, розробники, security пре-тестер і QA: у кожного одна роль, кожна зміна перевірена. |
  | назва курсу (константа, не перекладається) | Claude Code in action | Claude Code in action |
  | `courseHomeMeta` (новий) | Anthropic course · completed | Курс Anthropic · пройдено |
- **`data-testid`:** `home-work-tile` ×2, `home-ai-tile`, `home-ai-course` (контейнер згадки курсу), `home-stack-tile` — без змін імен.

### Work `/work`
Група «My projects» прибирається повністю. Нових візуальних рішень немає; решта сторінки без змін.

### About `/about#ai` — блок курсу `ai-course`
- **Місце:** одразу після сітки `.aiCards` (перед рядком Tools), `margin-top: 16px` — читається як продовження сітки карток.
- **Контейнер:** `article.card.aiCourse` (`ui.card` + новий клас), `data-testid="ai-course"`:
  `display:grid; grid-template-columns: 56px minmax(0,1fr) auto; gap: 24px; align-items: center; padding: 28px;` рамка `color-mix(in oklab, var(--accent) 28%, transparent)`, фон `radial-gradient(90% 140% at 100% 0%, var(--accent-soft), transparent 60%), var(--surface)`. Radius 24 і тінь — з `.card`.
- **Печатка:** 56×56, radius 16, фон `--accent-soft`, рамка 1px `color-mix(--accent 35%)`, `CheckIcon` 24 px `--accent-text`, `aria-hidden`.
- **Тіло** (flex column, gap 8, `min-width:0`):
  1. `.lbl` — «Course» / «Курс».
  2. `h3` — `Claude Code in action`, 20/1.18 600, letter-spacing −0.032em (як `.h3.sm`), margin 0.
  3. Мета — mono 12.5/1.4 500 `--faint`: видавець і дата в одному рядку через « · ».
  4. Текст — 16/1.6 `--muted`, `max-width: 62ch`, margin-top 4.
- **Посилання `ai-course-link`:** `a.btn.sm` (44 px, radius 10) з текстом і `ArrowUpRightIcon` 14 px після тексту; `href` = URL перевірки, `{...externalLinkProps(href)}` → `target="_blank" rel="noopener noreferrer"`.
- **Responsive:** ≤900 без змін (вміщається в один ряд). ≤720: `grid-template-columns: 48px minmax(0,1fr); gap:16px; padding:22px; align-items:start`; печатка 48×48 radius 14; кнопка `grid-column: 1 / -1; width:100%`.
- **Copy:**
  | Ключ (пропозиція) | EN | UA |
  |---|---|---|
  | `courseLbl` | Course | Курс |
  | `courseIssuer` | Claude Academy by Anthropic · Issued Dec 8, 2026 | Claude Academy від Anthropic · Видано 8 грудня 2026 |
  | `courseText` | It helped me tune my agents even better: they spend fewer tokens and the work is more precise. | Курс допоміг мені ще краще налаштувати агентів: вони витрачають менше токенів, а робота стала чіткішою. |
  | `courseVerify` | Verify on Claude Academy | Перевірити на Claude Academy |
  URL: `https://academy.claude.com/verify/bbaa5bd422356f9752d446b5a9f035d7` (у `src/data/`, як інші зовнішні адреси). Без цифр і відсотків.
- **`data-testid`:** `ai-course`, `ai-course-link` (зі спеки).

## States
- Статичний контент: завантаження, помилок і порожніх станів немає.
- `home-ai-tile` hover: рамка 28%→50% `--accent`, підйом −3px, стрілка оранжева з поворотом 45° (як у всіх плиток). Focus-visible: системне кільце фокусу, як у інших `RouteLink`-плиток (без змін).
- `ai-course-link` hover: `.btn` → фон `--surface2`, −1px. Focus-visible: як у `.btn`.
- `ai-course` hover: стандартний `.card` (рамка `--line2`, −2px) — після ховеру рамка стає сірою; це прийнятно, як у `.aiCard`.
- Темна тема: ті самі токени, перевірено в `mockup-ua-dark.html`.
- Довгий текст: UA заголовок плитки — «Моя команда AI-агентів» (коротша форма, щоб на 1280 не було переносу всередині «AI-агентів»); мета курсу на плитці може переноситись на 2 рядки на 721–900 — допустимо.

## Motion
Нового руху немає. Плитка агентів і картка курсу мають `ui.reveal` як сусіди. Reduced motion — як усюди (без анімацій).

## Accessibility
Контраст (перевірено): `--accent-text` #1a4fc0 на тонованому фоні #f7f9fe — 6.82:1; dark #86b4ff на #121419 — 8.76:1; `--faint` #61656f на білому — 5.83:1, dark #8c909b на #121419 — 5.77:1; `--muted` #4d515c на білому — 7.93:1.
Колір не єдиний сигнал: лейбл «Built by me» каже словами. Іконки декоративні (`aria-hidden`). Кнопка перевірки 44 px високою. У плитці-посиланні немає вкладених інтерактивних елементів.

## Visual acceptance
- V-1: На ширині 1280 `home-ai-tile` стоїть у тому самому ряду, що й обидві `home-work-tile`, третьою справа, з тією ж висотою і шириною (±2 px), що й `home-work-tile`.
- V-2: Рамка `home-ai-tile` синя (`--accent` 28%), а не сіра; лейбл над заголовком синього кольору (`--accent-text`: light #1a4fc0, dark #86b4ff) з ромбиком 7×7 перед текстом «Built by me» / «Моя розробка».
- V-3: Усередині `home-ai-tile` внизу є `home-ai-course`: кружок 32×32 з галочкою, текст «Claude Code in action», під ним mono-рядок «Anthropic course · completed» / «Курс Anthropic · пройдено»; над ним тонка лінія-роздільник.
- V-4: На `/` немає чипів міні-схеми (`.mf`) і немає плитки з текстом «AI Chat».
- V-5: На 1280 `home-stack-tile` — одна смуга на всю ширину сітки (ширина = ширині ряду робіт ±2 px), висота ≤ 90 px; лейбл зліва, теги в один ряд, стрілка-кружок справа.
- V-6: На 1000 і 860: ряд робіт 3 × рівні плитки, далі Stack і Contact по половині ширини, далі CTA на всю ширину; на 390 усі плитки на всю ширину. Жодних порожніх клітинок і горизонтального скролу на 390 / 860 / 1000 / 1280.
- V-7: На `/about#ai` блок `ai-course` стоїть одразу під трьома `ai-card` (відступ 16 px) і над рядком Tools; синя рамка, печатка 56×56 з галочкою зліва, кнопка `ai-course-link` 44 px справа (на 390 — під текстом на всю ширину).
- V-8: `ai-course` показує «Claude Code in action», «Claude Academy» і дату «Dec 8, 2026» / «8 грудня 2026»; назва курсу однакова в обох мовах.
- V-9: Темна тема: плитка агентів і блок курсу мають синє тонування в правому верхньому куті, текст читається (немає світлих плям на темному фоні).

## Open points
- ASSUMPTION: лейбл плитки змінено з «How I build» на «Built by me» / «Моя розробка», а заголовок — на «My own team of AI agents» / «Моя команда AI-агентів», щоб чітко сказати «я це зробив».
- ASSUMPTION: міні-схема (5 чипів) з головної прибирається; тести, що чекають 5 `mf`, оновити (dictionary.test.ts:47, App.test.tsx ~:207-221, e2e portfolio-pages.spec.ts:162-163).
- ASSUMPTION: без логотипу Anthropic/Claude (бренд-ресурс; лише текст і наявна `CheckIcon`).
- ASSUMPTION: на десктопі Stack став смугою на 12 колонок — найпростіший спосіб закрити дірку після переїзду плитки агентів без зміни CTA і Contact.
- e2e `nav-burger-layout.spec.ts:232-250` перевіряє геометрію `home-ai-tile` (зараз span 8) — оновити під span 4 / ряд робіт.
- NEW_DEPENDENCY: немає.
