# Design: Ефекти — «Пил і світло» (Three.js-фон, паралакс, поява, перемикач)

- **Task id:** motion-effects
- **Platforms:** web (desktop 1440 / mobile 390, dark і light)
- **Mockup:** `docs/design/motion-effects/mockup.html` (кадри A–F; скріншоти `.pipeline/motion-effects/design-shots/mockup-*.png`)

## Summary
Рекрутер або клієнт відкриває портфоліо і за перші 2 секунди має відчути «ця людина вміє робити живі інтерфейси», не втративши читабельності. Головна дія не змінюється (Download CV / View work): ефекти обрамлюють контент, а не конкурують з ним.
**Візуальна ідея:** «Пил і світло» — глибокий 3D-простір із дрібного пилу та двох туманностей у кольорах бренду (оранжева згори справа, синя знизу зліва), крізь який скрол «летить» уперед; над ним — величезне контурне слово сторінки, що повільно пливе, і картки, які нахиляються до курсора як скло.
Вимкнено = сайт рівно як зараз (кадр «current» у `.pipeline/motion-effects/design-shots/current-*.png`).

## Tokens
Наявні токени без змін. Нові — лише fx-ролі, що визначаються в `theme-dark` / `theme-light` (`src/styles/_tokens.scss`) і використовуються тільки під `[data-effects='on']`.
| Role | Token / value | Where used | New? |
|---|---|---|---|
| Колір туманності A | `--accent2` (#ff7a45 / #f2683a) | three.js, спрайт згори справа | no |
| Колір туманності B | `--accent` (#2f7bff / #1c5fe0) | three.js, спрайт знизу зліва | no |
| Фон за canvas | `--bg` | `<html>`/`body` (canvas прозорий) | no |
| Пил (основні частинки) | `--fx-dust`: dark `rgba(241,242,245,.55)`, light `rgba(17,19,24,.32)` | three.js points | **NEW** — потрібна альфа, якої немає в `--text` |
| Яскравість туманностей | `--fx-nebula-a` .38 / .22, `--fx-nebula-b` .30 / .18 | opacity спрайтів | **NEW** — у світлій темі туманність має бути слабшою |
| Відблиск картки | `--fx-glare`: dark `rgba(255,255,255,.09)`, light `rgba(255,255,255,.55)` | `::after` при нахилі | **NEW** — немає білого напівпрозорого токена |
| Контур фонового слова | `--fx-word`: dark `rgba(255,255,255,.12)`, light `rgba(14,15,20,.07)` | `-webkit-text-stroke` 1px | **NEW** — тихіше за `--line2`, щоб не читалось як текст |
| Відблиск заголовка | `--accent2-hi` | «хромований» прохід по h1 | no |
| Кнопка ефектів, увімкнено | `--accent2-text`, `--accent2-soft`, межа `color-mix(in srgb, var(--accent2) 45%, transparent)` | `effects-toggle` | no (комбінація) |

Three.js читає кольори через `getComputedStyle(root)` на старті і при зміні `data-theme` (без перезапуску сцени — плавна інтерполяція кольорів 400 ms).
Типографіка: без нових шрифтів. Контурне слово — Geist 600, `clamp(120px, 18vw, 280px)` / 0.9, letter-spacing −0.05em. Заставка — Geist 600 84 px (≤720: 44 px) / 1, роль — `.lbl` mono 12 / 0.12em uppercase.
Іконка (NEW у `Icons.tsx`): `SparkleIcon` 18 px, viewBox 24, stroke 1.7, `stroke-linejoin: round`; дві 4-кінцеві зірки:
`M10 3.5l1.7 4.8 4.8 1.7-4.8 1.7L10 16.5l-1.7-4.8L3.5 10l4.8-1.7z` і `M18 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z`. Off: `fill="none"`, on: `fill="currentColor"` (стан видно не лише кольором).

## Screens
### 1. Кнопка ефектів (Header, MobileMenu)
- **Місце:** хедер — між `LangSwitch` і `ThemeToggle` (порядок: EN|UA · ✦ · ☀ · Download CV), клас `wideOnly`. Меню ≤900 px — у `.menuSettings` після `ThemeToggle` (EN|UA · ☀ · ✦). Кадри A, D.
- **Компонент:** `EffectsToggle` (NEW, за зразком `ThemeToggle`), база `.ibtn` 44×44, radius 10, межа 1px `--line`, фон `--surface`, іконка `--muted`.
- **Увімкнено (`.ibtn.fxOn`, NEW-модифікатор):** колір іконки `--accent2-text`, фон `--accent2-soft` поверх `--surface`, межа accent2 45%; hover: межа `--accent2`. Вимкнено — ідентично `ThemeToggle`.
- **Атрибути:** `aria-pressed={on}`, `aria-label` = `t.effectsLabel` (незмінний), `title` = `t.effectsOn` / `t.effectsOff` (поточний стан).
- **Copy:**
  | key | EN | UA |
  |---|---|---|
  | `effectsLabel` | Motion effects | Анімаційні ефекти |
  | `effectsOn` (title, стан on) | Effects on | Ефекти увімкнено |
  | `effectsOff` (title, стан off) | Effects off | Ефекти вимкнено |
  | `fxSkip` (заставка) | Click or press any key to skip | Натисніть або будь-яку клавішу, щоб пропустити |
  | `fxWords.home/work/about/courses/contact` | Build & ship / Selected work / About me / Learning / Let's talk | Створюю / Роботи / Про мене / Навчання / Поговорімо |
- **testid:** `effects-toggle`, `menu-effects-toggle`; іконки `effects-icon` / `menu-effects-icon` (NEW).

### 2. Фоновий шар `fx-canvas` (усі сторінки, лише on)
- Один `<canvas data-testid="fx-canvas" aria-hidden="true">` у `App` перед `Header`: `position: fixed; inset: 0; z-index: 0; pointer-events: none`. `Header`, `main`, `Footer` — `position: relative; z-index: 1` (лише під on). Фон `--bg` переходить з `.root` на `html` під on, щоб canvas був видимий.
- **Сцена:** `PerspectiveCamera` fov 55, z = 6. `Points`: 1400 (>1100 px), 800 (721–1100), 450 (≤720); розподіл у кулі r = 9; розмір 1.6–2.8 px (`sizeAttenuation`), 76% `--fx-dust`, 12% `--accent2`, 12% `--accent` (alpha 0.35–0.85 за глибиною). Дві туманності — `Sprite` з радіальною текстурою (CanvasTexture 256×256): A `--accent2` у (4, 3, −4) scale 14, B `--accent` у (−5, −4, −5) scale 13, `AdditiveBlending` у dark, `NormalBlending` у light.
- **Рух (усе в rAF, lerp 0.08 на кадр):** постійний дрейф `points.rotation.y += 0.012 rad/s`; курсор — камера зсувається до ±0.35 по x/y (лише `pointer: fine`); скрол — `camera.z = 6 − progress·2.5`, `points.rotation.x = scrollY·0.00012`, туманності зсуваються по y на `−progress·1.2` (повільніше за пил — глибина).
- **Рендер:** `alpha: true, antialias: false`, `devicePixelRatio` ≤ 2 (≤720 px: ≤1.5); пауза на `visibilitychange`; `webglcontextlost` → `preventDefault`, сцена гасне без помилок.
- **Поява після завантаження чанка:** `opacity 0 → 1` за 900 ms, `$ease-out`.

### 3. Паралакс і типографіка (лише on)
- **Контурне слово** (NEW, `aria-hidden`, по одному на сторінку, перший дочірній елемент сторінки): текст `t.fxWords[page]` двічі через « — », `position: absolute; top: 8px (Home) / 30px (інші); left: −40px; white-space: nowrap; pointer-events: none; z-index: 0`; `color: transparent; -webkit-text-stroke: 1px var(--fx-word)`. Батько вже має `overflow: hidden` (`.home`) — для інших сторінок додати `overflow-x: clip` на обгортку сторінки під on. Рух: `translateX(−scrollY·0.25px)`, `translateY(scrollY·0.4px)`. Кадри A, B.
- **`.homeGlow` / шапкове світіння сторінок:** `translateY(scrollY·0.3px)`.
- **Хромований заголовок:** `h1` сторінок (`.name` на Home, `.h1` на інших) — градієнт `linear-gradient(100deg, var(--text) 0 38%, var(--accent2-hi) 50%, var(--text) 62% 100%)`, `background-size 260%`, `background-clip: text`; прохід один раз при появі сторінки: `background-position 100% → 0%`, 1600 ms, `$ease-out`, затримка 300 ms. Кінцевий стан = чистий `--text`. `.em` (Instrument Serif) не змінюється.
- **Слова імені на Home:** замість наявної анімації `word` під on — маска: `clip-path: inset(0 0 100% 0) → inset(0)` + `translate 0 40% → 0`, 800 ms, затримки 120 / 200 ms (ті самі, що зараз).
- **Без нових DOM-обгорток**: усі значення ставляться через CSS-змінні `--fx-y`, `--fx-x` на `[data-effects='on']` (один rAF-цикл пише змінні, React не ререндериться).

### 4. Поява блоків і перехід між сторінками (лише on)
- Ціль: `.tile`, `.card`, `.res`, `.aiCard`, CaseCard, CourseCard, `section` з `.eyebrow`. Наявні `.rise`/`.reveal` під on отримують `animation: none` (їх замінює fx-поява); під off — без змін.
- Початковий стан: `opacity 0; translate 0 32px; scale .985`. Вхід: IntersectionObserver (threshold .12, rootMargin `0 0 -8% 0`) ставить `data-fx-in` → 700 ms `$ease-out`, стагер 70 ms у межах одного батька (максимум 6 кроків = 420 ms). Блоки над згином — одразу при монтуванні сторінки. Немає IO → усе видиме. Кадр A, плитка FieldQuote (стан «ще не з'явилась»).
- Зміна маршруту: `main` — `opacity 0 → 1` + `translate 0 24px → 0`, 520 ms; камера three.js робить «ривок» `z −1.2` і назад за 900 ms. Фокус і скрол — як зараз (`usePageTransition` не змінюється; анімація лише `opacity`/`translate`).

### 5. Нахил карток і магнітні кнопки (лише on і `(hover: hover) and (pointer: fine)`)
- Ціль: `a.tile`, `a.card`, `.card` на Work/Courses. Нахил до курсора: `transform: perspective(900px) rotateX(±4deg max) rotateY(±6deg max) translateY(−3px)`; lerp 0.12; вихід — повернення до 0 за 400 ms `$ease-out`. Відблиск `::after`: `radial-gradient(420px circle at var(--mx) var(--my), var(--fx-glare), transparent 60%)`, opacity 0 → 1 за 200 ms. Межа `--line2`. Кадри A (плитка AI agents), B.
- `.btn.primary`: притягування до курсора в радіусі 80 px, до 6 px по x / 4 px по y, повернення 300 ms.

### 6. Заставка `fx-intro` (кадр E)
- Коли: перший рендер у сесії (`sessionStorage` ключ `fx-intro-seen`), тільки якщо ефекти on на старті. Не показується при ввімкненні кнопкою і на внутрішніх переходах.
- Шар `position: fixed; inset: 0; z-index: 50; background: var(--bg)`, по центру: ім'я `t.name` (кожна літера — `span`; `aria-hidden` на шарі), під ним лінія 2×120 px `linear-gradient(90deg, var(--accent2), var(--accent))` radius 2, ще нижче роль `.lbl` «React / Next.js Developer» (з `t.hl[0]`), унизу 22 px — `t.fxSkip` (`.lbl`, `--faint`). Canvas уже видно крізь шар з opacity .6.
- Таймлайн (≤ 1.9 с): літери 0–900 ms (кожна: `opacity 0→1`, `translate 0 40% → 0`, 500 ms, стагер 28 ms); лінія `width 0 → 120px` 600–1100 ms; роль 800–1200 ms; 1300–1900 ms — шар відкривається знизу вгору `clip-path: inset(0 0 0 0) → inset(0 0 100% 0)`, `cubic-bezier(.7,0,.2,1)`, після чого видаляється з DOM. Клік / будь-яка клавіша → одразу фаза відкриття за 300 ms. Під шаром сторінка вже змонтована (фокус і скрол не чіпаються).

### 7. Перехід при увімкненні `fx-transition` (кадр F) і вимкнення
- Увімкнення: шар `position: fixed; inset: 0; z-index: 60; pointer-events: none`. З центру кнопки, що натиснута (`getBoundingClientRect`), росте кільце-хвиля: коло `radial-gradient(closest-side, transparent 62%, accent2 @ .28 88%, accent @ .22 97%, transparent)` + обвідка 2px `--accent2` 55%; `scale 0 → (діагональ екрана / 40 px)`, 800 ms `cubic-bezier(.2,.7,.2,1)`; з 500 ms шар `opacity 1 → 0` за 400 ms. Паралельно: canvas `opacity 0→1` (900 ms), контент на видимому екрані — fx-поява зі стагером. Разом ≤ 1.2 с, після — шар видаляється.
- Вимкнення: canvas, контурне слово і відблиски `opacity → 0` за 300 ms `ease-out`, потім `data-effects="off"`, ресурси three звільняються. Без кільця.
- Швидкі повторні натискання: кожне натискання скасовує попередній таймлайн; фінальний стан = останнє натискання; шар переходу ніколи не лишається (таймаут-запобіжник 1.5 с).

## States
- **Кнопка:** off / on / hover / focus-visible (outline 2px `--accent`, offset 2 — як у наявних кнопок) / pressed (`scale .96`, 120 ms, лише on). Disabled немає.
- **Чанк three ще вантажиться:** усе, крім canvas, уже працює; canvas з'являється fade 900 ms. Скелетона немає — фон декоративний.
- **WebGL недоступний / чанк не завантажився / context lost:** canvas не з'являється (або гасне 300 ms); паралакс слова, поява, нахил, заставка працюють. Жодного видимого повідомлення.
- **Вкладка прихована:** rAF зупинено; при поверненні — продовження без стрибка (lerp від поточних значень).
- **Зміна теми при on:** кольори частинок/туманностей перетікають 400 ms; кнопки й картки — наявні переходи.
- **Зміна мови:** контурне слово й заставка беруть тексти зі словника; UA довше — слово однаково обрізається краєм екрана (nowrap + clip), це задумано.
- **Перемикання під час заставки:** вимкнення одразу прибирає заставку (fade 200 ms).
- **Dark/light:** обидві теми в кадрах A–F.

## Motion
| Що | Тривалість | Крива |
|---|---|---|
| Заставка (повна) | ≤ 1900 ms | літери `$ease-out`, відкриття `cubic-bezier(.7,0,.2,1)` |
| Кільце ввімкнення | 800 ms + fade 400 ms (разом ≤ 1200) | `$ease-out` |
| Вимкнення | 300 ms | ease-out |
| Поява блоку | 700 ms, стагер 70 ms (≤ 6) | `$ease-out` |
| Вхід сторінки | 520 ms | `$ease-out` |
| Хром-прохід h1 | 1600 ms, затримка 300 | `$ease-out` |
| Нахил / магніт | lerp 0.12, повернення 400 / 300 ms | `$ease-out` |
| Three.js скрол/курсор | lerp 0.08 на кадр | — |
Не анімується: текст абзаців, навігація хедера, бургер-меню (лишається `menuIn`), шрифти, кольори кнопок CTA. Анімуються лише `transform`, `opacity`, `clip-path` (заставка/маска імені) і `background-position` (одноразовий хром-прохід).
Reduced motion: за замовчуванням off (спека). Якщо користувач сам увімкнув — показуємо все, крім заставки й магнітних кнопок (рішення дизайну, див. Open points).

## Accessibility
- Контраст: іконка on `#ff9466` на `#121419` = 8.49:1; `#c2410c` на `#ffffff` = 5.18:1; підказка skip `--faint` на `--bg`: 6.23 (dark) / 5.39 (light); ім'я в заставці 17.78:1.
- Текст над canvas завжди лежить на непрозорих плитках/картках (`--surface` ≥ 88% у кадрах) або на `--bg` з пилом альфа ≤ .55 і розміром ≤ 2.8 px — пил не перетинає гліфи помітно. Контурне слово ≤ 12% альфи, не конкурує з текстом.
- Кнопка 44×44, `aria-pressed`, постійний `aria-label`, стан ще й формою іконки (залита/контур). Фокус-порядок: EN · UA · ✦ · ☀ · CV (меню: EN · UA · ☀ · ✦).
- `fx-canvas`, `fx-intro` (візуально), контурне слово, `fx-transition` — `aria-hidden="true"`; заставка не забирає фокус, Tab під час неї пропускає її (ключ-подія закриває).
- Курсорні ефекти лише для `pointer: fine`; на тач-екранах тільки скрол-паралакс і поява.

## Visual acceptance
- V-1: у хедері ≥901 px кнопка `effects-toggle` стоїть між EN|UA і кнопкою теми, 44×44 px, radius 10; у стані on іконка залита, колір #ff9466 (dark) / #c2410c (light), фон з оранжевим тонуванням; у off — ідентична кнопці теми.
- V-2: на 390 px у відкритому бургер-меню `menu-effects-toggle` 44×44 стоїть у рядку налаштувань праворуч від кнопки теми, рядок не переноситься і не виходить за панель.
- V-3: у стані on на `/`, `/work`, `/about`, `/courses`, `/contact` за контентом видно `fx-canvas` на весь вʼюпорт (position fixed) з пилом і двома туманностями: оранжева згори справа, синя знизу зліва; у light туманності помітно слабші, пил темний.
- V-4: у стані on під шапкою сторінки видно контурне слово сторінки (EN «Selected work» на /work, UA «Роботи»), висота гліфів ≥ 120 px, лише обведення без заливки, обрізане правим краєм без горизонтального скролу.
- V-5: у стані on, після прокручування на 400 px контурне слово зсунуте ліворуч відносно початку (≈100 px), а плитки над/під згином спершу напівпрозорі й зсунуті вниз, потім стають повністю видимими.
- V-6: при наведенні на плитку-посилання Home (десктоп) плитка нахилена в бік курсора (видно перспективне спотворення, ≤ 6°) і має світлу пляму-відблиск під курсором.
- V-7: перше відкриття сесії в стані on показує `fx-intro`: на тлі `--bg` ім'я 84 px (390: 44 px), градієнтна лінія оранжевий→синій під ним, внизу «Click or press any key to skip»; через ≤ 2 с шару немає в DOM.
- V-8: натискання кнопки в стані off показує `fx-transition` — кільце, що розходиться від кнопки (оранжева обвідка, синьо-оранжевий край); через 1.5 с шару немає, сторінка клікабельна.
- V-9: у стані off скріншоти `/` і `/work` (1440 і 390, обидві теми) збігаються з поточними (`.pipeline/motion-effects/design-shots/current-*.png`), відрізняється лише нова кнопка в хедері.
- V-10: h1 сторінки в стані on після завершення появи суцільного кольору `--text` (#f1f2f5 / #111318), без залишкового оранжевого відблиску.

## Open points
- **NEW_DEPENDENCY:** `three` (+ `@types/three`) — уже погоджено в спеці; більше нічого, шрифтів не додаємо.
- **NEW testid:** `effects-icon`, `menu-effects-icon` (іконка кнопки, за зразком `theme-icon-*`). Контурне слово — без testid або `fx-word` (рекомендую `fx-word`, щоб AC-3 перевіряв його відсутність в off).
- **NEW i18n-ключі:** `effectsLabel`, `effectsOn`, `effectsOff`, `fxSkip`, `fxWords` (5 рядків) — у `Dictionary`, en.ts і ua.ts.
- **ASSUMPTION:** користувач із reduce-motion, що вручну ввімкнув ефекти, не бачить заставки й магнітних кнопок (інше — як у всіх).
- **ASSUMPTION:** контурні слова-декорації локалізовані (EN/UA), а не однакові англійські.
- **Примітка для розробника:** fx-поява під on замінює `.rise`/`.reveal` (`animation: none`), тож тести `ui.primary.test.ts`/`ui.badge.test.ts` — нові keyframes не називати `shine`/`blink`. Контурне слово не повинно мати testid, що вже рахуються в `App.test.tsx`.
