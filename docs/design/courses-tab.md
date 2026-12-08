# Design: Вкладка «Курси та сертифікати»

- **Task id:** courses-tab
- **Platforms:** web
- **Mockup:** `docs/design/courses-tab/mockup.html` (EN, потім UA; темна тема — через системну схему). Скріншоти: `.pipeline/courses-tab/design-shots/mock-*.png`, `mock2-*-dark.png`.

## Summary
Рекрутер або замовник відкриває `/courses`, щоб побачити, чого я вчусь, і за секунду перевірити сертифікат. Відчуття — «перевірено і застосовано»: синя печатка = справжній сертифікат, оранжевий блок = що курс реально змінив у роботі. Ідея: спокійні картки-«дипломи» у стилі наявних `.card`, де головне — назва курсу, а результат виділено тим самим оранжевим, що й Result у кейсах Work.
Що було не так: курс висів на About і на плитці агентів, змішуючи «що я вмію» з «що я вивчав»; другий курс додати не було куди.

## Tokens
Нових токенів немає. Нові лише комбінації наявних (позначено NEW).
| Role | Token / value | Where used | New? |
|---|---|---|---|
| Поверхня картки | `.card`: `--surface`, рамка 1px `--line` (ховер `--line2`), radius 24, `--shadow` | `course-<id>` | ні |
| Печатка «перевірено» | 48×48, radius 14, фон `--accent-soft`, рамка 1px `color-mix(in oklab, var(--accent) 35%, transparent)`, `CheckIcon` 22 px `--accent-text` | печатка картки | ні (як старий `.courseSeal`, менша) |
| Видавець | `.lbl` кольору `--accent-text` | над назвою | ні |
| Блок результату — рамка | `color-mix(in oklab, var(--accent2) 28%, transparent)` | `course-<id>-result` | NEW комбінація (формула як у `.tAi`, але оранжева) |
| Блок результату — фон | `linear-gradient(90deg, var(--accent2-soft), transparent 70%), var(--surface)` | `course-<id>-result` | NEW комбінація |
| Лейбл результату | `.lbl` кольору `--accent2-text` + ромбик 7×7, radius 2, rotate 45°, `--accent2` | `course-<id>-result` | ні (як `.resLbl` + ромбик `.tAi`) |
| Текст | `--text` (назва, результат, значення дат), `--muted` (опис), `--faint` (підписи дат) | картка | ні |

Типографіка (лише наявні ролі): видавець `.lbl` mono 11.5/1 500 uppercase; назва `.h3` 26/1.18 600 (≤620 px картки — 22); дати mono 12.5/1.4 500 (підпис `--faint`, значення `--text`); опис 16/1.6 `--muted`, max 62ch; текст результату 16/1.55 `--text`, max 62ch; теги навичок `.tag` (mono 12, 28 px). Іконки: `CheckIcon` 22, `ArrowUpRightIcon` 14 (зовнішнє), `ArrowRightIcon` 15 (внутрішнє). Відступи: 4/8/12/14/16/20/24/32/36.

## Screens

### Сторінка Courses (`/courses`, `src/pages/CoursesPage.tsx` + `CoursesPage.module.scss`)
- **Layout:** як Work: `ui.pg` (`data-testid="page-courses"`) → `section.ui.pageHead` (з `ui.pageGlow`) → `ui.wrap` зі списком карток → `CtaBand` з `primary={{ href: EMAIL_HREF, label: t.emailMe }}` (як на Work, margin-top 96 / 72 на phone вже в компоненті).
  - Шапка: `div.ui.eyebrow` (`ui.rise ui.d1`) = `t.navCourses`; `h1.ui.h1` (`rise d2`) = `{coursesTitleA} <span class="ui.em">{coursesTitleB}</span>`; `p.ui.lead` (`rise d3`).
  - Список: `div.list` — flex column, gap 16. Сортування за датою видачі, новіші першими.
