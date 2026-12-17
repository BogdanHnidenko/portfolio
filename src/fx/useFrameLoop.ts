import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

/** Найбільший крок часу між кадрами, с. */
const MAX_DT = 0.1;

/**
 * Цикл кадрів декоративної анімації: працює лише поки елемент на екрані і вкладка видима.
 * @param ref - елемент, за видимістю якого стежимо
 * @param onFrame - отримує секунди від попереднього кадру
 */
export function useFrameLoop(ref: RefObject<Element | null>, onFrame: (dt: number) => void): void {
  // Актуальний обробник кадру
  const handler = useRef(onFrame);
  useLayoutEffect(() => {
    handler.current = onFrame;
  });

  useEffect(() => {
    // Елемент анімації
    const element = ref.current;
    if (!element) return;
    // Запланований кадр і час попереднього
    let frame = 0;
    let last = 0; // 0 — після паузи
    // Чи елемент зараз у вʼюпорті (без IntersectionObserver вважаємо, що так)
    let visible = typeof window.IntersectionObserver !== 'function';

    /**
     * Один кадр.
     * @param now - час кадру, мс
     */
    const tick = (now: number) => {
      handler.current(last ? Math.min((now - last) / 1000, MAX_DT) : 0);
      last = now;
      frame = requestAnimationFrame(tick);
    };

    /** Запускає чи зупиняє цикл за видимістю. */
    const sync = () => {
      if (visible && !document.hidden) {
        if (!frame) {
          last = 0;
          frame = requestAnimationFrame(tick);
        }
        return;
      }
      cancelAnimationFrame(frame);
      frame = 0;
    };

    // Спостерігач за входом у вʼюпорт
    const observer =
      typeof window.IntersectionObserver === 'function'
        ? new IntersectionObserver((entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
            sync();
          })
        : null;
    observer?.observe(element);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}
