// Сфера стека: 21 орбіта в перспективі, мітки технологій, обертання з інерцією та імпульси світла між технологіями.
import type { OrbState } from './arc';
import { clamp, lerp, win } from './ease';
import { Spring } from './spring';

/** Кількість орбіт сфери. */
export const NORB = 21;

/** Орбіта: нахил, швидкість руху міток і товщина; `alpha`/`spreadK` оновлюються щокадру. */
export interface Orbit {
  i: number;
  /** Нахил площини орбіти, рад */
  beta: number;
  /** Кутова швидкість міток, рад/с */
  spin: number;
  /** Множник товщини */
  w: number;
  /** Поточний кут розвороту навколо вертикалі, рад */
  alpha: number;
  /** Поточне розкриття 0..1 */
  spreadK: number;
}

/** Технологія на сфері: індекс орбіти й початковий кут. Назви беруться зі словника (`stackKey`) у тому ж порядку. */
export interface TechSlot {
  /** Індекс орбіти */
  o: number;
  /** Початковий кут на орбіті, рад */
  a: number;
}

/** Розташування технологій; порядок збігається з `Dictionary.stackKey`. */
export const TECH: readonly TechSlot[] = [
  { o: 0, a: 0 },
  { o: 4, a: 1.1 },
  { o: 8, a: 2.4 },
  { o: 11, a: 3.7 },
  { o: 14, a: 4.8 },
  { o: 17, a: 5.6 },
  { o: 19, a: 0.8 },
  { o: 2, a: 2.0 },
];

/** Звʼязки технологій, уздовж яких біжать імпульси (пари індексів TECH). */
export const LINKS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 2],
  [0, 4],
  [2, 5],
  [5, 6],
  [3, 2],
  [7, 2],
];

/** Тривалість одного імпульсу, мс. */
export const PULSE_MS = 800;

/** Імпульс світла вздовж звʼязку: від `a` до `b`, стартує в `t0` (мс). */
export interface Pulse {
  a: number;
  b: number;
  t0: number;
  dur: number;
}

/** Стан обертання сфери. */
export interface Sphere {
  /** Базовий кут обертання, рад */
  base: number;
  /** Фаза руху міток по орбітах (інтегрується, щоб зміна швидкості не робила стрибків), с */
  phase: number;
  yaw: number;
  pitch: number;
  /** Множник швидкості: 1 — вільне обертання, менше — сповільнення під курсором */
  speed: number;
  /** Утримувана технологія або −1 */
  hold: number;
  /** Технологія під курсором або −1 */
  hover: number;
  wasHold: boolean;
  /** Пружини нахилу за курсором */
  cy: Spring;
  cp: Spring;
  /** Пружини повороту до утримуваної мітки */
  ty: Spring;
  tp: Spring;
  pulses: Pulse[];
  /** Секунд до наступного автоімпульсу */
  autoT: number;
}

/** Вхідні дані кадру обертання сфери. */
export interface SphereInput {
  /** Час кадру, с */
  dt: number;
  /** Чи є точний вказівник */
  fine: boolean;
  /** Нормований курсор −1..1 */
  nx: number;
  ny: number;
  /** Курсор над сферою */
  overSphere: boolean;
  /** Поточна прозорість сфери (для автоімпульсу) */
  orbAlpha: number;
  /** Поточний час, мс (для імпульсів) */
  nowMs: number;
}

/**
 * Створює орбіти: площини розкладені віялом, швидкості чергуються за знаком.
 * @returns масив із NORB орбіт
 */
export function createOrbits(): Orbit[] {
  return Array.from({ length: NORB }, (_, i) => ({
    i,
    beta: Math.sin(i * 2.1) * 0.5,
    spin: (0.09 + (i % 5) * 0.03) * (i % 2 ? 1 : -1),
    w: i === 0 ? 1.4 : 1,
    alpha: 0,
    spreadK: 0,
  }));
}

/**
 * Створює стан сфери: нахил 0.3 рад, автоімпульс через 2 с.
 * @returns початковий стан
 */
