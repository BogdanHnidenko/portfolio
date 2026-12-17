/** Стан власного курсора залежно від того, над чим він. */
export type CursorState = 'default' | 'link' | 'open' | 'text' | 'native';

/**
 * Визначає стан курсора за елементом під ним.
 * @param target - елемент під вказівником
 * @returns стан; `native` — поля вводу, де лишається системний курсор
 */
export function cursorState(target: EventTarget | null): CursorState {
  if (!(target instanceof Element)) return 'default';
  if (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return 'native';
  if (target.closest('[data-fx-cursor="open"], [data-testid="case-card"]')) return 'open';
  if (target.closest('a, button, summary, label, [role="button"]')) return 'link';
  return target.closest('p, li, h1, h2, h3, h4') ? 'text' : 'default';
}
