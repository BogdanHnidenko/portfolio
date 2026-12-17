# Design: гід — HUD-меню ліворуч, великий аватар праворуч

- **Task id:** guide-hud
- **Platforms:** web (desktop, планшет, телефон; dark / light; EN / UA)
- **Mockup:** `docs/design/guide-hud/mockup.html` (11 кадрів реального розміру; фільтр `?only=0,4`). Попередній дизайн: `docs/design/avatar-guide-panel.md`.

## Summary
Відкритий гід стає «голографічною сценою»: сторінка затемнена, праворуч на проєкторному майданчику стоїть аватар заввишки 70% вікна, ліворуч — напівпрозора HUD-панель із тонкою синьою рамкою, кутиками, лініями сканування й пунктами, що виїжджають по черзі. Одна головна дія — вибрати тему (потім «Відкрити сторінку»).
Ідея: **синій = голограма (рамки, кутики, промінь), оранжевий = лише дія й ховер** — як на всьому сайті.
Що було не так: персонаж 340 px заввишки ховався за краєм панелі-картки; панель виглядала як звичайна картка сайту, без «футуристичного» характеру.

## Tokens
Наявні токени без змін: `--scrim`, `--guide-spot`, `--shadow-float`, `--text`, `--muted`, `--faint`, `--line`, `--line2`, `--accent-text`, `--accent-soft`, `--accent2`, `--accent2-text`, `--accent2-soft`, `--on-accent2`, `--ok`.

| Role | Token / value (dark · light) | Where used | New? |
|---|---|---|---|
| Фон HUD-панелі (desktop, низький ландшафт) | `--hud-surface` rgba(10,13,20,.74) · rgba(250,251,253,.94) | `.panel` | NEW: напівпрозорість + blur, `--surface` непрозорий |
| Фон шторки ≤900 | `--hud-surface-strong` rgba(10,13,20,.90) · rgba(250,251,253,.95) | `.panel` ≤900 (лежить поверх ніг, тексту потрібна щільність) | NEW |
| Лінії HUD | `--hud-line` rgba(134,180,255,.28) · rgba(28,95,224,.26) | рамка панелі, пункти меню, кнопки-іконки, бульбашки, межа `.foot` | NEW: `--line2` нейтральний, а HUD має бути «світним» |
| Кутики, акцент лінії | `--hud-line-hi` rgba(134,180,255,.72) · rgba(28,95,224,.75) | кутики 16×2, 48 px сегмент під шапкою, кільце майданчика | NEW |
| Світіння | `--hud-glow` rgba(47,123,255,.30) · rgba(28,95,224,.16) | зовнішнє сяйво панелі, промінь, майданчик, смуга сканування | NEW |
| Лінії сканування | `--hud-scan` rgba(134,180,255,.045) · rgba(28,95,224,.035) | `.panel::after` | NEW |

Токени додаються в обидва міксини `theme-dark` / `theme-light` у `src/styles/_tokens.scss` (шар гіда вже бере їх через `@include theme-*`).

- **Типографіка (без нових ролей):** лейбл HUD — Geist Mono 500 11.5/1.5 uppercase, letter-spacing **0.12em** (було 0.08); номер пункту — Geist Mono 500 12/1 0.06em; назва пункту — Geist 600 15/1.25 (≤900: 14.5/1.2); бульбашка — Geist 500 16/1.4; кнопки — `.btn` 15 / `.sm` 14.
- **Відступи:** 4 / 6 / 8 / 12 / 16 / 20 / 24.
- **Радіуси (HUD — гостріше за сайт, свідомо):** панель 6 (шторка 8 8 0 0), пункти й кнопки 4, бульбашка 8 8 2 8.
- **Тінь панелі:** `0 0 48px -12px var(--hud-glow), var(--shadow-float)`; `backdrop-filter: blur(14px) saturate(1.2)`.
- **Іконки:** наявні `SoundIcon`, `SoundOffIcon`, `CloseIcon`, `SkipIcon`, `ArrowUpRightIcon`, `ArrowLeftIcon`, `ArrowRightIcon` (15 px — шеврон пункту). Нових немає.

## Screens

