import { useRef } from 'react';
import { matchesMedia, REDUCED_MOTION_QUERY } from '../../fx/media';
import { useFrameLoop } from '../../fx/useFrameLoop';
import { useT } from '../../i18n';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import s from './WorkCarousel.module.scss';

/** Кут між сусідніми панелями, градуси (5 панелей). */
const PANEL_ANGLE = 72;
/** Радіус кільця відносно ширини панелі на десктопі й на вузьких екранах. */
const RADIUS_RATIO = 1.35;
const RADIUS_RATIO_NARROW = 0.9; // до 900 px
/** Швидкість автообертання, градусів за секунду (оберт за 40 с). */
const SPIN_SPEED = 9;
/** Поворот на піксель прокрутки, градуси. */
const SCROLL_SPIN = 0.08;
/** Прозорість задньої панелі; передня — 1. */
const BACK_OPACITY = 0.35;
/** Кут кільця до першого кадру, градуси. */
const REST_ANGLE = -18;

/**
 * 3D-карусель робіт на /work: декоративне кільце з пʼяти панелей. Клік прокручує до справжньої картки.
 * @returns карусель, прихована від скрінрідера
 */
export function WorkCarousel() {
  // Тексти активної мови
  const t = useT();
  // Контейнер і кільце
  const rootRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null); // кільце, що обертається
  // Накопичений кут і чи курсор над каруселлю
  const motion = useRef({ spin: REST_ANGLE, hover: false });
  // Панелі: три кейси, FieldQuote і клієнтські застосунки; `target` — справжня картка
  const panels = [
    ...t.cases.map((item, i) => ({ label: t.g1, title: item.title, metric: item.metric, target: '[data-testid="case-card"]', at: i })),
    { label: t.appsOwn, title: t.featTitle, metric: t.appLive, target: '[data-testid="app-own"]', at: 0 },
    { label: t.appsClient, title: t.ndaTitle, metric: 'NDA', target: '[data-testid="app-nda"]', at: 0 },
  ];

  useFrameLoop(rootRef, (dt) => {
    // Стан руху
    const state = motion.current;
    if (!state.hover && !matchesMedia(REDUCED_MOTION_QUERY)) state.spin += SPIN_SPEED * dt;
    // Повний кут із прокруткою
    const angle = state.spin + window.scrollY * SCROLL_SPIN;
    // Кільце і ширина його панелі (задає CSS)
    const ring = ringRef.current;
    if (!ring) return;
    const width = (ring.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0; // ширина панелі
    // Радіус; кільце відсунуте на нього, щоб передня панель була в натуральну величину
    const radius = width * (window.innerWidth > 900 ? RADIUS_RATIO : RADIUS_RATIO_NARROW);
    ring.style.transform = `translateZ(${-radius}px) rotateY(${angle}deg)`;
    Array.from(ring.children).forEach((child, i) => {
      // Панель кільця
      const panel = child as HTMLElement;
      // Косинус кута до глядача: відʼємний — панель позаду
      const cos = Math.cos(((i * PANEL_ANGLE + angle) * Math.PI) / 180);
      // Позаду текст був би дзеркальним — ховаємо його
      panel.toggleAttribute('data-back', cos < 0);
      // Наскільки вона повернута до глядача
      const facing = Math.max(0, cos);
      panel.style.transform = `rotateY(${i * PANEL_ANGLE}deg) translateZ(${radius}px)`;
      panel.style.opacity = String(BACK_OPACITY + (1 - BACK_OPACITY) * facing);
    });
  });

  return (
    <div ref={rootRef} className={s.carousel} aria-hidden="true" data-testid="fx-carousel">
      <div
        ref={ringRef}
        className={s.ring}
        onPointerEnter={() => (motion.current.hover = true)}
        onPointerLeave={() => (motion.current.hover = false)}
      >
        {panels.map((panel) => (
          <div
            key={panel.title}
            className={s.panel}
            tabIndex={-1}
            data-fx-cursor="open"
            onClick={() =>
              document.querySelectorAll(panel.target)[panel.at]?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
            }
          >
            <span className={cx(ui.lbl, s.label)}>{panel.label}</span>
            <span className={s.title}>{panel.title}</span>
            <span className={s.metric}>{panel.metric}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
