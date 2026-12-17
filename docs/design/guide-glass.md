# Design: гід — скляні плашки біля аватара

- **Task id:** guide-glass
- **Platforms:** web (desktop, планшет, телефон; dark / light; EN / UA)
- **Mockup:** `docs/design/guide-glass/mockup.html` (12 кадрів реального розміру, 2560 показано в 50%; фільтр `?only=1,7` у браузері). Попередній дизайн: `docs/design/guide-hud.md`.

## Summary
Відвідувач відкриває гіда, слухає коротку розповідь і вибирає тему (потім «Відкрити сторінку»). Відчуття — «модний месенджер у повітрі»: замість однієї темної HUD-панелі кожна репліка, кожна тема і шапка — **окрема плашка матового скла**, ширша за стару, з легким нахилом і зсувом, плашки повільно «дихають». Уся композиція стоїть **впритул до аватара** (8 px від сцени), бульбашки «виходять» з його боку.
Ідея одним рядком: **скло + тепла/холодна аура позаду (оранжевий і синій сайту), оранжевий — лише дія й ховер.**
Що було не так: (1) футуристичні кутики, сканування й моно-капс виглядали «sci-fi», а не модно; (2) панель стояла біля лівого краю, тож між нею й аватаром на 1470 px лишалось ~750 px порожнечі.

## Tokens
Наявні без змін: `--scrim`, `--guide-spot`, `--text`, `--muted`, `--faint`, `--line2`, `--accent-text`, `--accent2`, `--accent2-text`, `--accent2-soft`, `--on-accent2`, `--ok`.
**Видалити** (більше ніде не використовуються): `--hud-surface`, `--hud-surface-strong`, `--hud-line`, `--hud-line-hi`, `--hud-glow`, `--hud-scan` з обох міксинів `src/styles/_tokens.scss`.

| Role | Token / value (dark · light) | Where used | New? |
|---|---|---|---|
| Заливка скла | `--glass-fill` dark `linear-gradient(140deg, rgba(255,255,255,.15), rgba(255,255,255,.05) 62%)` · light `linear-gradient(140deg, rgba(255,255,255,.9), rgba(255,255,255,.8) 62%)` | шапка, бульбашки, мітка теми, пункти меню, skip, «Інші теми», «Бувай!» | NEW: на сайті немає напівпрозорої поверхні з градієнтом |
| Скло на ховер | `--glass-fill-hi` dark `…(.24) → (.10)` · light `…(.98) → (.92)` | пункт меню, skip, back на hover / focus-visible | NEW |
| Щільне скло (≤900, fallback) | `--glass-fill-strong` dark `linear-gradient(140deg, rgba(40,43,52,.88), rgba(22,24,31,.82) 62%)` · light `…(255,255,255,.92) → (.80)` | усі плашки на ≤900 (лежать поверх ніг аватара) і там, де немає `backdrop-filter` | NEW: читабельність поверх малюнка |
| Грань скла | `--glass-edge` rgba(255,255,255,.16) · rgba(255,255,255,.9) | border 1 px усіх плашок | NEW |
| Блік зверху | `--glass-shine` `inset 0 1px 0 rgba(255,255,255,.26)` · `inset 0 1px 0 #fff` | box-shadow усіх плашок | NEW |
| Тінь плашки | `--glass-shadow` `0 18px 40px -18px rgba(0,0,0,.75)` · `0 18px 40px -18px rgba(10,20,48,.4)` | box-shadow живих плашок | NEW |
| Аура (оранжева) | `--glass-aura-a` rgba(255,122,69,.16) · rgba(242,104,58,.18) | фон `.overlay` | NEW: склу потрібен колір позаду, інакше воно сіре |
| Аура (синя) | `--glass-aura-b` rgba(47,123,255,.18) · rgba(28,95,224,.16) | фон `.overlay` | NEW |
| Тінь під ногами | `--floor-shadow` rgba(0,0,0,.55) · rgba(10,20,48,.35) | `.pad` | NEW: замінює HUD-майданчик |

Токени — в обидва міксини `theme-dark` / `theme-light` у `_tokens.scss`.

