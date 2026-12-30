/** Яку частку висоти елемента займає смуга заломлення біля краю. */
const EDGE_RATIO = 0.24;

/** Найменший радіус нейтральної середини карти, px. */
const MIN_CORE_RADIUS = 4;

/** Розміри елемента, під який будується карта заломлення, px. */
export interface RefractionSize {
  width: number;
  height: number;
  radius: number;
}

/**
 * Будує карту зсуву для feDisplacementMap: у центрі нейтральна, біля краю зсуває фон до середини.
 * Червоний канал задає зсув по горизонталі, синій — по вертикалі.
 * @param size - ширина, висота й радіус кутів елемента
 * @returns SVG карти як data URI
 */
export function refractionMap({ width, height, radius }: RefractionSize): string {
  // Радіус не більший за половину висоти: у капсули це повне заокруглення
  const r = Math.min(height / 2, radius);
  // Ширина смуги заломлення біля краю
  const edge = Math.round(height * EDGE_RATIO);
  // Текст SVG: два градієнти каналів і розмита нейтральна середина поверх них
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
    '<defs><linearGradient id="x"><stop stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient>' +
    '<linearGradient id="y" x2="0" y2="1"><stop stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient>' +
    `<filter id="b"><feGaussianBlur stdDeviation="${edge / 2}"/></filter></defs>` +
    `<rect width="${width}" height="${height}" fill="#000"/>` +
    `<rect width="${width}" height="${height}" rx="${r}" fill="url(#x)"/>` +
    `<rect width="${width}" height="${height}" rx="${r}" fill="url(#y)" style="mix-blend-mode:screen"/>` +
    `<rect x="${edge}" y="${edge}" width="${width - 2 * edge}" height="${height - 2 * edge}" rx="${Math.max(r - edge, MIN_CORE_RADIUS)}" fill="#800080" filter="url(#b)"/>` +
    '</svg>';
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
