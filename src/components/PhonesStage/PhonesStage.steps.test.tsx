import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { CSSProperties } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLAIM_ATTR, startBuildSession } from '../../agentBuild/session';
import { en } from '../../i18n/en';
import { useSettings } from '../../store/settings';
import { markAppScroll } from '../../utils/appScroll';
import { PhonesStage } from './PhonesStage';

/** Позиція, за якої блок стає на місце, px. */
const START = 1000;
/** Довжина кроку, px. */
const STEP = 500;
/** Висота липкого вмісту, px. */
const PIN = 600;

/**
 * Виставляє позицію вікна.
 * @param y - scrollY
 */
function setScrollY(y: number): void {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
}

/**
 * Рендерить сцену в треку з триманням і підміняє геометрію, якої немає в jsdom, ще до монтажу:
 * хук читає її одразу при монтажі.
 * @param hold - значення `--hold`
 */
function renderHeld(hold = 'stage'): void {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => ({ top: START - window.scrollY, bottom: PIN }) as DOMRect);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(PIN + 2 * STEP);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(PIN);
  render(
    <div data-phone-track style={{ '--hold': hold } as CSSProperties}>
      <PhonesStage />
    </div>,
  );
}

/**
 * Номер поточної точки (1–3).
 * @returns номер точки з `aria-current`
 */
function current(): number {
  return [1, 2, 3].find((n) => screen.getByTestId(`app-phone-dot-${n}`).getAttribute('aria-current') === 'true') ?? 0;
}

/**
 * Напрямок оберту, що триває.
 * @returns значення `data-spin` або null
 */
function spin(): string | null {
  return screen.getByTestId('apps-stage').querySelector('[data-spin]')?.getAttribute('data-spin') ?? null;
}

/**
 * Надсилає подію колеса.
 * @param deltaY - рух, px
 * @param init - інші поля події
 * @returns false, якщо подію перехоплено
 */
function wheel(deltaY: number, init: WheelEventInit = {}): boolean {
  // Чи подію не скасували
  let passed = true;
  act(() => {
    passed = fireEvent.wheel(window, { deltaY, cancelable: true, ...init });
  });
  return passed;
}

/**
 * Проганяє таймери всередині act.
 * @param ms - мілісекунди
 */
function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Дограє оберт: кінець анімації корпуса. */
function endSpin(): void {
  act(() => {
    screen.getByTestId('app-phone').dispatchEvent(new Event('animationend', { bubbles: true }));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  setScrollY(START);
  act(() => {
    useSettings.setState({ theme: 'dark', lang: 'en' });
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute(CLAIM_ATTR);
  setScrollY(0);
});

describe('PhonesStage: точки', () => {
  it('три точки з підписами, перша поточна; назва групи перекладається', () => {
    render(<PhonesStage />);
    expect(screen.getByRole('group', { name: 'App screens' })).toBe(screen.getByTestId('app-phone-dots'));
    expect(screen.getByTestId('app-phone-dot-2')).toHaveAccessibleName('FieldQuote — estimate screen');
    expect(current()).toBe(1);
    act(() => {
      useSettings.setState({ lang: 'ua' });
    });
    expect(screen.getByRole('group', { name: 'Екрани застосунку' })).toBeInTheDocument();
  });

  it('клік запускає один оберт у потрібний бік; кінець анімації його завершує', () => {
    render(<PhonesStage />);
    fireEvent.click(screen.getByTestId('app-phone-dot-3'));
    expect(current()).toBe(3);
    expect(spin()).toBe('next');
    endSpin();
    expect(spin()).toBeNull();
    fireEvent.click(screen.getByTestId('app-phone-dot-1'));
    expect(spin()).toBe('prev');
  });

  it('кінець анімації дитини не завершує оберт, а запасний таймер завершує', () => {
    render(<PhonesStage />);
    fireEvent.click(screen.getByTestId('app-phone-dot-2'));
    act(() => {
      screen.getByTestId('app-screen-left').dispatchEvent(new Event('animationend', { bubbles: true }));
    });
    expect(spin()).toBe('next');
    wait(1200);
    expect(spin()).toBeNull();
  });

  it('команда під час оберту чекає його кінця', () => {
    render(<PhonesStage />);
    fireEvent.click(screen.getByTestId('app-phone-dot-2'));
    fireEvent.click(screen.getByTestId('app-phone-dot-3'));
    expect(current()).toBe(2);
    endSpin();
    expect(current()).toBe(3);
    expect(spin()).toBe('next');
  });

  it('reduced motion: екран міняється без оберту', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(<PhonesStage />);
    fireEvent.click(screen.getByTestId('app-phone-dot-3'));
    expect(current()).toBe(3);
    expect(spin()).toBeNull();
  });
});

describe('PhonesStage: колесо', () => {
  it('рух 6 px дає один крок і прокрутку на наступну точку', () => {
    renderHeld();
    expect(wheel(6)).toBe(false);
    expect(current()).toBe(2);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: START + STEP, behavior: 'instant' });
  });

  it('менше порога кроку не дає', () => {
    renderHeld();
    expect(wheel(2)).toBe(false);
    expect(current()).toBe(1);
    wheel(2);
    expect(current()).toBe(2);
  });

  it('інерція того самого жесту поглинається, новий жест після паузи дає крок', () => {
    renderHeld();
    wheel(100);
    setScrollY(START + STEP);
    endSpin();
    for (const delta of [80, 40, 20, 10]) {
      wait(30);
      expect(wheel(delta)).toBe(false);
    }
    expect(current()).toBe(2);
    wait(200);
    wheel(6);
    expect(current()).toBe(3);
  });

  it('колесо без пауз після оберту дає наступний крок', () => {
    renderHeld();
    wheel(100);
    setScrollY(START + STEP);
    endSpin();
    for (let i = 0; i < 3; i += 1) {
      wait(30);
      wheel(100);
    }
    expect(current()).toBe(3);
  });

  it('вгору на першому екрані, масштаб і горизонтальний жест не перехоплюються', () => {
    renderHeld();
    expect(wheel(-50)).toBe(true);
    wait(200);
    expect(wheel(50, { ctrlKey: true })).toBe(true);
    expect(wheel(5, { deltaX: 60 })).toBe(true);
    expect(current()).toBe(1);
  });

  it('вниз на третьому екрані сторінка їде далі', () => {
    setScrollY(START + 2 * STEP);
    renderHeld();
    expect(current()).toBe(3);
    expect(wheel(50)).toBe(true);
  });

  it('без тримання (--hold: none) колесо не чіпаємо', () => {
    renderHeld('none');
    expect(wheel(50)).toBe(true);
    expect(current()).toBe(1);
  });

  it('поки агенти збирають сторінку, жест лишається сторінці', () => {
    renderHeld();
    document.documentElement.setAttribute(CLAIM_ATTR, '');
    expect(wheel(50)).toBe(true);
    document.documentElement.removeAttribute(CLAIM_ATTR);
    expect(wheel(50)).toBe(true);
    expect(current()).toBe(1);
  });

  it('рух, яким пропущено збірку сторінки, не перехоплюється', () => {
    // Збірка, що ще не намалювалась: її слухач колеса спрацьовує першим і знімає атрибут
    const session = startBuildSession({ page: 'work', getRoot: () => null, getText: () => en.build });
    renderHeld();
    expect(wheel(50)).toBe(true);
    expect(document.documentElement.hasAttribute(CLAIM_ATTR)).toBe(false);
    expect(current()).toBe(1);
    session.dispose();
  });

  it('висота липкої картки передається в --card-h', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private readonly report: () => void) {}
        observe = () => this.report();
        disconnect = () => undefined;
      },
    );
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(PIN);
    render(
      <div data-phone-track data-testid="track">
        <div data-phone-pin="card">
          <PhonesStage />
        </div>
      </div>,
    );
    expect(screen.getByTestId('track').style.getPropertyValue('--card-h')).toBe(`${PIN}px`);
  });

  it('після демонтажу слухач знятий', () => {
    renderHeld();
    cleanup();
    expect(wheel(50)).toBe(true);
  });
});

