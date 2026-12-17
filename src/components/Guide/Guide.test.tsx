import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAvatar } from '../../avatar/createAvatar';
import { App } from '../../App';
import { useSettings } from '../../store/settings';
import { CLOSE_SIDE_MS, GOODBYE_MS } from './Guide';
import { useGuideStore } from './guideStore';
import { LOAD_TIMEOUT_MS } from './useCharacter';

vi.mock('../../avatar/createAvatar', () => ({ createAvatar: vi.fn() }));

// Двійник керування персонажем
const avatar = {
  preload: vi.fn(() => Promise.resolve()),
  playGesture: vi.fn(),
  setMouthOpen: vi.fn(),
  lookAt: vi.fn(),
  setView: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
  dispose: vi.fn(),
};

/**
 * Показує поточну адресу й дає кнопку «Назад».
 */
function Probe() {
  // Поточна адреса
  const location = useLocation();
  // Навігація по історії
  const navigate = useNavigate();
  return (
    <>
      <output data-testid="probe">{location.pathname + location.hash}</output>
      <button type="button" data-testid="probe-back" onClick={() => navigate(-1)}>
        back
      </button>
    </>
  );
}

/**
 * Рендерить застосунок.
 * @param entries - історія роутера; остання адреса поточна
 * @returns результат render
 */
function renderApp(...entries: string[]) {
  return render(
    <MemoryRouter initialEntries={entries.length ? entries : ['/']}>
      <App />
      <Probe />
    </MemoryRouter>,
  );
}

/**
 * Прокручує фальшивий час разом із промісами.
 * @param ms - мілісекунди
 */
