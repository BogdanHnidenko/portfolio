import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { isAppScroll } from '../../utils/appScroll';

/** Зона біля верху сторінки (px), у якій ряд видимий завжди; більша за висоту самого ряду. */
const TOP_ZONE_PX = 72;

/** Мінімальний рух прокрутки (px) в один бік, що ховає чи повертає ряд; дрібніші нічого не змінюють. */
const DELTA_PX = 8;

/** Скільки мілісекунд після переходу не реагувати на прокрутку: стільки usePageTransition ставить сторінку на місце. */
const SETTLE_MS = 1000;

/** Дії користувача, після яких прокрутка вже вважається його власною (ті самі, що в usePageTransition). */
const USER_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

/**
 * Позиція прокрутки без «гумового» виходу за межі сторінки (iOS), щоб відскік не читався як зміна напрямку.
 * @returns scrollY у межах від 0 до максимальної прокрутки
 */
function clampedScrollY(): number {
  // Найбільша позиція прокрутки документа
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  return Math.min(Math.max(window.scrollY, 0), max);
}

/**
 * Чи стоїть усередині елемента фокус, отриманий з клавіатури.
 * @param container - елемент, усередині якого шукаємо фокус
 * @returns true, якщо фокус усередині й він видимий (`:focus-visible`)
 */
function hasKeyboardFocus(container: HTMLElement | null): boolean {
  // Елемент із фокусом зараз
  const active = document.activeElement;
  if (!active || !container?.contains(active)) return false;
  try {
    return active.matches(':focus-visible');
  } catch {
    // Старий браузер без `:focus-visible`: краще лишити ряд видимим
    return true;
  }
}

/** Стан ряду, що ховається при прокрутці. */
export interface HideOnScroll {
  /** Чи схований ряд */
  hidden: boolean;
  /** Показує ряд (наприклад, коли він отримав фокус) */
  show: () => void;
}

/**
 * Ховає ряд при прокрутці вниз і повертає при прокрутці вгору. Біля верху сторінки, після переходу
 * (поки застосунок сам прокручує сторінку) і з клавіатурним фокусом усередині ряд видимий.
 * @param rowRef - ряд, фокус у якому не дає його сховати
 * @param navigationKey - ключ запису історії: при його зміні ряд показується
 * @returns чи схований ряд і дія, що його показує
 */
export function useHideOnScroll(rowRef: RefObject<HTMLElement | null>, navigationKey: string): HideOnScroll {
  // Стан для рендеру
  const [hidden, setHidden] = useState(false);
  // Той самий стан для слухача прокрутки, без перепідписки
  const hiddenRef = useRef(false);
  // Крайня точка прокрутки в поточному стані: від неї рахується рух у зворотний бік
  const anchorRef = useRef(0);
  // Ключ переходу попереднього рендеру: потрібен, щоб помітити зміну сторінки під час рендеру
  const [renderedKey, setRenderedKey] = useState(navigationKey);

  // Після переходу ряд видимий
  if (renderedKey !== navigationKey) {
    setRenderedKey(navigationKey);
    setHidden(false);
  }

  /**
   * Записує новий стан ряду.
   * @param next - true, щоб сховати
   */
  const apply = useCallback((next: boolean) => {
    hiddenRef.current = next;
    setHidden(next);
  }, []);

  /** Показує ряд і починає відлік руху з поточної позиції. */
  const show = useCallback(() => {
    anchorRef.current = clampedScrollY();
    apply(false);
  }, [apply]);

  useLayoutEffect(() => {
    // Новий перехід: стан видимий (для рендеру його вже скинуто вище), відлік з поточної позиції
    hiddenRef.current = false;
    anchorRef.current = clampedScrollY();
    // До цього моменту прокрутка належить переходу між сторінками
    let settleUntil = performance.now() + SETTLE_MS;

    /** Користувач сам взявся за сторінку: далі реагуємо на прокрутку. */
    const endSettle = () => {
      settleUntil = 0;
    };

    /** Порівнює позицію з крайньою точкою і ховає чи показує ряд. */
    const onScroll = () => {
      // Поточна позиція
      const y = clampedScrollY();
      if (performance.now() < settleUntil || y <= TOP_ZONE_PX || hasKeyboardFocus(rowRef.current)) {
        show();
        return;
      }
      // Вирівнювання прокрутки самим застосунком не є рухом користувача: ряд лишається, як був
      if (isAppScroll(window.scrollY)) {
        anchorRef.current = y;
        return;
      }
      // Рух від крайньої точки: додатний — вниз, відʼємний — вгору
      const delta = y - anchorRef.current;
      // Чи рух достатній, щоб змінити стан
      const flip = hiddenRef.current ? delta <= -DELTA_PX : delta >= DELTA_PX;
      if (flip) {
        apply(!hiddenRef.current);
        anchorRef.current = y;
      } else {
        // Крайня точка їде слідом, поки рух триває в бік поточного стану
        anchorRef.current = hiddenRef.current ? Math.max(anchorRef.current, y) : Math.min(anchorRef.current, y);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    for (const type of USER_EVENTS) window.addEventListener(type, endSettle, { capture: true, passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      for (const type of USER_EVENTS) window.removeEventListener(type, endSettle, true);
    };
  }, [rowRef, navigationKey, apply, show]);

  return { hidden, show };
}