### Структура DOM (важливо для розробника)
Сцена персонажа більше **не дитина панелі**: панель анімується `transform`, а це ламає `position: fixed` нащадків. У `.dialog`:
```
.dialog
 ├─ .overlay        fixed, inset 0, z 64          data-testid="avatar-overlay"
 ├─ .scene          fixed, z 65, pointer-events none  (без aria-hidden)
 │   ├─ .stage      aria-hidden                    data-testid="avatar-canvas"
 │   │   ├─ .spot  .beam  .pad  canvas.character
 │   └─ .farewell   aria-live="polite" → бульбашка data-testid="avatar-goodbye-bubble"
 └─ .panel          fixed, z 66, role=dialog       data-testid="avatar-panel" / "avatar-goodbye"
```
Бульбашку прощання позиціонує сцена, тож `frozenHeight` для прощання більше не потрібен. Усі `data-testid` — без змін.

### Desktop (>900 px)
```
┌───────────────────────── затемнення --scrim ─────────────────────────┐
│ G  ┌─ HUD-панель ──────┐                              ╭─аватар─╮  G  │
│    │ ■ BOHDAN · GUIDE 🔈✕│                           15dvh ↓          │
│    │ ━━━────────────────│                              │ 70dvh  │     │
│    │        бульбашки ▸ │                              │ 1 : 2  │     │
│    │ 01 Experience    → │                              │        │     │
│    │ 02 AI agents     → │                              ╰─(pad)──╯     │
│    └────────────────────┘                                            │
└──────────────────────────────────────────────────────────────────────┘
G = clamp(24px, 5vw, 80px)
```
- **Сцена `.stage`:** `right: G; top: 15dvh; height: 70dvh; aspect-ratio: 1/2` (ширина 35dvh). Canvas заповнює сцену повністю (`width/height: 100%`, `image-rendering: pixelated`) — це і є «70% висоти». Ніякого тонування самого малюнка.
  - `.spot`: `inset: -6% -20%`, `radial-gradient(46% 44% at 50% 52%, var(--guide-spot), transparent 72%)`.
  - `.beam` (промінь проєктора): `left/right 0; bottom 2%; height 78%`, `linear-gradient(to top, var(--hud-glow), transparent 85%)`, `clip-path: polygon(30% 100%, 70% 100%, 100% 0, 0 0)`, opacity .55.
  - `.pad` (майданчик): `left/right 14%; bottom -3%; aspect-ratio 8/1; border 1.5px var(--hud-line-hi); border-radius 50%; box-shadow 0 0 24px var(--hud-glow), inset 0 0 16px var(--hud-glow)`; внутрішнє кільце `::after` `inset 22% 18%`, 1px `--hud-line`. Замінює старий `.floor`.
- **Панель:** `left: G; top: 50%; translateY(-50%)`; `width: clamp(320px, calc(100vw − 2·G − 35dvh − 24px), 440px)` — так панель і сцена ніколи не перекриваються (між ними ≥ 24 px); `height: min(680px, 100dvh − 48px)` (фіксована, щоб не стрибала між станами); padding 20 24 24; border 1px `--hud-line`; radius 6; фон `--hud-surface` + blur; `overflow: hidden`; `isolation: isolate`.
  - `::before` — 8 кутиків (по 4 кути L-подібні 16×2 і 2×16 px, `--hud-line-hi`, `inset -1px`).
  - `::after` — сканування `repeating-linear-gradient(to bottom, var(--hud-scan) 0 1px, transparent 1px 4px)`, `z-index -1`.
  - `.sweep` — смуга 96 px (`--hud-scan` → `--hud-glow` у центрі → `--hud-scan`), opacity .35, біжить згори донизу (див. Motion).
