// Базові функції руху вау-головної: обмеження, інтерполяція, криві й «вікно» прогресу за скролом.

/** Повне коло в радіанах. */
export const TAU = Math.PI * 2;

/**
 * Обмежує число діапазоном.
 * @param v - вхідне значення
 * @param a - нижня межа
 * @param b - верхня межа
 * @returns значення в межах [a, b]
 */
export function clamp(v: number, a = 0, b = 1): number {
  return Math.min(b, Math.max(a, v));
}

/**
 * Лінійна інтерполяція між двома числами.
 * @param a - значення при t = 0
 * @param b - значення при t = 1
 * @param t - частка 0..1 (не обмежується)
 * @returns проміжне значення
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Згладжений ступінь («smoothstep»): плавний вхід і вихід.
 * @param t - прогрес 0..1
 * @returns згладжений прогрес
 */
export function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * Кубічне гальмування наприкінці.
 * @param t - прогрес 0..1
 * @returns прогрес з гальмуванням
 */
export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Кубічне прискорення на початку.
 * @param t - прогрес 0..1
 * @returns прогрес із прискоренням
 */
export function easeIn(t: number): number {
  return t * t * t;
}

/**
 * Кубічне прискорення й гальмування.
 * @param t - прогрес 0..1
 * @returns прогрес з прискоренням на початку й гальмуванням наприкінці
 */
export function easeIO(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Вікно прогресу: скільки пройшло від `a` до `b`, обмежене 0..1.
 * @param g - поточне значення (прогрес скролу в екранах)
 * @param a - початок вікна
 * @param b - кінець вікна
 * @returns частка 0..1
 */
export function win(g: number, a: number, b: number): number {
  return clamp((g - a) / (b - a));
}
