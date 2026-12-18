// Таймлайн інтро (≈2,2 с, docs/design/wow-motion.md §4): чисті формули без DOM.
// Оверлей і рушій вау-головної лише читають ці значення за часом `t` і записують їх у стилі.
import { clamp, easeIO, easeOut, lerp, TAU } from './ease';
import { RING_START } from './arc';

/** Тривалість інтро, с. */
export const INTRO_DURATION = 2.2;

/** У скільки разів інтро прискорюється після пропуску (клік / Esc / клавіша). */
export const INTRO_SKIP_SPEED = 7;

/** Точка на екрані, px. */
export interface Point {
  x: number;
  y: number;
}

/**
 * Прогрес відрізка таймлайна: 0 до `a`, 1 після `b`, між ними — через криву.
 * @param t - поточний час, с
 * @param a - початок відрізка, с
 * @param b - кінець відрізка, с
 * @param f - крива пом'якшення (за замовчуванням easeOut)
 * @returns значення 0..1
 */
export function introSeg(t: number, a: number, b: number, f: (p: number) => number = easeOut): number {
  return f(clamp((t - a) / (b - a)));
}

/** Стиль елемента: прозорість і зсув. */
export interface FadeMove {
  opacity: number;
  /** Вертикальний зсув, px (додатний — вниз) */
  ty: number;
}

/** Значення кільця дуги під час інтро. */
export interface IntroRing {
  alpha: number;
  glow: number;
  disc: number;
  flare: number;
  /** Частка кола, що вже намальована */
  reveal: number;
  /** Положення голови комети, рад; null — далі веде звичайна комета */
  headOverride: number | null;
}

/** Усі значення інтро на момент `t`. */
export interface IntroFrame {
  /** Логотип по центру: прозорість, розмите проявлення й політ у хедер 0..1 */
  logo: { opacity: number; blur: number; fly: number };
  /** Оранжева крапка: прозорість «жару» біля логотипа */
  ember: number;
  /** Політ крапки до початку дуги 0..1 і малювання кола 0..1 */
  flight: { fl: number; rv: number };
  ring: IntroRing;
  /** Множник кількості пилу 0..1 */
  dust: number;
  /** Портрет: «запалювання», камера (масштаб) і підсвітка */
  portrait: { opacity: number; brightness: number; saturate: number; scale: number; glow: number };
  /** Прогрес маски кожної літери імені (початок затримки залежить від номера літери) */
  letter: (index: number) => number;
  /** Прогрес підпису «Гніденко» у відсотках для маски `--dr` */
  lastDraw: number;
  /** Крапка біля імені: прозорість і масштаб */
  nameDot: { opacity: number; scale: number };
  /** Статус, роль, технології, дві кнопки */
  copy: FadeMove[];
  /** Підпис унизу героя */
  foot: number;
  /** Логотип у хедері: чи видно текст і крапку */
  brand: { opacity: number; dot: number };
  /** Навігація */
  nav: FadeMove;
  /** Права група хедера; індекс — номер елемента зліва направо */
  right: (index: number) => FadeMove;
  /** Кнопка гіда (з'являється останньою) */
  guide: { opacity: number; ty: number; scale: number };
  /** Прозорість напису «пропустити» */
  skipOpacity: number;
}

/** Кількість елементів тексту героя з поетапною появою. */
export const INTRO_COPY_COUNT = 5;

/**
 * Рахує всі значення інтро за часом.
 * @param t - час інтро, с (0..INTRO_DURATION)
 * @returns значення для оверлея, героя, хедера й гіда
 */
