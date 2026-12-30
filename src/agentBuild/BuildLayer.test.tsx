import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { dictionaries } from '../i18n';
import { useSettings } from '../store/settings';
import { BUILD_STORAGE_KEY } from './memory';
import { BOOT_ATTR, EXPIRED_ATTR, SKIP_FADE_MS } from './session';

/** Прямокутник, який отримують усі елементи: jsdom не рахує розкладку. */
const RECT = { left: 20, top: 100, right: 320, bottom: 200, width: 300, height: 100, x: 20, y: 100, toJSON: () => ({}) } as DOMRect;

/**
 * Зберігає вікно заданого розміру.
 * @param width - ширина
 */
function setWidth(width: number): void {
  window.innerWidth = width;
  window.innerHeight = 800;
}

/**
 * Рендерить застосунок і чекає старту збірки.
 * @param path - адреса
 */
async function open(path = '/') {
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </StrictMode>,
  );
  await advance(50);
}

/**
 * Прокручує фейковий час.
 * @param ms - мілісекунди
 */
async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

/** Зібрані сторінки зі сховища. */
const builtPages = () => (JSON.parse(window.localStorage.getItem(BUILD_STORAGE_KEY) ?? '{"pages":[]}') as { pages: string[] }).pages;
/** Шар збірки або null. */
const layer = () => screen.queryByTestId('agent-build');

beforeEach(() => {
  window.localStorage.clear();
  act(() => useSettings.setState({ theme: 'dark', lang: 'en' }));
  vi.useFakeTimers();
  setWidth(1280);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(RECT);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  document.documentElement.removeAttribute(EXPIRED_ATTR);
});

describe('збірка сторінки', () => {
  it('на комп’ютері показує трьох агентів, капсулу і кнопку, доходить до n/n і зникає', async () => {
    await open();
    for (const agent of ['design', 'frontend', 'qa']) expect(screen.getByTestId(`agent-build-cursor-${agent}`)).toBeInTheDocument();
    expect(screen.getByTestId('agent-build-dock')).toHaveTextContent(dictionaries.en.build.dock);
    expect(screen.getByTestId('agent-build-skip')).toHaveTextContent('Skip');
    // Перший блок ще прихований, вміст уже не під атрибутом
    expect(screen.getByTestId('home-intro')).toHaveStyle({ opacity: '0' });
    expect(document.documentElement).not.toHaveAttribute(BOOT_ATTR);
    await advance(5500);
    const [, placed, count] = /(\d+)\/(\d+)/.exec(screen.getByTestId('agent-build-dock').textContent ?? '') ?? []; // лічильник
    expect(placed).toBe(count);
    expect(Number(count)).toBe(10);
    await advance(500);
    expect(layer()).not.toBeInTheDocument();
    expect(screen.getByTestId('home-intro').getAttribute('style') ?? '').toBe('');
    expect(screen.getByTestId('site-footer').getAttribute('style') ?? '').toBe('');
    expect(builtPages()).toEqual(['home']);
  });

  it('на телефоні немає QA і капсула коротка; UA тексти', async () => {
    setWidth(390);
    act(() => useSettings.setState({ lang: 'ua' }));
    await open('/contact');
    expect(screen.getByTestId('agent-build-cursor-design')).toBeInTheDocument();
    expect(screen.queryByTestId('agent-build-cursor-qa')).not.toBeInTheDocument();
    expect(screen.getByTestId('agent-build-dock')).toHaveTextContent(dictionaries.ua.build.dockShort);
    await advance(500);
    expect(screen.getByTestId('agent-build-cursor-design')).toHaveTextContent('Designрозмічає заголовок');
  });

  it.each(['/', '/work', '/about', '/ai', '/contact', '/courses'])('пряме відкриття %s збирає саме її', async (path) => {
    await open(path);
    expect(layer()).toBeInTheDocument();
  });

  it.each([
    ['кнопка', () => fireEvent.click(screen.getByTestId('agent-build-skip'))],
    ['клік', () => fireEvent.click(document.body)],
    ['клавіша', () => fireEvent.keyDown(window, { key: 'Tab' })],
    ['колесо', () => fireEvent.wheel(window)],
    ['дотик', () => fireEvent.touchMove(window)],
    [
      'прокрутка',
      () => {
        vi.stubGlobal('scrollY', 300);
        fireEvent.scroll(window);
      },
    ],
    [
      'зміна розміру',
      () => {
        setWidth(900);
        fireEvent(window, new Event('resize'));
      },
    ],
    [
      'вкладка у фоні',
      () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        fireEvent(document, new Event('visibilitychange'));
      },
    ],
    ['зміна мови', () => act(() => useSettings.setState({ lang: 'ua' }))],
    ['«Назад»', () => fireEvent.popState(window)],
  ])('%s пропускає: сторінка готова й зібрана', async (_, trigger) => {
    await open();
    trigger();
    await advance(SKIP_FADE_MS);
    expect(layer()).not.toBeInTheDocument();
    expect(screen.getByTestId('home-intro').getAttribute('style') ?? '').toBe('');
    expect(builtPages()).toEqual(['home']);
  });

  it('прокрутка без зсуву (власна прокрутка застосунку) не пропускає', async () => {
    await open();
    fireEvent.scroll(window);
    expect(layer()).toBeInTheDocument();
  });

  it('клік по хедеру пропускає і виконує дію; кожна сторінка збирається один раз', async () => {
    await open();
    fireEvent.click(screen.getByTestId('nav-link-work'));
    await advance(50);
    expect(screen.getByTestId('page-work')).toBeInTheDocument();
    expect(screen.getAllByTestId('agent-build')).toHaveLength(1);
    await advance(6000);
    expect(builtPages()).toEqual(['home', 'work']);
    fireEvent.click(screen.getByTestId('nav-link-home'));
    await advance(50);
    expect(layer()).not.toBeInTheDocument();
    expect(document.documentElement).not.toHaveAttribute(BOOT_ATTR);
  });

  it('reduced motion: збірки немає', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), addEventListener() {}, removeEventListener() {} }));
    await open();
    expect(layer()).not.toBeInTheDocument();
    expect(document.documentElement).not.toHaveAttribute(BOOT_ATTR);
  });

  it('нуль видимих блоків: одразу готова сторінка', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ ...RECT, width: 0, height: 0 } as DOMRect);
    await open();
    expect(layer()).not.toBeInTheDocument();
    expect(document.documentElement).not.toHaveAttribute(BOOT_ATTR);
  });

  it('помилка вимірювання: одразу готова сторінка', async () => {
    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => {
      throw new Error('boom');
    });
    await open();
    expect(layer()).not.toBeInTheDocument();
    expect(document.documentElement).not.toHaveAttribute(BOOT_ATTR);
  });

  it('запобіжник index.html уже спрацював: не збираємо', async () => {
    document.documentElement.setAttribute(EXPIRED_ATTR, '');
    await open();
    expect(layer()).not.toBeInTheDocument();
    expect(builtPages()).toEqual(['home']);
  });
});
