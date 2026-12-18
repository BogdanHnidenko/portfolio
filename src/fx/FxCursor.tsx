import { useEffect, useRef } from 'react';
import { useT } from '../i18n';
import { cursorState } from './cursor';
import { FINE_POINTER_QUERY, matchesMedia, REDUCED_MOTION_QUERY } from './media';

/** Швидкість наздоганяння кільцем курсора, 1/с (експоненційне згладжування). */
const RING_RATE = 16;

/** Наскільки кільце тягнеться до центра магнітної кнопки (частка відстані). */
const MAGNET_PULL = 0.3;

/** Відстань до цілі, з якої кільце вважається на місці, px. */
const SETTLED_PX = 0.1;

/**
 * Власний курсор (docs/design/wow-motion.md §9): крапка (миттєва) і кільце (з інерцією та витягуванням від швидкості).
 * Над інтерактивним кільце розширюється, над рядком роботи (`data-cursor="project"`) стає оранжевим кружком із міткою «Відкрити ↗».
 * Лише для точного вказівника з наведенням (`hover: hover` і `pointer: fine`); системний курсор ховається атрибутом `data-fx-cursor` на `<html>`.
 * @returns курсор або null на тач-пристроях
 */
export function FxCursor() {
  // Тексти активної мови: мітка «Відкрити»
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
    // Без згладжування й витягування, якщо система просить менше руху
    const reduced = matchesMedia(REDUCED_MOTION_QUERY);
    // Положення миші та кільця
    const mouse = { x: 0, y: 0 };
    // Положення кільця (наздоганяє ціль)
    const ring = { x: 0, y: 0 };
    // Цільове положення кільця: або миша, або притягнуте до магнітної кнопки
    const target = { x: 0, y: 0 };
    // Елементи курсора
    const dot = root.querySelector<HTMLElement>('[data-part="dot"]');
    // Кільце
    const circle = root.querySelector<HTMLElement>('[data-part="ring"]');
    // Мітка «Відкрити ↗»
    const label = root.querySelector<HTMLElement>('[data-part="label"]');
    // Запланований кадр, час попереднього кадру й ознака першого руху
    let frame = 0;
    // Час попереднього кадру, мс (0 — цикл спав)
    let last = 0;
    let moved = false; // перший рух ставить усе в точку без «прильоту»

    /**
     * Ставить елемент у точку.
     * @param element - частина курсора
     * @param transform - значення transform
     */
    const place = (element: HTMLElement | null, transform: string) => {
      if (element) element.style.transform = transform;
    };

    /**
     * Кадр: кільце наздоганяє ціль, витягується вздовж руху; мітка йде за кільцем.
     * @param now - час кадру rAF, мс
     */
    const tick = (now: number) => {
      // Крок часу, обмежений зверху
      const dt = last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60;
      last = now;
      // Частка шляху за кадр
      const k = reduced ? 1 : 1 - Math.exp(-dt * RING_RATE);
      const px = ring.x; // положення до кроку (для швидкості)
      // Положення кільця по Y до кроку
      const py = ring.y;
      ring.x += (target.x - ring.x) * k;
      ring.y += (target.y - ring.y) * k;
      // Швидкість, кут руху й витягування (до +40 % уздовж руху)
      const vx = ring.x - px;
      // Швидкість кільця по Y за кадр
      const vy = ring.y - py;
      // Довжина кроку кільця за кадр, px
      const speed = Math.hypot(vx, vy);
      // Кут руху кільця, градуси
      const angle = (Math.atan2(vy, vx) * 180) / Math.PI;
      // Витягування кільця вздовж руху
      const stretch = reduced ? 1 : 1 + Math.min(speed / 28, 0.4);
      place(circle, `translate3d(${ring.x}px,${ring.y}px,0) rotate(${angle}deg) scale(${stretch.toFixed(3)},${(1 / Math.sqrt(stretch)).toFixed(3)})`);
      place(label, `translate3d(${ring.x}px,${ring.y}px,0)`);
      // Усе на місці — цикл засинає до наступного руху
      const lag = Math.hypot(target.x - ring.x, target.y - ring.y);
      frame = lag > SETTLED_PX ? requestAnimationFrame(tick) : 0;
      if (!frame) last = 0;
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
      // Що під курсором і чи є поруч магнітна кнопка
      const el = event.target instanceof Element ? event.target : null;
      // Магнітна кнопка під вказівником, якщо є
      const magnet = el?.closest<HTMLElement>('[data-magnet]');
      target.x = mouse.x;
      target.y = mouse.y;
      if (magnet) {
        const r = magnet.getBoundingClientRect(); // прямокутник магніту
        target.x += (r.left + r.width / 2 - mouse.x) * MAGNET_PULL;
        target.y += (r.top + r.height / 2 - mouse.y) * MAGNET_PULL;
      }
      if (!moved) {
        moved = true;
        ring.x = target.x;
        ring.y = target.y;
      }
      place(dot, `translate3d(${mouse.x}px,${mouse.y}px,0)`);
      if (!frame) frame = requestAnimationFrame(tick);
      root.dataset.state = cursorState(event.target);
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
      <i className="fx-cursor-ring" data-part="ring" />
      <i className="fx-cursor-dot" data-part="dot" />
      <span className="fx-cursor-label" data-part="label">
        <b>{t.fxCursorOpen} ↗</b>
      </span>
    </div>
  );
}
