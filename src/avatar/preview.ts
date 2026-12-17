// Dev-only точка входу стендів перегляду персонажа; сайт її не імпортує, у dist вона не потрапляє.
// Підключають: avatar-preview.html у корені та docs/design/avatar-guide/{mockup,gestures}.html.
// Без зображення [data-testid="avatar-full-body"] на сторінці модуль нічого не робить.
import { createAvatar } from './createAvatar';
import type { Gesture } from './gestures';

// Статична картинка стенда; null на сторінці без неї
const image = document.querySelector<HTMLImageElement>('[data-testid="avatar-full-body"]');
const canvas = document.createElement('canvas'); // розмір у CSS успадковує правила макета
const avatar = image ? createAvatar(canvas) : null; // окремий екземпляр для цієї сторінки

// У разі відмови Canvas лишаємо доступну статичну версію.
if (image && avatar) {
  const options = new URLSearchParams(location.search); // параметри перевірки кадрів
  const events = new AbortController(); // спільне від’єднання обробників макета
  const { signal } = events; // слухачі належать цьому екземпляру
  if (options.get('view') === 'quarter') avatar.setView('quarter');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', image.alt);
  canvas.dataset.testid = image.dataset.testid;
  image.replaceWith(canvas);

  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-gesture]'); // панель лише у перегляді жестів
  const pause = document.querySelector<HTMLButtonElement>('#pause'); // пауза на будь-якому кадрі
  const theme = document.querySelector<HTMLButtonElement>('#theme'); // незалежно від налаштувань сайту
  /** Позначає активний жест для клавіатури та читачів екрана.
   * @param kind Вибрана поза.
   */
  const select = (kind: Gesture) => {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.gesture === kind));
    }
  };
  /** Відновлює рух або зупиняє на вибраному кадрі.
   * @param paused Чи заморожено рух.
   */
  const setPaused = (paused: boolean) => {
    if (!pause) return;
    pause.setAttribute('aria-pressed', String(paused));
    pause.title = paused ? 'Продовжити' : 'Пауза';
    if (paused) avatar.stop();
    else avatar.start();
  };
  pause?.addEventListener('click', () => setPaused(pause.getAttribute('aria-pressed') !== 'true'), { signal });
  theme?.addEventListener('click', () => {
    const dark = theme.getAttribute('aria-pressed') !== 'true'; // нова тема макета
    theme.setAttribute('aria-pressed', String(dark));
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, { signal });
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const kind = button.dataset.gesture as Gesture; // значення з фіксованого набору кнопок
      avatar.playGesture(kind);
      select(kind);
      canvas.setAttribute('aria-label', image.alt + ' — ' + button.textContent?.trim());
    }, { signal });
  }

  /** Визначає напрям від очей до пальця або курсора.
   * @param event Подія вказівника на сторінці.
   */
  const aim = (event: PointerEvent) => {
    if (event.target instanceof Element && event.target.closest('nav, header')) {
      avatar.lookAt(0, 0);
      return;
    }
    const bounds = canvas.getBoundingClientRect(); // положення після зміни розміру
    const dx = event.clientX - bounds.left - bounds.width * 0.46; // центр між зіницями
    const dy = bounds.top + bounds.height * 0.134 - event.clientY; // вісь спрямовано вгору
    avatar.lookAt(dx / (bounds.width * 0.52), dy / (bounds.height * 0.21));
  };
  /** Повертає погляд до глядача. */
  const reset = () => avatar.lookAt(0, 0);

  if (options.get('still') === '1') setPaused(true);
  else {
    avatar.start();
    window.addEventListener('pointermove', aim, { signal });
    window.addEventListener('pointerdown', aim, { signal });
    window.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'mouse') reset();
    }, { signal });
    document.documentElement.addEventListener('pointerleave', reset, { signal });
    window.addEventListener('pointercancel', reset, { signal });
    window.addEventListener('blur', reset, { signal });
  }
  /** Відновлює статичний макет, якщо зображення не завантажилося. */
  const dispose = () => {
    events.abort();
    avatar.dispose();
    canvas.replaceWith(image);
  };
  canvas.addEventListener('error', dispose, { signal });
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) dispose();
  }, { signal });
}
