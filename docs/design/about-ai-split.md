# Design: About як підсумок, AI як повна розповідь

- **Task id:** about-ai-split
- **Platforms:** web
- **Mockup:** `docs/design/about-ai-split/mockup.html` + `#about-en`, `#about-ua`, `#ai-en`, `#ai-ua`. Зібраний зі справжніх сторінок і стилів; нове описане в останньому блоці `<style>`. Анімації в ньому вимкнені.

## Summary
Рекрутер за хвилину проходить About і з кожного висновку може перейти до доказів. Ідея: **висновок, а під ним однакова тиха кнопка-вказівник** на вкладку з подробицями. Оранжева кнопка на сторінці лишається одна: CV.
Що було не так: About показував ту саму схему, картки та сертифікати, що й AI, тож жодна зі сторінок не мала своєї ролі.

## Tokens
Нових кольорів, шрифтів, іконок і залежностей немає.
| Роль | Токен / значення | Де | New? |
|---|---|---|---|
| Кнопка-вказівник | `ui.btn ui.sm` + `ArrowRightIcon` 15 px | 3 посилання About | ні |
| Скляна панель | `@include glass`, radius 24 | тези, факти | ні |
| Розділювач | 1px `--line2` у панелях, `--line` на сторінці | тези, факти / інструменти | ні |
| Заголовок пункту | `$font-head` 20/1.25 600, −0.028em, `--text` | тези, назва панелі фактів | ні |
| Підпис факту | 16/1.35 600, −0.01em, `--text` | факти | ні |
| Текст | 16/1.55 (тези), 15/1.5 (факти), `--muted` | | ні |
| Лейбл | `ui.lbl` + `ui.grpDot` (`--faint`), gap 10 | тези | ні |

## Screens
### Меню (десктоп і мобільний ряд)
Лише порядок: Home, Work, AI, About, Contact. Стилі ті самі.

### About (`/about`)
Шапка, 01 Коротко, картки 02, вигляд посад 03, 05 Стек і CTA без змін вигляду.

**Кнопка-вказівник** (один клас `.more` на три місця): `RouteLink`, `ui.btn ui.sm`, текст + `ArrowRightIcon className={ui.arr}`. Висота 44, ліворуч, ширина за текстом. Відступ зверху 28 (≤720: 22). Остання у своїй секції.

| testid | Після | Куди | EN | UA |
|---|---|---|---|---|
| `about-results-link` | сітки результатів | `/work` | See the case studies | Переглянути кейси |
| `about-experience-link` | таймлайна `.tl` | `/work` | All projects | Усі проєкти |
| `about-ai-link` | панелі тез | `/ai` | More on my agents and courses | Більше про моїх агентів і курси |

**03 Досвід:** тексти чотирьох пунктів, що лишаються, не змінюються.

**04 AI** (`section-ai`, `id="ai"`): eyebrow і `h2` як зараз («How I build *with AI*» / «Як я будую *з AI*»). Лід `aiLead` прибрати: його повторює перша теза.
Панель тез: один `<ul data-build="takeaways">`, три `<li data-testid="about-ai-takeaway">`. Без підйому на ховері, пункти не клікабельні.
- Відступ від `h2` 40 (≤720: 28). 3 рівні колонки, padding панелі 36px 0, padding колонки 0 36px, між колонками вертикальна лінія `--line2`.
- ≤900: одна колонка, padding панелі 0 28px, пункту 28px 0, лінії горизонтальні. ≤720: 0 22px і 22px 0.
- Пункт: ромбик + лейбл; через 16 `h3` (`text-wrap: balance`); через 8 текст (`text-wrap: pretty`).

