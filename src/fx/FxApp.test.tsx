import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { useSettings } from '../store/settings';
import { useFxStore } from './fxStore';
import { createWowEngine } from '../components/WowHome/engine';
import { introClock, resetIntroClock } from './introClock';
import { createScene } from './scene';

vi.mock('./scene', () => ({ createScene: vi.fn() }));
// Рушій вау-головної у jsdom не запускаємо (немає Canvas 2D): підміняємо його керованою заглушкою
const engine = vi.hoisted(() => ({ refresh: vi.fn(), setTheme: vi.fn(), goTo: vi.fn(), dispose: vi.fn() }));
vi.mock('../components/WowHome/engine', () => ({ createWowEngine: vi.fn(() => engine) }));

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
    for (const id of ['fx-canvas', 'wow-intro', 'fx-word', 'fx-transition']) expect(screen.queryByTestId(id)).toBeNull();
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
    expect(screen.queryByTestId('wow-intro')).toBeNull();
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
    renderApp('/work');
    await advance(100);
    expect(screen.queryByTestId('fx-canvas')).toBeNull();
    expect(screen.getByTestId('fx-word')).toBeInTheDocument();
  });
});

describe('інтро', () => {
  beforeEach(async () => {
    // Лінивий чанк вантажимо наперед: з фейковими таймерами справжній імпорт інакше не дочекатись
    await import('../components/WowHome/WowHome');
    vi.stubGlobal('CanvasRenderingContext2D', class {});
    vi.stubGlobal('innerWidth', 1440);
    vi.stubGlobal('innerHeight', 900);
    // Рушій у тесті лише повідомляє, що готовий (як справжній після виміру кільця)
    vi.mocked(createWowEngine).mockImplementation(() => {
      if (introClock.active) introClock.ready = true;
      return engine;
    });
  });

  afterEach(() => {
    vi.mocked(createWowEngine).mockImplementation(() => engine);
    resetIntroClock();
  });

  it('є лише на головній: на інших сторінках його немає', () => {
    renderApp('/work');
    expect(screen.queryByTestId('wow-intro')).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-wow-intro');
  });

  it('показується раз на сесію: чекає рушій, іде ≈2,2 с, потім знімає атрибут і зникає', async () => {
    // Перший рендер сесії на головній
    const first = renderApp('/');
    expect(screen.getByTestId('wow-intro')).toBeInTheDocument();
    expect(screen.getByTestId('wow-intro-skip')).toHaveTextContent('Click or press any key to skip');
    expect(document.documentElement).toHaveAttribute('data-wow-intro', 'wait');
    // Лінивий чанк головної монтується не миттєво: чекаємо старту відліку
    for (let i = 0; i < 20 && !introClock.started; i++) await advance(50);
    expect(document.documentElement).toHaveAttribute('data-wow-intro', 'run');
    expect(introClock.started).toBe(true);
    await advance(1500);
    expect(screen.getByTestId('wow-intro')).toBeInTheDocument();
    await advance(900);
    expect(screen.queryByTestId('wow-intro')).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-wow-intro');
    expect(introClock.active).toBe(false);
    first.unmount();
    renderApp('/');
    await advance(100);
    expect(screen.queryByTestId('wow-intro')).toBeNull();
  });

  it.each([
    ['клавішею', () => fireEvent.keyDown(window, { key: 'Escape' })],
    ['кліком', () => fireEvent.pointerDown(window)],
    ['кнопкою пропуску', () => fireEvent.click(screen.getByTestId('wow-intro-skip'))],
  ])('пропускається %s і закінчується швидше за 0,6 с', async (_name, skip) => {
    renderApp('/');
    for (let i = 0; i < 20 && !introClock.started; i++) await advance(50);
    skip();
    await advance(600);
    expect(screen.queryByTestId('wow-intro')).toBeNull();
  });

  it('без рушія (головна не змонтувалась) інтро саме закривається за 1,5 с без анімації', async () => {
    vi.mocked(createWowEngine).mockImplementation(() => engine);
    renderApp('/');
    expect(screen.getByTestId('wow-intro')).toBeInTheDocument();
    await advance(1700);
    expect(screen.queryByTestId('wow-intro')).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-wow-intro');
  });

  it('вимкнення ефектів під час інтро прибирає його', async () => {
    renderApp('/');
    for (let i = 0; i < 20 && !introClock.started; i++) await advance(50);
    fireEvent.click(screen.getByTestId('effects-toggle'));
    expect(screen.queryByTestId('wow-intro')).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-wow-intro');
  });

  it('не показується з prefers-reduced-motion', () => {
    stubMedia('reduced-motion');
    renderApp('/');
    expect(screen.queryByTestId('wow-intro')).toBeNull();
  });

  it('не показується при увімкненні ефектів кнопкою', () => {
    useSettings.setState({ effects: false });
    renderApp('/');
    fireEvent.click(screen.getByTestId('effects-toggle'));
    expect(screen.queryByTestId('wow-intro')).toBeNull();
  });
});

