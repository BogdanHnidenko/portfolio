import { useLayoutEffect, useEffect } from 'react';
import { startParallax } from './parallax';
import { startPointerEffects } from './pointer';
import { startReveal } from './reveal';
import type { FxPhase } from './useFxPhase';

/**
 * Вмикає DOM-ефекти: паралакс, появу блоків, нахил карток і магнітні кнопки. React не ререндериться на кадри.
 * @param phase - фаза ефектів
 * @param pathname - поточний шлях: нова сторінка означає нові блоки
 */
export function useFxInteractions(phase: FxPhase, pathname: string): void {
  // Під час згасання поява і паралакс ще тримаються, щоб сторінка не смикалась
  const shown = phase !== 'off';
  // Курсорні ефекти знімаються одразу
  const on = phase === 'on';

  useLayoutEffect(() => (shown ? startReveal(document.getElementById('main')) : undefined), [shown, pathname]);
  useEffect(() => (shown ? startParallax() : undefined), [shown]);
  useEffect(() => (on ? startPointerEffects() : undefined), [on]);
}
