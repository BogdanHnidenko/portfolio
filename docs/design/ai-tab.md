# Design: Вкладка AI

- **Task id:** ai-tab
- **Platforms:** web
- **Mockup:** `docs/design/ai-tab/mockup.html` (перемикачі мови й теми в хедері працюють; `?lang=ua`, `?theme=dark`). Стилі проєкту в ньому скомпільовані без змін, нові лежать окремим блоком `NEW` і є точним джерелом CSS. Останній фрагмент унизу — примітка для `/work`, не частина `/ai`.

## Summary
Рекрутер або замовник відкриває `/ai`, щоб зрозуміти, чи людина справді працює з AI. Сторінка має переконати доказами: схема команди, випущений застосунок, історія однієї автоматизації з цифрами, сертифікати. Головна дія — перейти до FieldQuote.
Ідея: «було → стало» тією самою лінією з трьох точок, що й у кейсах Work, а під нею два чесні графіки, де нова версія майже зникає поруч зі старою. Сірий = як було, оранжевий = результат, синій = агенти й захист.

## Tokens
Нових кольорів, шрифтів і залежностей немає.
| Role | Token / value | Where used | New? |
|---|---|---|---|
| Лейбл агента | `.grpDot` кольору `--accent` + `.lbl` кольору `--accent-text` | над назвою кожної частини | ні (як `.aiK`) |
| Панель | `--surface`, 1px `--line`, radius 24, `--shadow`, padding 32/36 (телефон 22/20) | історія, порівняння | ні (як `.toolbox`, без підйому на ховері) |
| Панель результату | рамка `color-mix(in oklab, var(--accent2) 28%, transparent)`, фон `linear-gradient(90deg, var(--accent2-soft), transparent 70%), var(--surface)` | «Зроблено з цими агентами» | ні (як `.result` курсу) |
| Панель захисту | рамка `color-mix(in oklab, var(--accent) 28%, transparent)`, фон `radial-gradient(130% 100% at 100% 0%, var(--accent-soft), transparent 62%), var(--surface)` | захист | ні (як `.tAi`) |
| Смуга «було» | `--faint`; діапазон — той самий колір, opacity .45 | графіки | NEW: графіків на сайті ще не було |
| Смуга «стало» | `--accent2`; діапазон — opacity .45 | графіки | NEW, та сама причина |
| Доріжка смуги | без заливки, `box-shadow: inset 0 0 0 1px var(--line2)` | графіки | NEW. Заливка `--surface2` дала б контраст смуги лише 2.8:1 |

Типографіка: `.h1`, `.h2`, `.h3` (26, телефон 22), `.lead`, `.p`; заголовок панелі 20/1.25 600; заголовок кроку й графіка 18/1.3 600; текст 16/1.55; пункти захисту 15/1.45; примітка 14/1.5; число ~1 — 48/1 600; числа графіка 24/1.1 600 `tabular-nums`; підпис під назвою рядка mono 12/1.4 500.
Відступи: між частинами агентів 88 (телефон 72), між панелями 16, від заголовка секції до вмісту 56 (телефон 40).
Іконки: наявні `ArrowRightIcon`, `ArrowUpRightIcon`, `CheckIcon`, `LockIcon` (додати необовʼязковий `size`, типово 18; тут 22).

## Screens

### `/ai`, `page-ai`
```
шапка: AI / AI in my work / lead / [Agents] [Courses & certificates]
── 01 Agents  (#agents) ─────────────────────────────
◆ DEVELOPMENT TEAM                      [Repository ↗]
AiFlow
[ ~1 week | FieldQuote + 3 посилання | More about → ]
◆ DAILY AUTOMATION                      [Repository ↗]
[ ○ Before ───── ○ The move ───── ● Now ]
[ токени + вартість + примітка   7fr ][ захист   5fr ]
── 02 Courses (#courses) ────────────────────────────
4 × CourseCard, CtaBand
```
- **Шапка:** `ui.pageHead` + `ui.pageGlow`, як на Work. Під lead (28 px) два `.btn.sm` з gap 10: якорі `#agents`, `#courses`. Вони потрібні, бо курси втратили свій пункт меню й стоять далеко внизу. Оранжевої кнопки тут немає.
- **Секції:** `ui.sec ui.anchor`, eyebrow `01` / `02` як на About (`SectionEyebrow` винести в спільний компонент), потім `.h2`.
- **Шапка частини** (`.partHead`): сітка `minmax(0,1fr) auto`, gap 32. Ліворуч лейбл, через 14 px `h3`, через 12 px текст (max 62ch). Праворуч `.btn.sm` репозиторію з `margin-top: 26px`, на рівні `h3`.