export function createSphere(): Sphere {
  return {
    base: 0,
    phase: 0,
    yaw: 0,
    pitch: 0.3,
    speed: 1,
    hold: -1,
    hover: -1,
    wasHold: false,
    cy: new Spring(30, 9),
    cp: new Spring(30, 9),
    ty: new Spring(60, 12),
    tp: new Spring(60, 12),
    pulses: [],
    autoT: 2,
  };
}

/**
 * Точка орбіти в просторі: розворот орбіти, нахил, потім обертання сфери (yaw, pitch).
 * @param o - орбіта
 * @param th - кут на орбіті, рад
 * @param R - радіус, px
 * @param yaw - поворот сфери навколо вертикалі, рад
 * @param pitch - нахил сфери, рад
 * @returns [x, y, z] після повороту та [x1, y2, z2] до повороту сфери
 */
export function orbitPt(o: Orbit, th: number, R: number, yaw: number, pitch: number): [number, number, number, number, number, number] {
  const al = o.alpha; // розворот орбіти
  const cb = Math.cos(o.beta * o.spreadK); // косинус нахилу
  const sb = Math.sin(o.beta * o.spreadK); // синус нахилу
  const x = Math.cos(th) * R; // точка на колі
  const y = Math.sin(th) * R; // друга координата кола
  const x1 = x * Math.cos(al); // розворот навколо вертикалі
  const z1 = -x * Math.sin(al); // глибина після розвороту
  const y2 = y * cb - z1 * sb; // нахил площини
  const z2 = y * sb + z1 * cb; // глибина після нахилу
  const x3 = x1 * Math.cos(yaw) + z2 * Math.sin(yaw); // поворот сфери: yaw
  const z3 = -x1 * Math.sin(yaw) + z2 * Math.cos(yaw); // глибина після yaw
  const y4 = y2 * Math.cos(pitch) - z3 * Math.sin(pitch); // поворот сфери: pitch
  const z4 = y2 * Math.sin(pitch) + z3 * Math.cos(pitch); // глибина після pitch
  return [x3, y4, z4, x1, y2, z2];
}

/** Параметри перспективної проєкції сфери на екран. */
export interface Projection {
  cx: number;
  cy: number;
  /** Фокусна відстань, px */
  FL: number;
  R: number;
  /** Збільшення при наближенні камери */
  mag: number;
  alpha: number;
}

/**
 * Рахує проєкцію сфери за станом орбіт і зсувом паралакса.
 * @param o - стан орбіт з арки
 * @param parX - паралакс по X (−1..1)
 * @param parY - паралакс по Y (−1..1)
 * @returns проєкція або null, якщо сфера не має розмірів
 */
export function projectOrbit(o: OrbState, parX: number, parY: number): Projection | null {
  if (!o.R) return null;
  const k = o.k ?? 0; // наближення камери
  return {
    R: o.R,
    FL: o.R * (3.2 - 2.0 * k),
    mag: 1 + k * 2.2,
    cx: (o.cx ?? 0) - parX * 6,
    cy: (o.cy ?? 0) - parY * 4,
    alpha: o.alpha,
  };
}

/**
 * Проєктує точку сфери на екран.
 * @param p - проєкція
 * @param q - точка в просторі [x, y, z]
 * @returns екранні x, y та масштаб перспективи
 */
export function screenPoint(p: Projection, q: readonly number[]): { x: number; y: number; s: number } {
  const s = (p.FL / Math.max(p.FL - (q[2] ?? 0), p.R * 0.12)) * p.mag; // масштаб перспективи
  return { x: p.cx + (q[0] ?? 0) * s, y: p.cy + (q[1] ?? 0) * s, s };
}

/**
 * Оновлює розкриття орбіт за станом сфери (перед малюванням і розкладкою міток).
 * @param orbits - орбіти
 * @param o - стан орбіт з арки
 */
export function updateOrbitSpread(orbits: Orbit[], o: OrbState): void {
  const spread = o.spread ?? 0; // розкриття
  for (const ob of orbits) {
    ob.alpha = lerp(Math.PI / 2, (ob.i / NORB - 0.5) * Math.PI + Math.PI / 2, spread);
    ob.spreadK = spread;
  }
}

/**
 * Кут технології на її орбіті.
 * @param sph - стан сфери (фаза руху)
 * @param orbits - орбіти
 * @param i - індекс технології
 * @returns кут, рад
 */
