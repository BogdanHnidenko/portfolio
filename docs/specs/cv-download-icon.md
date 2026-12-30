# Компактна кнопка CV: іконка завантаження та «CV»

- **Task id:** cv-download-icon
- **Services:** web (frontend)
- **Infra changes:** no
- **QA:** skip (рішення користувача)

## 1. Goal
Кнопки CV у хедері та на головній не змінюють ширину при перемиканні мови: вони показують іконку завантаження і слово «CV» в обох мовах.

## 2. Service changes

### web (frontend)
- **Місце в UI:** `cv-header` (`src/components/Header/Header.tsx`) і `cv-hero` (`src/pages/HomePage.tsx`).
- **Вигляд:** `DownloadIcon` + «CV» на всіх ширинах і в обох мовах. Розміри іконки та стилі кнопок (`.btn`, `.primary`, `.sm`) не змінюються.
- **Доступність:** `aria-label={t.cv}` і `title={t.cv}` на обох посиланнях (повна назва мовою інтерфейсу).
- **Прибрати:** два варіанти підпису `.full` / `.short` у хедері та їхні стилі в `Header.module.scss`, якщо класи більше ніде не використовуються.
- **Required `data-testid`:** без змін: `cv-header`, `cv-hero`.
- **Тести:** оновити очікування тексту цих двох кнопок в unit- та e2e-тестах (зокрема `e2e/portfolio-pages.spec.ts` AC-8 і списки видимих текстів EN/UA, `e2e/*.cases.md`, якщо там описано підпис). Тексти `band-primary` і `cv-contact` лишаються.

## 3. Contracts
Немає.

## 4. Infra / deploy
Немає.

## 5. Acceptance criteria
1. AC-1: `cv-header` і `cv-hero` мають видимий текст рівно «CV» та іконку завантаження, в EN і UA, на телефоні й десктопі.
2. AC-2: при перемиканні EN ↔ UA ширина обох кнопок не змінюється.
3. AC-3: `aria-label` і `title` обох кнопок дорівнюють `t.cv` («Download CV» / «Завантажити CV»).
4. AC-4: `href`, `download` та вигляд (колір, hover) не змінюються.
5. AC-5: банер About (`band-primary`) і картка `cv-contact` не змінюються.

## 6. Test focus (for QA)
Тестувальник не запускається.

## 7. Decisions (questions answered by the user)
| # | Question | Answer | Asked by | Date |
|---|---|---|---|---|
| 1 | Вигляд кнопки | Іконка + «CV» | PM | 2026-12-30 |
| 2 | Тестувальник | Не потрібен | PM | 2026-12-30 |
| 3 | Які кнопки міняти | Меню і головна, банер About без змін | PM | 2026-12-30 |
| 4 | Повна назва для скрінрідерів і підказки | `aria-label` + `title` з `t.cv` | assumed | 2026-12-30 |

## 8. Out of scope
- Банер About, картка на Contact, сам файл `cv.pdf`.