#### Команда розробки, `agent-team`
- `AiFlow` без змін усередині; лише `margin-top: 28px` замість 40 на цій сторінці.
- **Панель FieldQuote** (`agent-team-built`, NEW testid): `margin-top: 16px`, сітка `auto minmax(0,1fr) auto`, column-gap 40, вирівнювання по центру. Колонки: лейбл `--accent2-text` і через 12 px «~1» 48 px з одиницею 22/500 `--muted`; `h4` + текст (max 52ch) + ряд із трьох `.lnk` `agent-team-app-link` (App Store, Google Play, fieldquote.org; `ArrowUpRightIcon`, нова вкладка, відʼємний лівий відступ −10); `.btn` 48 px `agent-team-fieldquote-link` на `/work#work-apps` (`RouteLink`, `ArrowRightIcon`). Кнопка нейтральна: оранжевий тут уже означає «результат».

#### Gmail → Telegram, `agent-gmail`
- **Історія** (`agent-gmail-story`): панель, усередині `<ol>` із трьох кроків. Лінія, точки 9 px і кольори — як `.steps` у `CaseCard`: 1 — контур `--faint`, 2 — контур `--accent`, 3 — заливка `--accent2`, лейбл `--accent2-text`, текст `--text`. У кроці: лейбл, 12 px, `h4` 18, 8 px, текст, 14 px, теги `.tag`.
- **Порівняння** (`agent-gmail-compare`): два `<figure>` з `<figcaption>` і `<dl>`, між ними лінія й по 28 px. Рядок: назва ліворуч, число праворуч, через 8 px смуга 12 px, radius 4, `aria-hidden`. Шкала лінійна від нуля, 100% = найбільше значення графіка:

| Рядок | Число | Суцільна смуга | Світліший діапазон до |
|---|---|---|---|
| Claude + Sonnet, токени | `250K–300K` | 83.3% | 100% |
| Python + Luna, токени | `7K–10K` | 2.3% | 3.3% |
| Claude + Sonnet, вартість | `$0.50` | 100% | — |
| Python + Luna, вартість | `$0.0007` | 0.14%, `min-width: 4px` | — |

  Чотири px для $0.0007 — свідоме відхилення від масштабу, інакше смуги не видно; точне значення дає число. Числа «стало» — `--accent2-text`. Коефіцієнтів на кшталт «у 700 разів» не додавати: моделі різні, вихідні токени не враховано.
- **Примітка** (`agent-gmail-compare-note`): усередині тієї ж панелі, 14 px `--muted`, лінія зверху.
- **Захист** (`agent-gmail-safety`, NEW testid): плашка 48×48 radius 14 із `LockIcon` (кольори як `.seal` курсу), 20 px, `h4`, текст, список із 4 пунктів. Пункт: `CheckIcon` 16 `--accent-text`, gap 12, padding 14/0, лінія зверху; список розтягується (`flex: 1`), щоб заповнити висоту сусідньої панелі.

#### Курси, `section-courses`
Eyebrow, `.h2`, `.lead` з наявних ключів `courses*`; список через 40 px (телефон 28), gap 16. `CourseCard` без змін. `CtaBand` стоїть у цій самій секції після списку, головна кнопка «Email me».

### `/work`, картка FieldQuote
Під `FieldQuoteActions` рядок `.agentsNote`: padding 8/14/8/16, radius 12, фон `--accent-soft`, рамка `color-mix(in oklab, var(--accent) 22%, transparent)` (як `.proof`), текст 14/1.45, праворуч `.lnk` `work-fieldquote-agents-link` на `/ai#agents` з `ArrowRightIcon`. Коли не вміщується, посилання переходить на новий рядок.

### `/about#ai`, картка автоматизації
Вигляд той самий, змінюються `text` і `tags` (тексти нижче). `proof`, назва й посилання лишаються.

### Responsive
| Ширина `page` | Що змінюється |
|---|---|
| ≤1100 | панель FieldQuote: 2 колонки, кнопка під посиланнями (`margin-top: 20px`) |
| ≤900 | порівняння й захист одне під одним |
| ≤720 | репозиторій під текстом; панель FieldQuote в 1 колонку з row-gap 20, кнопка на всю ширину, `min-height: 48px`, текст може переноситися |
| історія, контейнер <760 | кроки вертикально, лінія ліворуч, gap 28 |

