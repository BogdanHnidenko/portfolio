// Звʼязок між DOM першого екрана (CinematicHome) і WebGL-сценою без імпорту three.js в основний бандл.

/** Елементи першого екрана, які малює WebGL. */
export interface HeroTarget {
  /** Корінь сцени: отримує `data-gl` / `data-gl-photo`, коли WebGL узяв малювання на себе */
  root: HTMLElement;
  /** Заголовок з іменем; кожне слово — елемент з `data-hero-word` */
  name: HTMLElement;
  /** Рамка фото */
  photo: HTMLElement;
}

// Поточний перший екран
let target: HeroTarget | null = null;
// Підписники (сцена)
const listeners = new Set<(next: HeroTarget | null) => void>();

/** Повідомляє підписників: ціль зʼявилась, зникла або її треба перемалювати. */
export function invalidateHero(): void {
  for (const listener of listeners) listener(target);
}

/**
 * Задає або прибирає перший екран.
 * @param next - елементи або null
 */
export function setHeroTarget(next: HeroTarget | null): void {
  target = next;
  invalidateHero();
}

/**
 * Підписка на перший екран; поточне значення передається одразу.
 * @param listener - отримує ціль
 * @returns відписка
 */
export function subscribeHero(listener: (next: HeroTarget | null) => void): () => void {
  listeners.add(listener);
  listener(target);
  return () => {
    listeners.delete(listener);
  };
}