export function techAngle(sph: Sphere, orbits: Orbit[], i: number): number {
  const slot = TECH[i]; // розташування технології
  const ob = slot ? orbits[slot.o] : undefined; // її орбіта
  if (!slot || !ob) return 0;
  return slot.a + sph.phase * ob.spin;
}

/**
 * Куди повернути сферу, щоб утримувана мітка опинилась спереду.
 * @param sph - стан сфери
 * @param orbits - орбіти
 * @returns цільові yaw і pitch, рад
 */
export function holdTarget(sph: Sphere, orbits: Orbit[]): { yaw: number; pitch: number } {
  const slot = TECH[sph.hold]; // утримувана технологія
  const ob = slot ? orbits[slot.o] : undefined; // її орбіта
  if (!slot || !ob) return { yaw: sph.yaw, pitch: sph.pitch };
  const p = orbitPt(ob, techAngle(sph, orbits, sph.hold), 1, 0, 0); // точка до повороту сфери
  return { yaw: Math.atan2(-p[3], p[5]), pitch: Math.atan2(p[4], Math.hypot(p[3], p[5])) };
}

/**
 * Один кадр обертання: сповільнення під курсором, нахил за курсором, поворот до утримуваної мітки й автоімпульс.
 * @param sph - стан сфери (змінюється)
 * @param orbits - орбіти
 * @param inp - вхідні дані кадру
 */
export function stepSphere(sph: Sphere, orbits: Orbit[], inp: SphereInput): void {
  const { dt } = inp; // час кадру
  const want = sph.hold >= 0 ? 0.1 : sph.hover >= 0 || inp.overSphere ? 0.22 : 1; // бажана швидкість
  sph.speed += (want - sph.speed) * (1 - Math.exp(-dt * 4));
  sph.base += dt * 0.11 * sph.speed;
  sph.phase += dt * sph.speed;
  sph.cy.t = inp.fine ? inp.nx * 0.55 : 0;
  sph.cp.t = inp.fine ? -inp.ny * 0.32 : 0;
  sph.cy.step(dt);
  sph.cp.step(dt);
  if (sph.hold >= 0) {
    const h = holdTarget(sph, orbits); // куди дивитись
    sph.ty.t = sph.ty.x + Math.atan2(Math.sin(h.yaw - sph.ty.x), Math.cos(h.yaw - sph.ty.x)); // найкоротший шлях по yaw
    sph.tp.t = h.pitch;
    sph.ty.step(dt);
    sph.tp.step(dt);
    sph.yaw = sph.ty.x;
    sph.pitch = sph.tp.x;
    sph.wasHold = true;
  } else {
    if (sph.wasHold) {
      sph.base = sph.ty.x - sph.cy.x; // плавно віддаємо керування назад вільному обертанню
      sph.wasHold = false;
    }
    sph.ty.x = sph.base + sph.cy.x;
    sph.ty.v = 0;
    sph.tp.x = 0.3 + sph.cp.x;
    sph.tp.v = 0;
    sph.yaw = sph.ty.x;
    sph.pitch = sph.tp.x;
  }
  sph.autoT -= dt;
  if (sph.autoT < 0 && inp.orbAlpha > 0.8 && sph.hold < 0) {
    sph.autoT = 8;
    chainPulse(sph, inp.nowMs);
  }
}

/**
 * Запускає імпульси вздовж усіх звʼязків технології (по черзі з паузою 520 мс).
 * @param sph - стан сфери
 * @param i - індекс технології
 * @param nowMs - поточний час, мс
 */
export function linkPulse(sph: Sphere, i: number, nowMs: number): void {
  let k = 0; // порядковий номер звʼязку технології
  for (const [a, b] of LINKS) {
    if (a === i || b === i) {
      sph.pulses.push({ a: a === i ? a : b, b: a === i ? b : a, t0: nowMs + k * 520, dur: PULSE_MS });
      k++;
    }
  }
}

/**
 * Запускає ланцюг імпульсів React → Next.js → TypeScript → Node.js.
 * @param sph - стан сфери
 * @param nowMs - поточний час, мс
 */
