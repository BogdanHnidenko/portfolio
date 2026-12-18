// Чиста математика пози 3D-телефона (без three.js): цілі повороту за курсором, ідл-покачування, кроки множника.

/** Градуси в радіани. */
const DEG = Math.PI / 180;

/** Нейтральний поворот по Y, рад. */
export const NEUTRAL_Y = -16 * DEG;
/** Нейтральний поворот по X, рад. */
export const NEUTRAL_X = 8 * DEG;
/** Нейтральний поворот по Z, рад. */
export const NEUTRAL_Z = 2 * DEG;
/** Розмах повороту по Y від нейтралі при наведенні, рад. */
export const HOVER_Y = 30 * DEG;
/** Розмах повороту по X від нейтралі при наведенні, рад. */
export const HOVER_X = 14 * DEG;
/** Зсув по X на край сцени при наведенні, мм сцени. */
export const HOVER_SHIFT = 4;
/** Масштаб при наведенні. */
export const HOVER_SCALE = 1.03;
/** Жорсткість пружини повороту. */
export const SPRING_K = 110;
/** Демпфування пружини повороту. */
export const SPRING_C = 17;
/** Тривалість гасіння ідл-покачування при наведенні, с. */
export const IDLE_FADE_OUT = 0.3;
/** Тривалість повернення ідл-покачування після відведення курсора, с. */
export const IDLE_FADE_IN = 0.6;
/** Найбільший крок часу між кадрами, с. */
export const MAX_DT = 0.05;

/** Ціль пози: поворот, зсув і масштаб. */
export interface PoseTarget {
  /** Поворот по Y, рад */
  y: number;
  /** Поворот по X, рад */
  x: number;
  /** Зсув по X, мм сцени */
  shift: number;
  /** Масштаб */
  scale: number;
}

/** Обмежує число діапазоном [-1, 1]. */
function clampUnit(v: number): number {
  return Math.max(-1, Math.min(1, v));
}

/**
 * Ціль пози за положенням курсора відносно центру сцени.
 * @param nx - нормований зсув курсора по горизонталі, −1…1 (null — курсора немає)
 * @param ny - нормований зсув курсора по вертикалі, −1…1 (null — курсора немає)
 * @returns нейтральна поза, якщо курсора немає, інакше поза «до курсора»
 */
export function poseTarget(nx: number | null, ny: number | null): PoseTarget {
  if (nx === null || ny === null) return { y: NEUTRAL_Y, x: NEUTRAL_X, shift: 0, scale: 1 };
  // Нормовані значення в межах діапазону
  const cx = clampUnit(nx);
  // Нормоване значення по вертикалі
  const cy = clampUnit(ny);
  return { y: NEUTRAL_Y + cx * HOVER_Y, x: NEUTRAL_X + cy * HOVER_X, shift: cx * HOVER_SHIFT, scale: HOVER_SCALE };
}

/**
 * Нормує положення курсора відносно прямокутника сцени.
 * @param client - координата курсора у вікні
 * @param start - початок сцени по тій самій осі
 * @param size - розмір сцени по тій самій осі
 * @returns значення −1…1 (0 — центр); для порожньої сцени 0
 */
export function normalizePointer(client: number, start: number, size: number): number {
  if (size <= 0) return 0;
  return clampUnit(((client - start) / size - 0.5) * 2);
}

/**
 * Ідл-покачування: додатки до кутів і висоти, помножені на множник гасіння.
 * @param t - час, с
 * @param amount - множник 0…1 (0 — без покачування)
 * @returns додатки до повороту по Y, X (рад) і до висоти (мм сцени)
 */
export function idleSway(t: number, amount: number): { y: number; x: number; lift: number } {
  return {
    y: 4 * DEG * Math.sin((2 * Math.PI * t) / 7) * amount,
    x: 1.5 * DEG * Math.sin((2 * Math.PI * t) / 9) * amount,
    lift: 1.2 * Math.sin((2 * Math.PI * t) / 5.5) * amount,
  };
}

/**
 * Крок множника ідл-покачування: гасне при наведенні, повертається при відведенні.
 * @param current - поточний множник 0…1
 * @param hovering - чи курсор над сценою
 * @param dt - час кадру, с
 * @returns новий множник 0…1
 */
export function stepIdleAmount(current: number, hovering: boolean, dt: number): number {
  // Новий множник до обмеження
  const next = hovering ? current - dt / IDLE_FADE_OUT : current + dt / IDLE_FADE_IN;
  return Math.max(0, Math.min(1, next));
}