- **Картка курсу** (`article.ui.card.course.ui.reveal`, `id={course.id}`, клас `ui.anchor`, `data-testid="course-<id>"`):
  ```
  ≥621 px (ширина картки):            ≤620 px:
  [seal 48][видавець / назва / дати][Сертифікат ↗]   [seal 40][видавець / назва / дати]
  [      ][опис                                   ]   [опис                           ]
  [      ][Skills  tag tag tag …                  ]   [Skills / теги                  ]
  [      ][┌ ◆ WHAT I BUILT WITH IT ─────────────┐ ]   [┌ результат ─────────────────┐ ]
  [      ][│ текст · See the agent team →        │ ]   [└────────────────────────────┘ ]
  [      ][└─────────────────────────────────────┘ ]   [   View certificate ↗  (100%)  ]
  ```
  - `.course`: `container: course / inline-size; padding: 32px 36px`.
  - Внутрішня сітка `.cGrid`: `grid-template-columns: 48px minmax(0,1fr) auto; grid-template-areas: "seal head cert" ". body body"; column-gap 20; row-gap 20; align-items: start`.
  - `@container course (max-width: 620px)`: `.course` padding `22px 20px`; сітка `40px minmax(0,1fr)`, areas `"seal head" "body body" "cert cert"`, column-gap 14, row-gap 16; печатка 40×40 radius 12; назва 22 px; кнопка сертифіката `width: 100%`; тіло gap 16; результат padding `16px 18px 8px`.
  - **Заголовок** `.cTitle` (flex column, gap 8, padding-top 2): `span.ui.lbl` видавець (`--accent-text`) → `h3.ui.h3` назва (26 px, не перекладається) → `dl.dates` (flex wrap, column-gap 20, row-gap 6, mono 12.5/1.4): пари `div > dt + dd` з gap 6 — «Issued <дата>», і лише коли є `expiresAt` — «Valid until <дата>». `dd` margin 0, колір `--text`.
  - **Кнопка сертифіката** `a.ui.btn.ui.sm` (44 px, radius 10, нейтральна) + `ArrowUpRightIcon`, `href = certificateUrl`, `externalLinkProps`, `data-testid="course-<id>-certificate"`, `aria-label` = `{certAria}` (див. Copy). Не рендериться, якщо `!isRenderableHref(url)`.
  - **Тіло** `.cBody` (flex column, gap 20): `p.desc` → рядок навичок (лише якщо є: `div.skills` flex wrap, gap 14, align center: `span.ui.lbl` + `div.ui.tags` з `span.ui.tag`) → блок результату (лише якщо є).
  - **Блок результату** `div.result` (`data-testid="course-<id>-result"`): padding `20px 24px 12px`, radius 16, рамка й фон — див. Tokens. Усередині: лейбл `.lbl` з ромбиком (inline-flex, gap 8) → `p` 16/1.55 `--text`, margin `12px 0 4px` → посилання `.ui.lnk` з `margin-left: -10px` (текст вирівняний з текстом блоку), `data-testid="course-<id>-result-link"`:
    - внутрішнє (`kind: 'internal'`) — `RouteLink to={path}` + `ArrowRightIcon` (15), та сама вкладка;
    - зовнішнє (`kind: 'external'`) — `<a>` + `externalLinkProps` + `ArrowUpRightIcon` (14), нова вкладка.
    - Порожній/небезпечний href → посилання немає, текст лишається.
