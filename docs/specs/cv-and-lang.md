# Портфоліо під нове резюме та кнопка мови

- **Task id:** cv-and-lang
- **Services:** web (frontend)
- **Infra changes:** no
- **QA:** skip (користувач відмовився від тестувальника)

## 1. Goal
Сайт відповідає новому резюме, це резюме можна завантажити, а мова перемикається однією кнопкою.

**Джерело фактів:** `/Users/bohdanhnidenko/Downloads/Bohdan_Hnidenko_AI_Automation_Developer_CV.pdf`.
**Різниця між сайтом і резюме:** `.pipeline/cv-and-lang/context.md`, розділ «Content differences».

## 2. Service changes

### web (frontend)

#### A. Контент: ЛИШЕ ДОПОВНИТИ (обидві мови, `en.ts` і `ua.ts`)
Наявні деталі, яких немає в резюме (SSR/ISR, offline-first, PDF 5 мовами, «2 роки React», ChatGPT, Vuex, Webpack тощо), **не видаляти**. Нових фактів поза резюме не вигадувати, цифри брати з резюме.

1. Позиціонування (тут старе замінюється): `hl`, `titles.home`, `pitch`, `index.html` (title, meta description, UA title в інлайн-скрипті) → «AI Automation / AI Agent Developer · Python · Node.js · TypeScript». `pitch` починається з AI-агентів та автоматизацій на основі 3.5+ років full-stack; згадки React, Next.js, Vue.js лишаються.
2. `summary`: додати про AI-агентів (щоденний Python-агент для пошти, публічний multi-agent kit для Claude Code).
3. `jobs`: у першій позиції вказати, що вона паралельна зі SkyService до червня 2026; у SkyService додати пункти про інтеграції сторонніх POS API (пагінація, структурована обробка помилок) і Python (скрипти перерахунків, робота над API поряд з Node.js).
4. `aiCards`: Claude Team Kit — design-агент, власний installer, локальний MCP-сервер, скрипт не дає закомітити без review, тестів і перевірок, hooks обмежують доступ агентів. Gmail-агент — SQLite (без дубльованих відправок), сервер на AWS.
5. `stack` / `stackKey`: додати відсутні навички з розділу SKILLS резюме (Python, SQLite, API integrations, Docker, AWS, AI agents, multi-agent workflows, LLM integration (OpenAI, Claude), prompt engineering, MCP, Hermes Agent, prompt-injection protection, Telegram Bot API). Груп `stack` лишається 8.
6. Курси, освіта, телефон: без змін (освіту й телефон на сторінках не показувати).

#### B. Резюме для завантаження
- `public/cv.pdf` замінити байт-у-байт новим PDF (`cp`), шлях `/cv.pdf` не змінюється.
- `CV_FILENAME` = `Bohdan_Hnidenko_AI_Automation_Developer_CV.pdf`.

#### C. Кнопка мови
- Замість сегментованого перемикача EN/UA — одна кругла кнопка в стилі сусідньої кнопки теми (`.ibtn`), з написом **поточної** мови (`EN` / `UA`). Клік перемикає на іншу мову.
- Місця ті самі: хедер (десктоп) і бургер-меню.
- `aria-label` і `title`: дія мовою інтерфейсу, що містить видимий код (напр. «EN, switch to Ukrainian» / «UA, перемкнути на англійську»); тексти через `src/i18n`. `aria-pressed` не використовується.
- **`data-testid`:** `lang-toggle` (хедер), `menu-lang-toggle` (бургер). Старі `lang-en`, `lang-ua`, `menu-lang-en`, `menu-lang-ua` прибрати.
- Мертві стилі `.seg`, `.segGlass` прибрати, якщо більше ніде не використані.

## 3–4. Contracts, Infra
Немає.

## 5. Acceptance criteria
- AC-1: hero, title вкладки (EN і UA, включно з першим рендером) та meta description показують нове позиціонування.
- AC-2: факти з пунктів A2–A5 є на сайті обома мовами; наявні деталі не видалені.
- AC-3: усі CV-кнопки (`cv-header`, `cv-hero`, `band-primary`, `cv-contact`) завантажують новий PDF з новою назвою файлу.
- AC-4: `lang-toggle` / `menu-lang-toggle` показує поточну мову; клік змінює мову, напис, `html lang`, title; вибір зберігається після перезавантаження.
- AC-5: кнопка працює з клавіатури; верстка хедера й бургер-меню не ламається на вузьких і широких екранах.
- AC-6: unit-тести, lint, typecheck, build проходять; тести та e2e-специфікації оновлені під нові testid, тексти й назву файлу.

## Decisions
| Питання | Відповідь | Хто питав | Дата |
|---|---|---|---|
| Деталі, яких немає в резюме | Лише доповнити, не видаляти | orchestrator | 2026-12-30 |
| Напис на кнопці мови | Поточна мова | orchestrator | 2026-12-30 |
| Освіта й телефон на сторінках | Не показувати | orchestrator | 2026-12-30 |
| Тестувальник | Не потрібен | orchestrator | 2026-12-30 |
| Позиціонування та назва файлу CV | Як у новому резюме (assumed) | orchestrator | 2026-12-30 |

## Test focus
Мова в хедері та бургері, збереження вибору; довший заголовок hero на 360 px; завантаження CV.
