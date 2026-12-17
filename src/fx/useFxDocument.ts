import { useLayoutEffect, useRef } from 'react';
import type { FxPhase } from './useFxPhase';

/**
 * Доводить до кінця скінченні CSS-анімації: після вимкнення ефектів браузер запускає базові `rise` / `pagein`
 * заново, а спокійний вигляд не має блимати.
 */
function finishRestartedAnimations(): void {
  if (typeof document.getAnimations !== 'function') return;
  for (const animation of document.getAnimations()) {
    // Нескінченні та привʼязані до прокрутки анімації лишаються як є
    if (animation.timeline !== document.timeline || animation.effect?.getTiming().iterations === Infinity) continue;
    animation.finish();
  }
}

/**
 * Ставить `data-effects` на `<html>` відповідно до фази.
 * @param phase - фаза ефектів
 */
export function useFxDocument(phase: FxPhase): void {
  // Чи вже був увімкнений стан на цій сторінці
  const wasOn = useRef(false);
  // Значення атрибута: під час згасання стилі ще діють
  const value = phase === 'off' ? 'off' : 'on';

  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-effects', value);
    if (value === 'off' && wasOn.current) finishRestartedAnimations();
    wasOn.current = value === 'on';
  }, [value]);
}
