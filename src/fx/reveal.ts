import ui from '../styles/ui.module.scss';
import aboutStyles from '../pages/AboutPage.module.scss';

/** Крок стагеру між сусідніми блоками, мс. */
export const REVEAL_STEP_MS = 70;

/** Максимум кроків стагеру, далі затримка не росте. */
export const REVEAL_MAX_STEPS = 6;

/** Блоки, що зʼявляються: усе з базовими rise / reveal (крім h1 — у нього свій прохід), надзаголовки й картки результатів. */
const TARGETS = [ui.rise, ui.reveal, ui.eyebrow, aboutStyles.res]
  .filter(Boolean)
  .map((name) => `.${name}:not(h1)`)
  .join(',');

/**
 * Ховає блоки контейнера і показує їх, коли вони входять у вʼюпорт.
 * Без IntersectionObserver нічого не ховає — увесь контент видимий.
 * @param root - контейнер сторінки
 * @returns функція, що прибирає всі мітки, або undefined, якщо робити нічого
 */
export function startReveal(root: HTMLElement | null): (() => void) | undefined {
  if (!root || typeof window.IntersectionObserver !== 'function') return undefined;
  // Блоки поточної сторінки
  const elements = Array.from(root.querySelectorAll<HTMLElement>(TARGETS));
  // Спостерігач, що відкриває блоки з каскадною затримкою в межах одного батька
  const observer = new IntersectionObserver(
    (entries) => {
      // Скільки блоків кожного батька вже відкрито в цій порції
      const steps = new Map<Element | null, number>();
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        // Блок, що увійшов у вʼюпорт
        const element = entry.target as HTMLElement;
        // Номер блока серед сусідів
        const step = steps.get(element.parentElement) ?? 0;
        steps.set(element.parentElement, step + 1);
        element.style.setProperty('--fx-delay', `${Math.min(step, REVEAL_MAX_STEPS) * REVEAL_STEP_MS}ms`);
        element.setAttribute('data-fx-in', '');
        observer.unobserve(element);
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
  );
  for (const element of elements) {
    element.setAttribute('data-fx-reveal', '');
    observer.observe(element);
  }
  return () => {
    observer.disconnect();
    for (const element of elements) {
      element.removeAttribute('data-fx-reveal');
      element.removeAttribute('data-fx-in');
      element.style.removeProperty('--fx-delay');
    }
  };
}
