// Керування кроками 3D-телефона: колесо, рідна прокрутка, свайп і точки (docs/design/phone-3d.md, «Правила кроків»).
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { CLAIM_ATTR, skippedBuild } from '../../agentBuild/session';
import { isAppScroll, markAppScroll } from '../../utils/appScroll';
import { prefersReducedMotion } from '../../utils/motionPrefs';
import {
  GAP_MS,
  IDLE_MS,
  isSteadyWheel,
  LAST_STEP,
  LINE_PX,
  NEAR_PX,
  nearestStep,
  SPIN_FALLBACK_MS,
  SPIN_MS,
  STEADY_EVENTS,
  stepFromScroll,
  swipeDirection,
  TRIGGER_PX,
  WHEEL_SCROLL_MS,
  zoneOf,
  type Points,
  type ScrollOrigin,
} from './phoneSteps';

/** Що зараз показує телефон. */
export interface PhoneView {
  /** Номер поточного екрана */
  step: number;
  /** Напрямок оберту або null у спокої */
  spin: 'next' | 'prev' | null;
  /** Номер екрана, що зникає під час оберту */
  out: number | null;
}

/** Елементи сцени, з якими працює хук. */
export interface PhoneStepsRefs {
  /** Корінь сцени */
  stage: RefObject<HTMLDivElement>;
  /** Липкий вміст сцени */
  pin: RefObject<HTMLDivElement>;
  /** Сцена з телефоном: на ній ловиться свайп */
  scene: RefObject<HTMLDivElement>;
  /** Корпус телефона: кінець його анімації — кінець оберту */
  body: RefObject<HTMLDivElement>;
}

/**
 * Рахує позиції трьох точок фіксації. Режим тримання задає CSS змінною `--hold` на треку.
 * @param stage - корінь сцени
 * @param pin - липкий вміст сцени
 * @returns точки або null, якщо блок зараз не тримається
 */
function readPoints(stage: HTMLElement | null, pin: HTMLElement | null): Points | null {
  // Обгортка картки із запасом висоти
  const track = stage?.closest<HTMLElement>('[data-phone-track]');
  if (!stage || !pin || !track) return null;
  // Режим: тримається вся картка, лише сцена або нічого
  const hold = getComputedStyle(track).getPropertyValue('--hold').trim();
  if (hold !== 'card' && hold !== 'stage') return null;
  // Блок, у межах якого їде липкий елемент
  const box = hold === 'card' ? track : stage;
  // Липкий елемент
  const sticky = hold === 'card' ? track.querySelector<HTMLElement>('[data-phone-pin="card"]') : pin;
  if (!sticky) return null;
  // Довжина одного кроку: запас висоти ділиться навпіл
  const length = (box.clientHeight - sticky.offsetHeight) / LAST_STEP;
  if (length <= 0) return null;
  // Позиція прокрутки, за якої блок став на місце
  const start = Math.round(box.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(sticky).top) || 0));
  return [start, Math.round(start + length), Math.round(start + LAST_STEP * length)];
}

/**
 * Веде стан телефона і підписується на прокрутку, колесо й дотик.
 * @param refs - елементи сцени
 * @returns стан телефона і перехід на вказаний екран (для точок)
 */