describe('DOM-ефекти', () => {
  it('поява блоків: мітки зі стагером, після вимкнення прибираються', async () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    renderApp('/courses');
    // Дві сусідні картки курсів
    const [first, second] = screen.getAllByRole('article');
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
    renderApp('/contact');
    // Картка-посилання
    const tile = screen.getByTestId('contact-linkedin');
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

describe('вау-головна', () => {
  beforeEach(async () => {
    // Лінивий чанк вантажимо наперед: з фейковими таймерами справжній імпорт інакше не дочекатись
    await import('../components/WowHome/WowHome');
    Object.values(engine).forEach((fn) => fn.mockClear());
    vi.mocked(createWowEngine).mockClear();
    vi.stubGlobal('CanvasRenderingContext2D', class {});
    vi.stubGlobal('innerWidth', 1440);
    vi.stubGlobal('innerHeight', 900);
  });

  it('шість сцен, шкала й полотно; вимкнення повертає bento і зупиняє рушій', async () => {
    renderApp();
    await advance(100);
    expect(screen.getByTestId('wow-home')).toBeInTheDocument();
    for (const n of [1, 2, 3, 4, 5, 6]) expect(screen.getByTestId(`wow-scene-${n}`)).toBeInTheDocument();
    for (const id of ['wow-rail', 'wow-canvas', 'wow-sphere', 'wow-peek', 'wow-final-email', 'home-email']) expect(screen.getByTestId(id)).toBeInTheDocument();
    expect(screen.queryByTestId('fx-word')).toBeNull();
    expect(createWowEngine).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({ mode: 'wow', theme: 'dark' }));
    fireEvent.click(screen.getByTestId('effects-toggle'));
    expect(screen.queryByTestId('wow-home')).toBeNull();
    expect(engine.dispose).toHaveBeenCalled();
    expect(screen.getByTestId('home-intro')).toBeInTheDocument();
    expect(screen.getAllByTestId('home-stat')).toHaveLength(3);
  });

  it('зберігає наявні testid героя й веде рядки робіт на сторінки', async () => {
    renderApp();
    await advance(100);
    for (const id of ['page-home', 'hero-status', 'hero-name', 'hero-headline', 'view-work', 'cv-hero', 'home-photo']) expect(screen.getByTestId(id)).toBeInTheDocument();
    expect(screen.getByTestId('hero-name')).toHaveAttribute('aria-label', 'Bohdan Hnidenko');
    expect(screen.getByTestId('wow-work-row-pos')).toHaveAttribute('href', '/work#work-sky');
    expect(screen.getByTestId('wow-work-row-fieldquote')).toHaveAttribute('href', '/work#work-apps');
    expect(screen.getByTestId('wow-work-row-agents')).toHaveAttribute('href', '/about#ai');
    expect(screen.getByTestId('view-work')).toHaveAttribute('href', '/work');
    expect(screen.getAllByTestId('home-stat')).toHaveLength(3);
  });

  it('тема і мова доходять до рушія', async () => {
    renderApp();
    await advance(100);
    act(() => useSettings.setState({ theme: 'light' }));
    expect(engine.setTheme).toHaveBeenLastCalledWith('light');
    act(() => useSettings.setState({ lang: 'ua' }));
    expect(engine.refresh).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('hero-name')).toHaveAttribute('aria-label', 'Богдан Гніденко');
  });

  it('без Canvas 2D лишається bento', async () => {
    vi.stubGlobal('CanvasRenderingContext2D', undefined);
    renderApp();
    await advance(100);
    expect(screen.queryByTestId('wow-home')).toBeNull();
    expect(screen.getByTestId('home-intro')).toBeInTheDocument();
  });

  it('prefers-reduced-motion усередині вау-режиму: статична композиція без полотна, рушій у режимі classic', async () => {
    stubMedia('prefers-reduced-motion');
    act(() => useSettings.setState({ effects: true }));
    renderApp();
    await advance(100);
    expect(screen.getByTestId('page-home')).toHaveAttribute('data-mode', 'classic');
    expect(screen.queryByTestId('wow-canvas')).toBeNull();
    expect(screen.queryByTestId('wow-rail')).toBeNull();
    expect(createWowEngine).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({ mode: 'classic' }));
  });
});

