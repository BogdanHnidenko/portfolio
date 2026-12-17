import { useCallback, useEffect, useState } from 'react';
import { PATHS } from '../data/routes';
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
 * На головній заставки немає: її роль виконує збирання імені з частинок.
 * @param phase - фаза ефектів
 * @param pathname - шлях першого рендеру
 * @returns чи показувати заставку і дія «заставка закінчилась»
 */
export function useFxIntro(phase: FxPhase, pathname: string): { intro: boolean; endIntro: () => void } {
  // Чи триває заставка
  const [intro, setIntro] = useState(() => phase === 'on' && pathname !== PATHS.home && shouldShowIntro());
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
