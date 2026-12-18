import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { PATHS } from '../data/routes';
import { INTRO_ATTR, introClock, resetIntroClock } from './introClock';
import { matchesMedia, REDUCED_MOTION_QUERY } from './media';
import type { FxPhase } from './useFxPhase';

/** Ключ sessionStorage: заставку в цій сесії вже показано. */
export const INTRO_SEEN_KEY = 'fx-intro-seen';

/**
 * Чи доречне інтро: це перший візит сесії, система не просить менше руху, а браузер уміє Canvas 2D.
 * Недоступне сховище означає «ні», щоб інтро не поверталось щоразу.
 * @returns true, якщо інтро треба показати
 */
export function shouldShowIntro(): boolean {
  try {
    return (
      window.sessionStorage.getItem(INTRO_SEEN_KEY) === null &&
      !matchesMedia(REDUCED_MOTION_QUERY) &&
      typeof window.CanvasRenderingContext2D !== 'undefined'
    );
  } catch {
    return false;
  }
}

/**
 * Стан інтро. Вирішується лише при монтуванні застосунку: інтро є лише на головній і лише у вау-режимі,
 * увімкнення ефектів кнопкою його не повторює. Позначку «побачено» ставимо одразу, щоб оновлення сторінки в межах сесії не повторювало інтро.
 * @param phase - фаза ефектів
 * @param pathname - шлях першого рендеру
 * @returns чи показувати інтро і дія «інтро закінчилось»
 */
export function useWowIntro(phase: FxPhase, pathname: string): { intro: boolean; endIntro: () => void } {
  // Чи триває інтро; початкове значення рахується один раз
  const [intro, setIntro] = useState(() => {
    // Чи доречне інтро на цьому візиті
    const show = phase === 'on' && pathname === PATHS.home && shouldShowIntro();
    // Годинник готуємо до першого рендеру вау-головної, щоб вона не мигнула повним героєм
    if (show) introClock.active = true;
    return show;
  });
  if (intro && phase !== 'on') setIntro(false);

  // Атрибут на <html> ставимо до першого малювання: хедер, гід і герой лишаються схованими до старту
  useLayoutEffect(() => {
    if (!intro) return;
    document.documentElement.setAttribute(INTRO_ATTR, 'wait');
    return () => {
      document.documentElement.removeAttribute(INTRO_ATTR);
      resetIntroClock();
    };
  }, [intro]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Сховище заборонене — shouldShowIntro у такому разі інтро не показує
    }
  }, []);

  // Стабільний колбек: інакше кожен рендер перезапускав би відлік
  const endIntro = useCallback(() => setIntro(false), []);

  return { intro, endIntro };
}