async function wait(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

/** Відкриває панель і чекає на персонажа. */
async function open() {
  fireEvent.click(screen.getByTestId('avatar-toggle'));
  await act(async () => {
    await vi.dynamicImportSettled();
  });
  await wait();
}

/** Пропускає привітання до меню. */
function skipToMenu() {
  fireEvent.click(screen.getByTestId('avatar-skip'));
  fireEvent.click(screen.getByTestId('avatar-skip'));
}

/**
 * Тексти бульбашок поточної репліки.
 * @returns масив рядків
 */
function bubbles() {
  return screen.queryAllByTestId('avatar-bubble').map((element) => element.textContent);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(createAvatar).mockReset().mockReturnValue(avatar);
  Object.values(avatar).forEach((spy) => spy.mockClear());
  act(() => {
    useSettings.setState({ theme: 'dark', lang: 'en', guideMuted: false });
    useGuideStore.setState({ greeted: false, menuOpen: false });
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('гід', () => {
  it('тримає сцену поза панеллю, а прощання показує на тому самому canvas', async () => {
    renderApp();
    await open();
    // Сцена персонажа до закриття
    const stage = screen.getByTestId('avatar-canvas');
    expect(screen.getByTestId('avatar-panel')).not.toContainElement(stage);
    fireEvent.click(screen.getByTestId('avatar-close'));
    expect(screen.getByTestId('avatar-canvas')).toBe(stage);
    // Бульбашка прощання лежить поряд зі сценою, поза прихованою від скрінрідера частиною
    const bubble = screen.getByTestId('avatar-goodbye-bubble');
    expect(screen.getByTestId('avatar-goodbye')).not.toContainElement(bubble);
    expect(bubble.closest('[aria-hidden="true"]')).toBeNull();
    expect(bubble.closest('[aria-live="polite"]')).not.toBeNull();
  });

  it('вмикає згасання стрічки лише тоді, коли розмова прокручена вгору', async () => {
    renderApp();
    await open();
    // Стрічка розмови; jsdom не прокручує, тож положення задаємо самі
    const talk = screen.getByTestId('avatar-bubble').closest('[aria-live="polite"]')!;
    expect(talk).not.toHaveAttribute('data-faded');
    Object.defineProperty(talk, 'scrollTop', { configurable: true, writable: true, value: 24 });
    fireEvent.scroll(talk);
    expect(talk).toHaveAttribute('data-faded');
    Object.defineProperty(talk, 'scrollTop', { configurable: true, writable: true, value: 0 });
    fireEvent.scroll(talk);
    expect(talk).not.toHaveAttribute('data-faded');
  });

  it('не створює персонажа до кліку', () => {
    renderApp();
    expect(screen.getByTestId('avatar-toggle')).toHaveTextContent('Meet my guide');
    expect(createAvatar).not.toHaveBeenCalled();
    expect(screen.queryByTestId('avatar-panel')).not.toBeInTheDocument();
  });

  it('відкриває діалог, веде привітання з жестами й показує меню', async () => {
    renderApp();
    await open();
    expect(screen.getByRole('dialog', { name: "Bohdan's guide" })).toBeInTheDocument();
    expect(screen.getByTestId('app-root')).toHaveAttribute('inert');
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(avatar.start).toHaveBeenCalled();
    expect(avatar.playGesture).toHaveBeenLastCalledWith('wave');
    expect(screen.getByTestId('avatar-skip')).toHaveFocus();
    expect(bubbles()).toEqual(["Hi! I'm Bohdan."]);
    await wait(1400);
    await wait(400);
    expect(avatar.playGesture).toHaveBeenLastCalledWith('speak');
    fireEvent.click(screen.getByTestId('avatar-skip'));
    expect(screen.getByTestId('avatar-menu')).toBeInTheDocument();
    expect(screen.getByTestId('avatar-topic-experience')).toHaveFocus();
    expect(screen.queryByTestId('avatar-skip')).not.toBeInTheDocument();
    expect(avatar.playGesture).toHaveBeenLastCalledWith('point');
    await wait(2000);
    expect(bubbles()).toEqual(['What would you like', 'to hear about?']);
  });

  it('розповідає тему, повертається до меню, а вдруге одразу показує меню', async () => {
    renderApp();
    await open();
    skipToMenu();
    fireEvent.click(screen.getByTestId('avatar-topic-contacts'));
    expect(avatar.playGesture).toHaveBeenLastCalledWith('think');
    expect(screen.getByTestId('avatar-go')).toHaveAttribute('href', '/contact');
    await wait(600);
    expect(avatar.playGesture).toHaveBeenLastCalledWith('speak');
    fireEvent.click(screen.getByTestId('avatar-skip'));
    fireEvent.click(screen.getByTestId('avatar-skip'));
    await wait(1800);
    expect(screen.queryByTestId('avatar-skip')).not.toBeInTheDocument();
    expect(screen.getByTestId('avatar-go')).toBeInTheDocument();
    await wait(3200);
    expect(avatar.playGesture).toHaveBeenLastCalledWith('smile');
    fireEvent.click(screen.getByTestId('avatar-back'));
    expect(bubbles()).toEqual(['What else would you like']);
    expect(screen.getByTestId('avatar-menu')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('avatar-close'));
    await wait(CLOSE_SIDE_MS);
    await open();
    expect(screen.getByTestId('avatar-menu')).toBeInTheDocument();
    expect(bubbles()).toEqual(['What would you like']);
  });

  // Три способи закрити гід без переходу
  const closeWays: [string, () => void][] = [
    ['хрестиком', () => fireEvent.click(screen.getByTestId('avatar-close'))],
    ['клавішею Esc', () => fireEvent.keyDown(document, { key: 'Escape' })],
    ['кліком по затемненню', () => fireEvent.click(screen.getByTestId('avatar-overlay'))],
  ];

  it.each(closeWays)('закривається %s: сторінка одразу жива, персонаж прощається й зникає', async (_, close) => {
    renderApp();
    document.documentElement.style.overflow = 'clip';
    await open();
    expect(avatar.preload).toHaveBeenCalledWith('bye');
    // Затемнення відкритого гіда: під час прощання це має бути той самий елемент
    const overlay = screen.getByTestId('avatar-overlay');
    close();
    expect(screen.getByTestId('avatar-overlay')).toBe(overlay);
    // За цим атрибутом стилі пропускають кліки крізь шар
    expect(overlay.parentElement).toHaveAttribute('data-leaving');
    expect(screen.getByTestId('avatar-goodbye')).not.toHaveAttribute('role');
    expect(screen.getByTestId('avatar-goodbye-bubble')).toHaveTextContent('Bye!');
    expect(avatar.playGesture).toHaveBeenLastCalledWith('bye');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    for (const id of ['avatar-panel', 'avatar-close', 'avatar-bubble', 'avatar-skip']) {
      expect(screen.queryByTestId(id)).not.toBeInTheDocument();
    }
    expect(screen.getByTestId('app-root')).not.toHaveAttribute('inert');
    expect(document.documentElement.style.overflow).toBe('clip');
    expect(screen.getByTestId('avatar-toggle')).toHaveFocus();
    expect(screen.getByTestId('avatar-toggle')).not.toHaveClass('gone');
    await wait(GOODBYE_MS - 1);
    expect(screen.getByTestId('avatar-goodbye')).toBeInTheDocument();
    expect(avatar.playGesture).toHaveBeenLastCalledWith('bye');
    expect(avatar.dispose).not.toHaveBeenCalled();
    expect(screen.getByTestId('avatar-overlay')).toBe(overlay);
    await wait(1);
    expect(screen.queryByTestId('avatar-goodbye')).not.toBeInTheDocument();
    expect(screen.queryByTestId('avatar-overlay')).not.toBeInTheDocument();
    expect(screen.queryByTestId('avatar-canvas')).not.toBeInTheDocument();
    expect(avatar.stop).toHaveBeenCalled();
    expect(avatar.dispose).toHaveBeenCalledTimes(1);
    document.documentElement.style.overflow = '';
  });

  it('прощається мовою сайту й не повертає фокус удруге', async () => {
    act(() => useSettings.setState({ lang: 'ua' }));
    renderApp();
    await open();
    fireEvent.click(screen.getByTestId('avatar-close'));
    expect(screen.getByTestId('avatar-goodbye-bubble')).toHaveTextContent('Бувай!');
    screen.getByTestId('probe-back').focus();
    await wait(GOODBYE_MS);
    expect(screen.getByTestId('probe-back')).toHaveFocus();
  });

  it('повторне відкриття під час прощання відкриває нову повну панель', async () => {
    renderApp();
    await open();
    fireEvent.click(screen.getByTestId('avatar-close'));
    await open();
    expect(avatar.dispose).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('avatar-goodbye')).not.toBeInTheDocument();
    expect(screen.queryByTestId('avatar-goodbye-bubble')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('app-root')).toHaveAttribute('inert');
    // Затемнення вже було на екрані, тож повторно не проступає з прозорого
    expect(screen.getByTestId('avatar-overlay').parentElement).toHaveAttribute('data-resumed');
    await wait(GOODBYE_MS);
    expect(screen.getByTestId('avatar-panel')).toBeInTheDocument();
    expect(avatar.dispose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByTestId('avatar-goodbye')).toBeInTheDocument();
    // Звичайне відкриття після прощання знову з проступанням
    await wait(GOODBYE_MS);
    await open();
    expect(screen.getByTestId('avatar-overlay').parentElement).not.toHaveAttribute('data-resumed');
  });

  it('зміна сторінки під час прощання одразу прибирає персонажа', async () => {
    renderApp('/work', '/about');
    await open();
    fireEvent.click(screen.getByTestId('avatar-close'));
    fireEvent.click(screen.getByTestId('probe-back'));
    await wait();
    expect(screen.queryByTestId('avatar-goodbye')).not.toBeInTheDocument();
    expect(screen.queryByTestId('avatar-overlay')).not.toBeInTheDocument();
    expect(avatar.dispose).toHaveBeenCalledTimes(1);
  });

  it.each(closeWays)('з reduced motion закривається %s миттєво без прощання', async (_, close) => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    renderApp();
    await open();
    close();
    expect(screen.queryByTestId('avatar-goodbye')).not.toBeInTheDocument();
    expect(screen.queryByTestId('avatar-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('avatar-overlay')).not.toBeInTheDocument();
    expect(screen.getByTestId('avatar-toggle')).toHaveFocus();
  });

  it.each([
    ['ще не декодований', () => new Promise<void>(() => {})],
    ['не декодувався', () => Promise.reject(new Error('decode'))],
  ])('коли прощальний малюнок %s, закривається звичайною анімацією', async (_, preload) => {
    avatar.preload.mockImplementationOnce(preload);
    renderApp();
    await open();
    fireEvent.click(screen.getByTestId('avatar-close'));
    expect(screen.queryByTestId('avatar-goodbye')).not.toBeInTheDocument();
    expect(screen.getByTestId('avatar-panel')).toBeInTheDocument();
    await wait(CLOSE_SIDE_MS);
    expect(screen.queryByTestId('avatar-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('avatar-toggle')).toHaveFocus();
  });

  it.each([
    ['/', 'projects', '/work'],
    ['/about', 'ai', '/about#ai'],
    ['/courses', 'courses', '/courses'],
  ])('з %s відкриває сторінку теми %s після закриття і фокусує main', async (from, topic, to) => {
    renderApp(from);
    await open();
    skipToMenu();
    fireEvent.click(screen.getByTestId(`avatar-topic-${topic}`));
    fireEvent.click(screen.getByTestId('avatar-go'));
    expect(screen.queryByTestId('avatar-goodbye')).not.toBeInTheDocument();
    expect(screen.getByTestId('probe')).toHaveTextContent(from);
    await wait(CLOSE_SIDE_MS);
    expect(screen.getByTestId('probe').textContent).toBe(to);
    expect(screen.getByTestId('main')).toHaveFocus();
  });

  it('зміна сторінки під панеллю закриває її', async () => {
    renderApp('/work', '/about');
    await open();
    fireEvent.click(screen.getByTestId('probe-back'));
    await wait();
    expect(screen.queryByTestId('avatar-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('avatar-goodbye')).not.toBeInTheDocument();
    expect(screen.getByTestId('main')).toHaveFocus();
  });

  it.each([
    ['без Canvas 2D', () => vi.mocked(createAvatar).mockReturnValue(null)],
    [
      'за помилки модуля',
      () =>
        vi.mocked(createAvatar).mockImplementation(() => {
          throw new Error('boom');
        }),
    ],
  ])('%s говорить лише текстом', async (_, breakAvatar) => {
    breakAvatar();
    renderApp();
    await open();
    expect(screen.queryByTestId('avatar-canvas')).not.toBeInTheDocument();
    skipToMenu();
    expect(screen.getByTestId('avatar-menu')).toBeInTheDocument();
  });

  it('після 8 секунд очікування переходить на текст', async () => {
    vi.stubGlobal(
      'Image',
      class {
        /** Малюнок, що ніколи не декодується. */
        decode = () => new Promise<void>(() => {});
      },
    );
    renderApp();
    await open();
    expect(screen.getByRole('img', { name: 'Loading…' })).toBeInTheDocument();
    expect(screen.getByTestId('avatar-close')).toHaveFocus();
    expect(screen.queryByTestId('avatar-skip')).not.toBeInTheDocument();
    await wait(LOAD_TIMEOUT_MS);
    expect(screen.queryByTestId('avatar-canvas')).not.toBeInTheDocument();
    expect(bubbles()).toEqual(["Hi! I'm Bohdan."]);
  });

  it('помилка малюнка звільняє персонажа й лишає текст', async () => {
    renderApp();
    await open();
    fireEvent(screen.getByTestId('avatar-canvas').querySelector('canvas')!, new Event('error'));
    expect(avatar.dispose).toHaveBeenCalled();
    expect(screen.queryByTestId('avatar-canvas')).not.toBeInTheDocument();
  });

  it('зберігає вимкнений звук між відкриттями', async () => {
    renderApp();
    await open();
    fireEvent.click(screen.getByTestId('avatar-mute'));
    expect(screen.getByTestId('avatar-mute')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('avatar-mute')).toHaveAccessibleName('Unmute');
    expect(localStorage.getItem('portfolio-settings')).toContain('"guideMuted":true');
  });

  it('тримає Tab у межах панелі', async () => {
    renderApp();
    await open();
    screen.getByTestId('avatar-skip').focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(screen.getByTestId('avatar-mute')).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(screen.getByTestId('avatar-skip')).toHaveFocus();
  });

  it('тримає кнопку поза хедером і не ховає її прокруткою', () => {
    renderApp();
    // Кнопка виклику
    const trigger = screen.getByTestId('avatar-toggle');
    expect(screen.getByTestId('site-header')).not.toContainElement(trigger);
    vi.stubGlobal('scrollY', 400);
    fireEvent.scroll(window);
    expect(trigger).not.toHaveClass('gone');
  });

  it('ховає кнопку, поки відкрите бургер-меню', () => {
    renderApp();
    fireEvent.click(screen.getByTestId('menu-toggle'));
    expect(screen.getByTestId('avatar-toggle')).toHaveClass('gone');
  });

  it('не падає, коли мову змінюють посеред репліки з меншою кількістю бульбашок', async () => {
    renderApp();
    await open();
    fireEvent.click(screen.getByTestId('avatar-skip'));
    fireEvent.click(screen.getByTestId('avatar-skip'));
    await wait(1600);
    expect(bubbles()).toEqual(['What would you like', 'to hear about?']);
    act(() => useSettings.setState({ lang: 'ua' }));
    await wait(4000);
    expect(bubbles()).toEqual(['Про що розповісти?']);
  });
});