describe('переходи між сторінками', () => {
  beforeEach(() => {
    // jsdom не має Web Animations API — без нього переходи не вмикаються
    Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: vi.fn(() => ({ cancel: vi.fn() })) });
  });

  afterEach(() => {
    delete (Element.prototype as Partial<Element>).animate;
  });

  it.each([
    ['nav-link-work', 'shutter', 'page-work', 'Selected work'],
    ['nav-link-about', 'iris', 'page-about', 'About me'],
    ['nav-link-courses', 'pixels', 'page-courses', 'Learning'],
    ['nav-link-contact', 'curtain', 'page-contact', 'Let’s talk'],
  ])('%s: шар «%s», маршрут міняється під покриттям, шар зникає', async (link, kind, page, word) => {
    renderApp();
    fireEvent.click(screen.getByTestId(link));
    expect(screen.getByTestId('fx-page-transition')).toHaveAttribute('data-kind', kind);
    expect(screen.getByTestId('fx-page-transition')).toHaveTextContent(word.replace('’', "'"));
    expect(screen.queryByTestId(page)).toBeNull();
    await advance(360);
    expect(screen.getByTestId(page)).toBeInTheDocument();
    await advance(500);
    expect(screen.queryByTestId('fx-page-transition')).toBeNull();
    expect(screen.getByTestId('main')).toHaveFocus();
  });

  it('повторний клік під час покриття міняє лише призначення', async () => {
    renderApp();
    fireEvent.click(screen.getByTestId('nav-link-work'));
    fireEvent.click(screen.getByTestId('nav-link-about'));
    expect(screen.getByTestId('fx-page-transition')).toHaveAttribute('data-kind', 'shutter');
    await advance(900);
    expect(screen.getByTestId('page-about')).toBeInTheDocument();
    expect(screen.queryByTestId('fx-page-transition')).toBeNull();
  });

  it('вимкнення ефектів посеред переходу одразу переходить і прибирає шар', async () => {
    renderApp();
    fireEvent.click(screen.getByTestId('nav-link-work'));
    fireEvent.click(screen.getByTestId('effects-toggle'));
    expect(screen.getByTestId('page-work')).toBeInTheDocument();
    expect(screen.queryByTestId('fx-page-transition')).toBeNull();
    await advance(1500);
  });

  it('клік по посиланню на поточну сторінку шару не створює', () => {
    renderApp('/work');
    fireEvent.click(screen.getByTestId('nav-link-work'));
    expect(screen.queryByTestId('fx-page-transition')).toBeNull();
  });
});

