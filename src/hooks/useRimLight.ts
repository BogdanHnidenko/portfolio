import { useEffect, type RefObject } from 'react';
import { onReducedMotion, prefersReducedMotion } from '../utils/motionPrefs';
import { createPointerFx } from '../utils/pointerFx';

/** Атрибут скляних елементів, на обідку яких видно відблиск. */
const GLASS_SELECTOR = '[data-glass]';

/** На якій відстані від курсора відблиск ще помітний (радіус градієнта обідка), px. */
const LIGHT_REACH_PX = 260;

/** Пристрої з мишею чи трекпадом; на дотикових реакція на курсор не потрібна. */
const POINTER_QUERY = '(hover: hover) and (pointer: fine)';

/**
 * Реакція сторінки на курсор: один слухач `pointermove` на корені, оновлення раз на кадр.
 * Скляні елементи поруч із курсором отримують `--mx` / `--my` (відблиск обідка), фон — `--px` / `--py`
 * (паралакс), картка з `data-tilt` під курсором — `--rx` / `--ry` (нахил). Паралакс і нахил вимкнені
 * для дотику та reduced motion; нахил скидається при прокрутці, виході курсора й втраті фокусу вікном.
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
    // Елемент під курсором
    let target: EventTarget | null = null;
    // Чи остання подія прийшла від миші або пера (дотик не нахиляє картки)
    let fromMouse = false;
    // Нахил карток і паралакс фону
    const fx = createPointerFx(root);

    /** Розставляє координати відблиску на елементах поруч із курсором і прибирає з далеких. */
    const paint = () => {
      frame = 0;
      if (fromMouse && !prefersReducedMotion()) fx.paint(x, y, target);
      else fx.reset();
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
      target = event.target;
      fromMouse = event.pointerType !== 'touch';
      if (!frame) frame = window.requestAnimationFrame(paint);
    };

    /** Курсор вийшов із вікна: картка рівна, фон у центрі, запланований кадр скасовано. */
    const onLeave = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      fx.reset();
    };

    // Сторінка, з якої зчитуємо вихід курсора за межі вікна
    const html = document.documentElement;
    // Відписка від зміни налаштування руху
    const offReducedMotion = onReducedMotion(onLeave);
    root.addEventListener('pointermove', onMove, { passive: true });
    html.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', fx.dropTilt);
    window.addEventListener('scroll', fx.dropTilt, { capture: true, passive: true });
    return () => {
      offReducedMotion();
      root.removeEventListener('pointermove', onMove);
      html.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', fx.dropTilt);
      window.removeEventListener('scroll', fx.dropTilt, { capture: true });
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [rootRef]);
}
