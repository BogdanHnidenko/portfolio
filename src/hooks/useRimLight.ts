import { useEffect, type RefObject } from 'react';

/** Атрибут скляних елементів, на обідку яких видно відблиск. */
const GLASS_SELECTOR = '[data-glass]';

/** На якій відстані від курсора відблиск ще помітний (радіус градієнта обідка), px. */
const LIGHT_REACH_PX = 260;

/** Пристрої з мишею чи трекпадом; на дотикових відблиск не потрібен. */
const POINTER_QUERY = '(hover: hover) and (pointer: fine)';

/**
 * Веде відблиск скляних обідків за курсором: один слухач `pointermove` на корені, оновлення раз на кадр.
 * Елементи поруч із курсором отримують `--mx` / `--my` (координати курсора всередині елемента).
 * @param rootRef - корінь застосунку
 */
export function useRimLight(rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    // Корінь, усередині якого шукаємо скло
    const root = rootRef.current;
    if (!root || typeof window.matchMedia !== 'function' || !window.matchMedia(POINTER_QUERY).matches) return;
    // id запланованого кадру; 0 — кадр не запланований
    let frame = 0;
    // Останні координати курсора
    let x = 0;
    let y = 0; // по вертикалі

    /** Розставляє координати відблиску на елементах поруч із курсором і прибирає з далеких. */
    const paint = () => {
      frame = 0;
      for (const element of root.querySelectorAll<HTMLElement>(GLASS_SELECTOR)) {
        // Положення елемента у вікні
        const box = element.getBoundingClientRect();
        // Чи дістає відблиск до елемента
        const near =
          x > box.left - LIGHT_REACH_PX && x < box.right + LIGHT_REACH_PX && y > box.top - LIGHT_REACH_PX && y < box.bottom + LIGHT_REACH_PX;
        if (near) {
          element.style.setProperty('--mx', `${x - box.left}px`);
          element.style.setProperty('--my', `${y - box.top}px`);
        } else {
          element.style.removeProperty('--mx');
          element.style.removeProperty('--my');
        }
      }
    };

    /**
     * Запамʼятовує позицію курсора і планує одне оновлення на кадр.
     * @param event - рух вказівника
     */
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = window.requestAnimationFrame(paint);
    };

    root.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      root.removeEventListener('pointermove', onMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [rootRef]);
}
