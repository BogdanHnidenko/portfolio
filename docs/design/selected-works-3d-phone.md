# Design: Вибрані роботи — текстова картка POS і 3D-телефон FieldQuote

- **Task id:** selected-works-3d-phone
- **Platforms:** web (темна головна `AssemblyHome`, режим ефектів)
- **Mockup:** `docs/design/selected-works-3d-phone/mockup.html` (рендери: `.pipeline/selected-works-3d-phone/design-shots/mockup-{390,768,1280}.png`, поточний вигляд: `current-works-1280.png`)

## Summary
Відвідувач головної (рекрутер, клієнт, з десктопа) має за секунду зрозуміти дві роботи і захотіти клікнути. Ідея: **«факт ліворуч, предмет праворуч»**: POS — тиха текстова картка з великою метрикою `<1 s`, FieldQuote — справжній 3D-телефон зі скриншотом застосунку, що «дивиться» на курсор.
Що було не так: обидві плитки — сірі градієнтні «фото» з намальованими CSS-пристроями (планшет-меню, аркуш «Quote #24»), які виглядали як чорно-білі фото й не показували справжній застосунок; хедер перекривав плитки на скролі (не наша задача, лише зауваження).

## Tokens
Усе — наявні токени скоупу `asm-tokens` (`AssemblyHome.module.scss`). Нових CSS-токенів немає.
| Роль | Токен / значення | Де | Нове? |
|---|---|---|---|
| Фон сторінки | `--asm-bg` #0c0c0c | під сценою телефона (сцена прозора) | no |
| Поверхня картки POS | градієнт картки `.agents`: `linear-gradient(118deg, #191919, #101010 56%, #181818)` + світло `radial-gradient(ellipse 60% 70% at 88% 6%, #ffffff0c, transparent 70%)` | `.posCard` | no (повтор `.agents`) |
| Кант скла картки | `box-shadow` з `.art::after` (inset #fff6/#fff3/#fff2) | `.posCard::after` | no |
| Текст / вторинний / тихий | `--asm-fg` #fff / `--asm-fg-2` #ffffffbb / `--asm-fg-3` #ffffff99 | заголовки / опис / meta, «було», підпис метрики | no |
| Лінії | `--asm-line` #ffffff24 | роздільники рядків POS | no |
| Кільця за телефоном | #ffffff17 (r1, суцільне), #ffffff0f (r2, пунктир) | `.stage .ring` | no (як `PhonesStage` `.r1/.r2`) |
| Ховер-стрілка | `--asm-accent` #ff6f32, іконка `--asm-on-accent` | `.round` на ховер/фокус | no |
| Easing | `--asm-ease` cubic-bezier(.19,.8,.24,1) | підйом картки, стрілка | no |
| Пружина повороту | `Spring` з `src/fx/motion/spring.ts`, k=110, c=17 | 3D-телефон | no |

**Типографіка** (Onest, як зараз): meta 14/1.5 440 `--asm-fg-3` + номер Cormorant italic 500 1.5em; `h3` clamp(32px,3vw,50px)/1.15 470 −0.055em; опис clamp(16px,1.21vw,19px)/1.5 `--asm-fg-2`, max 29em; рядки POS clamp(17px,1.3vw,20px) 450; підпис метрики 14 `--asm-fg-3`; «було» clamp(28px,2.4vw,40px) 440 `--asm-fg-3`; «стало» clamp(64px,6.1vw,98px)/1 460 −0.065em (як `h2`), `tabular-nums`; одиниця `.u` 0.42em `--asm-fg-2` (для «було» 0.6em, колір успадковується), відступ зліва 0.14em.
**Радіуси:** картка POS clamp(32px,3.2vw,54px) (як старий `.art`); `.round` 999. **Відступи:** паддінг картки clamp(32px,3.6vw,56px); проміжки 12/14/16/24/48.
**Іконки:** `ArrowUpRightIcon` 22 (у `.round`), стрілка «→» у метриці — наявна `ArrowRightIcon` (stroke 1.9), `aria-hidden`.

## Screens
### Головна → `<section id="works">` (`AssemblyHome.tsx`)
**Layout (≥976 px):**
```
[ Selected work                               All work ↗ ]
┌───────────── POS (1fr) ─────────┐  ┌──── FieldQuote (1fr) ────┐
│ 01 —— Vue.js · React · Next.js  │  │      ◯ кільця            │
│ SkyService POS                  │  │      [3D-телефон]        │
│ опис (2 рядки)                  │  │      тінь-підлога    (↗) │
│ ─ • POS terminal ─────────────  │  └──────────────────────────┘
│ ─ • Kitchen screen ───────────  │  02 —— React Native · Expo
│ ─ • QR menu ──────────────────  │  FieldQuote
│ (вільне місце, flex)            │  опис
│ Catalog load, 1,000+ items      │
│ 10–20s → <1s               (↗)  │
└─────────────────────────────────┘
```
- `.projects`: `grid-template-columns: 1fr 1fr` (було 1.27fr 1fr), gap clamp(24px,3vw,52px), `align-items: stretch`. **Прибрати** `.fq { margin-top: min(5vw,78px) }` — сходинки більше нема; верх картки POS = верх сцени телефона.
- `.cardLink` у POS: `height: 100%`; картка `.posCard` `height: 100%`, `display:flex; flex-direction:column`.

**POS — `.posCard`** (замість `.art` з планшетом; testid `wow-work-row-pos` лишається на `RouteLink`):
1. `.meta` (як зараз) `01` + `Vue.js · React · Next.js`, margin-bottom 14.
2. `h3` «SkyService POS».
3. `p` — новий текст `posP` (нижче), margin-top 13.
4. `ul.rows` margin-top clamp(28px,2.6vw,40px): три `li`, min-height 60 (≤975: 52), border-top 1px `--asm-line`, останній ще й border-bottom; перед текстом крапка 6×6 `#fff6`, відступ 16. Не посилання, просто текст.
5. `.metric` `margin-top:auto`, padding-top clamp(32px,3vw,48px): `small` підпис (margin-bottom 10) + рядок `.val` (flex, `align-items: baseline`, gap clamp(12px,1.2vw,18px), `nowrap`, **padding-right 76px** — місце під стрілку): «було» → стрілка (ширина clamp(20px,1.6vw,26px), `translateY(-.1em)`, `--asm-fg-3`) → «стало». Число й одиниця — окремі `span`, одиниця `.u`.
6. `.round.glass` 60×60 (≤760: 52×52), absolute right 24 / bottom 24 (≤760: 18/18), `aria-hidden`.

**FieldQuote — `.stage`** (замість `.fq .art` + `.sheet` + CSS `.phone`; testid `wow-work-row-fieldquote` лишається на `RouteLink`):
- `.stage` (`data-testid="works-phone-3d"`), `position:relative`, `aspect-ratio: 0.92` (≤760: 1.1), **без фону-плитки, без радіуса, без `::before` хвиль**. `role="img"`, `aria-label` = `appScreenAlts.center`.
- Шари знизу вгору: `.glow` `radial-gradient(ellipse 46% 42% at 50% 46%, #ffffff12, transparent 72%)`; кільце r1 62% ширини, r2 88% (пунктир), центр 50%/47%; `.floor` тінь-підлога: ширина 46%, висота 6%, bottom 4.5%, `radial-gradient(ellipse, #000000b3, transparent 70%)`; потім статичний фолбек і/або `canvas`; `.round.glass` right 24 / bottom 24.
- Телефон займає **86% висоти сцени** (≤760: 84%), верх на 6% (≤760: 7%), центр по горизонталі.
- Під сценою — `.caption` як зараз (`02`, `React Native · Expo`, `FieldQuote`, `fqP` без змін).

**3D-модель (three.js, окремий чанк, патерн `FxCanvas`)** — одиниці сцени = мм реального телефона:
- Корпус: `ExtrudeGeometry` із rounded-rect 71.4 × 147.8, радіус кута 11.8, `depth` 6.2, `bevelEnabled`, `bevelSize` 0.9, `bevelThickness` 0.9, `bevelSegments` 6, `curveSegments` 24 → товщина ≈ 7.8. Центрувати геометрію.
- Матеріали: рамка/бічні грані — `MeshPhysicalMaterial` #2a2b2e, metalness 0.9, roughness 0.32, clearcoat 0.4; передня панель (бортик навколо екрана) — #0b0b0d, roughness 0.2; задня кришка — #1b1c1f, roughness 0.55. (Масив матеріалів Extrude: [грані, бічна смуга].)
- Екран: `ShapeGeometry` rounded-rect **65 × 141.4** (= 720:1566), радіус 8.6, z = передня грань + 0.05; `MeshBasicMaterial` (неосвітлений — справжні кольори скриншоту), текстура `/app/screen-center.webp`, `colorSpace = SRGBColorSpace`, `anisotropy = renderer.capabilities.getMaxAnisotropy()`, UV нормалізувати 0..1 по bbox. **Не малювати** Dynamic Island і статус-бар — вони вже є у скриншоті.
- Відблиск скла: площина того самого розміру, z +0.1, `MeshBasicMaterial` з canvas-градієнтом (115°, #ffffff 12% → 0 на 50%), `transparent`, `opacity` 1, `blending: AdditiveBlending`, `depthWrite:false`; зсув `texture.offset.x = rotY / 35° × 0.25` — блік ковзає протилежно повороту.
- Кнопки: `RoundedBox`-подібні бокси (або Extrude) з матеріалом рамки, виступ 0.6: ліворуч дві гучності 1.1 × 13 (центри y = +44 і +28 від центру), праворуч живлення 1.1 × 21 (y = +36).
- Світло: `RoomEnvironment` через `PMREMGenerator` (з `three/examples/jsm`, це той самий пакет) як `scene.environment`, intensity 0.5; `HemisphereLight` #ffffff/#202020 0.6; `DirectionalLight` #fff4ea 2.2 з (−3, 4, 5); rim `DirectionalLight` #ffffff 1.6 з (4, 1, −3).
- Камера: `PerspectiveCamera` fov 28; відстань підібрати так, щоб корпус займав 86% висоти canvas (≈ 147.8 / 0.86 / (2·tan 14°) ≈ 345). Canvas = розмір `.stage`, `ResizeObserver` → `setSize` + `aspect`.
- Рендерер: `alpha:true`, `antialias:true`, `setPixelRatio(min(devicePixelRatio, 2))`, `ACESFilmicToneMapping`, exposure 1.0, `outputColorSpace = SRGBColorSpace`, прозорий фон (сцена CSS видна крізь).
- Тінь: лише CSS `.floor`, без shadow map.

**Нейтральна поза** (і для 3D, і для статичного фолбеку — мають збігатися, щоб підміна була непомітною): rotY −16°, rotX 8°, rotZ 2°. CSS фолбеку: `perspective: 1600px` на `.stage`, `rotateY(-16deg) rotateX(8deg) rotateZ(2deg)`.

**Статичний фолбек** (`data-testid="works-phone-3d-fallback"`): CSS-рамка з пропорціями 71.4/147.8, `border-radius: 16.5% / 8%`, фон #0b0b0d, кант `inset 0 0 0 1.5px #8a8c92, inset 0 0 0 3px #1b1c1f`, паддінг 4.5%; екран radius `13.2% / 6.1%`, `<img src=FIELDQUOTE_SCREENS.center width=720 height=1566 alt="">` (alt порожній — підпис на `.stage`), відблиск-градієнт як у 3D; бічні кнопки — 3 смужки #3a3c41. Псевдо-товщина: шар `.edge` під лицем з `linear-gradient(90deg, #4a4c51, #2a2b2e 30%, #1b1c1f 70%, #55575c)` і `translateZ(4px)` для лиця. Див. макет.

**Responsive**
- ≥976: як вище.
- 761–975: gap 24; «стало» clamp(48px,6.4vw,64px), «було» clamp(22px,2.8vw,28px); рядки POS 52.
- ≤760: одна колонка, gap 48; картка POS `height:auto` (не тягнеться), потім FieldQuote; сцена aspect 1.1; `.round` 52 / 18. На touch 3D не вмикається (фолбек).

**Copy**
| Ключ (`asm`) | EN | UA |
|---|---|---|
| `posP` (змінено) | System for cafés and restaurants on Vue.js 3. I rewrote the catalog render, so 1,000+ items open almost instantly. | Система для кафе й ресторанів на Vue.js 3. Переписав рендер каталогу — понад 1000 позицій відкриваються майже миттєво. |
| `posRows` (NEW, 3 рядки) | POS terminal · Kitchen screen · QR menu | Каса · Екран кухні · QR-меню |
| `posMetricLbl` (NEW) | Catalog load, 1,000+ items | Завантаження каталогу, 1000+ позицій |
| `posMetricWas` / `posMetricNow` / `posMetricUnit` (NEW) | `10–20` / `<1` / `s` | `10–20` / `<1` / `с` |
| `fqP`, `worksA/worksEm`, `allWork` | без змін | без змін |
| aria сцени | `appScreenAlts.center`: FieldQuote — home screen | з `ua.ts` `appScreenAlts.center` |
Видалити ключі: `posMenu`, `posCats`, `posDrinks`, `posLines`, `posTable`, `posOrder`, `posTotal`, `posPay`, `fqSheet`, `fqMonth`, `fqEntries` (якщо більше ніде не вживаються).

**`data-testid`**: зі спеки без змін — `wow-work-row-pos`, `wow-work-row-fieldquote`, `works-phone-3d` (на `.stage`), `works-phone-3d-canvas` (на `canvas`, лише коли 3D змонтовано), `works-phone-3d-fallback` (статична рамка), `works-phone-3d-screen-fallback` (блюр-заглушка екрана). Нових немає.
**`data-asm`** (для збірки): `pos-card` (нове, на `.posCard`, замінює `pos-art` + `pos-device`), `pos-rows`, `pos-metric`; `fq-stage` (нове, замінює `fq-art`; `fq-phone` лишити на обгортці телефона всередині сцени, `fq-sheet` прибрати). Оновити `assemblyDom.ts` і `KEEP_TRANSFORM` (прибрати `pos-device`, `fq-sheet`).

## States
| Елемент | Стан | Вигляд |
|---|---|---|
| Картка POS | default | як у макеті |
| | hover | картка `translateY(-3px)` 350 ms `--asm-ease`; `.round` поворот 45°, фон `--asm-accent`, іконка `--asm-on-accent` |
| | focus-visible | outline 2px #fff, offset 6, радіус картки; `.round` як на hover |
| Сцена FieldQuote | до завантаження чанка / текстури | статичний фолбек у нейтральній позі (не скелетон); якщо ще не декодувався `img` — рамка показує фон екрана #14161c |
| | 3D готове (перший кадр відрендерено) | canvas `opacity 0→1` 400 ms ease-out, фолбек `1→0` 400 ms, потім `visibility:hidden` (лишається в DOM для фокусу/тестів не обов'язково) |
| | idle (курсор не над сценою) | покачування: rotY += 4°·sin(2πt/7 с), rotX += 1.5°·sin(2πt/9 с), y += 1.2·sin(2πt/5.5 с) |
| | hover (курсор над `.stage`) | екран повертається до курсора: nx, ny ∈ [−1,1] відносно центру `.stage`; ціль rotY = −16° + nx·30°, rotX = 8° + ny·14° (діапазон Y −46…14°, X −6…22°); position.x += nx·4; масштаб 1.0→1.03 (та сама пружина); idle-покачування вимкнене (плавно гасити множник 1→0 за 300 ms) |
| | pointerleave | цілі = нейтральна поза, пружина повертає; idle-множник 0→1 за 600 ms |
| | hover на `.stage` | також `.round` як у POS (ховер на всьому `cardLink`) |
| | reduced-motion / touch (`pointer: coarse`) / без WebGL / помилка створення контексту | лише статичний фолбек, без canvas, без помилок у консолі |
| | скриншот не завантажився (`img.onError` або `TextureLoader` error) | 3D не монтується (або розмонтовується), фолбек з блюр-заглушкою `works-phone-3d-screen-fallback` (рецепт `BlurredScreen`/center з `PhonesStage`) |
| | поза viewport / вкладка прихована | рендер-цикл на паузі (`IntersectionObserver`, `visibilitychange`) |
| | unmount | `renderer.dispose()`, `forceContextLoss()`, dispose геометрій/матеріалів/текстур, зняти слухачі |
| Довгий текст | UA | опис POS 3–4 рядки; метрика `nowrap`, не переноситься на жодній ширині ≥360 |

## Motion
- Поворот: `Spring` (k=110, c=17, ~0.6 с до спокою, легкий переліт) окремо для rotY, rotX, position.x, scale. dt обмежити 0.05 с.
- Ховер картки POS і стрілки: 350 ms `--asm-ease`, лише transform і background-color.
- Поява 3D: crossfade 400 ms. Вхідна збірка (assembly) анімує `pos-card`, `pos-rows`, `pos-metric`, `fq-stage`, `fq-phone` тими самими кроками, що й раніше `pos-art`/`fq-art`.
- Не анімується: кільця, glow, тінь-підлога, текст.
- Reduced motion: жодного 3D/покачування; ховер картки без переходу (миттєво).

## Accessibility
- Контраст (на #191919 картки): `--asm-fg-3` ≈ #a1a1a1 → 6.80:1; `--asm-fg-2` ≈ #c3c3c3 → 9.98:1; білий 17.58:1; ховер-стрілка #190d08 на #ff6f32 → 6.87:1.
- Обидві роботи — одне посилання кожна (`RouteLink`), ціль ≥ 60 px стрілка, вся картка клікабельна; ім'я посилання = текст картки.
- `canvas` і фолбек-`img` — `aria-hidden`/`alt=""`; підпис — `role="img"` + `aria-label` на `.stage` (`appScreenAlts.center`).
- Обертання лише від миші; клавіатура не потрібна (декоративне). Фокус видно (outline 2px).
- Збільшення тексту 200%: картка POS росте по висоті (`height:auto` у межах grid), метрика не накладається на стрілку завдяки padding-right 76.

## Visual acceptance
- V-1: у `wow-work-row-pos` немає `img`, `canvas`, CSS-планшета чи градієнтної плитки; є рівно 3 рядки (POS terminal / Kitchen screen / QR menu; UA: Каса / Екран кухні / QR-меню) з роздільниками 1px #ffffff24 і метрика «10–20s → <1s» (UA «10–20с → <1с»).
- V-2: на 1280 px дві колонки однакової ширини (±2 px); верх картки POS і верх сцени телефона на одній лінії (±2 px); низ картки POS на рівні низу опису FieldQuote (±8 px). Сходинки `margin-top` у FieldQuote немає.
- V-3: картка POS — радіус 32–54 px (clamp), фон темний градієнт #191919→#101010, без сірих (#777/#aaa) відтінків; число «<1» має розмір 64–98 px, білий, «10–20» — сірий `#ffffff99`.
- V-4: у FieldQuote немає аркуша «Quote #24» і сірої плитки-фону; телефон займає 84–88% висоти сцени, у нейтральній позі повернутий вліво (видно праву бічну грань), на екрані — скриншот «Needs attention» у справжніх кольорах (жовта кнопка «+», кольорові крапки).
- V-5: при наведенні курсора в правий нижній кут сцени телефон за ≤ 0.8 с повертається екраном праворуч-донизу (rotY ≈ 14°, rotX ≈ 22°), без ривків; після виходу курсора за ≤ 1 с повертається в нейтральну позу і далі ледь помітно покачується.
- V-6: при `prefers-reduced-motion: reduce` або на touch є `works-phone-3d-fallback` у тій самій нейтральній позі, `works-phone-3d-canvas` відсутній, консоль без помилок.
- V-7: якщо `/app/screen-center.webp` повертає 404 — видно рамку телефона з блюр-заглушкою (`works-phone-3d-screen-fallback`), без зламаної іконки зображення.
- V-8: при ≤760 px — одна колонка: картка POS, під нею сцена (aspect ≈ 1.1) і підпис FieldQuote; метрика в один рядок і не перекривається круглою стрілкою (52 px).
- V-9: ховер на будь-якій картці: стрілка `.round` повертається на 45° і стає оранжевою #ff6f32; картка POS піднімається на 3 px.

## Open points
- ASSUMPTIONS: (1) опис POS переписано, щоб не дублювати три рядки («кафе й ресторани» — з наявного POS-меню з кавою; підтвердити з користувачем); (2) метрика в білому, не оранжевому — оранжевий на головній лишається для дії/ключового слова; (3) сцена без плитки-фону, лише світіння й кільця, як у `PhonesStage`; (4) колонки 1:1 замість 1.27:1, бо POS тепер текст; (5) лише центральний скриншот (`screen-center`), без перемикання екранів.
- NEW_DEPENDENCY: немає (`three` уже є; `RoomEnvironment` — частина `three/examples/jsm`).
- Макет телефона — CSS-наближення пози; кути й пропорції в документі є джерелом правди для three.js.
- Bento `HomePage` не змінюється.
