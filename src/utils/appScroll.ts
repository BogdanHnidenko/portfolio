// Позначки прокрутки, яку зробив сам застосунок: інші слухачі `scroll` не мають сприймати її як дію користувача.

/** Скільки мілісекунд позначка чинна: подія `scroll` приходить на найближчому кадрі, мс. */
const MARK_MS = 200;
/** Допуск збігу позиції (дробові scrollY на HiDPI-екранах), px. */
const TOLERANCE_PX = 1;

// Остання позначка: куди прокрутили і коли
let mark: { top: number; at: number } | null = null;

/**
 * Запамʼятовує, що зараз застосунок сам прокрутить вікно на цю позицію.
 * @param top - цільовий scrollY, px
 */
export function markAppScroll(top: number): void {
  mark = { top, at: performance.now() };
}

/**
 * Чи поточна позиція — наслідок щойно зробленої прокрутки самим застосунком.
 * @param y - поточний scrollY, px
 * @returns true, якщо позиція збігається зі свіжою позначкою
 */
export function isAppScroll(y: number): boolean {
  return mark !== null && performance.now() - mark.at < MARK_MS && Math.abs(y - mark.top) <= TOLERANCE_PX;
}

/** Забуває позначку (між тестами). */
export function clearAppScroll(): void {
  mark = null;
}