- **Шапка `.head`:** min-height 44, gap 8. `.who` — лейбл HUD `--accent-text`, перед ним квадрат 6×6 `--ok` з `box-shadow 0 0 8px var(--ok)`, відступ 10. Кнопки `.iconButton` 40×40, radius 4, border `--hud-line`, фон transparent, колір `--muted`.
- **Лінія `.rule`** під шапкою: margin-top 12, 1 px, `linear-gradient(to right, var(--hud-line-hi) 48px, var(--hud-line) 48px)`.
- **Розмова `.talk`:** як була (flex 1, scroll, маска 32 px, gap 12, padding 16 0, вирівнювання праворуч — до аватара). Бульбашка: padding 10 14, border 1px `--hud-line`, radius 8 8 2 8, фон `--accent-soft`, 16/1.4 500. Стара: border `--line`, фон transparent, `--muted`, 400. Лейбл теми — HUD-лейбл `--faint`, номер `--accent2-text`.
- **Низ `.foot`:** border-top 1px `--hud-line`, padding-top 16, gap 12.
- **Меню `.menu`:** **1 колонка**, gap 6. Пункт `.tile`: `display: grid; grid-template-columns: 36px 1fr 16px; align-items: center`; min-height 52; padding 8 14; border 1px `--hud-line`; radius 4; фон transparent. Номер mono 12 `--faint` (AI — `--accent-text`), назва 600 15, праворуч `ArrowRightIcon` 15 `--faint` (`display: block`). `::before` — ліва смуга 3 px `--accent2`, `transform: scaleY(0)`.
- **Прогрес:** сегменти 20×3, gap 4, без радіуса: пройдені `--muted`, поточний `--accent2` + `box-shadow 0 0 8px var(--accent2)`, решта `--line2`. «Пропустити» — `.btn.sm` 40 px HUD-варіант.
- **Дії теми:** «Відкрити сторінку» — `ui.btn ui.primary` (flex 1), «Інші теми» — HUD-кнопка. Обидві 48 px, radius 4.
- **HUD-кнопка (skip, back, iconButton):** border 1px `--hud-line`, фон transparent, колір `--text` (іконки `--muted`), radius 4. Primary лишається оранжевою, лише radius 4.

### ≤900 px, портрет (телефон, планшет)
- **Сцена:** `top: calc(8px + env(safe-area-inset-top)); right: 0; height: 70dvh; width: 35dvh`. Обличчя у верхніх ~26% фігури, тобто до `8px + 18.2dvh`.
- **Шторка (`.panel`):** `left 0; right 0; bottom 0; margin: 0 auto; width: min(100%, 640px); height: auto; max-height: calc(79dvh − 8px)` — верх шторки ніколи не вище підборіддя (30% фігури). Padding `12 16 calc(16px + env(safe-area-inset-bottom))`, border-bottom 0, radius 8 8 0 0, фон `--hud-surface-strong`, кутики лише верхні два. Шторка лягає поверх ніг / стегон.
- Кнопки-іконки та `.sm` 44 px; `.rule` margin-top 8; `.talk` `flex: none; height: 104px; padding 8 0 12; маска 20 px`; `.foot` `flex: 0 1 auto; min-height: 0; overflow-y: auto; padding-top 12` (довгий вміст прокручується, кнопки досяжні).
- **Меню:** 2 колонки, gap 6; пункт `grid-template-columns: 28px 1fr`, min-height 48, padding 6 10, назва 14.5/1.2, шеврон прихований. «Курси й сертифікати» переноситься на 2 рядки — рядок сітки росте, сусід тягнеться.
- Шторка `z 66` над сценою `z 65`.

### ≤900 px і висота ≤500 px (низький ландшафт)
- Сцена як на desktop: `top: 15dvh; right: 16px; height: 70dvh`.
- Панель ліворуч: `left 16; top 12; bottom 12; width: min(440px, calc(100vw − 35dvh − 56px))`, radius 6, padding 10 16 14, усі 4 кутики; `.talk` flex 1, min-height 72; меню 2 колонки, як на телефоні.

### Прощання «Бувай!»
Панель зникає як зараз, сцена лишається на тому ж місці. Бульбашка `.farewellBubble` усередині `.scene`, позиціонована від сцени: desktop / ландшафт `top: 5%; right: 64%` ширини сцени (правий край бульбашки біля лівої щоки), ≤900 портрет `top: 4%; right: 70%`. `white-space: nowrap`.

### Fallback без canvas
Сцени немає; desktop — панель на своєму місці; ≤900 — шторка з `max-height: calc(100dvh − 72px)` (як було).

### Copy
Тексти не змінюються (`src/i18n` `guide.*`). Нових рядків немає.

### `data-testid`
Без змін: `avatar-toggle`, `avatar-overlay`, `avatar-panel`, `avatar-close`, `avatar-mute`, `avatar-canvas`, `avatar-bubble`, `avatar-skip`, `avatar-menu`, `avatar-topic-{id}`, `avatar-go`, `avatar-back`, `avatar-goodbye`, `avatar-goodbye-bubble`. Нових немає.

