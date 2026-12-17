/** Частка відстані до цілі, яку значення проходить за кадр. */
const LERP = 0.08;

/** Різниця в пікселях, нижче якої рух вважається завершеним. */
const SETTLED_PX = 0.5;

/**
 * Плавно веде CSS-змінну `--fx-y` на `<html>` за прокруткою. Кадри плануються лише поки значення не наздогнало ціль.
 * @returns функція зупинки, що прибирає змінну
 */
export function startParallax(): () => void {
  // Корінь, на якому живе змінна
  const root = document.documentElement;
  // Згладжена позиція прокрутки
  let current = window.scrollY;
  // Запланований кадр; 0 — цикл стоїть
  let frame = 0;

  /** Один кадр: наближає значення до прокрутки і пише змінну. */
  const tick = () => {
    // Залишок шляху до цілі
    const delta = window.scrollY - current;
    current = Math.abs(delta) < SETTLED_PX ? window.scrollY : current + delta * LERP;
    root.style.setProperty('--fx-y', current.toFixed(1));
    frame = current === window.scrollY ? 0 : requestAnimationFrame(tick);
  };

  /** Запускає цикл, якщо він стоїть. */
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  root.style.setProperty('--fx-y', current.toFixed(1));
  window.addEventListener('scroll', wake, { passive: true });
  return () => {
    window.removeEventListener('scroll', wake);
    cancelAnimationFrame(frame);
    root.style.removeProperty('--fx-y');
  };
}
