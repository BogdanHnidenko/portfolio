import { useCallback, useEffect, useRef, useState } from 'react';

/** Скільки показується підтвердження «Готово» після кліку, мс. */
export const DONE_MS = 1700;

/**
 * Короткочасне підтвердження після кліку (кнопки CV): стан, таймер зняття й очищення при демонтажі.
 * @param ms - тривалість підтвердження, мс
 * @returns `done` — чи показувати підтвердження; `flash` — запустити його (повторні виклики в цей час ігноруються)
 */
export function useDoneFlash(ms: number = DONE_MS): { done: boolean; flash: () => void } {
  // Чи показується підтвердження
  const [done, setDone] = useState(false);
  // Таймер зняття підтвердження
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  /** Показує підтвердження на `ms`; поки воно видиме, виклик нічого не робить. */
  const flash = useCallback(() => {
    if (done) return;
    setDone(true);
    timer.current = window.setTimeout(() => setDone(false), ms);
  }, [done, ms]);

  return { done, flash };
}
