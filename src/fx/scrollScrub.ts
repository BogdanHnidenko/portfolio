// Єдина точка, де підключається gsap: модуль вантажиться динамічно лише при увімкнених ефектах.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
// Позицію прокрутки відновлює застосунок (usePageTransition), а не браузер
ScrollTrigger.clearScrollMemory('manual');

/** Згладжування прив'язки до прокрутки, с. */
const SCRUB_SECONDS = 0.6;

/** Межі прокрутки в синтаксисі ScrollTrigger (`top 68px`). */
export interface ScrubRange {
  start: string;
  end: string;
}

/**
 * Прив'язує прогрес 0..1 до прокрутки елемента. Закріплення на екрані робить CSS `position: sticky`.
 * @param trigger - елемент, за яким рахується прогрес
 * @param range - початок і кінець
 * @param onProgress - отримує згладжений прогрес
 * @returns функція, що знищує тригер
 */
export function createScrub(trigger: Element, range: ScrubRange, onProgress: (progress: number) => void): () => void {
  // Проміжне значення, яке анімує gsap
  const state = { progress: 0 };
  // Анімація, прив'язана до прокрутки
  const tween = gsap.to(state, {
    progress: 1,
    ease: 'none',
    onUpdate: () => onProgress(state.progress),
    scrollTrigger: { trigger, start: range.start, end: range.end, scrub: SCRUB_SECONDS, invalidateOnRefresh: true },
  });
  onProgress(0);
  return () => {
    tween.scrollTrigger?.kill();
    tween.kill();
  };
}

/** Перераховує межі після зміни розміру тексту (мова, шрифти). */
export function refreshScrubs(): void {
  ScrollTrigger.refresh();
}