describe('курсор і карусель', () => {
  it('курсор є лише з точним вказівником, міняє стани і зникає з ефектами', async () => {
    stubMedia('hover: hover');
    renderApp('/work');
    // Курсор
    const cursor = screen.getByTestId('fx-cursor');
    fireEvent(screen.getByTestId('nav-link-home'), new MouseEvent('pointermove', { bubbles: true }));
    expect(cursor).toHaveAttribute('data-state', 'link');
    expect(document.documentElement).toHaveAttribute('data-fx-cursor');
    fireEvent(screen.getAllByTestId('case-title')[0]!, new MouseEvent('pointermove', { bubbles: true }));
    expect(cursor).toHaveAttribute('data-state', 'open');
    fireEvent.click(screen.getByTestId('effects-toggle'));
    await advance(300);
    expect(screen.queryByTestId('fx-cursor')).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-fx-cursor');
  });

  it('цикл кадрів курсора спить без руху й прокидається від миші', async () => {
    stubMedia('hover: hover');
    renderApp('/contact');
    // Шпигун запланованих кадрів
    const frames = vi.spyOn(window, 'requestAnimationFrame');
    /**
     * Рух миші над документом.
     * @param clientX - положення по горизонталі
     */
    const move = (clientX: number) => fireEvent(document.body, new MouseEvent('pointermove', { bubbles: true, clientX }));
    move(10);
    move(400);
    await advance(3000);
    // Скільки кадрів заплановано до спокою
    const settled = frames.mock.calls.length;
    await advance(1000);
    expect(frames.mock.calls.length).toBe(settled);
    move(20);
    expect(frames.mock.calls.length).toBeGreaterThan(settled);
    await advance(3000);
  });

  it('без точного вказівника курсора немає', () => {
    renderApp('/work');
    expect(screen.queryByTestId('fx-cursor')).toBeNull();
  });

  it('карусель на /work: пʼять панелей, декоративна, без ефектів відсутня', async () => {
    renderApp('/work');
    await advance(100);
    // Карусель
    const carousel = screen.getByTestId('fx-carousel');
    expect(carousel).toHaveAttribute('aria-hidden', 'true');
    expect(carousel.querySelectorAll('[tabindex="-1"]')).toHaveLength(5);
    fireEvent.click(screen.getByTestId('effects-toggle'));
    expect(screen.queryByTestId('fx-carousel')).toBeNull();
    await advance(300);
  });
});

/** Запит сенсорного пристрою, на який реагує підроблений matchMedia. */
const TOUCH = 'pointer: coarse';

/**
 * Імітує пристрій, тип вказівника якого можна змінити під час роботи.
 * @param initial - чи пристрій сенсорний на старті
 * @returns дія, що змінює тип пристрою і повідомляє підписників
 */
function stubPointerDevice(initial: boolean): (touch: boolean) => void {
  // Поточний тип пристрою
  let isTouch = initial;
  // Підписники на зміну media-запитів
  const listeners = new Set<() => void>();
  vi.stubGlobal('matchMedia', (query: string) => ({
    /** Виконується лише запит сенсорного пристрою. */
    get matches() {
      return isTouch && query.includes(TOUCH);
    },
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  }));
  return (touch) => {
    isTouch = touch;
    act(() => listeners.forEach((listener) => listener()));
  };
}

describe('сенсорний пристрій', () => {
  it.each([null, true])('вибір %s: звичайний вигляд без кнопок, чанків і fx-*; вибір не змінюється', async (effects) => {
    stubMedia(TOUCH);
    useSettings.setState({ effects });
    // Запис у сховищі до рендеру
    const stored = window.localStorage.getItem('portfolio-settings');
    // Відрендерений застосунок
    const { container } = renderApp('/');
    await advance(100);
    expect(document.documentElement).toHaveAttribute('data-effects', 'off');
    expect(screen.getByTestId('app-root')).toHaveAttribute('data-effects', 'off');
    expect(screen.queryByTestId('effects-toggle')).toBeNull();
    expect(screen.queryByTestId('menu-effects-toggle')).toBeNull();
    expect(screen.getByTestId('home-intro')).toBeInTheDocument();
    expect(container.querySelector('[data-testid^="fx-"]')).toBeNull();
    expect(createScene).not.toHaveBeenCalled();
    expect(useSettings.getState().effects).toBe(effects);
    expect(window.localStorage.getItem('portfolio-settings')).toBe(stored);
  });

  it('зміна типу вказівника застосовується без перезавантаження в обидва боки', async () => {
    // Перемикач типу пристрою
    const setTouch = stubPointerDevice(false);
    useSettings.setState({ effects: true });
    renderApp('/work');
    await advance(2000);
    expect(screen.getByTestId('fx-canvas')).toBeInTheDocument();
    setTouch(true);
    expect(screen.queryByTestId('effects-toggle')).toBeNull();
    expect(screen.queryByTestId('menu-effects-toggle')).toBeNull();
    await advance(300);
    expect(document.documentElement).toHaveAttribute('data-effects', 'off');
    expect(screen.queryByTestId('fx-canvas')).toBeNull();
    setTouch(false);
    await advance(100);
    expect(document.documentElement).toHaveAttribute('data-effects', 'on');
    expect(screen.getByTestId('effects-toggle')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('fx-canvas')).toBeInTheDocument();
    expect(useSettings.getState().effects).toBe(true);
  });
});