describe('PhonesStage: прокрутка і свайп', () => {
  /**
   * Прокрутка користувача (клавіші, смуга).
   * @param y - нова позиція
   */
  const scroll = (y: number) => {
    setScrollY(y);
    act(() => {
      fireEvent.scroll(window);
    });
  };

  it('відхід на 24 px дає один крок, а тиша вирівнює по точці', () => {
    renderHeld();
    scroll(START + 40);
    expect(current()).toBe(2);
    scroll(START + 80);
    expect(current()).toBe(2);
    wait(200);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: START + STEP, behavior: 'instant' });
  });

  it('вхід знизу показує третій екран', () => {
    setScrollY(3000);
    renderHeld();
    expect(current()).toBe(3);
  });

  it('прокрутка самим застосунком ставить екран без оберту', () => {
    renderHeld();
    markAppScroll(START + STEP);
    scroll(START + STEP);
    expect(current()).toBe(2);
    expect(spin()).toBeNull();
  });

  it('точка, на якій уже стоїмо, не зʼїдає наступний рух користувача', () => {
    renderHeld();
    fireEvent.click(screen.getByTestId('app-phone-dot-1'));
    scroll(START + 40);
    expect(current()).toBe(2);
  });

  it('швидкий жест згори зупиняється на першій точці', () => {
    setScrollY(0);
    renderHeld();
    wheel(900);
    scroll(START + 300);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: START, behavior: 'instant' });
    expect(current()).toBe(1);
  });

  it('прокрутка повз блок униз ставить третій екран після тиші', () => {
    renderHeld();
    scroll(START + 3 * STEP);
    wait(200);
    expect(current()).toBe(3);
  });

  it.each([
    ['вліво — далі', -80, 5, 2],
    ['вправо на першому — нікуди', 80, 5, 1],
    ['переважно вертикальний — не свайп', -50, 60, 1],
  ])('свайп %s', (_name, dx, dy, expected) => {
    render(<PhonesStage />);
    // Сцена, по якій ведуть пальцем
    const target = screen.getByTestId('app-phone');
    act(() => {
      fireEvent.touchStart(target, { touches: [{ clientX: 200, clientY: 200 }] });
      fireEvent.touchEnd(target, { changedTouches: [{ clientX: 200 + dx, clientY: 200 + dy }] });
    });
    expect(current()).toBe(expected);
  });
});
