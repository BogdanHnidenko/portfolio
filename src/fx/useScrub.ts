import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import type { ScrubRange } from './scrollScrub';

/** Тип лінивого модуля з gsap. */
export type ScrubModule = typeof import('./scrollScrub');

/** Ширина, до якої діє спрощений (мобільний) вигляд сцен, px. */
const NARROW_MAX_WIDTH = 900;
/** Найменша висота вікна, за якої вміст сцени вміщається в закріплений екран, px. */
const PIN_MIN_HEIGHT = 700;

// Уже завантажений модуль: повторний захід на головну одразу має повну висоту сцен
let cached: ScrubModule | null = null;

/**
 * Вантажить gsap лише в браузері з matchMedia. Помилка чанка лишає сцени статичними.
 * @returns модуль або null, поки його немає
 */
export function useScrubModule(): ScrubModule | null {
  // Модуль, щойно він готовий
  const [module, setModule] = useState(cached);

  useEffect(() => {
    if (module || typeof window.matchMedia !== 'function') return;
    // Компонент уже прибрано — стан не чіпаємо
    let cancelled = false;
    import('./scrollScrub')
      .then((loaded) => {
        cached = loaded;
        if (!cancelled) setModule(loaded);
      })
      .catch(() => {
        // Без gsap сторінка лишається читабельною: сцени стоять у фінальному вигляді
      });
    return () => {
      cancelled = true;
    };
  }, [module]);

  return module;
}

/**
 * Підписка на зміну розміру вікна.
 * @param onChange - викликається при зміні
 * @returns відписка
 */
function subscribeResize(onChange: () => void): () => void {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

/**
 * Чи закріплювати сцени на екрані (горизонтальний проїзд, два оберти телефона).
 * @returns true для вікна ширше 900 px і не нижче 700 px
 */
export function usePinned(): boolean {
  return useSyncExternalStore(
    subscribeResize,
    () => window.innerWidth > NARROW_MAX_WIDTH && window.innerHeight >= PIN_MIN_HEIGHT,
  );
}

/**
 * Тримає тригер прокрутки, поки є модуль і елемент.
 * @param scrub - модуль gsap або null
 * @param ref - елемент сцени
 * @param range - межі прокрутки
 * @param onProgress - обробник прогресу; читається актуальний на кожен кадр
 */
export function useScrub(
  scrub: ScrubModule | null,
  ref: RefObject<Element | null>,
  range: ScrubRange,
  onProgress: (progress: number) => void,
): void {
  // Останній обробник без перестворення тригера
  const handler = useRef(onProgress);
  useLayoutEffect(() => {
    handler.current = onProgress;
  });
  // Межі окремими рядками, щоб обʼєкт не перезапускав ефект
  const { start, end } = range;

  useLayoutEffect(() => {
    // Елемент сцени
    const element = ref.current;
    if (!scrub || !element) return;
    return scrub.createScrub(element, { start, end }, (progress) => handler.current(progress));
  }, [scrub, ref, start, end]);
}
