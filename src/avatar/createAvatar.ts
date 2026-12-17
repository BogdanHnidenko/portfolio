import { blink, follow, idle, limit } from './motion';
import { draw } from './portrait';
import { portraits, speech, type Gesture } from './gestures';


export interface AvatarHandle {
  /** Заздалегідь декодує позу, щоб пізніше вона з'явилася з першого кадру; поточну позу не міняє. */
  preload(kind: Gesture): Promise<void>;
  playGesture(kind: Gesture): void;
  setMouthOpen(value: number): void;
  lookAt(x: number, y: number): void;
  setView(view: 'front' | 'quarter'): void;
  start(): void;
  stop(): void;
  dispose(): void;
}

/** Створює незалежний екземпляр персонажа без глобальних обробників вказівника.
 * @param canvas Поверхня зі співвідношенням сторін 1 до 2.
 * @returns Керування анімацією або null без підтримки Canvas 2D.
 */
export function createAvatar(canvas: HTMLCanvasElement): AvatarHandle | null {
  const ctx = canvas.getContext('2d'); // браузер може заборонити створення поверхні
  if (!ctx) return null;
  const images = new Map<Gesture, HTMLImageElement>(); // декодуємо кожен малюнок один раз
  let selected: Gesture = 'idle'; // останній вибір
  let since = 0; // початок розмови
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'); // реакція на системні зміни
  let active = false; // намір відтворення зберігається між перемиканнями вкладок
  let disposed = false; // скасування навіть під час завантаження
  let frame = 0; // запланований кадр
  let previous = 0; // час попереднього відмальованого кадру
  let ms = 0; // лише час видимої анімації
  let nextBlink = 1650; // перше кліпання
  let lastBlink = -500; // початок поточного кліпання
  let mouth: number | undefined; // ручне керування для майбутньої озвучки
  let quarter = false; // невеликий додатковий поворот
  let targetX = 0; // горизонтальна ціль
  let targetY = 0; // вертикальна ціль
  let turn = 0; // поворот голови
  let tilt = 0; // кивок голови

  /** Малює поточну позу й залишає нерухомий оригінал без руху.
   * @param dt Час між кадрами у мілісекундах.
   */
  const render = (dt = 0) => {
    const image = images.get(selected); // ігноруємо пізні відповіді попередніх запитів
    if (disposed || !image?.naturalWidth) return;
    if (reduced.matches || !ms) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0);
      return;
    }
    if (ms >= nextBlink) {
      lastBlink = ms;
      nextBlink = ms + 2650 + Math.random() * 3050;
    }
    turn = follow(turn, targetX, dt, 245);
    tilt = follow(tilt, targetY, dt, 260);
    draw(ctx, image, {
      ...idle(ms), kind: selected, tilt, turn: quarter ? 1 : turn,
      mouth: speech(selected, ms - since, mouth),
      lid: blink(ms - lastBlink),
    });
  };

  /** Лімітує частоту промальовування піксельних кадрів.
   * @param now Монотонний час браузера.
   */
  const tick = (now: number) => {
    const dt = previous ? now - previous : 0; // не наздоганяємо пропущені кадри
    if (!previous || dt >= 1000 / 30 - 1) {
      const step = Math.min(dt, 80); // захист від стрибка під час навантаження
      previous = now;
      ms += step;
      render(step);
    }
    frame = requestAnimationFrame(tick);
  };

  /** Синхронізує відтворення з видимістю і системним обмеженням руху. */
  const sync = () => {
    cancelAnimationFrame(frame);
    previous = 0;
    if (disposed) return;
    render();
    if (active && !document.hidden && !reduced.matches) frame = requestAnimationFrame(tick);
  };

  /** Віддає малюнок пози з кешу або починає його завантажувати.
   * @param kind Поза, чий малюнок потрібен.
   * @returns Зображення, можливо ще не завантажене.
   */
  const load = (kind: Gesture) => {
    const cached = images.get(kind); // уже запитаний раніше малюнок
    if (cached) return cached;
    const image = new Image(); // завантажуємо тільки потрібні пози
    images.set(kind, image);
    image.onload = () => {
      if (kind === selected) {
        since = ms;
        render();
      }
    };
    image.onerror = () => {
      images.delete(kind);
      if (kind === selected) canvas.dispatchEvent(new Event('error'));
    };
    image.src = portraits[kind];
    return image;
  };

  canvas.width = 887;
  canvas.height = 1774;
  /** Миттєво змінює позу без проміжних кадрів.
   * @param kind Поза для показу.
   */
  const choose = (kind: Gesture) => {
    if (disposed) return;
    selected = kind;
    since = ms;
    mouth = undefined;
    load(kind);
    render();
  };
  choose('idle');
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);

  return {
    playGesture: choose,
    /** Готує малюнок пози наперед.
     * @param kind Поза, яка знадобиться пізніше.
     * @returns Проміс, що завершується, коли малюнок можна малювати.
     * @throws Error якщо зображення не декодується.
     */
    async preload(kind) {
      if (disposed) return;
      await load(kind).decode?.();
    },
    /** Обмежує рух губ фізичним діапазоном.
     * @param value Частка відкриття.
     */
    setMouthOpen(value) {
      mouth = Math.max(0, limit(value));
      render();
    },
    /** Передає напрям голові.
     * @param horizontal Праворуч додатне.
     * @param vertical Угору додатне.
     */
    lookAt(horizontal, vertical) {
      targetX = limit(horizontal);
      targetY = limit(vertical);
    },
    /** Вибирає фронтальну позу або легкий нахил убік.
     * @param view Поза голови.
     */
    setView(view) {
      quarter = view === 'quarter';
      render();
    },
    /** Продовжує рух із поточного кадру. */
    start() {
      active = true;
      sync();
    },
    /** Зупиняє рух, зберігаючи поточний кадр. */
    stop() {
      active = false;
      sync();
    },
    /** Від’єднує цикли та слухачі, навіть якщо портрет ще завантажується. */
    dispose() {
      disposed = true;
      for (const image of images.values()) {
        image.onload = null;
        image.onerror = null;
      }
      images.clear();
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
    },
  };
}
