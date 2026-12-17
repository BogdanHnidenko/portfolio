import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { useSettings } from '../store/settings';
import { useFxStore } from './fxStore';
import { createScene } from './scene';

vi.mock('./scene', () => ({ createScene: vi.fn() }));

// Методи підробленої сцени
const scene = { updateColors: vi.fn(), kick: vi.fn(), dispose: vi.fn() };
// Шпигуни консолі: жодних помилок і попереджень
let errorSpy: ReturnType<typeof vi.spyOn>;
// Шпигун попереджень
let warnSpy: ReturnType<typeof vi.spyOn>;

/** Підроблений IntersectionObserver, який дозволяє вручну «ввести» блоки у вʼюпорт. */
class FakeObserver {
  static last: FakeObserver;
  elements: Element[] = [];
  /** @param callback - обробник порції перетинів */
  constructor(private callback: IntersectionObserverCallback) {
    FakeObserver.last = this;
  }
  /** @param element - блок для спостереження */
  observe(element: Element) {
    this.elements.push(element);
  }
  /** Нічого не робить: тесту байдуже, чи блок знято. */
  unobserve() {}
  /** Нічого не робить. */
  disconnect() {}
  /** Повідомляє, що всі блоки увійшли у вʼюпорт. */
  enterAll() {
    // Порція записів про перетин
    const entries = this.elements.map((target) => ({ target, isIntersecting: true }));
    this.callback(entries as unknown as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
  }
}

/**
 * Імітує media-запити.
 * @param matching - фрагменти запитів, що виконуються
 */
function stubMedia(...matching: string[]): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matching.some((part) => query.includes(part)),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

/**
 * Рендерить застосунок.
 * @param path - початковий шлях
 * @returns результат render
 */
function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

/**
 * Прокручує фейковий час разом із промісами.
 * @param ms - мілісекунди
 */
async function advance(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  window.sessionStorage.clear();
  window.localStorage.clear();
  useSettings.setState({ theme: 'dark', lang: 'en', effects: null });
  useFxStore.setState({ transition: null });
  vi.stubGlobal('WebGL2RenderingContext', class {});
  vi.mocked(createScene).mockReset().mockReturnValue(scene);
  Object.values(scene).forEach((method) => method.mockClear());
  errorSpy = vi.spyOn(console, 'error');
  warnSpy = vi.spyOn(console, 'warn');
});

