import { useEffect, useState } from 'react';
import { useEffectsOn } from './useEffectsOn';

/** Тривалість згасання при вимкненні, мс (та сама, що в effects.scss). */
export const FX_LEAVE_MS = 300;

/** Фаза режиму: увімкнений, згасає після вимкнення, вимкнений. */
export type FxPhase = 'on' | 'leaving' | 'off';

/**
 * Фаза ефектів із затримкою вимкнення, щоб фон і слово встигли згаснути до зняття стилів.
 * @returns поточна фаза
 */
export function useFxPhase(): FxPhase {
  // Чи увімкнені ефекти за вибором чи системою
  const on = useEffectsOn();
  // Чи ще показуємо ефекти (лишається true під час згасання)
  const [shown, setShown] = useState(on);
  if (on && !shown) setShown(true);

  useEffect(() => {
    if (on || !shown) return;
    // Таймер кінця згасання; повторне увімкнення його скасовує
    const timer = window.setTimeout(() => setShown(false), FX_LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [on, shown]);

  if (on) return 'on';
  return shown ? 'leaving' : 'off';
}
