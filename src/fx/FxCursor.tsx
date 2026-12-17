import { useEffect, useRef } from 'react';
import { useT } from '../i18n';
import { cursorState } from './cursor';
import { FINE_POINTER_QUERY, matchesMedia, REDUCED_MOTION_QUERY } from './media';

/** Частка відстані за кадр для кільця. */
const RING_LERP = 0.18;
/** Частка відстані за кадр для крапок сліду. */
const TRAIL_LERP = 0.35;
/** Відстань до миші, з якої кільце й слід вважаються на місці, px. */
const SETTLED_PX = 0.1;
/** Крапки сліду: розмір, px, і прозорість. */
const TRAIL = [
  { size: 5, opacity: 0.7 },
  { size: 4.25, opacity: 0.56 },
  { size: 3.5, opacity: 0.42 },
  { size: 2.75, opacity: 0.28 },
  { size: 2, opacity: 0.15 },
];

/**
 * Власний курсор: точка, кільце зі згладжуванням і слід. Лише для точного вказівника;
 * системний курсор ховається атрибутом `data-fx-cursor` на `<html>` після першого руху миші.
 * @returns курсор або null на тач-пристроях
 */
export function FxCursor() {
  // Тексти активної мови
  const t = useT();
  // Корінь курсора
  const rootRef = useRef<HTMLDivElement>(null);
  // Чи є миша або тачпад
  const fine = matchesMedia(FINE_POINTER_QUERY);

  useEffect(() => {
    // Корінь після монтування
    const root = rootRef.current;
    if (!root) return;
    // Корінь документа з міткою для CSS
    const html = document.documentElement;
    // Положення миші, кільця і крапок сліду
    const mouse = { x: 0, y: 0 };
    const ring = { x: 0, y: 0 }; // кільце з відставанням
    const trail = TRAIL.map(() => ({ x: 0, y: 0 })); // крапки сліду
    // Без згладжування й сліду, якщо система просить менше руху
    const reduced = matchesMedia(REDUCED_MOTION_QUERY);
    // Елементи курсора
    const dot = root.querySelector<HTMLElement>('.fx-cursor-dot');
    const circle = root.querySelector<HTMLElement>('.fx-cursor-ring'); // кільце
    const dots = Array.from(root.querySelectorAll<HTMLElement>('.fx-cursor-trail')); // слід
    // Запланований кадр і чи миша вже рухалась
    let frame = 0;
    let moved = false; // перший рух ставить усе в точку без «прильоту»

    /**
     * Ставить елемент у точку.
     * @param element - частина курсора
     * @param point - положення
     */
    const place = (element: HTMLElement | null | undefined, point: { x: number; y: number }) => {
      if (element) element.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
    };

    /** Кадр: кільце й слід наздоганяють мишу. */
    const tick = () => {
      // Частка для кільця
      const lerp = reduced ? 1 : RING_LERP;
      ring.x += (mouse.x - ring.x) * lerp;
      ring.y += (mouse.y - ring.y) * lerp;
      place(circle, ring);
      // Кожна крапка йде за попередньою
      let previous = mouse;
      trail.forEach((point, i) => {
        point.x += (previous.x - point.x) * TRAIL_LERP;
        point.y += (previous.y - point.y) * TRAIL_LERP;
        place(dots[i], point);
        previous = point;
      });
      // Найдальша від миші частина: кільце або хвіст сліду
      const lag = Math.max(...[ring, previous].map((point) => Math.hypot(mouse.x - point.x, mouse.y - point.y)));
      // Усе на місці — цикл засинає до наступного руху
      frame = lag > SETTLED_PX ? requestAnimationFrame(tick) : 0;
    };

    /**
     * Рух вказівника; дотик ховає курсор.
     * @param event - подія вказівника
     */
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        root.removeAttribute('data-visible');
        return;
      }
      mouse.x = event.clientX;
      mouse.y = event.clientY;
      if (!moved) {
        moved = true;
        Object.assign(ring, mouse);
        trail.forEach((point) => Object.assign(point, mouse));
      }
      place(dot, mouse);
      // Перший рух теж малює кадр: кільце й слід стають у точку
      if (!frame) frame = requestAnimationFrame(tick);
      // Що під курсором
      const state = cursorState(event.target);
      root.dataset.state = state;
      root.setAttribute('data-visible', '');
      html.setAttribute('data-fx-cursor', '');
    };

    /** Курсор залишив вікно. */
    const onLeave = () => root.removeAttribute('data-visible');
    /** Кнопку миші натиснуто. */
    const onDown = () => root.setAttribute('data-down', '');
    /** Кнопку відпущено. */
    const onUp = () => root.removeAttribute('data-down');

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointerup', onUp);
    html.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', onUp);
      html.removeEventListener('pointerleave', onLeave);
      html.removeAttribute('data-fx-cursor');
    };
  }, [fine]);

  if (!fine) return null;
  return (
    <div ref={rootRef} className="fx-cursor" data-state="default" aria-hidden="true" data-testid="fx-cursor">
      {TRAIL.map(({ size, opacity }) => (
        <span key={size} className="fx-cursor-trail" style={{ opacity }}>
          <i style={{ width: size, height: size }} />
        </span>
      ))}
      <span className="fx-cursor-ring">
        <i>{t.fxCursorOpen}</i>
      </span>
      <span className="fx-cursor-dot">
        <i />
      </span>
    </div>
  );
}
