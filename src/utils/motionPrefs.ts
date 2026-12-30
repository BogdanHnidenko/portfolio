/** Медіазапит системного налаштування «зменшити рух». */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Чи просив користувач зменшити рух; читається щоразу, бо налаштування можна змінити на льоту.
 * @returns true, якщо рух слід вимкнути; false також там, де `matchMedia` немає
 */
export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * Підписується на зміну налаштування «зменшити рух».
 * @param onReduce - викликається, коли користувач увімкнув зменшення руху
 * @returns функція відписки
 */
export function onReducedMotion(onReduce: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => undefined;
  // Список медіазапиту; у старих Safari та тестових заглушках `addEventListener` може не бути
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  /** Реагує лише на увімкнення зменшення руху. */
  const listener = () => {
    if (query.matches) onReduce();
  };
  query.addEventListener?.('change', listener);
  return () => query.removeEventListener?.('change', listener);
}