## States
- **Завантаження:** панель з бульбашкою-«друкує» (квадрати), сцена з `.loader` по центру (як зараз), майданчик і промінь уже видно — «проєктор вмикається».
- **Пункт меню:** default (border `--hud-line`); hover / focus-visible — border `--accent2`, фон `--accent2-soft`, ліва смуга 3 px `scaleY(1)`, padding-left 14→18 (вміст зсувається на 4 px), номер і шеврон `--accent2-text`; focus-visible додатково outline 2px `--accent2-text` offset 3; active — `scale(.98)`.
- **Кнопка-іконка:** hover — border `--hud-line-hi`, колір `--text`; вимкнений звук (`aria-pressed=true`) — border accent2 45%, фон `--accent2-soft`, колір `--accent2-text` (як було).
- **HUD-кнопка (skip, back):** hover — border `--hud-line-hi`, фон `--accent-soft`.
- **Довгий вміст:** стара розмова прокручується під маску; ≤900 прокручується `.foot`; лейбл `.who` — ellipsis.
- **Закриття / прощання:** як зараз (див. Motion).
- **Обидві теми:** у світлій панель майже біла, рамки сині 26%, промінь і майданчик слабші (`--hud-glow` .16).

## Motion
Лише `transform` / `opacity` / `clip-path`.
- Затемнення: fade 240 ms ease-out (як було).
- **Аватар виходить справа:** `translateX(calc(100% + G))` → 0, 640 ms `steps(8, end)`, з наявною `--enter-delay`. ≤900 — те саме справа (замість `step-up`), `G` = 0 → `translateX(100%)`.
- Майданчик: `scale(.6)`, opacity 0 → 1, 240 ms `$ease-out`; промінь opacity 0 → .55, 400 ms; обидва з затримкою `enterDelay + 640ms` (після приземлення).
- **Панель desktop / ландшафт:** opacity 0, `translateX(-24px)`, `clip-path: inset(0 0 100% 0)` → видно, 320 ms `$ease-out` («голограма промальовується згори донизу»). ≤900: наявний `slide-up` 360 ms.
- `.rule`: `scaleX(0)` → 1, origin left, 260 ms, затримка 120 ms.
- **Пункти меню по черзі:** opacity 0, `translateX(-16px)`, `clip-path: inset(0 100% 0 0)` → видно, 240 ms `$ease-out`, затримка `160ms + index·50ms` (шостий закінчує за ~650 ms).
- Hover пункту: padding-left і `::before` scaleY 160 ms ease-out.
- `.sweep`: елемент `top 0; height 100%`, фон-смуга 96 px угорі; `translateY(-96px)` → `translateY(100%)`, 6 s linear infinite.
- Квадрат `.who`: блимає 1.2 s `steps(1)` (1 → .35).
- Бульбашки: `bubble-in` 180 ms (як було).
- Закриття: персонаж `vanish` 120 ms steps(2), потім панель desktop — opacity 0 + `translateX(-24px)` 220 ms `cubic-bezier(.4,0,1,1)`; ≤900 — `slide-down` (як було). Прощання — як було (1500 ms разом).
- **`prefers-reduced-motion: reduce`:** усі анімації й переходи вимкнені (наявне правило), `.sweep` — `display: none`, квадрат не блимає. Статичні сканування, кутики, промінь і майданчик лишаються.

## Accessibility
- Контраст (ефективний фон панелі над затемненням): dark `--text` #f1f2f5 на ≈#0c0f16 — 17.4:1; `--faint` #8c909b — 6.0:1; `--accent-text` #86b4ff — 9.2:1; `--accent2-text` #ff9466 — 8.8:1. Light (фон ≈#f0f1f2): `--text` — 16:1; `--faint` #61656f — 5.2:1; `--accent-text` #1a4fc0 — 6.4:1; `--accent2-text` #c2410c — 4.58:1 (тому `--hud-surface` у світлій .94, не нижче). Бульбашка light: #111318 на ≈#e6ecf8 — 15.7:1. Primary: #1a0a05 на #ff7a45 — 7.45:1 / на #f2683a — 6.26:1.
- Рамки HUD декоративні; межі пунктів додатково читаються за номером і текстом. Фокус — 2 px outline `--accent2-text` (≥3:1 в обох темах).
- Цілі: desktop ≥ 40 px (іконки 40, пункти 52, дії 48); ≤900 — ≥ 44 px (іконки 44, пункти ≥48, skip 44).
- Порядок фокусу й клавіатура без змін; сцена `aria-hidden`, а `.farewell` — жива область поза `aria-hidden`.
- 200% масштаб тексту: пункти ростуть по висоті, `.foot` / `.talk` прокручуються.