export function introFrame(t: number): IntroFrame {
  const lo = introSeg(t, 0, 0.3); // поява логотипа
  const fly = introSeg(t, 0.9, 1.45, easeIO); // політ логотипа в хедер
  const ember = introSeg(t, 0.12, 0.38) * (1 - introSeg(t, 0.3, 0.42)); // жар крапки перед відльотом
  const fl = introSeg(t, 0.3, 0.78, easeIO); // політ крапки до початку дуги
  const rv = introSeg(t, 0.78, 1.5, easeIO); // малювання кола
  const lit = introSeg(t, 0.55, 1.4, easeIO); // «запалювання» портрета
  const cam = 1 - introSeg(t, 1.05, 1.9, easeIO); // камера від'їжджає
  const tp = introSeg(t, 1.9, 2.2, (p) => p); // поява кнопки гіда
  const k = 1 - Math.pow(1 - tp, 3); // пом'якшення появи гіда
  const dotP = introSeg(t, 1.85, 2.1, (p) => (p < 1 ? 1 - Math.pow(1 - p, 2) : 1)); // крапка біля імені
  const nav = introSeg(t, 1.5, 1.85); // поява навігації
  return {
    logo: { opacity: t > 1.47 ? 0 : lo, blur: (1 - lo) * 8, fly },
    ember: t < 0.3 ? ember : Math.max(0, 1 - introSeg(t, 0.3, 0.38)),
    flight: { fl, rv },
    ring: {
      alpha: introSeg(t, 0.7, 0.95),
      glow: lerp(0.3, 1, introSeg(t, 1.2, 1.9)),
      disc: introSeg(t, 1.1, 1.8),
      flare: introSeg(t, 1.3, 1.9),
      reveal: Math.max(0.001, rv),
      headOverride: rv >= 1 ? null : RING_START + TAU * rv,
    },
    dust: introSeg(t, 1.0, 2.0),
    portrait: { opacity: lit, brightness: 0.06 + 0.94 * lit, saturate: 0.5 + 0.5 * lit, scale: 1 + cam * 0.06, glow: introSeg(t, 0.9, 1.7) },
    letter: (index) => introSeg(t, 1.2 + index * 0.038, 1.55 + index * 0.038),
    lastDraw: introSeg(t, 1.38, 1.9, easeIO) * 140,
    nameDot: { opacity: dotP, scale: dotP * (1 + (1 - dotP) * -0.3) },
    copy: Array.from({ length: INTRO_COPY_COUNT }, (_, i) => {
      const p = introSeg(t, 1.55 + i * 0.06, 1.9 + i * 0.06); // поява елемента з розбіжністю
      return { opacity: p, ty: (1 - p) * 16 };
    }),
    foot: introSeg(t, 1.8, 2.1),
    brand: { opacity: t > 1.46 ? 1 : 0, dot: introSeg(t, 1.46, 1.7) },
    nav: { opacity: nav, ty: (1 - nav) * -10 },
    right: (index) => {
      const p = introSeg(t, 1.58 + index * 0.06, 1.92 + index * 0.06); // розбіжність 60 мс між елементами
      return { opacity: p, ty: (1 - p) * -10 };
    },
    guide: { opacity: tp, ty: (1 - k) * 18, scale: 0.92 + 0.08 * k },
    skipOpacity: t > 1.9 ? 0 : 1,
  };
}

/**
 * Точка на квадратичній кривій Безьє від крапки логотипа до початку дуги (політ крапки).
 * @param from - початок (центр крапки біля логотипа)
 * @param to - кінець (початок дуги кільця героя)
 * @param u - прогрес 0..1
 * @returns положення крапки
 */
export function introDotPoint(from: Point, to: Point, u: number): Point {
  // Контрольна точка: над обома кінцями, щоб політ мав дугу
  const c: Point = { x: lerp(from.x, to.x, 0.45), y: Math.min(from.y, to.y) - Math.abs(to.x - from.x) * 0.28 };
  const m = 1 - u; // доповнення до одиниці
  return { x: m * m * from.x + 2 * m * u * c.x + u * u * to.x, y: m * m * from.y + 2 * m * u * c.y + u * u * to.y };
}

/**
 * Початок дуги кільця героя на екрані (куди прилітає крапка).
 * @param cx - центр кільця по X, px
 * @param cy - центр кільця по Y, px
 * @param R - радіус кільця, px
 * @returns точка початку дуги
 */
export function introRingStart(cx: number, cy: number, R: number): Point {
  return { x: cx + Math.cos(RING_START) * R, y: cy + Math.sin(RING_START) * R };
}
