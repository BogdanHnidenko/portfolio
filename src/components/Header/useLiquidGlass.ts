import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';
import { createGlass, stepGlass } from '../../fx/motion/glass';
import { useT } from '../../i18n';

/**
 * Рідке скло навігації: «таблетка» під пунктом, що наведений або активний. Краї мають різну жорсткість, тож таблетка розтягується
 * в русі й пружинно заспокоюється. Цикл кадрів іде лише поки таблетка рухається; без `enabled` (звичайний режим) нічого не робить.
 * @param navRef - обгортка навігації (`position: relative`), у якій лежать пункти
 * @param glassRef - елемент-таблетка всередині навігації
 * @param enabled - чи ввімкнені ефекти
 */
export function useLiquidGlass(navRef: RefObject<HTMLElement | null>, glassRef: RefObject<HTMLElement | null>, enabled: boolean): void {
  // Поточний шлях і мова: від них залежать активний пункт і ширини підписів
  const { pathname } = useLocation();
  // Тексти активної мови: від довжини підписів залежать ширини пунктів
  const t = useT();
  // Пружини країв і номер пункту під курсором чи фокусом (-1 — жодного)
  const glass = useRef(createGlass());
  // Номер пункту під курсором чи фокусом (-1 — жодного)
  const hover = useRef(-1);
  // Ручка «розбудити цикл»: її ставить ефект, а викликають і зміна шляху, і наведення
  const wake = useRef<() => void>(() => undefined);

  useEffect(() => {
    // Навігація й таблетка після монтування
    const nav = navRef.current;
    // Елемент-таблетка
    const el = glassRef.current;
    if (!enabled || !nav || !el) {
      if (el) el.style.opacity = '0';
      return;
    }
    let raf = 0; // id кадру
    let last = 0; // час попереднього кадру, мс

    /**
     * Межі пункту, на якому має стояти таблетка: наведений, інакше активний.
     * @returns ліва й права межа в px відносно навігації або null, коли пункту немає
     */
    const target = (): [number, number] | null => {
      const links = Array.from(nav.querySelectorAll<HTMLElement>('a')); // пункти меню
      const active = links.findIndex((a) => a.getAttribute('aria-current') === 'page'); // активний пункт
      const link = links[hover.current >= 0 ? hover.current : active]; // потрібний пункт
      return link ? [link.offsetLeft, link.offsetLeft + link.offsetWidth] : null;
    };

    /**
     * Крок анімації таблетки.
     * @param now - час кадру rAF, мс
     */
    const tick = (now: number) => {
      raf = 0;
      const dt = last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60; // крок часу
      last = now;
      const goal = target(); // куди їхати
      if (!nav.offsetWidth || !goal) {
        el.style.opacity = '0';
        last = 0;
        return;
      }
      const f = stepGlass(glass.current, goal, dt); // нова геометрія
      el.style.opacity = '1';
      el.style.width = `${f.width}px`;
      el.style.transform = `translateX(${f.left}px) scale(1,${f.scaleY.toFixed(3)})`;
      el.style.setProperty('--sp', `${f.sheen.toFixed(1)}%`);
      el.style.setProperty('--gh', hover.current >= 0 ? '1' : '0.6');
      if (f.moving) raf = requestAnimationFrame(tick);
      else last = 0;
    };

    wake.current = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    /**
     * Запам'ятовує пункт під вказівником чи фокусом.
     * @param event - подія наведення або фокусу
     */
    const onOver = (event: Event) => {
      const link = (event.target as Element | null)?.closest('a'); // пункт, над яким вказівник
      // Номер пункту, на якому вказівник чи фокус
      const idx = link ? Array.from(nav.querySelectorAll('a')).indexOf(link) : -1;
      if (idx !== hover.current) {
        hover.current = idx;
        wake.current();
      }
    };
    /** Вказівник чи фокус пішли з навігації: таблетка повертається під активний пункт. */
    const onOut = () => {
      hover.current = -1;
      wake.current();
    };

    nav.addEventListener('pointerover', onOver);
    nav.addEventListener('pointerleave', onOut);
    nav.addEventListener('focusin', onOver);
    nav.addEventListener('focusout', onOut);
    // Зміна розміру навігації (мова, ширина вікна) переставляє таблетку без польоту
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => wake.current());
    observer?.observe(nav);
    wake.current();
    return () => {
      cancelAnimationFrame(raf);
      nav.removeEventListener('pointerover', onOver);
      nav.removeEventListener('pointerleave', onOut);
      nav.removeEventListener('focusin', onOver);
      nav.removeEventListener('focusout', onOut);
      observer?.disconnect();
      wake.current = () => undefined;
      glass.current = createGlass();
    };
  }, [navRef, glassRef, enabled]);

  // Зміна сторінки чи мови: перерахувати ціль (aria-current змінюється після рендеру)
  useLayoutEffect(() => {
    wake.current();
  }, [pathname, t]);
}