## Visual acceptance
- V-1: На 1440×900 і 1280×720 висота `[data-testid="avatar-canvas"]` (і canvas у ній) = 70% висоти вікна (±2 px), ширина = половина висоти; правий край сцени на відстані clamp(24px, 5vw, 80px) від правого краю вікна; верх сцени — 15% висоти вікна.
- V-2: На desktop `avatar-panel` стоїть ліворуч (left = clamp(24px, 5vw, 80px)), вертикально по центру, ширина ≤ 440 px, і між правим краєм панелі та лівим краєм сцени ≥ 24 px на ширинах 901–1920.
- V-3: Панель має рамку 1 px синього HUD-кольору (dark rgba(134,180,255,.28) / light rgba(28,95,224,.26)), radius 6, чотири яскравіші кутики 16×2 px, напівпрозорий фон із видимими горизонтальними лініями сканування кожні 4 px.
- V-4: Меню на desktop — одна колонка з 6 пунктів висотою 52 px, radius 4, з номером 01–06 (mono 12), назвою і стрілкою праворуч; на ховер у пункту оранжева рамка, ліва смуга 3 px `--accent2` і оранжевий номер.
- V-5: Під ногами аватара — еліптичний синій майданчик зі світінням і внутрішнім кільцем, за фігурою — промінь, що ширшає догори; сам піксельний малюнок без тонування й не обрізаний (видно волосся і кросівки).
- V-6: На 390×844 сцена праворуч угорі (top 8 px, right 0, висота 591 px ±2), шторка внизу на всю ширину, меню 2 колонки × 3 ряди по ≥48 px, верх шторки нижче підборіддя (обличчя повністю видно), горизонтальної прокрутки немає.
- V-7: На 360×640 і 844×390 усі 6 пунктів меню та кнопки шапки досяжні (видимі або доступні прокруткою всередині панелі); на 844×390 панель ліворуч, аватар праворуч, вони не перекриваються.
- V-8: Обидві теми: у світлій панель майже біла (rgba(250,251,253,.94)), текст #111318, рамки сині; у темній — rgba(10,13,20,.74) з blur. Контраст усіх текстів ≥ 4.5:1.
- V-9: Прощання: після закриття аватар лишається на тому ж місці праворуч (та сама висота 70%), бульбашка «Бувай!» / «Bye!» ліворуч від обличчя, не обрізана.
- V-10: З `prefers-reduced-motion: reduce` усе з'являється одразу без руху (аватар, панель, пункти), смуги сканування, що біжить, немає.

## Open points
- **ASSUMPTIONS:** (1) HUD-хром синій (`--accent` — роль «AI / технології»), оранжевий лишається тільки для дії й ховеру — правило палітри сайту. (2) Радіуси HUD 4/6/8 — свідомий відхід від 12/24 сайту лише всередині гіда. (3) Desktop-меню в 1 колонку (вертикальний «пульт» ліворуч), ≤900 і низький ландшафт — 2 колонки. (4) Аватар виїжджає справа на всіх розмірах, ступінчасто `steps(8)` (піксельний характер, як було). (5) Висота панелі desktop фіксована `min(680px, 100dvh − 48px)`.
- **Розробнику:** винести сцену з панелі в `.scene` (див. «Структура DOM») — інакше `position: fixed` сцени ламається під час `transform`-анімації панелі; прибрати `.floor` і старі позиції `.stage` / `.farewellBubble`; `frozenHeight` для прощання більше не потрібен.
- **Край:** на екранах з пропорцією ширина/висота < 0.35 (дуже вузькі й високі) 35dvh > 100vw — на `.scene` поставити `overflow: clip` по ширині, щоб не з'явилась горизонтальна прокрутка; фігура може обрізатися на кілька px зліва.
- **Різкість:** canvas 887×1774 на 70dvh масштабується (≈0.4–1.2×) з `image-rendering: pixelated`; перевірити на 4K-висоті.
- Аудит макета: 2 «накладання» — це старі бульбашки, прокручені під маску всередині `.talk` (так і задумано), не реальне перекриття.
- `NEW_DEPENDENCY`: немає.
