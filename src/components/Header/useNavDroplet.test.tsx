import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '../../store/settings';
import { Header } from './Header';

// Порядок пунктів меню: з нього рахуємо штучні координати (jsdom не має розкладки)
const HREFS = ['/', '/work', '/about', '/ai', '/contact'];
// Ширина пункту й меню у штучній розкладці, px
const ITEM = 100;
const NAV_WIDTH = 500; // пʼять пунктів
// Чи меню приховане (як на ≤ 900 px): тоді всі розміри нульові
let hidden = false;
// Колбеки всіх спостерігачів за розміром (крапля і мобільна стрічка)
let observers: (() => void)[] = [];

/** Імітує зміну розміру: викликає всіх спостерігачів, як браузер. */
const resize = () => observers.forEach((notify) => notify());

/** Додає jsdom властивості розкладки, яких у ньому немає. */
function mockLayout(): void {
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => (hidden ? 0 : ITEM) });
  Object.defineProperty(HTMLElement.prototype, 'offsetLeft', {
    configurable: true,
    /**
     * Позиція пункту за його адресою.
     * @returns відступ від лівого краю меню, px
     */
    get(this: HTMLElement) {
      return Math.max(0, HREFS.indexOf(this.getAttribute('href') ?? '')) * ITEM;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => NAV_WIDTH });
}

/**
 * Рендерить хедер на заданій адресі.
 * @param path - початковий шлях
 * @returns крапля під активним пунктом
 */
function renderAt(path: string): HTMLElement {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Header />
    </MemoryRouter>,
  );
  return screen.getByTestId('nav-droplet');
}

beforeEach(() => {
  hidden = false;
  observers = [];
  mockLayout();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      /**
       * Запамʼятовує колбек.
       * @param callback - обробник змін розміру
       */
      constructor(callback: () => void) {
        observers.push(callback);
      }
      /** Початок спостереження: нічого не робить. */
      observe() {}
      /** Кінець спостереження: нічого не робить. */
      disconnect() {}
    },
  );
  act(() => {
    useSettings.setState({ theme: 'dark', lang: 'en' });
  });
});

afterEach(() => {
  for (const name of ['offsetWidth', 'offsetLeft', 'clientWidth']) Reflect.deleteProperty(HTMLElement.prototype, name);
  vi.unstubAllGlobals();
});

describe('крапля меню', () => {
  it('на першому кадрі стоїть під активним пунктом без руху і прихована від скрінрідерів', () => {
    // Крапля на /work
    const drop = renderAt('/work');
    expect(drop.style.left).toBe('100px');
    expect(drop.style.right).toBe('300px');
    expect(drop).toHaveAttribute('data-on');
    expect(drop).not.toHaveAttribute('data-go');
    expect(drop).toHaveAttribute('aria-hidden', 'true');
  });

  it('при переході їде з напрямком праворуч, потім ліворуч', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    // Крапля на головній
    const drop = renderAt('/');
    await user.click(screen.getByTestId('nav-link-ai'));
    expect(drop.style.left).toBe('300px');
    expect(drop).toHaveAttribute('data-go');
    expect(drop).toHaveAttribute('data-dir', 'r');
    await user.click(screen.getByTestId('nav-link-work'));
    expect(drop.style.left).toBe('100px');
    expect(drop).toHaveAttribute('data-dir', 'l');
  });

  it('зміна розміру без зсуву не обриває рух, а приховане меню ховає краплю', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    // Крапля на головній
    const drop = renderAt('/');
    await user.click(screen.getByTestId('nav-link-about'));
    act(() => resize());
    expect(drop).toHaveAttribute('data-go');
    hidden = true;
    act(() => resize());
    expect(drop).not.toHaveAttribute('data-on');
    hidden = false;
    act(() => resize());
    expect(drop).toHaveAttribute('data-on');
    expect(drop).not.toHaveAttribute('data-go');
  });
});