- **Хедер** (`Header.module.scss`): пункт `Courses`/`Курси` 4-м у `NAV_ITEMS`. NEW правило `@include tablet` (901–1100): `.nav { margin-left: 4px; gap: 2px }`, `.nav a { padding: 12px 10px }`, `.nav a.on::after { left: 10px; right: 10px }`. Перевірено в макеті: UA на 920 px вміщається з повною кнопкою «Завантажити CV». Бургер (≤900) без змін — пункт береться з `NAV_ITEMS`.
- **About, `section-ai`:** картку курсу прибрано. У рядку `.tools` після тегів — `a.ui.btn.ui.sm.repo` + `ArrowUpRightIcon`, `externalLinkProps`, `data-testid="ai-repo-link"`; `.repo { margin-left: auto }`, на phone `margin-left: 0; width: 100%` (рядок переноситься, кнопка на всю ширину).
- **Home, плитка агентів:** нижній блок курсу (`home-ai-course`) прибрано; плитка тримає висоту через наявний `min-height: 250px`, без порожнього бордера внизу.
- **Responsive:** 1280 — як на макеті; 920 — те саме, навички переносяться на два рядки; 390 — шапка 48/40, h1 44, картки в режимі ≤620, кнопка сертифіката внизу картки на всю ширину. Горизонтального скролу немає (аудит макета: 0 помилок на 390/920/1280).
- **Copy** (нові ключі словника; EN / UA):
  | Ключ | EN | UA |
  |---|---|---|
  | `titles.courses` | Courses — Bohdan Hnidenko | Курси — Богдан Гніденко |
  | `navCourses` | Courses | Курси |
  | `coursesTitleA` / `coursesTitleB` | Courses & / certificates | Курси та / сертифікати |
  | `coursesLead` | What I study, with certificates you can verify, and what each course changed in my work. | Що я вивчаю: сертифікати, які можна перевірити, і що кожен курс змінив у моїй роботі. |
  | `courseIssued` | Issued | Видано |
  | `courseValidUntil` | Valid until | Діє до |
  | `courseSkills` | Skills | Навички |
  | `courseResult` | What I built with it | Що я зробив завдяки курсу |
  | `courseCertificate` | View certificate | Переглянути сертифікат |
  | `courseCertificateAria` | View certificate: {title} (opens in a new tab) | Переглянути сертифікат: {title} (відкриється в новій вкладці) |
  | `aiRepo` | Agent team repository on GitHub | Репозиторій команди агентів на GitHub |
  Тексти курсів (опис, навички, результат, підпис посилання) — дослівно зі специфікації. Видавець: `Claude Academy · Anthropic`, `OpenAI Academy` (не перекладається). Дати: `Intl.DateTimeFormat(lang === 'ua' ? 'uk-UA' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })` → «December 8, 2026» / «8 грудня 2026 р.»; дату з рядка `YYYY-MM-DD` парсити як локальну (не UTC), щоб не зсунулась на день.
- **`data-testid`:** зі специфікації без змін (`page-courses`, `nav-link-courses`, `mmenu-link-courses`, `course-<id>`, `course-<id>-certificate`, `course-<id>-result`, `course-<id>-result-link`, `ai-repo-link`). Нових немає.

## States
- **Default:** як у макеті. Сторінка статична: loading/error/success немає.
- **Hover:** картка — наявний `.card:hover` (рамка `--line2`, −2px); кнопка сертифіката — `.btn:hover` (`--surface2`, −1px); посилання результату — `.lnk:hover` (фон `--surface2`, текст і стрілка `--accent2-text`, стрілка +3px).
- **Focus:** глобальний `:focus-visible` проєкту на всіх посиланнях; у блоці результату обвідка не обрізається (без `overflow: hidden` на `.result` і `.course`).
- **Необовʼязкові поля:** немає `expiresAt` → лише «Issued»; немає навичок → рядка `Skills` немає; немає результату → блоку немає, і після опису нічого не лишається (без порожнього відступу, бо gap між реальними дітьми).
- **Порожній список:** не досягається (дані статичні); якщо масив порожній — список не рендериться, CtaBand лишається.
- **Довгий текст:** назва переноситься (`text-wrap: balance` не потрібен; `min-width: 0` у `.cTitle`); кнопка сертифіката `white-space: nowrap`, на ≤620 — на всю ширину; UA-теги переносяться через `flex-wrap`.
- **Dark/light:** лише токени; перевірено обидві теми.

## Motion
- Шапка: наявні `.rise .d1–.d3`; картки й CtaBand: `.reveal` (scroll-driven). Ховери — наявні 200–350 ms `$ease-out`. Нічого нового. При `prefers-reduced-motion: reduce` — без анімацій (наявний міксин `motion`).
- Перехід за `/about#ai` — наявна логіка прокрутки до якоря (`.anchor` scroll-margin).

