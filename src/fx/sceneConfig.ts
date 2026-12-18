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
 * Обмежує щільність пікселів: на телефоні сильніше, щоб берегти заряд.
 * @param width - ширина вікна, px
 * @param ratio - devicePixelRatio пристрою
 * @returns щільність для рендера
 */
export function renderPixelRatio(width: number, ratio: number): number {
  return Math.min(ratio || 1, width > 720 ? 2 : 1.5);
}