export function usePhoneSteps(refs: PhoneStepsRefs): { view: PhoneView; go: (step: number) => void } {
  // Стан для рендеру
  const [view, setView] = useState<PhoneView>({ step: 0, spin: null, out: null });
  // Той самий стан для слухачів, без перепідписки
  const viewRef = useRef(view);
  // Остання команда, що прийшла під час оберту
  const wantRef = useRef<number | null>(null);
  // Запасний таймер кінця оберту
  const spinTimer = useRef<ReturnType<typeof setTimeout>>();
  // Позиція власної прокрутки, поки вона триває
  const mineRef = useRef<number | null>(null);
  // Елементи сцени під іменами з `Ref`, щоб перевірка хуків бачила в них рефи
  const { stage: stageRef, pin: pinRef, scene: sceneRef, body: bodyRef } = refs;

  /**
   * Записує новий стан телефона.
   * @param next - стан
   */
  const apply = useCallback((next: PhoneView) => {
    viewRef.current = next;
    setView(next);
  }, []);

  /** Завершує оберт. */
  const finish = useCallback(() => {
    if (!viewRef.current.spin) return;
    clearTimeout(spinTimer.current);
    apply({ step: viewRef.current.step, spin: null, out: null });
  }, [apply]);

  /**
   * Показує екран: обертом, а з `quiet` чи reduced motion — миттєво; під час оберту команда чекає.
   * @param step - номер екрана
   * @param quiet - без анімації
   */
  const show = useCallback(
    (step: number, quiet = false) => {
      // Поточний стан
      const current = viewRef.current;
      if (current.spin) {
        wantRef.current = step;
        return;
      }
      if (step === current.step) return;
      if (quiet || prefersReducedMotion()) {
        apply({ step, spin: null, out: null });
        return;
      }
      apply({ step, spin: step > current.step ? 'next' : 'prev', out: current.step });
      spinTimer.current = setTimeout(finish, SPIN_MS + SPIN_FALLBACK_MS);
    },
    [apply, finish],
  );

  /**
   * Прокручує вікно на точку фіксації.
   * @param top - позиція, px
   * @param smooth - плавно (коли блок ще не на місці)
   */
  const jump = useCallback((top: number, smooth = false) => {
    // Уже на місці: події scroll не буде, тож позначка власної прокрутки зʼїла б наступний рух користувача
    if (Math.abs(window.scrollY - top) < 1) return;
    mineRef.current = top;
    markAppScroll(top);
    window.scrollTo({ top, behavior: smooth ? 'smooth' : 'instant' });
  }, []);

  /**
   * Перехід за точкою чи свайпом: прокрутка на позицію екрана і один оберт.
   * @param step - номер екрана; поза межами ігнорується
   */
  const go = useCallback(
    (step: number) => {
      if (step < 0 || step > LAST_STEP) return;
      // Точки фіксації, якщо блок тримається
      const points = readPoints(stageRef.current, pinRef.current);
      show(step);
      if (points) jump(points[step], zoneOf(window.scrollY, points) !== 0);
    },
    [show, jump, stageRef, pinRef],
  );

  // Команда з черги стартує після того, як DOM прибрав попередню анімацію
  useLayoutEffect(() => {
    if (view.spin) return;
    // Екран з черги
    const want = wantRef.current;
    if (want === null) return;
    wantRef.current = null;
    // Примусовий reflow: інакше та сама анімація не перезапуститься
    void sceneRef.current?.offsetWidth;
    show(want);
  }, [view, show, sceneRef]);

  // Кінець оберту — лише власна анімація корпуса, а не зміна екрана всередині нього
  useEffect(() => {
    // Корпус телефона
    const element = bodyRef.current;
    /**
     * Завершує оберт, коли догралась анімація корпуса.
     * @param event - подія кінця анімації (спливає і від дітей)
     */
    const onEnd = (event: Event) => {
      if (event.target === element) finish();
    };
    element?.addEventListener('animationend', onEnd);
    return () => {
      element?.removeEventListener('animationend', onEnd);
      clearTimeout(spinTimer.current);
    };
  }, [bodyRef, finish]);

  useEffect(() => {
    // Крок, на який телефон прямує з урахуванням черги
    const goal = () => wantRef.current ?? viewRef.current.step;
    // Точки фіксації зараз
    const read = () => readPoints(stageRef.current, pinRef.current);
    // Стан жесту колеса: час і напрямок останньої події
    let last = 0;
    let sign = 0; // напрямок останньої події
    let accumulated = 0; // пройдена жестом відстань, px
    let used = false; // жест уже дав крок або поглинається
    let passing = false; // жест віддано сторінці
    let armed = false; // жест почався біля блоку чи в ньому
    let recent: number[] = []; // сила останніх подій
    let wheelAt = -Infinity; // час останньої події колеса
    let previousY = window.scrollY; // позиція попередньої події scroll
    let origin: ScrollOrigin | null = null; // звідки почався рух рідної прокрутки
    let touching = false; // палець на екрані
    let touchStart: { x: number; y: number } | null = null; // початок дотику по сцені
    let idle: ReturnType<typeof setTimeout> | undefined; // таймер тиші

    /** Після тиші вирівнює прокрутку по екрану або ставить крайній екран поза блоком. */
    const settle = () => {
      origin = null;
      mineRef.current = null;
      // Точки фіксації
      const points = read();
      if (!points || touching) return;
      // Де зупинилось вікно
      const zone = zoneOf(window.scrollY, points);
      if (zone === 0) {
        if (Math.abs(window.scrollY - points[goal()]) > 1) jump(points[goal()]);
        return;
      }
      // Сцена: якщо її не видно, оберт не потрібен
      const rect = pinRef.current?.getBoundingClientRect();
      show(zone < 0 ? 0 : LAST_STEP, !rect || rect.bottom < 0 || rect.top > window.innerHeight);
    };

    /** Перезапускає відлік тиші. */
    const scheduleSettle = () => {
      clearTimeout(idle);
      idle = setTimeout(settle, IDLE_MS);
    };

    /**
     * Колесо й тачпад: один жест — один крок.
     * @param event - подія колеса
     */
    const onWheel = (event: WheelEvent) => {
      // Точки фіксації
      const points = read();
      if (!points || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      // Множник одиниць deltaY: пікселі, рядки або сторінки
      const unit = event.deltaMode === 1 ? LINE_PX : event.deltaMode === 2 ? window.innerHeight : 1;
      // Рух у пікселях і його напрямок
      const delta = event.deltaY * unit;
      const direction = Math.sign(delta); // 1 вниз, -1 вгору
      if (!direction) return;
      // Час події
      const now = performance.now();
      // Чужий обробник, або агенти ще збирають сторінку (чи цей рух щойно пропустив збірку): жест лишається сторінці
      if (event.defaultPrevented || document.documentElement.hasAttribute(CLAIM_ATTR) || skippedBuild(event)) {
        passing = true;
        last = wheelAt = now;
        sign = direction;
        return;
      }
      recent = [...recent, Math.abs(delta)].slice(-STEADY_EVENTS);
      // Колесо крутиться без пауз: після оберту це вже новий жест
      const steady = used && !viewRef.current.spin && isSteadyWheel(recent);
      // Поточна позиція
      const y = window.scrollY;
      // Жест іде до блоку з крайнім екраном і вже поруч
      const near =
        (direction > 0 && y < points[0] && points[0] - y <= NEAR_PX && viewRef.current.step === 0) ||
        (direction < 0 && y > points[LAST_STEP] && y - points[LAST_STEP] <= NEAR_PX && viewRef.current.step === LAST_STEP);
      // Блок зараз закріплений
      const inside = y >= points[0] - 1 && y <= points[LAST_STEP] + 1;
      if (now - last > GAP_MS || direction !== sign || steady) {
        accumulated = 0;
        used = false;
        passing = false;
        recent = [Math.abs(delta)];
        armed = inside || near;
      }
      last = wheelAt = now;
      sign = direction;
      if (passing || (!inside && !(near && armed))) return;
      if (viewRef.current.spin || used || !armed) {
        if (event.cancelable) event.preventDefault();
        used = true;
        return;
      }
      // Екран, на який веде жест
      const next = viewRef.current.step + direction;
      if (next < 0 || next > LAST_STEP) {
        passing = true;
        return;
      }
      if (event.cancelable) event.preventDefault();
      accumulated += Math.abs(delta);
      if (accumulated < TRIGGER_PX) return;
      used = true;
      show(next);
      jump(points[next], near);
    };

    /** Решта прокрутки (клавіші, смуга, дотик): крок за положенням, не більше одного за рух. */
    const onScroll = () => {
      // Точки фіксації, поточна і попередня позиції
      const points = read();
      const y = window.scrollY; // тепер
      const was = previousY; // до цієї події
      previousY = y;
      if (!points) return;
      scheduleSettle();
      if (mineRef.current !== null) return;
      // Прокрутку зробив застосунок (відновлення позиції, якір): екран ставиться без оберту
      if (isAppScroll(y)) {
        origin = null;
        show(zoneOf(y, points) === 0 ? nearestStep(y, points) : y < points[0] ? 0 : LAST_STEP, true);
        return;
      }
      if (performance.now() - wheelAt < WHEEL_SCROLL_MS) {
        // Швидкий жест не пролітає повз: зупиняємо на першій (вниз) або третій (вгору) точці
        if (was < points[0] && y > points[0]) {
          used = true;
          show(0);
          jump(points[0]);
        } else if (was > points[LAST_STEP] && y < points[LAST_STEP]) {
          used = true;
          show(LAST_STEP);
          jump(points[LAST_STEP]);
        }
        return;
      }
      origin ??= { zone: zoneOf(was, points), step: goal() };
      if (zoneOf(y, points) !== 0) return;
      // Крок за положенням
      const next = stepFromScroll(origin, y, points);
      if (next !== goal()) show(next);
    };

    /**
     * Запамʼятовує початок свайпу по сцені.
     * @param event - подія дотику
     */
    const onTouchStart = (event: TouchEvent) => {
      touching = true;
      origin = null;
      mineRef.current = null;
      // Свайп — лише одним пальцем по сцені
      const single = event.touches.length === 1 && sceneRef.current?.contains(event.target as Node);
      touchStart = single ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    };

    /**
     * Відпускання пальця: вирівнювання після тиші й крок за горизонтальним свайпом.
     * @param event - подія дотику
     */
    const onTouchEnd = (event: TouchEvent) => {
      touching = false;
      scheduleSettle();
      if (!touchStart || event.type === 'touchcancel') return;
      // Точка відпускання
      const touch = event.changedTouches[0];
      // Напрямок свайпу
      const direction = swipeDirection(touch.clientX - touchStart.x, touch.clientY - touchStart.y);
      touchStart = null;
      if (direction) go(goal() + direction);
    };

    // Відновлена чи якірна позиція всередині блоку або нижче: одразу потрібний екран
    const initial = read();
    if (initial && window.scrollY >= initial[0]) show(nearestStep(window.scrollY, initial), true);

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      clearTimeout(idle);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [stageRef, pinRef, sceneRef, show, jump, go]);

  // Висота картки потрібна CSS: висока картка тримається за низ
  useEffect(() => {
    // Обгортка картки та її липка частина
    const track = stageRef.current?.closest<HTMLElement>('[data-phone-track]');
    const card = track?.querySelector<HTMLElement>('[data-phone-pin="card"]'); // липка картка
    if (!track || !card || typeof ResizeObserver === 'undefined') return;
    // Стежить за зміною висоти картки (мова, ширина вікна)
    const observer = new ResizeObserver(() => track.style.setProperty('--card-h', `${card.offsetHeight}px`));
    observer.observe(card);
    return () => observer.disconnect();
  }, [stageRef]);

  return { view, go };
}
