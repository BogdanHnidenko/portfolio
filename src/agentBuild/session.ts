/** Життєвий цикл збірки однієї сторінки: коли стартувати, що її пропускає і коли вона вважається зібраною. */
import type { BuildText, PageId } from '../i18n/types';
import { onReducedMotion, prefersReducedMotion } from '../utils/motionPrefs';
import { createBuild, type Build } from './layer';
import { isBuilt, markBuilt } from './memory';

/** Атрибут `<html>`, поки вміст прихований до старту (ставить і inline-скрипт index.html). */
export const BOOT_ATTR = 'data-build-boot';
/** Атрибут «застосунок узяв приховування на себе»: запобіжник index.html його не чіпає. */
export const CLAIM_ATTR = 'data-build-claimed';
/** Атрибут «запобіжник index.html уже показав вміст»: збирати пізно. */
export const EXPIRED_ATTR = 'data-build-expired';

/** Тривалість проявлення при пропуску, мс. */
export const SKIP_FADE_MS = 200;
/** Скільки максимум чекати шрифти, мс. */
const FONTS_WAIT_MS = 400;
/** Крок перевірки, чи завершився перехід між вкладками, мс. */
const TRANSITION_POLL_MS = 16;
/** Якщо збірка не стартувала за цей час, сторінка показується одразу, мс. */
export const START_TIMEOUT_MS = 2500;
/** Допуск прокрутки, яку не вважаємо дією користувача, px. */
const SCROLL_TOLERANCE_PX = 2;

/** Події вводу, якими користувач пропустив збірку. */
const skipEvents = new WeakSet<Event>();

/**
 * Чи ця подія вже витрачена на пропуск збірки: інші слухачі не мають її перехоплювати.
 * @param event - подія вводу
 * @returns true, якщо нею пропущено збірку
 */
export function skippedBuild(event: Event): boolean {
  return skipEvents.has(event);
}

/** Керування збіркою сторінки ззовні. */
export interface BuildSession {
  /** Одразу показує готову сторінку */
  skip: () => void;
  /** Сторінку прибирають з екрана */
  dispose: () => void;
}

/** Параметри збірки. */
export interface BuildSessionOptions {
  page: PageId;
  /** Корінь застосунку; читається перед стартом, бо ref батька ще не готовий під час layout-ефекту */
  getRoot: () => HTMLElement | null;
  /** Тексти активної мови */
  getText: () => BuildText;
}

/** Порожня сесія: збірки не буде. */
const IDLE: BuildSession = { skip: () => undefined, dispose: () => undefined };

/**
 * Запускає збірку сторінки, якщо вона ще не зібрана: ховає вміст, чекає шрифти й кінець переходу, анімує.
 * @param options - сторінка, корінь і тексти
 * @returns керування збіркою
 */
