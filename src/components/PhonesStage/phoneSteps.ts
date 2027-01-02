// Сталі та чисті правила кроків 3D-телефона (docs/design/phone-3d.md): без доступу до DOM.

/** Тривалість одного оберту, мс; те саме значення, що в PhonesStage.module.scss. */
export const SPIN_MS = 1000;
/** Запас понад тривалість оберту на випадок, коли `animationend` не прийшов, мс. */
export const SPIN_FALLBACK_MS = 200;
/** Сумарний рух колеса, з якого починається крок, px. */
export const TRIGGER_PX = 4;
/** Відхід від точки, з якого рідна прокрутка (клавіші, дотик) дає крок, px. */
export const EDGE_PX = 24;
/** Відстань до блоку, з якої жест колеса вже дає крок, px. */
export const NEAR_PX = 64;
/** Пауза між подіями колеса, після якої починається новий жест, мс. */
export const GAP_MS = 140;
/** Тиша прокрутки, після якої позиція вирівнюється, мс. */
export const IDLE_MS = 160;
/** Скільки мілісекунд після події колеса прокрутка вважається колісною. */
export const WHEEL_SCROLL_MS = 200;
/** Мінімальна сила події колеса, що крутиться без пауз, px. */
export const STEADY_PX = 40;
/** Скільки таких подій поспіль без спаду означають новий жест. */
export const STEADY_EVENTS = 3;
/** Висота «рядка» колеса для `deltaMode = 1`, px. */
export const LINE_PX = 16;
/** Мінімальний горизонтальний свайп, px. */
export const SWIPE_PX = 40;
/** У скільки разів горизонталь свайпу має перевищувати вертикаль. */
export const SWIPE_RATIO = 1.5;
/** Поворот пунктирного кільця за один крок, градуси. */
export const RING_STEP_DEG = -120;
/** Номер останнього кроку (екранів три). */
export const LAST_STEP = 2;

/** Позиції прокрутки трьох точок фіксації, px. */
export type Points = readonly [number, number, number];

/** Де вікно відносно блоку: вище (-1), усередині (0), нижче (1). */
export type Zone = -1 | 0 | 1;

/** Стан на початку руху рідної прокрутки: зона і крок. */
export interface ScrollOrigin {
  zone: Zone;
  step: number;
}

/**
 * Визначає зону прокрутки.
 * @param y - scrollY
 * @param points - точки фіксації
 * @returns -1 вище блоку, 0 усередині, 1 нижче
 */
export function zoneOf(y: number, points: Points): Zone {
  if (y < points[0]) return -1;
  return y > points[LAST_STEP] ? 1 : 0;
}

/**
 * Крок, що відповідає позиції, коли прокрутку зробив не користувач (відновлення, якір).
 * @param y - scrollY
 * @param points - точки фіксації
 * @returns номер найближчої точки
 */
export function nearestStep(y: number, points: Points): number {
  // Відстані до кожної точки
  const gaps = points.map((point) => Math.abs(point - y));
  return gaps.indexOf(Math.min(...gaps));
}

/**
 * Крок для рідної прокрутки всередині блоку: вхід згори дає перший екран, знизу — третій,
 * а з блоку — не більше одного кроку після відходу від точки на EDGE_PX.
 * @param from - звідки почався рух
 * @param y - поточний scrollY
 * @param points - точки фіксації
 * @returns номер кроку
 */
export function stepFromScroll(from: ScrollOrigin, y: number, points: Points): number {
  if (from.zone < 0) return 0;
  if (from.zone > 0) return LAST_STEP;
  if (y >= points[from.step] + EDGE_PX) return Math.min(LAST_STEP, from.step + 1);
  if (y <= points[from.step] - EDGE_PX) return Math.max(0, from.step - 1);
  return from.step;
}

/**
 * Чи колесо крутиться без пауз: після оберту такі події вважаються новим жестом, а не інерцією.
 * @param recent - модулі останніх рухів колеса, px
 * @returns true, якщо STEADY_EVENTS подій поспіль сильні й без спаду
 */
export function isSteadyWheel(recent: readonly number[]): boolean {
  return (
    recent.length === STEADY_EVENTS &&
    recent[0] >= STEADY_PX &&
    recent.every((value, index) => index === 0 || value >= recent[index - 1])
  );
}

/**
 * Напрямок кроку за свайпом: вліво — далі, вправо — назад.
 * @param dx - горизонтальний зсув пальця, px
 * @param dy - вертикальний зсув пальця, px
 * @returns 1, -1 або 0, якщо це не горизонтальний свайп
 */
export function swipeDirection(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) <= SWIPE_RATIO * Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}
