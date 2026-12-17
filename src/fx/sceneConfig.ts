/**
 * Кількість частинок за шириною вікна.
 * @param width - ширина вікна, px
 * @returns 1400 для десктопа, 800 для планшета, 450 для телефона
 */
export function particleCount(width: number): number {
  if (width > 1100) return 1400;
  return width > 720 ? 800 : 450;
}

/**
 * Найбільша кількість частинок імені на першому екрані.
 * @param width - ширина вікна, px
 * Ліміти з запасом понад кількість точок у гліфах, щоб літери лишались суцільними.
 * @returns 16000 для десктопа, 9000 для планшета, 4000 для телефона
 */
export function heroParticleCount(width: number): number {
  if (width > 1100) return 16000;
  return width > 720 ? 9000 : 4000;
}

/**
 * Обмежує щільність пікселів: на телефоні сильніше, щоб берегти заряд.
 * @param width - ширина вікна, px
 * @param ratio - devicePixelRatio пристрою
 * @returns щільність для рендера
 */
export function renderPixelRatio(width: number, ratio: number): number {
  return Math.min(ratio || 1, width > 720 ? 2 : 1.5);
}

/** Тривалість збирання однієї частинки першого екрана, мс. */
export const GATHER_MS = 1600;
/** Найбільша затримка збирання зліва направо, мс (спільна хвиля імені й фото). */
export const GATHER_WAVE_MS = 500;

/**
 * Найбільша кількість частинок фото на першому екрані.
 * @param width - ширина вікна, px
 * @returns 24000 для десктопа, 14000 для планшета, 8000 для вузького вікна
 */
export function photoParticleCount(width: number): number {
  if (width > 1100) return 24000;
  return width > 720 ? 14000 : 8000;
}
