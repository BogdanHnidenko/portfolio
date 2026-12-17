import { useCallback, useEffect, useState } from 'react';
import { matchesMedia, REDUCED_MOTION_QUERY } from './media';
import type { FxPhase } from './useFxPhase';

/** Ключ sessionStorage: перший рендер цієї сесії вже відбувся. */
export const INTRO_SEEN_KEY = 'fx-intro-seen';

/**
 * Чи доречна заставка: це перший рендер сесії і система не просить менше руху.
 * Недоступне сховище означає «ні», щоб заставка не поверталась щоразу.
 * @returns true, якщо заставку треба показати
 */
function shouldShowIntro(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) === null && !matchesMedia(REDUCED_MOTION_QUERY);
  } catch {
    return false;
  }
}

/**
 * Стан заставки. Вирішується лише при монтуванні застосунку, тож увімкнення кнопкою її не показує.
 * @param phase - фаза ефектів
 * @returns чи показувати заставку і дія «заставка закінчилась»
 */
export function useFxIntro(phase: FxPhase): { intro: boolean; endIntro: () => void } {
  // Чи триває заставка
  const [intro, setIntro] = useState(() => phase === 'on' && shouldShowIntro());
  if (intro && phase === 'off') setIntro(false);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Сховище заборонене — shouldShowIntro у такому разі заставку не показує
    }
  }, []);

  // Стабільний колбек: інакше кожен рендер перезапускав би відлік заставки
  const endIntro = useCallback(() => setIntro(false), []);

  return { intro, endIntro };
}
