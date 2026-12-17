/** Запит системного «менше руху». */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Точний вказівник із наведенням: миша чи тачпад. */
export const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

/**
 * Перевіряє media query; без matchMedia (старі браузери, jsdom) вважає, що умова не виконується.
 * @param query - текст media query
 * @returns true, якщо умова виконується
 */
export function matchesMedia(query: string): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
}
