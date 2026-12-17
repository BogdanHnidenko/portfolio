/** Колір із каналами 0..1 і прозорістю. */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * Розбирає значення CSS-токена (`#rgb`, `#rrggbb`, `rgb()`, `rgba()`). three.js відкидає альфу з попередженням
 * у консоль, тому розбираємо самі.
 * @param value - текст властивості
 * @returns колір або null, якщо формат невідомий
 */
export function parseCssColor(value: string): Rgba | null {
  // Значення без пробілів по краях
  const text = value.trim();
  // Шістнадцятковий запис
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text)?.[1];
  if (hex) {
    // Повний шестизначний вигляд
    const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
    // Число 0xRRGGBB
    const int = parseInt(full, 16);
    return { r: (int >> 16) / 255, g: ((int >> 8) & 255) / 255, b: (int & 255) / 255, a: 1 };
  }
  // Список чисел із rgb() / rgba()
  const parts = /^rgba?\(([^)]+)\)$/i.exec(text)?.[1]?.split(/[\s,/]+/).filter(Boolean).map(Number);
  if (!parts || parts.length < 3 || parts.some(Number.isNaN)) return null;
  // Канали 0..255 і необовʼязкова прозорість
  const [r = 0, g = 0, b = 0, a = 1] = parts;
  return { r: r / 255, g: g / 255, b: b / 255, a };
}