export function chainPulse(sph: Sphere, nowMs: number): void {
  sph.pulses.push({ a: 0, b: 1, t0: nowMs, dur: PULSE_MS }, { a: 1, b: 2, t0: nowMs + PULSE_MS, dur: PULSE_MS }, { a: 2, b: 5, t0: nowMs + PULSE_MS * 2, dur: PULSE_MS });
}

/**
 * Прибирає імпульси, що давно завершились.
 * @param sph - стан сфери
 * @param nowMs - поточний час, мс
 */
export function prunePulses(sph: Sphere, nowMs: number): void {
  sph.pulses = sph.pulses.filter((p) => nowMs < p.t0 + p.dur + 200);
}

/** Екранна точка. */
export interface Pt {
  x: number;
  y: number;
}

/**
 * Контрольна точка вигнутого звʼязку між двома мітками.
 * @param A - перша мітка
 * @param B - друга мітка
 * @returns контрольна точка квадратичної кривої
 */
export function linkControl(A: Pt, B: Pt): Pt {
  return { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 - 24 };
}

/**
 * Точка на квадратичній кривій звʼязку.
 * @param A - початок
 * @param B - кінець
 * @param f - позиція 0..1
 * @returns екранна точка
 */
export function linkPoint(A: Pt, B: Pt, f: number): Pt {
  const c = linkControl(A, B); // контрольна точка
  const m = 1 - f; // доповнення позиції
  return { x: m * m * A.x + 2 * m * f * c.x + f * f * B.x, y: m * m * A.y + 2 * m * f * c.y + f * f * B.y };
}

/** Розкладка однієї мітки технології. */
export interface TechPlacement {
  x: number;
  y: number;
  /** Глибина 0..1 (1 — найближча) */
  d: number;
  transform: string;
  opacity: number;
  zIndex: number;
  interactive: boolean;
  selected: boolean;
}

/**
 * Показувати мітки технологій і їхню прозорість за прогресом скролу.
 * @param g - прогрес скролу
 * @returns чи видимий шар і множник прозорості (fade)
 */
export function techVisibility(g: number): { on: boolean; fade: number } {
  const on = g > 9.35 && g < 10.6; // вікно показу міток
  return { on, fade: on ? win(g, 9.7, 10.05) * (1 - win(g, 10.2, 10.5)) : 0 };
}

/**
 * Розкладає мітку технології на сфері.
 * @param sph - стан сфери
 * @param orbits - орбіти
 * @param p - проєкція
 * @param i - індекс технології
 * @param fade - множник прозорості
 * @returns розкладка мітки
 */
export function placeTech(sph: Sphere, orbits: Orbit[], p: Projection, i: number, fade: number): TechPlacement {
  const slot = TECH[i]; // розташування
  const ob = slot ? orbits[slot.o] : undefined; // орбіта
  if (!slot || !ob) return { x: 0, y: 0, d: 0, transform: '', opacity: 0, zIndex: 0, interactive: false, selected: false };
  const q = orbitPt(ob, techAngle(sph, orbits, i), p.R, sph.yaw, sph.pitch); // точка в просторі
  const { x, y } = screenPoint(p, q); // екранна позиція
  const d = ((q[2] ?? 0) / p.R + 1) / 2; // глибина 0..1
  const selected = sph.hold === i; // чи вибрана мітка
  const dim = sph.hold >= 0 && !selected; // приглушена, бо вибрано іншу
  const sc = (0.78 + d * 0.42) * (selected ? 1.3 : 1); // масштаб
  return {
    x,
    y,
    d,
    transform: `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${sc})`,
    opacity: +(fade * (0.28 + d * 0.72) * (dim ? 0.45 : 1)).toFixed(3),
    zIndex: Math.round(d * 100),
    interactive: fade > 0.5,
    selected,
  };
}

/**
 * Позиція «голови» й хвоста імпульсу в частках звʼязку.
 * @param nowMs - поточний час, мс
 * @param p - імпульс
 * @returns прогрес голови 0..1 або null, якщо імпульс неактивний
 */
export function pulseProgress(nowMs: number, p: Pulse): number | null {
  const u = (nowMs - p.t0) / p.dur; // нормований час
  if (u < 0 || u > 1.2) return null;
  return clamp(u);
}