export function startBuildSession({ page, getRoot, getText }: BuildSessionOptions): BuildSession {
  const html = document.documentElement; // тут атрибути приховування
  if (html.hasAttribute(EXPIRED_ATTR)) {
    html.removeAttribute(EXPIRED_ATTR);
    markBuilt(page);
    return IDLE;
  }
  if (prefersReducedMotion() || isBuilt(page)) {
    html.removeAttribute(BOOT_ATTR);
    return IDLE;
  }
  html.setAttribute(CLAIM_ATTR, '');
  html.setAttribute(BOOT_ATTR, '');

  let build: Build | null = null; // намальована збірка
  let ended = false; // чи все вже прибрано
  let frame = 0; // кадр анімації
  let pollTimer: ReturnType<typeof setTimeout> | undefined; // очікування переходу
  let startY = 0; // прокрутка на старті
  const size = { w: window.innerWidth, h: window.innerHeight }; // розмір вікна на старті
  const listeners = new AbortController(); // усі слухачі пропуску
  let offMotion: () => void = () => undefined; // відписка від reduced motion

  /** Знімає таймери, слухачі й атрибути. */
  const teardown = () => {
    ended = true;
    cancelAnimationFrame(frame);
    clearTimeout(pollTimer);
    clearTimeout(guard);
    listeners.abort();
    offMotion();
    html.removeAttribute(BOOT_ATTR);
    html.removeAttribute(CLAIM_ATTR);
  };

  /**
   * Завершує збірку: сторінка вважається зібраною.
   * @param fadeMs - тривалість проявлення
   */
  const end = (fadeMs: number) => {
    if (ended) return;
    teardown();
    build?.finish(fadeMs);
    markBuilt(page);
  };

  // Запобіжний таймер: примусово завершує збірку, якщо вона зависла
  const guard = setTimeout(() => {
    if (!build) end(0);
  }, START_TIMEOUT_MS); // запобіжник

  /**
   * Кадр анімації.
   * @param startedAt - час першого кадру
   */
  const loop = (startedAt: number | null) => {
    frame = requestAnimationFrame((now) => {
      const origin = startedAt ?? now; // відлік
      const t = now - origin; // час збірки
      try {
        if (!build || t >= build.total) {
          end(0);
          return;
        }
        build.render(t);
      } catch {
        // Помилка малювання: краще готова сторінка, ніж зламана
        end(0);
        return;
      }
      loop(origin);
    });
  };

  /** Міряє сторінку, малює перший кадр і відкриває вміст. */
  const start = () => {
    if (ended) return;
    if (html.hasAttribute('data-vt')) {
      pollTimer = setTimeout(start, TRANSITION_POLL_MS);
      return;
    }
    const root = getRoot(); // корінь застосунку
    try {
      if (!root || document.visibilityState === 'hidden') {
        end(0);
        return;
      }
      startY = window.scrollY;
      build = createBuild(root, page, getText());
      if (!build) {
        end(0);
        return;
      }
      build.render(0);
    } catch {
      // Помилка вимірювання: показуємо готову сторінку
      root?.querySelector('[data-testid="agent-build"]')?.remove();
      end(0);
      return;
    }
    html.removeAttribute(BOOT_ATTR);
    loop(null);
  };

  /** Пропуск із проявленням. */
  const skip = () => end(SKIP_FADE_MS);
  const signal = listeners.signal; // одним махом знімає слухачі
  window.addEventListener(
    'click',
    // Клік по посиланню прибирає шар миттєво, щоб перехід знімав чисту сторінку
    (event) => end(event.target instanceof Element && event.target.closest('a') ? 0 : SKIP_FADE_MS),
    { capture: true, signal },
  );
  /**
   * Пропуск вводом: подію запамʼятовуємо для інших слухачів.
   * @param event - подія вводу
   */
  const skipByInput = (event: Event) => {
    skipEvents.add(event);
    skip();
  };
  for (const type of ['keydown', 'wheel', 'touchmove']) window.addEventListener(type, skipByInput, { capture: true, passive: true, signal });
  window.addEventListener(
    'scroll',
    () => {
      // Прокрутку самого застосунку при вході не рахуємо: вона відбувається до старту або не зсуває позицію
      if (build && Math.abs(window.scrollY - startY) > SCROLL_TOLERANCE_PX) skip();
    },
    { passive: true, signal },
  );
  window.addEventListener(
    'resize',
    () => {
      if (window.innerWidth !== size.w || window.innerHeight !== size.h) skip();
    },
    { signal },
  );
  window.addEventListener('popstate', () => end(0), { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'hidden') end(0);
    },
    { signal },
  );
  offMotion = onReducedMotion(skip);

  // Шрифти міняють розміри блоків: чекаємо їх, але недовго
  const fonts: Promise<unknown> = document.fonts?.ready ?? Promise.resolve(); // готовність шрифтів
  void Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, FONTS_WAIT_MS))]).then(() => {
    if (!ended) pollTimer = setTimeout(start, TRANSITION_POLL_MS);
  });

  return {
    skip,
    dispose: () => {
      if (ended) {
        build?.finish(0);
        return;
      }
      // Почату збірку вважаємо переглянутою; ще не почату — ні (і так StrictMode не «з'їдає» її)
      if (build) end(0);
      else teardown();
    },
  };
}