### Copy
| Місце | EN | UA |
|---|---|---|
| title вкладки | AI — Bohdan Hnidenko | AI — Богдан Гніденко |
| меню, eyebrow шапки | AI | AI |
| h1 (A + `.em`) | AI in *my work* | AI у *моїй роботі* |
| lead | Two agent setups I built and use myself, what they helped me ship, and the AI courses behind them. | Дві агентні системи, які я зробив і використовую сам, що я з ними випустив і AI-курси, які за цим стоять. |
| якорі | Agents · Courses & certificates | Агенти · Курси та сертифікати |
| eyebrow 01 / 02 | Agents / Courses | Агенти / Курси |
| h2 агентів | Agents I built *for myself* | Агенти, яких я зробив *для себе* |
| команда: лейбл | Development team | Команда розробки |
| команда: h3 | Six agents that build software with me | Шість агентів, які розробляють разом зі мною |
| команда: текст | It runs in Claude Code. The orchestrator plans, three developers build, the pre-tester reviews and the QA agent tests. | Команда працює в Claude Code. Оркестратор планує, троє розробників пишуть код, пре-тестер робить рев’ю, QA-агент тестує. |
| репозиторій (обидва) | Repository on GitHub | Репозиторій на GitHub |
| FieldQuote: лейбл | Built with these agents | Зроблено з цими агентами |
| FieldQuote: число | ~1 week | ~1 тиждень |
| FieldQuote: h4 | FieldQuote, from zero to MVP | FieldQuote: від нуля до MVP |
| FieldQuote: текст | My own app for contractors: quotes, invoices and client signatures, even offline. Now live in both stores. | Мій застосунок для контракторів: кошториси, інвойси та підписи клієнтів, навіть офлайн. Уже в обох сторах. |
| FieldQuote: посилання | App Store · Google Play · fieldquote.org | ті самі |
| FieldQuote: кнопка | More about FieldQuote | Дізнатись більше про FieldQuote |
| Gmail: лейбл | Daily automation | Щоденна автоматизація |
| Gmail: h3 | Gmail → Telegram digest | Дайджест Gmail → Telegram |
| Gmail: текст | Every day it sorts my inbox into groups and sends me the result in Telegram. I have built it twice, and the second version works very differently. | Щодня сортує мою пошту за групами й надсилає результат у Telegram. Я робив його двічі, і друга версія працює зовсім інакше. |
| крок 1 | Before / A scheduled chat in Claude Code | Раніше / Запланований чат у Claude Code |
| крок 1: текст | Sonnet 5.5 did all the work. Haiku didn’t have enough context for this much data, and I didn’t quite trust it with my mail. | Усе виконувала модель Sonnet 5.5. Haiku не вистачало контексту на такий обсяг даних, та й пошту я йому не надто довіряв. |
| крок 2 | The move / My own server | Переїзд / Власний сервер |
| крок 2: текст | I set up Hermes Agent, a harness for running agents, on my server and rebuilt the digest there. | Я розгорнув на своєму сервері Hermes Agent, harness-систему для агентів, і переробив дайджест уже там. |
| крок 3 | Now / Python first, then the model | Тепер / Спочатку Python, потім модель |
| крок 3: текст | A Python script collects the mail and prepares the data I need. OpenAI’s Luna only reviews it and sorts it into my groups. | Python-скрипт збирає листи й готує потрібні мені дані. Luna від OpenAI лише переглядає їх і сортує за моїми групами. |
| теги кроків 1 / 2 / 3 | Claude Code, Sonnet 5.5 / Hermes Agent / Python, gpt-6-luna | ті самі |
| графік 1 | Input tokens per run | Вхідні токени за запуск |
| графік 2 | Estimated API cost per run | Оцінка вартості API за запуск |
| рядки | Claude (cloud) + Sonnet · Python + Luna | Claude (хмара) + Sonnet · Python + Luna |
| підпис: Claude, токени | mostly cached | переважно кешовані |
| підпис: Luna, вартість | input tokens only | лише вхідні токени |
| примітка | Rough estimates from my own runs, not a benchmark: the models and input lengths differ. The $0.0007 counts input tokens only. | Це приблизні оцінки з моїх запусків, а не бенчмарк: моделі й довжина входу різні. $0.0007 враховує лише вхідні токени. |
| захист: h4 | Emails can’t give it orders | Лист не може ним командувати |
| захист: текст | I added protection against prompt injection, so an email with code or a prompt inside can’t do me harm. | Я додав захист від prompt injection, щоб лист із кодом чи промптом усередині не міг мені нашкодити. |
| захист 1 | The mailbox is opened read-only | Пошта відкривається лише на читання |
| захист 2 | Python cleans and trims every email and hides one-time codes | Python чистить і обрізає кожен лист та приховує одноразові коди |
| захист 3 | The model has to answer in a strict JSON format | Модель мусить відповідати у строгому форматі JSON |
| захист 4 | Code checks the answer before I see it | Код перевіряє відповідь, перш ніж я її побачу |
| Work: примітка | Built with my own team of AI agents. | Зроблено з моєю командою AI-агентів. |
| Work: посилання | Meet the agents | Познайомитися з агентами |
| About: `text` картки | A Python script on my server collects the mail and prepares the data. OpenAI’s Luna only sorts it, and the digest arrives in Telegram. | Python-скрипт на моєму сервері збирає листи й готує дані. Luna від OpenAI лише сортує їх, і дайджест приходить у Telegram. |
| About: `tags` картки | Python, OpenAI Luna, Telegram Bot API | ті самі |