- **Рецепт плашки (SCSS-міксин `glass`, NEW у `Guide.module.scss`):** `border: 1px solid var(--glass-edge); background: var(--glass-fill); box-shadow: var(--glass-shine), var(--glass-shadow); backdrop-filter: blur(22px) saturate(1.6)` (+ `-webkit-`). `@supports not (backdrop-filter: blur(1px))` → `background: var(--glass-fill-strong)`.
- **Типографіка (без нових шрифтів, моно-капсу більше немає):** шапка `.who` Geist 500 14/1, sentence case (як у словнику: «Bohdan · guide»); жива бульбашка Geist 500 18/1.4, letter-spacing −0.01em; стара бульбашка 400 16/1.4 `--muted`; мітка теми 500 13/1 `--muted`, номер Geist Mono 500 12; пункт меню: номер Geist Mono 500 12 `--muted`, назва Geist 600 16/1.25 −0.01em (≤900: 15/1.2); кнопки `.btn` 15 / `.sm` 14.
- **Відступи:** 4 / 6 / 8 / 10 / 12 / 14 / 16 / 18 / 22 / 24.
- **Радіуси (м'якші за сайт, свідомо — «гальки»):** шапка, кнопки, мітка теми — 999; бульбашка `22 22 6 22` (гострий кут унизу праворуч — «хвостик» до аватара; ≤900 `18 18 6 18`); пункт меню 20 (≤900 16).
- **Іконки:** наявні `SoundIcon`, `SoundOffIcon`, `CloseIcon` (17 px), `SkipIcon`, `ArrowUpRightIcon`, `ArrowLeftIcon`, `ArrowRightIcon` (15 px). Нових немає.

## Screens

### Структура DOM
Без змін, окрім прибирання декору: у `GuidePanel.tsx` видалити `<div className={s.sweep}>`, `<div className={s.rule}>` і `<div className={s.beam}>`. Мітку теми `.topic` лишити (стає скляною пігулкою). `.panel` — тепер **прозорий контейнер композиції**: без фону, рамки, blur, padding, кутиків і `::after`; `pointer-events: none`, а його прямі діти (`.head`, `.talk`, `.foot`) — `pointer-events: auto`, щоб клік у порожнечу між плашками падав на затемнення й закривав гіда (як клік повз панель).

### Затемнення `.overlay`
`background: radial-gradient(38vw 46dvh at 48% 42%, var(--glass-aura-a), transparent 70%), radial-gradient(30vw 40dvh at 78% 72%, var(--glass-aura-b), transparent 70%), var(--scrim);`

### Сцена (desktop >900)
- `.stage` — як було: `right: G; top: 15dvh; height: 70dvh; aspect-ratio 1/2`, `G = clamp(24px, 5vw, 80px)`. `.spot` без змін.
- `.beam` — видалити. `.pad` — м'яка тінь: `left/right 12%; bottom -2.5%; aspect-ratio 7/1; border-radius 50%; background: radial-gradient(closest-side, var(--floor-shadow), transparent); filter: blur(6px)`; без рамки й `::after`.

### Композиція (desktop >900)
```
                        ┌ шапка-пігулка ┐  ← праворуч, нахил −1.5°
                                              ╭── аватар ──╮
        бульбашки праворуч, «драбинкою» ▸  8px│  70dvh     │
   ┌ 01 Experience ──┐ ┌ 02 AI agents ┐      │            │
     ┌ 03 Projects ┐ ┌ 04 Skills ──────┐     │            │
   ┌ 05 Courses ─────┐ ┌ 06 Contacts ┐      ╰── тінь ─────╯
```
- `.panel`: `position: fixed; right: calc(G + 35dvh + 8px); top: 0; bottom: 0; margin: auto 0; width: min(520px, calc(100vw − 2·G − 35dvh − 8px)); height: min(640px, calc(100dvh − 48px)); display: flex; flex-direction: column; gap: 14px`. Правий край композиції завжди за 8 px від лівого краю сцени (фігура починається на 14% ширини сцени, тож візуальний зазор до тіла ≈ 40–80 px). Вертикальний центр — як у сцени (50%).
- **Шапка `.head`** (glass): `align-self: flex-end; margin-right: 28px; height: 52px; padding: 0 6px 0 18px; border-radius: 999px; gap: 4px; rotate: −1.5deg`. `.who` 14/500 `--text`, nowrap, margin-right 10; перед ним крапка 8×8 `--ok` з ореолом `0 0 0 3px color-mix(in srgb, var(--ok) 22%, transparent)` (замість квадрата, не блимає). `.iconButton`: 40×40, radius 50%, border 0, фон transparent, колір `--muted`, іконка 17.
- **Розмова `.talk`:** flex 1, scroll, `padding: 18px 4px 18px 24px`, `gap: 10px`, маска `linear-gradient(to bottom, transparent 0, #000 40px)`; `.block` і `.line` — flex-column, `align-items: flex-end`, gap 10.
  - **Бульбашка** (glass): `min-width: 120px; max-width: 100%; padding: 14px 22px; radius 22 22 6 22`, 18/1.4 500.
  - **Живий розкид** (за `:nth-child` у `.line`): `3n+1` — `margin-right: 0; rotate: −1deg`; `3n+2` — `margin-right: 44px; rotate: 1.2deg`; `3n` — `margin-right: 16px; rotate: −0.5deg`.
  - **Стара бульбашка `.old`:** скло лишається (`--glass-fill`), але `box-shadow: var(--glass-shine)` без тіні, колір `--muted`, 400 16, padding 10 18. Не «пливе».
  - **Мітка теми `.topic`** (glass): `display: inline-flex; gap 6; height 28; padding 0 12 0 10; radius 999; margin 6px 6px 0 0`; 500 13 `--muted`; `::before` крапка 6×6 `--accent2`; номер `<b>` Geist Mono 500 12 `--muted`.
- **Низ `.foot`:** flex none, column, gap 14, без лінії зверху.
- **Меню `.menu`:** `display: grid; grid-template-columns: repeat(12, minmax(0,1fr)); column-gap: 16px; row-gap: 18px; padding-bottom: 8px`. Кожен `li` має `grid-column: span N`, `translate: dx dy`, `rotate: r`:

| # | Тема | span | dx | dy | rotate |
|---|---|---|---|---|---|
| 1 | experience | 7 | −4px | 0 | −1.5° |
| 2 | ai | 5 | 6px | 8px | 2° |
| 3 | projects | 5 | −14px | 2px | 1° |
| 4 | skills | 7 | 4px | 4px | −1° |
| 5 | courses | 7 | 2px | 6px | −2° |
| 6 | contacts | 5 | 10px | 12px | 1.5° |

  Значення підібрані так, щоб сусіди тільки розходились (ліва колонка вліво, права вправо) і не налазили. Задати через custom properties `--span --dx --dy --rot` за `:nth-child`, а множник `--tilt` (desktop 1, ≤900 0.5) — `translate: calc(var(--dx) * var(--tilt)) …`.
  - **Пункт `.tile`** (glass, `width: 100%`): `display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; min-height: 60px; padding: 12px 16px 12px 18px; radius 20`. Номер mono 12 `--muted` (AI — `--accent-text`), назва 600 16, `ArrowRightIcon` 15 `--faint`. Ліва смуга `::before` — видалити.
- **Прогрес `.progress`:** `justify-content: flex-end; gap: 14; min-height: 40`. Крапки 6×6 radius 999, gap 6: пройдені `--muted`, поточна 20×6 `--accent2` (без світіння), решта `--line2`. «Пропустити» — `.btn.sm` glass: 40 px, padding `0 14 0 18`, radius 999.
- **Дії теми `.actions`:** `justify-content: flex-end; gap: 10`. «Відкрити сторінку» — `ui.btn ui.primary`, 48 px, radius 999, padding 0 22, тінь `0 14px 30px -14px var(--accent2)`, `rotate: −1deg`, **без** `flex: 1` на desktop. «Інші теми» — glass `.btn`, 48 px, radius 999, `rotate: 1.2deg`.

### ≤900 px, портрет
- `.stage`: як було (`top: calc(8px + env(safe-area-inset-top)); right: 0; 70dvh × 35dvh`).
- `.panel`: `left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom)); top: auto; margin: 0 auto; width: auto; max-width: 640px; height: auto; max-height: calc(79dvh − 8px − env(safe-area-inset-top)); gap: 10px` — верх композиції ніколи не вище підборіддя; `--tilt: 0.5` (нахили й зсуви вдвічі менші).
- Усі плашки — `--glass-fill-strong` (вони лежать поверх ніг аватара).
- Шапка: `align-self: flex-start; margin-right: 0`; кнопки 44×44.
- `.talk`: `flex: none; height: 164px; padding: 12px 4px 10px 12px`; маска 24 px. Бульбашка 16/1.4, padding 11 18, radius 18 18 6 18.
- `.foot`: `flex: 0 1 auto; min-height: 0; overflow-y: auto; padding: 4px 4px 0` (довгий вміст прокручується, усе досяжне).
- Меню: та сама сітка 12 колонок і ті самі span, `column-gap 10; row-gap 12`; пункт `grid-template-columns: auto 1fr; gap 10; min-height 52; padding 10 14; radius 16`; шеврон прихований; назва 15/1.2 («Курси й сертифікати» на 390 px переноситься на 2 рядки — рядок сітки росте).
- `.progress` min-height 44, skip 44 px; «Відкрити сторінку» `flex: 1`.
- Горизонтальної прокрутки немає: `dx` × 0.5 ≤ 7 px, а поля 12 px.

### ≤900 px і висота ≤500 (низький ландшафт)
- `.stage`: `top: 15dvh; right: 16px` (як було).
- `.panel`: `right: calc(16px + 35dvh + 8px); left: auto; top: 12px; bottom: 12px; margin: 0; width: min(480px, calc(100vw − 35dvh − 48px)); max-height: none`; шапка `align-self: flex-end`, 48 px; `.talk` `flex: 1; min-height: 72px`; пункт min-height 48, padding 8 12.

### Fallback без canvas
Сцени немає. Desktop: `.panel` `right: G` (на місці аватара), решта як desktop. ≤900: як портрет, `max-height: calc(100dvh − 72px)`.

### Прощання «Бувай!»
`.farewellBubble` — glass-бульбашка, 18/1.4 500, padding 14 22, radius 22 22 6 22, `rotate: −2deg`; позиція як була (desktop `top 5%; right 64%` сцени, ≤900 `top 4%; right 70%`), nowrap.

### Copy
Тексти не змінюються (`src/i18n` `guide.*`), нових рядків немає.

### `data-testid`
Без змін: `avatar-toggle`, `avatar-overlay`, `avatar-panel`, `avatar-close`, `avatar-mute`, `avatar-canvas`, `avatar-bubble`, `avatar-skip`, `avatar-menu`, `avatar-topic-{id}`, `avatar-go`, `avatar-back`, `avatar-goodbye`, `avatar-goodbye-bubble`. Нових немає.

## States
- **Завантаження:** у `.talk` одна glass-бульбашка «друкує» (три крапки 7×7 `--muted`, padding 18 22); шапка вже видна; `.loader` сцени — як було.
- **Пункт меню:** default — скло з нахилом; **hover / focus-visible** — `rotate: 0deg` (плашка «вирівнюється»), `translate` dy − 3 px (підіймається), фон `--glass-fill-hi`, рамка `color-mix(in srgb, var(--accent2) 60%, transparent)`, номер і шеврон `--accent2-text`; focus-visible додатково outline 2 px `--accent2-text`, offset 3; active — `scale: .98`.
- **Кнопка-іконка:** hover — фон `--glass-fill-hi`, колір `--text`; вимкнений звук (`aria-pressed=true`) — фон `--accent2-soft`, колір `--accent2-text`.
- **Skip / «Інші теми»:** hover — фон `--glass-fill-hi`, рамка `--accent2` 60%.
- **Довгий вміст:** стара розмова прокручується під маску; ≤900 прокручується `.foot`; `.who` — ellipsis при вузькій шапці.
- **Обидві теми:** у світлій плашки майже білі (.9→.8) на сірому затемненні з теплою аурою, текст #111318; у темній — димчасте скло з білою гранню.

## Motion
Лише `transform` / `opacity` (і індивідуальні `translate` / `rotate` / `scale`).
- Затемнення: fade 240 ms ease-out (як було). Аватар: виїзд справа `steps(8)` 640 ms (як було). `.pad`: opacity 0 → 1, 240 ms після приземлення.
- **Панель (контейнер):** лише opacity 0 → 1, 200 ms (`panel-in` без `translateX` і `clip-path`). ≤900 — так само, `slide-up` для контейнера прибрати (рухаються плашки).
- **Поява плашки `plate-in`** (шапка, бульбашки, пункти, кнопки): `opacity 0; transform: translateY(12px) scale(.96)` → none, 320 ms `$ease-out`. Затримки: шапка 0, пункти меню `160ms + index·60ms` (шостий закінчує за ~780 ms), бульбашки — коли з'являються (замість `bubble-in`).
- **Плавання `glass-float`:** `transform: translateY(0) → translateY(-4px) → 0`, ease-in-out, infinite; тривалість `6.4s + (index mod 3)·1.1s`, затримка = кінець `plate-in` + `index·0.4s` (плашки «дихають» не в такт). Застосувати до `.head`, живих `.bubble`, `li` меню, `.actions > *`. Старі бульбашки не пливуть. Плавання на `transform`, а статичний розкид — на `translate`/`rotate`, тож вони не конфліктують; `plate-in` і `glass-float` — у одному `animation`-списку, другий із затримкою й без fill, тому не перекриваються.
- Hover пункту: `rotate`, `translate`, фон — 200 ms `$ease-out`.
- Закриття: персонаж `vanish` 120 ms, потім контейнер opacity → 0 за 200 ms `cubic-bezier(.4,0,1,1)`; прощання — як було (1500 ms).
- **`prefers-reduced-motion: reduce`:** жодних анімацій і переходів (наявне правило), `glass-float` вимкнено. Статичний нахил і зсуви лишаються — це композиція, не рух.

## Accessibility
- Контраст (ефективний фон найсвітлішої частини скла над затемненням):
  - Dark (≈#2d2e31 у верхньому куті): `--text` #f1f2f5 — 12.4:1; `--muted` #a6aab4 (номери, старі бульбашки, мітка теми) — 5.8:1; `--accent-text` #86b4ff — 8.0:1 (на #1c1d21); `--accent2-text` #ff9466 на hover-склі ≈#3a3b3f — 5.2:1. Тому номери пунктів — `--muted`, а не `--faint` (`--faint` 4.4:1 — лише для шеврона-іконки, вимога 3:1).
  - Light (скло .8 над затемненням ≈#e6e6e6): `--text` — 13:1+; `--muted` #4d515c — 6.4:1; `--accent-text` #1a4fc0 — 5.8:1; `--accent2-text` #c2410c лише на hover-склі (≈#f2f2f2) — 4.5:1. Саме тому світле скло не прозоріше за .8, а оранжевий номер теми замінено крапкою `--accent2`.
  - Primary: #1a0a05 на #ff7a45 — 7.45:1 / на #f2683a — 6.26:1.
- Плашки над ногами аватара (≤900) — `--glass-fill-strong` (.82–.92), текст читається незалежно від малюнка.
- Цілі: desktop ≥ 40 px (іконки 40, пункти 60, дії 48, skip 40); ≤900 ≥ 44 px (іконки 44, пункти 52, skip 44).
- Фокус: 2 px outline `--accent2-text`; нахил при фокусі знімається (`rotate: 0`), тож рамка рівна. Порядок Tab, клавіатура, `aria-*`, жива область — без змін.
- 200% масштаб тексту: пункти ростуть по висоті, `.talk` / `.foot` прокручуються.

## Visual acceptance
- V-1: На 1470×807, 1280×720 і 2560×1440 немає суцільної панелі: шапка, кожна бульбашка і кожен із 6 пунктів меню — окремі плашки з рамкою 1 px, напівпрозорим фоном і розмиттям того, що під ними (`backdrop-filter: blur(22px)`); кутиків, ліній сканування і моно-капсу в шапці немає.
- V-2: Правий край `avatar-panel` (його найправішої плашки, без урахування нахилу) на ширинах 901–2560 стоїть на відстані 8 ± 12 px від лівого краю `avatar-canvas`; ширина композиції ≤ 520 px.
- V-3: Меню на desktop — 3 ряди по 2 плашки різної ширини (≈7/12 і 5/12), кожна нахилена в межах ±2°, сусіди не перекриваються; пункт ≥ 60 px заввишки, radius 20, номер 01–06 mono 12, назва 600 16.
- V-4: Бульбашки вирівняні праворуч (до аватара), 18 px 500, padding 14/22, radius 22 з гострим (6 px) кутом унизу праворуч, «драбинкою»: друга бульбашка репліки зсунута на 44 px ліворуч, третя на 16 px; старі репліки приглушені (`--muted`, 16 px, без тіні).
- V-5: Hover / focus на пункті меню: плашка вирівнюється (0°), підіймається на 3 px, рамка оранжева, номер і стрілка `--accent2-text`; на фокусі ще outline 2 px.
- V-6: Шапка — скляна пігулка 52 px з radius 999, зелена кругла крапка, «Bohdan · guide» / «Богдан · гід» 14 px 500, дві круглі кнопки 40 px (на ≤900 — 44 px).
- V-7: На 390×844: аватар праворуч угорі (висота 591 ± 2 px), плашки внизу з полями 12 px, верх композиції нижче підборіддя (обличчя повністю видно), меню 3 ряди × 2, усі пункти ≥ 52 px, горизонтальної прокрутки немає; на 844×390 композиція ліворуч від аватара й не перекриває його.
- V-8: Обидві теми: у світлій плашки майже білі, текст #111318; у темній — димчасте скло з білою гранню; позаду помітна м'яка оранжева й синя аура. Контраст тексту ≥ 4.5:1.
- V-9: Під ногами аватара — розмита еліптична тінь, без синього кільця і променя.
- V-10: З `prefers-reduced-motion: reduce` усе з'являється одразу, плашки не пливуть (дві фотографії з інтервалом 3 s збігаються попіксельно в області композиції), але нахил і зсуви лишаються.

## Open points
- **ASSUMPTIONS:** (1) Композиція відступає від сцени на 8 px — фігура на canvas починається з 14% ширини, тож реальний зазор до тіла 40–80 px; руку в жесті «показати» плашки можуть частково перекрити (плашки над сценою, z 66) — це виглядає як «показує на тему». (2) Радіуси 999/22/20 — свідомий відхід від 12/24 сайту лише всередині гіда, як і HUD-радіуси раніше. (3) Мітка теми без оранжевого тексту (крапка замість номера) — через AA-контраст у світлій темі. (4) Номери пунктів — `--muted` замість `--faint` (AA на найсвітлішій частині скла). (5) Primary-кнопка в гіді — pill (radius 999), на решті сайту лишається 12.
- **Розробнику:** видалити `.sweep`, `.rule`, `.beam`, кутики `.panel::before`, сканування `.panel::after`, `.tile::before`, keyframes `sweep`, `who-blink`, `rule-in`, `beam-in`; `tile-in` замінити на `plate-in`; HUD-токени прибрати з `_tokens.scss`; `.hudButton` перейменувати на `.glassButton` (класи — не testid).
- **Продуктивність:** ~10–12 елементів з `backdrop-filter` одночасно. Якщо на слабких пристроях просідає FPS — плаванню додати `will-change: transform` лише на час відкриття; fallback без `backdrop-filter` уже описаний.
- Аудит макета: «накладання» — це (а) прокручені під маску старі бульбашки всередині `.talk` (обрізані `overflow`, невидимі) і (б) умовний текст сторінки під затемненням. Реальних перекриттів плашок немає.
- `NEW_DEPENDENCY`: немає.
