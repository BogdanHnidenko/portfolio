// Хвиля перемикання теми (docs/design/wow-motion.md §10): нова тема розходиться колом від кнопки за 720 мс,
// по фронту хвилі йде тонке мідне кільце. View Transitions API, а без нього — фолбек: суцільний шар нового кольору.

/** Тривалість хвилі, мс (у межах 600–800 мс за дизайном). */
export const THEME_WAVE_MS = 720;

/** Крива руху фронту хвилі. */
export const THEME_WAVE_EASE = 'cubic-bezier(.65,.02,.2,1)';

/** Фон кожної теми для фолбек-шару; збігається з `$bg-dark` / `$bg-light` у _tokens.scss. */
export const THEME_BG = { dark: '#08090d', light: '#f6f6f4' } as const;

/** Центр хвилі: точка кнопки у вікні, px. */
export interface WaveOrigin {
  x: number;
  y: number;
}

/**
 * Радіус кола, що накриває все вікно з точки `origin` (до найдальшого кута).
 * @param origin - центр хвилі
 * @param width - ширина вікна, px
 * @param height - висота вікна, px
 * @returns радіус, px
 */
export function waveRadius(origin: WaveOrigin, width: number, height: number): number {
  return Math.hypot(Math.max(origin.x, width - origin.x), Math.max(origin.y, height - origin.y));
}

/** Документ із необовʼязковим View Transitions API (типи DOM його не завжди містять). */
type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<unknown> };
};

/**
 * Мідне кільце по фронту хвилі: розширюється від нуля до повного радіуса й гасне.
 * @param origin - центр хвилі
 * @param radius - кінцевий радіус, px
 * @returns елемент кільця (вже в документі)
 */
function createRing(origin: WaveOrigin, radius: number): HTMLElement {
  // Кільце діаметром у повний радіус, масштабується від 0 до 1
  const ring = document.createElement('div');
  ring.setAttribute('data-testid', 'theme-wave');
  ring.setAttribute('aria-hidden', 'true');
  ring.style.cssText = `position:fixed;z-index:95;left:${origin.x - radius}px;top:${origin.y - radius}px;width:${radius * 2}px;height:${radius * 2}px;border-radius:50%;pointer-events:none;border:2px solid #ffb27a;box-shadow:0 0 40px 6px #ff8a4a88,inset 0 0 40px 6px #ff8a4a44;opacity:0`;
  document.body.append(ring);
  return ring;
}

/**
 * Запускає хвилю й застосовує тему: через View Transitions, якщо браузер їх уміє, інакше через шар-накладку.
 * Без Web Animations (старі браузери, jsdom) тему просто застосовано миттєво.
 * @param origin - центр хвилі (центр кнопки)
 * @param next - тема, на яку перемикаємось (колір фолбек-шару)
 * @param apply - синхронно й ідемпотентно (його можуть викликати двічі) ставить нову тему в DOM
 * @param size - розмір вікна; за замовчуванням поточний
 */
export function runThemeWave(origin: WaveOrigin, next: keyof typeof THEME_BG, apply: () => void, size = { w: window.innerWidth, h: window.innerHeight }): void {
  if (typeof document.body.animate !== 'function') {
    apply();
    return;
  }
  const radius = waveRadius(origin, size.w, size.h); // радіус, що накриває вікно
  const ring = createRing(origin, radius); // мідне кільце на фронті
  ring
    .animate([{ transform: 'scale(0)', opacity: 0.9 }, { transform: 'scale(1)', opacity: 0 }], { duration: THEME_WAVE_MS, easing: THEME_WAVE_EASE })
    .finished.then(() => ring.remove(), () => ring.remove());
  const clip = (r: number) => `circle(${r}px at ${origin.x}px ${origin.y}px)`; // коло хвилі
  const doc = document as ViewTransitionDocument; // документ із можливим VT API
  if (typeof doc.startViewTransition === 'function') {
    const vt = doc.startViewTransition(apply); // знімок старої теми й застосування нової
    void vt.ready
      .then(() => document.documentElement.animate({ clipPath: [clip(0), clip(radius)] }, { duration: THEME_WAVE_MS, easing: THEME_WAVE_EASE, pseudoElement: '::view-transition-new(root)' }))
      .catch(() => {
        // Перехід скасовано (наприклад, новим натисканням): тема вже застосована, хвиля просто не малюється
      });
    return;
  }
  // Фолбек: шар кольору нової теми розходиться колом, а тема змінюється, поки він накриває більшу частину вікна
  const overlay = document.createElement('div');
  overlay.setAttribute('data-testid', 'theme-wave-fill');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.cssText = `position:fixed;inset:0;z-index:94;pointer-events:none;background:${THEME_BG[next]};clip-path:${clip(0)}`;
  document.body.append(overlay);
  const swap = window.setTimeout(apply, THEME_WAVE_MS * 0.45); // тема змінюється, коли шар уже накрив майже все
  overlay
    .animate([{ clipPath: clip(0) }, { clipPath: clip(radius) }], { duration: THEME_WAVE_MS, easing: THEME_WAVE_EASE })
    .finished.then(
      () => {
        window.clearTimeout(swap);
        apply();
        overlay.remove();
      },
      () => {
        window.clearTimeout(swap);
        apply();
        overlay.remove();
      },
    );
}
