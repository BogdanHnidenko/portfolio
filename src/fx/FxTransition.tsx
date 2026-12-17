import { useEffect } from 'react';
import { useFxStore } from './fxStore';

/** Через скільки мілісекунд шар кільця прибирається з DOM (800 мс росту, згасання з 500 мс). */
export const TRANSITION_MS = 1200;

/**
 * Кільце-хвиля з центру натиснутої кнопки. Кожне нове натискання перезапускає анімацію; шар не ловить кліки.
 * @returns шар переходу або null, коли переходу немає
 */
export function FxTransition() {
  // Поточний перехід
  const transition = useFxStore((state) => state.transition);
  // Дія прибирання шару
  const stop = useFxStore((state) => state.stopTransition);

  useEffect(() => {
    if (!transition) return;
    // Таймер-запобіжник: шар не лишається навіть без подій анімації
    const timer = window.setTimeout(stop, TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [transition, stop]);

  if (!transition) return null;
  // Діаметр кільця в кінці росту — діагональ вікна
  const size = Math.ceil(Math.hypot(window.innerWidth, window.innerHeight));
  return (
    <div key={transition.id} className="fx-transition" aria-hidden="true" data-testid="fx-transition">
      <div
        className="fx-ring"
        style={{ left: transition.x - size / 2, top: transition.y - size / 2, width: size, height: size }}
      />
    </div>
  );
}