## States
Контент статичний: завантаження, помилок і порожнього стану немає.
- **Default / hover / pressed:** `.btn`, `.lnk` — наявні стилі. Панелі не клікабельні, тож не піднімаються.
- **Focus:** глобальна обвідка 2 px `--accent2-text`, offset 3. Не ставити `overflow: hidden` на панелі, щоб її не обрізати.
- **Меню:** «AI» активний на `/ai` (наявне підкреслення), зокрема після редиректу з `/courses`.
- **Довгий текст:** нічого не обрізається; назва рядка графіка переноситься, число завжди в один рядок.
- **Теми:** обидві, лише через токени.

## Motion
Наявні `.rise` у шапці та `.reveal` для панелей; імпульси `AiFlow` як зараз. Смуги графіка не анімуються: дані мають бути видимі одразу. При `prefers-reduced-motion` усе статичне.

## Accessibility
- Контраст, світла / темна: `--muted` на `--surface` 7.9 / 7.9; `--faint` 5.8 / 5.8; `--accent2-text` 5.2 / 8.5; оранжева смуга на панелі 3.1 / понад 6.6; `--accent-text` на панелі захисту 6.5 / 7.6.
- Числа — текст у `<dl>`; смуги приховані від скрінрідера; «було» і «стало» розрізняють назви рядків, не лише колір.
- Заголовки: h1 → h2 (секції) → h3 (частини, курси) → h4 (панелі, кроки).
- Зовнішні посилання: `externalLinkProps` і `aria-label` з `newTabAria`. Репозиторії мають однаковий видимий текст, тож у мітку додати назву: «Repository on GitHub: Development team». Посилання застосунку: «FieldQuote: App Store».
- Цілі натискання ≥ 44 px.

## Visual acceptance
- V-1: На 1280 px історія має 3 колонки з горизонтальною лінією; на 390 px кроки стоять вертикально, лінія ліворуч. Третя точка залита оранжевим, перші дві — контурні.
- V-2: На 1280 px порівняння й захист стоять поруч (7:5) й однакові за висотою; на ≤900 px — одне під одним.
- V-3: Видно всі чотири значення: `250K–300K`, `7K–10K`, `$0.50`, `$0.0007`; на 320 px кожне в один рядок і не обрізане.
- V-4: Смуги «Claude» займають усю ширину графіка й сірі; смуги «Python + Luna» оранжеві, вузькі (до 4% ширини) і видимі в обох темах.
- V-5: Примітка про оцінки стоїть у тій самій панелі, що й графіки, кегль 14 px.
- V-6: Панель FieldQuote має оранжеву рамку, число «~1 week» / «~1 тиждень» 48 px, три посилання на застосунок і кнопку висотою щонайменше 48 px.
- V-7: Панель захисту синя, з іконкою замка 48×48 і рівно 4 пунктами з галочками.
- V-8: На `/work` під кнопками FieldQuote є синій рядок із посиланням на агентів; він не виходить за картку на 320 px.
- V-9: На 320, 390, 768, 1024 і 1280 px немає горизонтального скролу в EN та UA, в обох темах.

## Open points
- ASSUMPTIONS: дві кнопки-якорі в шапці; окремі блоки захисту й тегів кроків; `gpt-6-luna` показано тегом, щоб назва не розривалася на дефісі.
- Факти про захист і токени звірено з README репозиторію `daily-gmail-agent`. Там сказано, що пароль застосунку Gmail дає повний доступ, а скрипт лише відкриває пошту на читання, тому формулювання саме «відкривається лише на читання».
- NEW_DEPENDENCY: немає.
