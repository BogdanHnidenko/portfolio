// Стан світлової дуги за прогресом скролу `g`: кільце героя → лінія → дуга за телефоном → орбіти → горизонт.
import { easeIn, easeIO, lerp, smooth, win } from './ease';
import type { Geometry } from './geometry';

/** Параметри кільця або великої дуги (які поля задані — залежить від етапу). */
export interface RingState {
  /** Загальна прозорість 0..1 */
  alpha: number;
  /** Центр і радіус, px */
  cx?: number;
  cy?: number;
  R?: number;
  /** Горизонтальне стиснення (перевертання ребром) */
  sx?: number;
  /** Товщина і сила світіння, множники */
  thick?: number;
  glow?: number;
  /** Прозорість темного диска, відблиску камери й підсвітки під курсор */
  disc?: number;
  flare?: number;
  curs?: number;
  /** Кут початку дуги, рад */
  a0?: number;
  /** Прогрес світла вздовж лінії (слова «загораються»); −1 — вимкнено */
  energy?: number;
  /** Частка кола, що вже намальована (інтро) */
  reveal?: number;
  /** Примусове положення голови комети (інтро) */
  headOverride?: number | null;
}

/** Параметри орбітальної сфери. */
export interface OrbState {
  alpha: number;
  /** Розкриття орбіт 0..1 */
  spread?: number;
  /** Наближення камери 0..1 */
  k?: number;
  cx?: number;
  cy?: number;
  R?: number;
}

/** Повний стан полотна на кадр. */
export interface ArcState {
  ring: RingState;
  orb: OrbState;
  hor: { alpha: number };
  /** Множник кількості пилу */
  dust: number;
  /** Горизонтальна лінія дуги в сцені 03 (її рядки «розкриваються» нею), px */
  lineY?: number;
  lineE?: number;
}

/** Кут, з якого починається дуга кільця героя, рад. */
export const RING_START = -2.5;

/**
 * Рахує стан полотна за прогресом скролу й вимірами.
 * @param g - прогрес скролу в екранах
 * @param M - виміри сцени
 * @returns стан кільця, орбіт, горизонту й пилу
 */
export function arcState(g: number, M: Geometry): ArcState {
  const A: ArcState = { ring: { alpha: 0 }, orb: { alpha: 0 }, hor: { alpha: 0 }, dust: 1 }; // стан за замовчуванням: усе сховане
  const { W, H, LY } = M; // розміри вікна й висота лінії
  // 01 → 02: кільце росте, виходить за екран і стає лінією
  const e1 = win(g, 0.22, 1.3); // прогрес розкриття
  if (g < 5.0) {
    const R0 = M.R0; // радіус кільця героя
    const big = Math.max(W, H) * 42; // радіус «майже прямої» лінії
    const qr = Math.pow(e1, 1.45); // прогрес росту радіуса
    const qt = smooth(win(e1, 0, 1)); // прогрес зсуву кільця вгору
    const R = e1 <= 0 ? R0 : R0 * Math.pow(big / R0, qr); // поточний радіус
    const top = lerp(M.cy0 - R0, LY, qt); // верх дуги
    const cx = lerp(M.cx0, W * 0.5, qt); // центр по X
    A.ring = {
      cx,
      cy: top + R,
      R,
      alpha: 1,
      sx: 1,
      thick: lerp(1, 0.5, win(e1, 0.35, 1)),
      glow: lerp(1, 0.55, win(e1, 0.35, 1)),
      disc: 1 - win(e1, 0, 0.5),
      flare: 1 - win(e1, 0.4, 0.8),
      curs: 1 - win(e1, 0, 0.3),
      a0: RING_START,
    };
    A.lineE = -1;
    if (g > 1.3) A.ring.energy = win(g, 1.55, 2.45);
    // 02 → 03: лінія опускається й відкриває роботи
    if (g > 3.0) {
      const yFirst = M.rowsTop; // верх першого рядка
      const yEnd = M.rowsBot; // низ списку
      const y = g < 3.4 ? lerp(LY, yFirst, smooth(win(g, 3.0, 3.4))) : lerp(yFirst, yEnd, easeIO(win(g, 3.45, 4.5))); // поточна висота лінії
      A.ring.cy = y + R;
      A.lineY = y;
      A.ring.energy = -1;
      A.ring.alpha = 1 - win(g, 4.55, 4.85);
    }
    if (g > 4.95) A.ring.alpha = 0;
  }
  // 04: дуга повертається за центральним телефоном
  const Rs = M.SR * 1.15; // радіус дуги за телефоном
  if (g > 6.3 && g < 9.4) {
    const flip = easeIO(win(g, 8.7, 9.25)); // перевертання ребром
    A.ring = {
      cx: M.stx,
      cy: M.sty,
      R: Rs * lerp(1, 0.87, flip),
      alpha: win(g, 6.3, 7.1) * (1 - win(g, 9.0, 9.35)),
      sx: Math.max(0.004, g > 8.7 ? Math.abs(Math.cos(flip * Math.PI * 0.489)) : 1),
      thick: 1,
      glow: 1,
      disc: 0,
      flare: 1,
      curs: 0.6,
      a0: RING_START,
    };
  }
  // 05: орбіти / сфера
  if (g > 8.8 && g < 11.2) {
    A.orb = {
      alpha: win(g, 8.85, 9.2) * (1 - win(g, 10.5, 11.0)),
      spread: easeIO(win(g, 9.1, 10.0)),
      k: easeIn(win(g, 10.3, 11.0)),
      cx: M.stx,
      cy: M.sty,
      R: M.SR,
    };
  }
  // 06: тепле світло горизонту
  if (g > 10.4) A.hor = { alpha: smooth(win(g, 10.55, 11.2)) };
  return A;
}
