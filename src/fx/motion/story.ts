// Скрол-історія вау-головної: вікна `g` кожної сцени, точки спокою, згладжений скрол і вибір активної сцени.
// g = згладжений scrollY / висота вікна; усе оборотне й не блокує прокрутку.

/** Ідентифікатори сцен за порядком 01 → 06. */
export const SCENE_IDS = ['s1', 's2', 's3', 's4', 's5', 's6'] as const;

/** Ідентифікатор сцени. */
export type SceneId = (typeof SCENE_IDS)[number];

/** Старти вікон `g` для шести сцен. */
export const ST: readonly number[] = [0, 1.3, 3.3, 5.3, 8.7, 10.7];

/** Довжини вікон `g` для шести сцен (у висотах вікна). */
export const LEN: readonly number[] = [1.3, 2, 2, 3.4, 2, 1];

/** Точки спокою: значення `g`, до якого прокручує навігація. */
export const REST: Readonly<Record<SceneId, number>> = { s1: 0, s2: 2.98, s3: 4.5, s4: 8.25, s5: 10.15, s6: 11.7 };

/** На скільки (у `g`) сусідні панелі перекриваються для плавного переходу. */
export const OVERLAP = 0.32;

/** Швидкість наздоганяння згладженого скролу, 1/с. */
const SCROLL_FOLLOW = 9;

/**
 * Загальна висота прокручуваної зони в екранах: сума довжин + 1 (остання сцена має ще екран, щоб дійти до точки спокою).
 * @returns висота в висотах вікна
 */
export function storyLength(): number {
  return LEN.reduce((sum, len) => sum + len, 0) + 1;
}

/**
 * Номер активної сцени за `g` (для шкали й навігації).
 * @param g - прогрес скролу
 * @returns індекс сцени 0..5
 */
export function sceneIndex(g: number): number {
  if (g < 1.15) return 0;
  if (g < 3.15) return 1;
  if (g < 5.15) return 2;
  if (g < 8.5) return 3;
  if (g < 10.45) return 4;
  return 5;
}

/**
 * Чи видима панель сцени: власне вікно ± перекриття; остання лишається до кінця.
 * @param g - прогрес скролу
 * @param i - індекс сцени
 * @returns true, якщо панель треба показувати
 */
export function pinVisible(g: number, i: number): boolean {
  const start = ST[i] ?? 0; // початок вікна сцени
  const len = LEN[i] ?? 1; // довжина вікна сцени
  return (g > start - OVERLAP && g < start + len + OVERLAP) || (i === ST.length - 1 && g > start - OVERLAP);
}

/**
 * Експоненційно наздоганяє реальний скрол: згладжений `sy` прямує до `scrollY`.
 * @param sy - поточне згладжене значення, px
 * @param target - реальний scrollY, px
 * @param dt - час кадру, с
 * @returns нове згладжене значення, px
 */
export function followScroll(sy: number, target: number, dt: number): number {
  const next = sy + (target - sy) * (1 - Math.exp(-dt * SCROLL_FOLLOW)); // крок до цілі
  return Math.abs(target - next) < 0.3 ? target : next;
}

/**
 * Позиція прокрутки (px) для точки спокою сцени; +0.5 px, щоб не лишатись на межі.
 * @param id - ідентифікатор сцени
 * @param height - висота вікна, px
 * @returns scrollY у пікселях
 */
export function restScrollTop(id: SceneId, height: number): number {
  return REST[id] * height + 0.5;
}

/**
 * Індекс сцени, чия точка спокою найближча до `g` (для збереження позиції між режимами).
 * @param g - прогрес скролу
 * @returns індекс 0..5
 */
export function nearestRest(g: number): number {
  let best = 0; // найближча сцена
  let bestD = Infinity; // відстань до неї
  SCENE_IDS.forEach((id, i) => {
    const d = Math.abs(REST[id] - g); // відстань до точки спокою
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}
