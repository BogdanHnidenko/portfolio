// Рідке скло навігації хедера (docs/design/wow-motion.md §6): «таблетка» між пунктами, у якої передній край
// рухається швидше за задній (розтяг), а потім пружинно заспокоюється. Чисті обчислення без DOM.
import { clamp } from './ease';
import { Spring } from './spring';

/** Стан скла: пружини лівого й правого країв. */
export interface GlassState {
  l: Spring;
  r: Spring;
  /** Чи краї вже стояли на пункті (перший кадр ставить їх без польоту) */
  inited: boolean;
}

/** Результат кроку: геометрія таблетки й параметри відблиску. */
export interface GlassFrame {
  /** Лівий край, px */
  left: number;
  /** Ширина, px */
  width: number;
  /** Вертикальне стиснення від розтягу (scaleY) */
  scaleY: number;
  /** Положення відблиску, % */
  sheen: number;
  /** Чи пружини ще рухаються (інакше цикл можна приспати) */
  moving: boolean;
}

/** Жорсткість і демпфування переднього краю: він біжить першим. */
export const GLASS_LEAD: readonly [number, number] = [400, 26];
/** Жорсткість і демпфування заднього краю: він відстає від переднього, звідси розтяг таблетки. */
export const GLASS_TRAIL: readonly [number, number] = [150, 17];

/** Те саме для спокійного режиму: обидва краї однакові, без розтягу. */
export const GLASS_CALM: readonly [number, number] = [520, 46];

/**
 * Створює скло в стані спокою.
 * @returns стан без початкового положення (його ставить перший `stepGlass`)
 */
export function createGlass(): GlassState {
  return { l: new Spring(GLASS_TRAIL[0], GLASS_TRAIL[1]), r: new Spring(GLASS_LEAD[0], GLASS_LEAD[1]), inited: false };
}

/**
 * Один крок скла до пункту меню.
 * @param st - стан скла (змінюється)
 * @param target - ліва й права межа пункту, px
 * @param dt - час кадру, с
 * @param calm - спокійний режим: обидва краї рухаються однаково
 * @returns геометрія таблетки
 */
export function stepGlass(st: GlassState, target: readonly [number, number], dt: number, calm = false): GlassFrame {
  if (!st.inited) {
    st.l.x = st.l.t = target[0];
    st.r.x = st.r.t = target[1];
    st.inited = true;
  }
  // Куди їде таблетка: переднім стає край у напрямку руху
  const dir = Math.sign((target[0] + target[1]) / 2 - (st.l.x + st.r.x) / 2);
  const lead = calm ? GLASS_CALM : GLASS_LEAD; // параметри переднього краю
  const trail = calm ? GLASS_CALM : GLASS_TRAIL; // параметри заднього краю
  const [front, back] = dir >= 0 ? [st.r, st.l] : [st.l, st.r]; // передній і задній край
  front.k = lead[0];
  front.c = lead[1];
  back.k = trail[0];
  back.c = trail[1];
  st.l.t = target[0];
  st.r.t = target[1];
  const l = st.l.step(dt); // новий лівий край
  const r = st.r.step(dt); // новий правий край
  const width = Math.max(10, r - l); // ширина таблетки
  const stretch = clamp((width - (target[1] - target[0])) / 120, -0.1, 0.25); // розтяг відносно пункту
  // Вертикальне стиснення: чим більший розтяг, тим нижча таблетка; швидкість трохи піднімає
  const scaleY = 1 - stretch * 0.18 + clamp(Math.abs(st.l.v + st.r.v) / 20000, 0, 0.05);
  const sheen = 50 + clamp((st.l.v + st.r.v) / 40, -45, 45); // відблиск їде за швидкістю
  // Рух триває, поки хоч один край далеко від цілі або ще має швидкість
  const moving = Math.abs(l - target[0]) > 0.05 || Math.abs(r - target[1]) > 0.05 || Math.abs(st.l.v) > 0.05 || Math.abs(st.r.v) > 0.05;
  return { left: l, width, scaleY, sheen, moving };
}

/** Радіус орбіти крапки логотипа, px. */
export const LOGO_ORBIT_RADIUS = 15;

/**
 * Точки кола, що проходить через початкову точку крапки (центр кола — на `R` вище). Крапка відділяється, обходить коло і повертається.
 * @param radius - радіус орбіти, px
 * @param steps - кількість відрізків кола
 * @returns кадри для Web Animations: зсув крапки й позиція `offset`
 */
export function orbitKeyframes(radius: number, steps: number): { transform: string; offset: number }[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const f = i / steps; // частка кола
    const a = f * Math.PI * 2; // кут
    return { transform: `translate(${(radius * Math.sin(a)).toFixed(2)}px,${(radius * (Math.cos(a) - 1)).toFixed(2)}px)`, offset: f };
  });
}
