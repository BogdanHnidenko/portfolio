/** Картки, які нахиляються під курсором. */
const TILT_SELECTOR = '[data-tilt]';

/** Шар фону, що отримує положення курсора для паралаксу. */
const PARALLAX_SELECTOR = '[data-parallax]';

/** Найбільший кут нахилу, градуси. */
const MAX_TILT_DEG = 4;

/** Ширина картки (px), помножена на кут: ширші картки нахиляються менше. */
const TILT_WIDTH_FACTOR = 1400;

/** Розміри картки в координатах документа, виміряні при вході курсора. */
interface CardBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Обмежує значення проміжком від -1 до 1.
 * @param value - вхідне число
 * @returns обмежене число
 */
function clampUnit(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

/**
 * Вирівнює картку: CSS-перехід плавно поверне її в нуль.
 * @param card - картка з `data-tilt`
 */
export function clearTilt(card: HTMLElement): void {
  card.style.removeProperty('--rx');
  card.style.removeProperty('--ry');
  card.removeAttribute('data-tilting');
}

/** Керування реакцією фону й карток на курсор. */
export interface PointerFx {
  /** Застосовує положення курсора: паралакс фону і нахил картки під ним */
  paint: (x: number, y: number, target: EventTarget | null) => void;
  /** Вирівнює нахилену картку */
  dropTilt: () => void;
  /** Вирівнює картку і повертає фон у центр */
  reset: () => void;
}

/**
 * Створює обробник реакції на курсор усередині кореня застосунку.
 * @param root - корінь, у якому лежать фон і картки
 * @returns методи малювання й скидання
 */
export function createPointerFx(root: HTMLElement): PointerFx {
  // Картка, яка зараз нахилена
  let card: HTMLElement | null = null;
  // Її розміри на момент входу курсора: прямокутник уже нахиленої картки давав би тремтіння
  let box: CardBox | null = null;

  /** Вирівнює поточну картку й забуває її виміри. */
  const dropTilt = () => {
    if (card) clearTilt(card);
    card = null;
    box = null;
  };

  /**
   * Записує положення курсора для шарів фону.
   * @param px - по горизонталі, від -1 до 1
   * @param py - по вертикалі, від -1 до 1
   */
  const setParallax = (px: number, py: number) => {
    // Фон; його може не бути в ізольованих тестах
    const layer = root.querySelector<HTMLElement>(PARALLAX_SELECTOR);
    layer?.style.setProperty('--px', px.toFixed(3));
    layer?.style.setProperty('--py', py.toFixed(3));
  };

  return {
    // Паралакс фону і нахил картки під курсором
    paint(x, y, target) {
      setParallax(clampUnit((x / window.innerWidth) * 2 - 1), clampUnit((y / window.innerHeight) * 2 - 1));
      // Картка під курсором
      const next = target instanceof Element ? target.closest<HTMLElement>(TILT_SELECTOR) : null;
      if (next !== card || !box) {
        dropTilt();
        if (!next) return;
        // Положення картки у вікні в момент входу
        const rect = next.getBoundingClientRect();
        // Картка без розмірів (прихована) не нахиляється
        if (!rect.width || !rect.height) return;
        card = next;
        box = { x: rect.left + window.scrollX, y: rect.top + window.scrollY, width: rect.width, height: rect.height };
      }
      if (!card) return;
      // Найбільший кут саме для цієї ширини
      const max = Math.min(MAX_TILT_DEG, TILT_WIDTH_FACTOR / box.width);
      // Положення курсора в картці від -1 до 1
      const dx = clampUnit(((x + window.scrollX - box.x) / box.width) * 2 - 1);
      const dy = clampUnit(((y + window.scrollY - box.y) / box.height) * 2 - 1); // по вертикалі
      card.setAttribute('data-tilting', '');
      card.style.setProperty('--rx', `${(-dy * max).toFixed(2)}deg`);
      card.style.setProperty('--ry', `${(dx * max).toFixed(2)}deg`);
    },
    dropTilt,
    // Повний спокій: і картка, і фон
    reset() {
      dropTilt();
      setParallax(0, 0);
    },
  };
}
