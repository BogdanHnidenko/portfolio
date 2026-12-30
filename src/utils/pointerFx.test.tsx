import { fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRimLight } from '../hooks/useRimLight';

/** Корінь із фоном, карткою з нахилом і звичайним блоком. */
function Root() {
  // Ref кореня
  const ref = useRef<HTMLDivElement>(null);
  useRimLight(ref);
  return (
    <div ref={ref} data-testid="root">
      <div data-parallax data-testid="bg" />
      <div data-tilt data-testid="card">
        <span data-testid="inner" />
      </div>
      <div data-testid="plain" />
    </div>
  );
}

// Чи «увімкнене» зменшення руху в заглушці matchMedia
let reduced = false;

/**
 * Рендерить корінь і задає картці розмір.
 * @param width - ширина картки, px
 */
function setup(width = 360): void {
  render(<Root />);
  screen.getByTestId('card').getBoundingClientRect = () => ({ left: 0, top: 0, width, height: 200, right: width, bottom: 200 }) as DOMRect;
}

/**
 * Рух вказівника над елементом.
 * @param id - testid елемента
 * @param x - по горизонталі
 * @param y - по вертикалі
 * @param pointerType - тип вказівника
 */
function move(id: string, x: number, y: number, pointerType = 'mouse'): void {
  // jsdom не знає PointerEvent, тож тип вказівника додаємо до MouseEvent
  const event = new MouseEvent('pointermove', { clientX: x, clientY: y, bubbles: true });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  fireEvent(screen.getByTestId(id), event);
}

/**
 * Читає CSS-змінну елемента.
 * @param id - testid
 * @param name - назва змінної
 * @returns значення або порожній рядок
 */
function css(id: string, name: string): string {
  return screen.getByTestId(id).style.getPropertyValue(name);
}

beforeEach(() => {
  reduced = false;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') ? reduced : true }));
});

afterEach(() => vi.unstubAllGlobals());

describe('реакція на курсор', () => {
  it('нахиляє картку: ближчим стає край, протилежний курсору', () => {
    setup();
    move('inner', 360, 200);
    expect(css('card', '--ry')).toBe('3.89deg');
    expect(css('card', '--rx')).toBe('-3.89deg');
    expect(screen.getByTestId('card')).toHaveAttribute('data-tilting');
  });

  it('широка картка (1120 px) нахиляється не більше ніж на 1.25 градуса', () => {
    setup(1120);
    move('card', 1120, 100);
    expect(css('card', '--ry')).toBe('1.25deg');
  });

  it('обмежує кут 4 градусами', () => {
    setup(100);
    move('card', 500, 100);
    expect(css('card', '--ry')).toBe('4.00deg');
  });

  it('картка без розмірів не нахиляється', () => {
    setup(0);
    move('card', 10, 10);
    expect(css('card', '--ry')).toBe('');
  });

  it('зміщує фон за курсором і вирівнює картку, коли курсор іде з неї', () => {
    setup();
    move('card', window.innerWidth, 0);
    expect(css('bg', '--px')).toBe('1.000');
    expect(css('bg', '--py')).toBe('-1.000');
    move('plain', 10, 10);
    expect(css('card', '--ry')).toBe('');
    expect(screen.getByTestId('card')).not.toHaveAttribute('data-tilting');
  });

  it.each([
    ['прокрутка', () => fireEvent.scroll(window)],
    ['втрата фокусу', () => fireEvent.blur(window)],
  ])('%s скидає нахил', (_name, trigger) => {
    setup();
    move('card', 300, 100);
    trigger();
    expect(css('card', '--ry')).toBe('');
  });

  it('вихід курсора з вікна скидає нахил і повертає фон у центр', () => {
    setup();
    move('card', 300, 100);
    fireEvent(document.documentElement, new MouseEvent('pointerleave'));
    expect(css('card', '--ry')).toBe('');
    expect(css('bg', '--px')).toBe('0.000');
  });

  it('дотик не нахиляє і не лишає залиплого нахилу', () => {
    setup();
    move('card', 300, 100);
    move('card', 300, 100, 'touch');
    expect(css('card', '--ry')).toBe('');
    expect(css('bg', '--px')).toBe('0.000');
  });

  it('reduced motion: без нахилу', () => {
    reduced = true;
    setup();
    move('card', 300, 100);
    expect(css('card', '--ry')).toBe('');
  });
});
