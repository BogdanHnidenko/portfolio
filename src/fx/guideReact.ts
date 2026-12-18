// Чисті параметри реакції аватара на кнопці гіда: пози й інтервал між реакціями.

/** Пози аватара для реакції в спокої (за порядком). */
export const GUIDE_POSES = ['smile', 'wave', 'approve'] as const;

/** Найкоротший інтервал між реакціями аватара, мс (15 с). */
export const REACT_MIN_MS = 15000;
/** Розкид інтервалу, мс: разом виходить 15–20 с. */
export const REACT_SPREAD_MS = 5000;

/**
 * Наступний інтервал до реакції аватара.
 * @param random - число 0..1 (за замовчуванням Math.random)
 * @returns мілісекунди в межах 15–20 с
 */
export function nextReactDelay(random: number = Math.random()): number {
  return REACT_MIN_MS + random * REACT_SPREAD_MS;
}
