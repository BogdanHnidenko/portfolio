# Стандартний курсор і текст без тремтіння на hover

- **Task id:** native-cursor-stable-text
- **Services:** web (frontend)
- **Infra changes:** no
- **QA:** skip (користувач вибрав «не потрібен»)

## 1. Goal
Відвідувач бачить звичайний системний курсор (стрілка; рука на посиланнях і кнопках — стандартна поведінка браузера), а текст кнопок, навігації та карток не рухається/не тремтить за мишею при наведенні.

## 2. Service changes

### web (frontend)
Контекст і номери рядків: `.pipeline/native-cursor-stable-text/context.md`.

- **Кастомний курсор прибрати повністю:**
  - видалити `src/fx/FxCursor.tsx`, `src/fx/FxCursor.test.tsx`; прибрати його імпорт і монтаж з `src/fx/FxLayer.tsx`;
  - з `src/styles/effects.scss` видалити правило `cursor: none !important` на `html[data-fx-cursor]` і весь блок `.fx-cursor*`;
  - `src/fx/cursor.ts` і його тест у `math.test.ts` — видалити, якщо `cursorState` більше ніде не використовується;
  - прибрати атрибути `data-fx-cursor` (`WorkCarousel.tsx`) і `data-cursor` (`HeaderCv.tsx`), якщо вони потрібні лише курсору;
  - прибрати непотрібний i18n-ключ `fxCursorOpen` (`types.ts`, `en.ts`, `ua.ts`);
  - оновити `src/fx/FxApp.test.tsx` (перевірки `fx-cursor` і `data-fx-cursor`).
- **`cursor: pointer` на посиланнях і кнопках НЕ чіпати.**
- **Магніт прибрати:** з `src/fx/pointer.ts` логіку магніту (inline `translate` на `.btn`, `.ibtn`, `nav-link-*`, `[data-fx-magnet-el]`, email-магніт) та CSS `[data-fx-magnet]` у `effects.scss`.
- **3D-нахил карток прибрати:** логіка нахилу в `pointer.ts` (`TILT_*`, `--fx-rx/--fx-ry`, rAF-lerp, якщо він більше не потрібен) і CSS `[data-fx-card][data-fx-tilt]` у `effects.scss`. Якщо `pointer.ts` після цього порожній — видалити його і виклик `startPointerEffects` у `useFxInteractions.ts`.
- **Прості підйоми 1–3 px (`translateY` на hover плиток, кнопок) лишаються.** Але якщо підйом самого елемента може давати мерехтіння на межі hover (курсор біля нижнього краю → елемент піднявся → hover втрачено → опустився), виправити без зміни вигляду (напр. псевдоелемент-зона під елементом).
- Не чіпати: `hoverBob` в `assembly.ts` (інтро, не hover), `.fx-split-piece` (поява заголовків), застосунковий `will-change` шапки.
- Лишені коментарі/JSDoc — українською.
- **Required `data-testid`:** нових немає; `fx-cursor` зникає.

## 3. Contracts
Немає.

## 4. Infra / deploy
Немає.

## 5. Acceptance criteria
1. AC-1: у DOM немає `data-testid="fx-cursor"`, на `<html>` немає `data-fx-cursor`, жодне CSS-правило не ставить `cursor: none`.
2. AC-2: на всій сторінці системний курсор (стрілка); на посиланнях і кнопках лишається `cursor: pointer`; у полях вводу — текстовий.
3. AC-3: наведення миші на `.btn`, `.ibtn`, `nav-link-*` не додає inline `translate` і не зсуває текст за мишею.
4. AC-4: наведення на картки (`a.card`, Work, Courses) не дає 3D-нахилу (`perspective/rotateX/rotateY`) і не змінює `--fx-rx/--fx-ry`.
5. AC-5: немає мерехтіння на межі hover в елементів із підйомом.
6. AC-6: `npm run lint`, `npx tsc --noEmit -p tsconfig.app.json`, `npx vitest run`, `npm run build` — зелені; мертвий код і тести курсора/магніту/нахилу видалені, не закоментовані.
7. AC-7: `docs/specs/cinematic-fx.md` AC-17 (видимий кастомний курсор) позначити як скасований цією задачею.

## 6. Test focus (for QA)
QA вимкнено. Ризик: регресія в `FxApp.test.tsx` та e2e-тестах hover CV-кнопки (`e2e/cv-button-static.spec.ts`, `e2e/portfolio-pages.spec.ts`) — не ламати.

## 7. Decisions (questions answered by the user)
| # | Question | Answer | Asked by | Date |
|---|---|---|---|---|
| 1 | Що з `cursor: pointer` на посиланнях? | Лишити руку на посиланнях | scout/PM | 2026-12-18 |
| 2 | Що вважати тремтінням тексту? | Прибрати магніт і 3D-нахил; прості підйоми лишити | scout/PM | 2026-12-18 |
| 3 | Тестувальник? | Не потрібен | PM | 2026-12-18 |

## 8. Out of scope
- Прототипи в `docs/design/wow-motion/`.
- Підйоми/зсуви 1–4 px на hover без причини для мерехтіння.
- Анімації інтро (assembly) та поява заголовків.