afterEach(() => {
  expect(errorSpy).not.toHaveBeenCalled();
  expect(warnSpy).not.toHaveBeenCalled();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('режим ефектів', () => {
  it('за замовчуванням увімкнений: атрибути, слово, canvas і іконка', async () => {
    renderApp('/work');
    await advance(0);
    expect(document.documentElement).toHaveAttribute('data-effects', 'on');
    expect(screen.getByTestId('app-root')).toHaveAttribute('data-effects', 'on');
    expect(screen.getByTestId('fx-word')).toHaveTextContent('Selected work — Selected work');
    expect(screen.getByTestId('fx-canvas')).toHaveAttribute('data-ready');
    expect(screen.getByTestId('effects-toggle')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('effects-toggle')).toHaveAttribute('title', 'Effects on');
    expect(screen.getByTestId('effects-icon')).toHaveAttribute('fill', 'currentColor');
  });

  it('з prefers-reduced-motion вимкнений і без нових елементів', async () => {
    stubMedia('reduced-motion');
    renderApp();
    await advance(0);
    expect(document.documentElement).toHaveAttribute('data-effects', 'off');
    for (const id of ['fx-canvas', 'fx-intro', 'fx-word', 'fx-transition']) expect(screen.queryByTestId(id)).toBeNull();
    expect(createScene).not.toHaveBeenCalled();
    expect(screen.getByTestId('effects-toggle')).toHaveAttribute('aria-pressed', 'false');
  });

  it('вимкнення гасне 300 мс і звільняє сцену, увімкнення показує кільце', async () => {
    renderApp();
    await advance(2000);
    fireEvent.click(screen.getByTestId('effects-toggle'));
    expect(screen.getByTestId('effects-toggle')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('app-root')).toHaveAttribute('data-fx-leaving');
    await advance(300);
    expect(screen.getByTestId('app-root')).toHaveAttribute('data-effects', 'off');
    expect(screen.queryByTestId('fx-canvas')).toBeNull();
    expect(screen.queryByTestId('fx-word')).toBeNull();
    expect(scene.dispose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('effects-toggle'));
    expect(screen.getByTestId('fx-transition')).toBeInTheDocument();
    expect(screen.queryByTestId('fx-intro')).toBeNull();
    await advance(1200);
    expect(screen.queryByTestId('fx-transition')).toBeNull();
    expect(useSettings.getState().effects).toBe(true);
  });

  it('швидкі натискання: перемагає останнє, шар не лишається', async () => {
    renderApp();
    await advance(2000);
    for (let i = 0; i < 4; i++) {
      fireEvent.click(screen.getByTestId('effects-toggle'));
      await advance(50);
    }
    await advance(1500);
    expect(screen.getByTestId('app-root')).toHaveAttribute('data-effects', 'on');
    expect(screen.queryByTestId('fx-transition')).toBeNull();
    expect(screen.getByTestId('fx-canvas')).toBeInTheDocument();
  });

  it('кнопка в меню перемикає той самий стан', async () => {
    renderApp();
    fireEvent.click(screen.getByTestId('menu-toggle'));
    fireEvent.click(screen.getByTestId('menu-effects-toggle'));
    expect(screen.getByTestId('menu-effects-toggle')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('effects-toggle')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('menu-effects-icon')).toHaveAttribute('fill', 'none');
  });

  it('зміна теми перефарбовує сцену, зміна сторінки дає ривок камери', async () => {
    renderApp();
    await advance(2000);
    fireEvent.click(screen.getByTestId('theme-toggle'));
    expect(scene.updateColors).toHaveBeenCalled();
    expect(scene.kick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('nav-link-about'));
    expect(scene.kick).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['контекст недоступний', () => vi.mocked(createScene).mockReturnValue(null)],
    [
      'сцена кидає виняток',
      () =>
        vi.mocked(createScene).mockImplementation(() => {
          throw new Error('boom');
        }),
    ],
    ['WebGL немає зовсім', () => vi.stubGlobal('WebGL2RenderingContext', undefined)],
  ])('%s: фону немає, решта працює', async (_name, arrange) => {
    arrange();
    renderApp();
    await advance(100);
    expect(screen.queryByTestId('fx-canvas')).toBeNull();
    expect(screen.getByTestId('fx-word')).toBeInTheDocument();
  });
});

describe('заставка', () => {
  it('показується раз на сесію і зникає сама', async () => {
    // Перший рендер сесії
    const first = renderApp();
    expect(screen.getByTestId('fx-intro')).toHaveTextContent('Click or press any key to skip');
    await advance(1900);
    expect(screen.queryByTestId('fx-intro')).toBeNull();
    first.unmount();
    renderApp();
    expect(screen.queryByTestId('fx-intro')).toBeNull();
  });

  it.each([
    ['клавішею', () => fireEvent.keyDown(window, { key: 'Tab' })],
    ['кліком', () => fireEvent.click(screen.getByTestId('fx-intro'))],
  ])('пропускається %s за 300 мс', async (_name, skip) => {
    renderApp();
    skip();
    await advance(300);
    expect(screen.queryByTestId('fx-intro')).toBeNull();
  });

  it('вимкнення ефектів під час заставки прибирає її', async () => {
    renderApp();
    fireEvent.click(screen.getByTestId('effects-toggle'));
    expect(screen.getByTestId('fx-intro')).toHaveClass('fx-intro-leave');
    await advance(300);
    expect(screen.queryByTestId('fx-intro')).toBeNull();
  });

  it('не показується при увімкненні кнопкою', async () => {
    useSettings.setState({ effects: false });
    renderApp();
    fireEvent.click(screen.getByTestId('effects-toggle'));
    expect(screen.queryByTestId('fx-intro')).toBeNull();
  });
});

describe('DOM-ефекти', () => {
  it('поява блоків: мітки зі стагером, після вимкнення прибираються', async () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    renderApp();
    // Дві сусідні плитки робіт
    const [first, second] = screen.getAllByTestId('home-work-tile');
    expect(first).toHaveAttribute('data-fx-reveal');
    expect(first).not.toHaveAttribute('data-fx-in');
    act(() => FakeObserver.last.enterAll());
    expect(second).toHaveAttribute('data-fx-in');
    expect(second?.style.getPropertyValue('--fx-delay')).not.toBe(first?.style.getPropertyValue('--fx-delay'));
    fireEvent.click(screen.getByTestId('effects-toggle'));
    await advance(300);
    expect(first).not.toHaveAttribute('data-fx-reveal');
    expect(first).not.toHaveAttribute('data-fx-in');
  });

  it('нахил картки за точним вказівником і повернення', async () => {
    stubMedia('hover: hover');
    renderApp();
    // Плитка-посилання
    const tile = screen.getByTestId('home-ai-tile');
    vi.spyOn(tile, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 200, height: 100 } as DOMRect);
    fireEvent(tile, new MouseEvent('pointermove', { bubbles: true, clientX: 200, clientY: 0 }));
    await advance(1000);
    expect(tile).toHaveAttribute('data-fx-tilt');
    expect(parseFloat(tile.style.getPropertyValue('--fx-ry'))).toBeGreaterThan(5);
    expect(parseFloat(tile.style.getPropertyValue('--fx-ry'))).toBeLessThanOrEqual(6);
    fireEvent(screen.getByTestId('site-footer'), new MouseEvent('pointermove', { bubbles: true }));
    expect(tile).not.toHaveAttribute('data-fx-tilt');
  });

  it('паралакс пише --fx-y за прокруткою і прибирає після вимкнення', async () => {
    renderApp();
    vi.stubGlobal('scrollY', 400);
    fireEvent.scroll(window);
    await advance(3000);
    expect(document.documentElement.style.getPropertyValue('--fx-y')).toBe('400.0');
    fireEvent.click(screen.getByTestId('effects-toggle'));
    await advance(300);
    expect(document.documentElement.style.getPropertyValue('--fx-y')).toBe('');
  });
});