| # | Лейбл EN / UA | Заголовок EN / UA | Текст EN | Текст UA |
|---|---|---|---|---|
| 1 | Agent team / Команда агентів | Seven agents in Claude Code / Сім агентів у Claude Code | They plan, design, build, review and test, so a task goes from spec to tested code. | Планують, роблять дизайн, пишуть код, рев’ю й тести: від специфікації до протестованого коду. |
| 2 | Automation / Автоматизація | Daily Gmail → Telegram digest / Щоденний дайджест Gmail → Telegram | Python prepares my mail, OpenAI’s Luna sorts it, and the digest arrives in Telegram. | Python готує листи, Luna від OpenAI сортує їх, і дайджест приходить у Telegram. |
| 3 | Product / Продукт | FieldQuote MVP in ~1`NB`week / MVP FieldQuote за ~1`NB`тиждень | Built with the agent team instead of 1–2`NB`months. Now live in both stores. | З командою агентів замість 1–2`NB`місяців. Уже в обох сторах. |

У «1–2» після тире стоїть word joiner `\u2060`, інакше діапазон рветься на два рядки.

### AI (`/ai`)
Порядок у `section-agents`: шапка команди → схема → **факти** → «~1 week» → Gmail → **інструменти**.

**Факти команди** (`agent-team-proof`, в `AgentTeam` між `AiFlow` і `agent-team-built`): скляна панель без підйому, margin-top 16, padding 32/36 (≤720: 22/20), radius 24.
- `h4` «Under the hood» / «Як це влаштовано»; нижче `ul`: margin-top 24, padding-top 24, лінія `--line2` зверху (≤720: 18 і 20).
- Сітка 3 × 2, gap 28px 40px; ≤1100: 2 × 3; ≤720: 1 колонка, gap 20.
- `li`: 16px | 1fr, gap 12; `CheckIcon` 16, `--text`, margin-top 3, `aria-hidden`; підпис `h5`, через 4 текст.

| # | Підпис EN / UA | Текст EN | Текст UA |
|---|---|---|---|
| 1 | Fewer tokens / Менше токенів | Hooks and scoped rules replaced a single CLAUDE.md and cut token use. | Hooks і scoped rules замість одного CLAUDE.md зменшили витрату токенів. |
| 2 | No commit without checks / Без перевірок коміту не буде | A script refuses the commit until review, tests and checks pass. | Скрипт не дає закомітити, доки не пройдено рев’ю, тести й перевірки. |
| 3 | Limited access / Обмежений доступ | Hooks limit each agent’s file access and number of tool calls. | Hooks обмежують кожному агенту доступ до файлів і кількість викликів інструментів. |
| 4 | A security bug caught early / Вразливість знайдено вчасно | Review found a missing OAuth state check (CSRF) before release. | Рев’ю виявило відсутню перевірку OAuth state (CSRF) ще до релізу. |
| 5 | A screenshot of every mismatch / Скриншот кожної розбіжності | The QA agent runs end-to-end tests and captures what differs. | QA-агент проганяє end-to-end тести й фіксує все, що відрізняється. |
| 6 | Easy to set up / Легко встановити | The kit has its own installer and a local MCP server. | Команда має власний інсталятор і локальний MCP-сервер. |

**Gmail, крок «Now / Тепер»** (`aiPage.story[2].text`, замінити; до `STEP_TAGS[2]` додати `SQLite`):
- EN: A Python script collects the mail and prepares the data. OpenAI’s Luna only sorts it into urgent, work and finance. SQLite remembers what was sent, so a digest never arrives twice.
- UA: Python-скрипт збирає листи й готує дані. Luna від OpenAI лише сортує їх на термінові, робочі та фінанси. SQLite памʼятає надіслане, тож дайджест не приходить двічі.

Захист від prompt injection уже описаний у `agent-gmail-safety`, не додавати.

**Інструменти** (`ai-tools`): останній рядок секції, після `.parts`, не панель. Вигляд як `.stRow` зі Стеку: margin-top 56 (≤720: 40), padding 20px 0 (≤720: 18px 0), лінії `--line` зверху й знизу, сітка 240px | 1fr, gap 48 (≤720: 1 колонка, gap 12). Ліворуч `ui.lbl` з `name` групи `ai` («AI tools» / «AI-інструменти»), праворуч її 11 чипів: min-height 34, padding 6/13, mono 13/1.3, radius 17, перенос дозволено, `--text`.