## Accessibility
- Контраст: видавець `--accent-text` на `--surface` 7.18:1 (light) / 8.76:1 (dark); лейбл результату `--accent2-text` на тонованому фоні 4.75:1 / 8.15:1; підписи дат `--faint` 5.83:1 / 5.77:1; опис `--muted` ≥ 7:1.
- Цілі: кнопка сертифіката 44 px, посилання результату 44 px, кнопка репозиторію 44 px, пункти меню 44+ px.
- Семантика: картка `article` з `h3`; дати — `dl/dt/dd`; печатка `aria-hidden`; кнопки сертифікатів мають різний `aria-label` (назва курсу), бо видимий текст однаковий.
- Порядок фокусу: меню → (картка 1) сертифікат → посилання результату → (картка 2) сертифікат → CtaBand. На ≤620 кнопка сертифіката візуально внизу картки, але в DOM стоїть після заголовка — це прийнятно (фокус іде зверху вниз у межах картки); якщо розробник хоче точного збігу, можна поставити її в DOM після `.cBody` — сітка з `grid-template-areas` дає той самий вигляд.
- Масштаб тексту 200%: сітка картки переходить у вузький режим за container query, без обрізання.

## Visual acceptance
- V-1: На `/courses` (1280 px) картки курсу — `.card` radius 24, padding 32/36, gap між картками 16 px; `Claude Code in action` перша.
- V-2: Печатка картки 48×48 px (на картці ≤620 px — 40×40), radius 14, синя галочка (`--accent-text`) на `--accent-soft`; видавець над назвою — mono uppercase синього кольору.
- V-3: Назва курсу 26 px / 600 (на 390 px — 22 px); під нею рядок дат mono 12.5 px: «Issued December 8, 2026» (EN) / «Видано 8 грудня 2026 р.» (UA); у `AI Foundations` поруч «Valid until June 7, 2027» / «Діє до 7 червня 2027 р.».
- V-4: Кнопка «View certificate ↗» / «Переглянути сертифікат ↗» — 44 px, radius 10, нейтральна (не оранжева); на ≥621 px картки праворуч від назви, на 390 px — остання в картці на всю ширину.
- V-5: Блок результату `Claude Code in action`: radius 16, оранжева тонка рамка й оранжеве тонування зліва, лейбл «◆ WHAT I BUILT WITH IT» / «◆ ЩО Я ЗРОБИВ ЗАВДЯКИ КУРСУ» оранжевим, текст `--text`, посилання «See the agent team →» з прямою стрілкою (не діагональною).
- V-6: У `AI Foundations` під описом рядок «SKILLS» + 5 тегів `.tag` 28 px; блоку результату і порожнього місця під тегами немає.
- V-7: Хедер на 920 px в UA: п'ять пунктів «Головна, Роботи, Про мене, Курси, Контакти» і повна кнопка «Завантажити CV» в одному рядку без переносу й перекриття; активний «Курси» з оранжевим підкресленням.
- V-8: На About у рядку «Tools» праворуч кнопка «Agent team repository on GitHub ↗» 44 px (на 390 px — окремим рядком на всю ширину); картки курсу на About і блоку курсу на плитці агентів на головній немає.
- V-9: Без горизонтального скролу на 360, 390, 920, 1280, 1440 px; світла і темна тема використовують лише токени.

## Open points
- ASSUMPTIONS: заголовок «Courses & certificates» / «Курси та сертифікати» і лід-текст; підпис результату «What I built with it»; кнопка сертифіката нейтральна (оранжевий лишається тільки для CTA і результату); CtaBand з «Email me» внизу, як на Work; печатка синя (= «перевірено»), результат оранжевий (= як Result у кейсах); формат дат — повна назва місяця; щільніша навігація на 901–1100 px.
- Картка має `id={course.id}` з `ui.anchor` — щоб у майбутньому можна було послатися на конкретний курс (`/courses#claude-code-in-action`); testid не змінюється.
- Для специфікації: додати V-1…V-9 як критерії; нових testid немає; нові i18n-ключі — у таблиці Copy.
- NEW_DEPENDENCY: немає. Нових шрифтів і іконок немає.
