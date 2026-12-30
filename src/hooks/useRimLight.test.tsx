import { fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRimLight } from './useRimLight';

/** Корінь із двома скляними елементами: ближнім і далеким. */
function Root() {
  // Ref кореня
  const ref = useRef<HTMLDivElement>(null);
  useRimLight(ref);
  return (
    <div ref={ref} data-testid="root">
      <div data-glass data-testid="near" />
      <div data-glass data-testid="far" />
    </div>
  );
}

/**
 * Задає положення елемента у вікні.
 * @param id - testid елемента
 * @param left - лівий і верхній край, px
 */
function place(id: string, left: number): void {
  screen.getByTestId(id).getBoundingClientRect = () => ({ left, top: left, right: left + 100, bottom: left + 100 }) as DOMRect;
}

/**
 * Відправляє рух вказівника по кореню.
 * @param x - координата по обох осях
 */
function move(x: number): void {
  fireEvent(screen.getByTestId('root'), new MouseEvent('pointermove', { clientX: x, clientY: x, bubbles: true }));
}

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
});

afterEach(() => vi.unstubAllGlobals());

describe('useRimLight', () => {
  it('ставить --mx / --my лише елементам поруч із курсором і прибирає, коли він відходить', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(<Root />);
    place('near', 0);
    place('far', 2000);
    move(50);
    expect(screen.getByTestId('near').style.getPropertyValue('--mx')).toBe('50px');
    expect(screen.getByTestId('near').style.getPropertyValue('--my')).toBe('50px');
    expect(screen.getByTestId('far').style.getPropertyValue('--mx')).toBe('');
    move(1000);
    expect(screen.getByTestId('near').style.getPropertyValue('--mx')).toBe('');
  });

  it('на дотикових пристроях не слухає вказівник', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    render(<Root />);
    place('near', 0);
    move(50);
    expect(screen.getByTestId('near').style.getPropertyValue('--mx')).toBe('');
  });
});
