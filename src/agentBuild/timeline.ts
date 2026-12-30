/** Чиста математика збірки: тривалості, крок і криві руху (формули з прототипу макета). */

/** Пауза перед першим кроком, мс. */
export const LEAD_MS = 300;

/** Скільки агенти летять назад після останнього кроку, мс. */
export const FLY_MS = 600;

/** Найбільше кроків; зайві блоки ставляться разом з останнім. */
export const MAX_STEPS = 10;

/**
 * Загальна тривалість збірки за кількістю блоків.
 * @param blocks - кількість блоків
 * @returns мілісекунди
 */
export function totalMs(blocks: number): number {
  if (blocks <= 4) return 4400;
  return blocks <= 8 ? 5000 : 5800;
}

/**
 * Тривалість одного кроку конвеєра.
 * @param blocks - кількість блоків
 * @param agents - кількість агентів (3 на комп'ютері, 2 на телефоні)
 * @returns мілісекунди
 */
export function stepMs(blocks: number, agents: number): number {
  return (totalMs(blocks) - LEAD_MS - FLY_MS) / (blocks + agents - 1);
}

/**
 * Обмежує значення відрізком.
 * @param value - значення
 * @param min - нижня межа
 * @param max - верхня межа
 * @returns значення в межах
 */
export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Лінійна інтерполяція.
 * @param from - початок
 * @param to - кінець
 * @param k - частка шляху 0–1
 * @returns проміжне значення
 */
export function mix(from: number, to: number, k: number): number {
  return from + (to - from) * k;
}

/**
 * Крива ease-out cubic.
 * @param k - час 0–1
 * @returns прогрес 0–1
 */
export function easeOut(k: number): number {
  return 1 - Math.pow(1 - k, 3);
}

/**
 * Крива ease-in-out cubic.
 * @param k - час 0–1
 * @returns прогрес 0–1
 */
export function easeInOut(k: number): number {
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}
