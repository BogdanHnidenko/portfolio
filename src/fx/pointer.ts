import headerStyles from '../components/Header/Header.module.scss';
import homeStyles from '../pages/HomePage.module.scss';
import ui from '../styles/ui.module.scss';
import { FINE_POINTER_QUERY, matchesMedia, REDUCED_MOTION_QUERY } from './media';

/** Найбільший нахил навколо горизонтальної та вертикальної осей, градуси. */
const TILT_X_DEG = 4;
/** Нахил навколо вертикальної осі, градуси. */
const TILT_Y_DEG = 6;

/** Частка відстані до цільового нахилу за кадр. */
const LERP = 0.12;

/** Відстань від краю кнопки, з якої вона тягнеться до курсора, px. */
const MAGNET_RADIUS = 80;

/** Найбільше зміщення кнопки по горизонталі й вертикалі, px. */
const MAGNET_X = 6;
/** Зміщення по вертикалі, px. */
const MAGNET_Y = 4;

/** Сила великої кнопки email: радіус і найбільше зміщення, px. */
const EMAIL_MAGNET = { radius: 120, x: 14, y: 14 };

/** Що тягнеться до курсора: кнопки, пункти меню, стрілки й елементи з міткою. */
const MAGNET_TARGETS = [
  `.${ui.btn}`,
  `.${headerStyles.ibtn}`,
  '[data-testid^="nav-link-"]',
  '[data-fx-magnet-el]',
].join(',');

/** Картки з нахилом: плитки й картки-посилання та картки на Work і Courses. */
const TILT_TARGETS = [
  `a.${homeStyles.tile}`,
  `a.${ui.card}`,
  `[data-testid="page-work"] .${ui.card}`,
  `[data-testid="page-courses"] .${ui.card}`,
].join(',');

/**
 * Обмежує число діапазоном [-1, 1].
 * @param value - вхідне значення
 * @returns обмежене значення
 */
function clampUnit(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

/**
 * Зсув магнітної кнопки: нуль поза радіусом, інакше пропорційний положенню курсора відносно центра.
 * @param rect - прямокутник кнопки
 * @param x - курсор по горизонталі
 * @param y - курсор по вертикалі
 * @param strength - радіус дії і найбільше зміщення
 * @returns зміщення в пікселях або null, якщо курсор далеко
 */
export function magnetOffset(
  rect: DOMRect,
  x: number,
  y: number,
  strength = { radius: MAGNET_RADIUS, x: MAGNET_X, y: MAGNET_Y },
): { x: number; y: number } | null {
  // Відстань від курсора до найближчого краю кнопки
  const distance = Math.hypot(
    Math.max(rect.left - x, 0, x - rect.right),
    Math.max(rect.top - y, 0, y - rect.bottom),
  );
  if (!rect.width || distance > strength.radius) return null;
  return {
    x: clampUnit((x - rect.left - rect.width / 2) / (rect.width / 2 + strength.radius)) * strength.x,
    y: clampUnit((y - rect.top - rect.height / 2) / (rect.height / 2 + strength.radius)) * strength.y,
  };
}

/**
 * Нахил карток з відблиском і магнітні головні кнопки; лише для точного вказівника.
 * Магнітні кнопки вимкнені, якщо система просить менше руху.
 * @returns функція зупинки або undefined, якщо вказівник неточний
 */
export function startPointerEffects(): (() => void) | undefined {
  if (!matchesMedia(FINE_POINTER_QUERY)) return undefined;
  // Чи тягнути кнопки до курсора
  const magnetic = !matchesMedia(REDUCED_MOTION_QUERY);
  // Картка під курсором
  let card: HTMLElement | null = null;
  // Цільовий і поточний нахил у градусах
  const target = { x: 0, y: 0 };
  // Поточний згладжений нахил
  const current = { x: 0, y: 0 };
  // Запланований кадр нахилу
  let frame = 0;
  // Кнопки, яким зараз задано зміщення
  const pulled = new Set<HTMLElement>();

  /** Кадр нахилу: наближає поточний кут до цільового. */
  const tick = () => {
    frame = 0;
    if (!card) return;
    current.x += (target.x - current.x) * LERP;
    current.y += (target.y - current.y) * LERP;
    card.style.setProperty('--fx-rx', `${current.x.toFixed(2)}deg`);
    card.style.setProperty('--fx-ry', `${current.y.toFixed(2)}deg`);
    if (Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.01) frame = requestAnimationFrame(tick);
  };

  /** Відпускає картку: CSS-перехід повертає її в нуль. */
  const release = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    card?.removeAttribute('data-fx-tilt');
    card = null;
    current.x = 0;
    current.y = 0;
  };

  /** Відпускає всі притягнуті кнопки. */
  const releaseButtons = () => {
    for (const button of pulled) button.style.removeProperty('translate');
    pulled.clear();
  };

  /**
   * Оновлює цілі за положенням курсора.
   * @param event - рух вказівника
   */
  const onMove = (event: PointerEvent) => {
    // Картка під курсором зараз
    const next = event.target instanceof Element ? event.target.closest<HTMLElement>(TILT_TARGETS) : null;
    if (next !== card) release();
    if (next) {
      card = next;
      // Положення картки у вікні
      const rect = next.getBoundingClientRect();
      // Курсор відносно картки, від 0 до 1
      const px = (event.clientX - rect.left) / (rect.width || 1);
      // Та сама відносна позиція по вертикалі
      const py = (event.clientY - rect.top) / (rect.height || 1);
      target.x = -clampUnit(py * 2 - 1) * TILT_X_DEG;
      target.y = clampUnit(px * 2 - 1) * TILT_Y_DEG;
      next.setAttribute('data-fx-card', '');
      next.setAttribute('data-fx-tilt', '');
      next.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      next.style.setProperty('--my', `${event.clientY - rect.top}px`);
      if (!frame) frame = requestAnimationFrame(tick);
    }
    if (!magnetic) return;
    for (const button of document.querySelectorAll<HTMLElement>(MAGNET_TARGETS)) {
      // Зміщення кнопки або null, якщо курсор далеко
      const offset = magnetOffset(
        button.getBoundingClientRect(),
        event.clientX,
        event.clientY,
        button.dataset.fxMagnetEl === 'email' ? EMAIL_MAGNET : undefined,
      );
      button.setAttribute('data-fx-magnet', '');
      if (offset) {
        button.style.setProperty('translate', `${offset.x.toFixed(1)}px ${offset.y.toFixed(1)}px`);
        pulled.add(button);
      } else if (pulled.delete(button)) {
        button.style.removeProperty('translate');
      }
    }
  };

  /** Курсор залишив вікно — все повертається на місце. */
  const onLeave = () => {
    release();
    releaseButtons();
  };

  document.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  return () => {
    document.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    onLeave();
    for (const element of document.querySelectorAll<HTMLElement>('[data-fx-card], [data-fx-magnet]')) {
      element.removeAttribute('data-fx-card');
      element.removeAttribute('data-fx-magnet');
      for (const name of ['--fx-rx', '--fx-ry', '--mx', '--my']) element.style.removeProperty(name);
    }
  };
}