## States
- **Кнопка-вказівник:** default `--glass-ctl`; hover `--glass-ctl-hover`, підйом 1 px, стрілка +3 px; active `--glass-ctl-press`, scale .97; focus-visible обвідка 2px `--accent2-text`, offset 2. Disabled і loading немає.
- **Панелі, факти, чипи:** лише default; курсор звичайний. Відблиск `data-glass` лишається.
- **Loading / error / empty:** немає, сторінки статичні. Якщо група `ai` порожня, `ai-tools` не рендерити.
- **Довгий текст:** нічого не обрізати, колонки й чипи ростуть у висоту; 360 px з UA перевірено.
- **Світла тема:** вимкнена прапорцем; усе на токенах, тож окремих стилів не треба.

## Motion
- Нові блоки мають `ui.reveal`, як сусідні. Ховер: 200–250 ms, `$ease-out` (вже в `ui.btn`). `data-tilt` не ставити: у панелях багато тексту.
- Збірка сторінки (`src/agentBuild/blocks.ts`): About — прибрати `ai-flow`, `ai-card`, `toolbox`, `ai-lead`; додати `['card', part('takeaways')]` і кнопки `['cta', …, true]` за їхніми testid. AI — додати `agent-team-proof` після `ai-flow` та `ai-tools` після `agent-gmail-safety`.
- Перехід About → AI тепер їде назад, AI → About вперед: це випливає з нового порядку.
- Reduced motion: усе видно одразу.

## Accessibility
- Контраст, темна: `--muted` на панелі 7.9:1, `--faint` 6.2:1, текст кнопки на ховері 11.7:1, обвідка фокуса 7.4:1. Світла: 7.9, 5.4, 14.5, 4.8.
- Усі цілі 44 px. Порядок Tab = порядок DOM.
- Тексти кнопок зрозумілі без контексту, `aria-label` не потрібен. Рівні: h2 → h3 (тези), h3 → h4 → h5 (факти). Ромбики й галочки `aria-hidden`.

## Visual acceptance
- V-1: На `/about` три кнопки `about-results-link`, `about-experience-link`, `about-ai-link` однакові: висота 44 px, стрілка праворуч, нейтральне скло, лівий край збігається з краєм вмісту секції. Оранжева лише кнопка CV (хедер і банер).
- V-2: Кнопка стоїть на 28 px нижче за свій блок (22 px на ≤720 px).
- V-3: На 1280 px три тези стоять в одній скляній панелі (radius 24) трьома рівними колонками з двома вертикальними лініями; на 768 і 390 px одна під одною з горизонтальними лініями.
- V-4: У `section-ai` на About немає ліда, схеми, чипів і сертифікатів: лише eyebrow, h2, панель і кнопка.
- V-5: На `/ai` `agent-team-proof` стоїть між схемою і панеллю «~1 week», має 6 фактів: 3 × 2 на 1280 px, 2 × 3 на 1024 і 768 px, 1 колонка на 390 px.
- V-6: `ai-tools` є останнім блоком секції агентів: рядок між двома лініями, без скляної панелі, 11 чипів заввишки щонайменше 34 px.
- V-7: Крок «Now / Тепер» згадує SQLite і має три теги: Python, gpt-6-luna, SQLite.
- V-8: UA на 360 і 390 px: немає горизонтального скролу, обрізаного тексту й розриву «1–2».

## Open points
- **ASSUMPTIONS:** факти команди мають 6 пунктів (інсталятор і MCP окремо), щоб сітка була без дірки; «reviewer» з About названо «review / рев’ю», бо на AI ця роль зветься пре-тестером; у крок «Now» також перенесено групи «термінові, робочі, фінанси», які були тільки на About; `aiLead` прибрано.
- Чипи AI є і в Стеку на About, і на AI: так вирішено специфікацією («Стек без змін»).
- Аудит мокапа показує накладання `.em` на сусідні рядки в `h1` сторінки AI: це наявний прозорий padding курсиву, літери не торкаються, поза задачею.
- NEW_DEPENDENCY: немає.
