import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

// Чи відкладати оновлення DOM так, щоб воно не встигало до повернення з `flushSync` (див. тест AC-17)
const dom = vi.hoisted(() => ({ deferFlush: false }));

vi.mock('react-dom', async (importOriginal) => {
  // Справжній модуль react-dom
  const actual = await importOriginal<typeof import('react-dom')>();
  return { ...actual, flushSync: (fn: () => void) => (dom.deferFlush ? fn() : actual.flushSync(fn)) };
});

/** Керований вручну перехід: тест сам вирішує, коли браузер викличе callback і коли перехід закінчиться. */
interface FakeTransition {
  update: () => Promise<void>;
  /** Той самий callback без `act`: React сам вирішує, коли оновити DOM. */
  rawUpdate: () => void | Promise<void>;
  finish: () => Promise<void>;
  skipTransition: ReturnType<typeof vi.fn>;
}

// Переходи, запущені застосунком, у порядку запуску
let transitions: FakeTransition[] = [];

/** Підміняє View Transitions API, якого немає в jsdom. */
function stubViewTransitions(): void {
  document.startViewTransition = vi.fn((update: () => void | Promise<void>) => {
    // Завершує проміс `finished`
    let done: () => void = () => undefined;
    // Проміс завершення переходу
    const finished = new Promise<void>((resolve) => {
      done = resolve;
    });
    // Пропуск переходу: спостерігаємо, чи його викликали
    const skipTransition = vi.fn();
    transitions.push({
      update: () => act(async () => void (await update())),
      rawUpdate: update,
      finish: () =>
        act(async () => {
          done();
          await finished;
        }),
      skipTransition,
    });
    return { finished, ready: Promise.reject(new Error('skipped')), updateCallbackDone: Promise.resolve(), skipTransition };
  }) as unknown as typeof document.startViewTransition;
}

/**
 * Заглушка `matchMedia`: миші немає, налаштування руху — за параметром.
 * @param reduced - чи увімкнено зменшення руху
 */
function stubMotion(reduced: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced && query.includes('reduce') }));
}

/** Показує адресу роутера й дає кнопку «Назад». */
function Probe() {
  // Поточна адреса
  const location = useLocation();
  // Навігація по історії
  const navigate = useNavigate();
  return (
    <button type="button" data-testid="probe-back" onClick={() => navigate(-1)}>
      {location.pathname}
    </button>
  );
}

/**
 * Рендерить застосунок на адресі.
 * @param path - початковий шлях
 */
function renderAt(path: string): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <Probe />
    </MemoryRouter>,
  );
}

/**
 * Клікає по пункту десктопного меню.
 * @param id - ідентифікатор сторінки
 */
async function go(id: string): Promise<void> {
  await userEvent.click(screen.getByTestId(`nav-link-${id}`));
}

/**
 * Значення атрибута на `<html>`.
 * @param name - назва атрибута
 * @returns значення або null
 */
function attr(name: string): string | null {
  return document.documentElement.getAttribute(name);
}

beforeEach(() => {
  transitions = [];
  stubViewTransitions();
});

afterEach(() => {
  delete (document as Partial<Document>).startViewTransition;
  dom.deferFlush = false;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useViewTransition', () => {
  /**
   * Імітує прокрутку вікна, яку jsdom сам не веде: `scrollTo` її міняє, а положення елементів залежать від неї.
   * @returns функція, що задає позицію прокрутки
   */
  function stubScroll(): (top: number) => void {
    // Поточна позиція прокрутки
    let scrollY = 0;
    vi.spyOn(window, 'scrollTo').mockImplementation(((options: ScrollToOptions) => {
      scrollY = options.top ?? 0;
    }) as typeof window.scrollTo);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => ({ top: 70 - scrollY, left: 0 }) as DOMRect);
    return (top) => {
      scrollY = top;
    };
  }

  /**
   * Текст правил, які отримають псевдоелементи переходу.
   * @returns CSS або null, якщо правил немає
   */
  const offsetsCss = () => document.head.querySelector('style[data-vt-offsets]')?.textContent ?? null;

  it('прокручена стара сторінка: зсув записаний готовими числами й прибирається після переходу', async () => {
    // Задає прокрутку
    const scrollWindow = stubScroll();
    renderAt('/');
    scrollWindow(500);
    await go('work');
    await transitions[0].update();
    expect(offsetsCss()).toContain('::view-transition-old(page) { translate: 0px -500px;');
    expect(offsetsCss()).toContain('::view-transition-old(page-title) { translate: 0px -500px; }');
    await transitions[0].finish();
    expect(offsetsCss()).toBeNull();
  });

  it('AC-17: DOM і прокрутка міняються вже після flushSync — зсув усе одно рахується за новою сторінкою', async () => {
    // Задає прокрутку
    const scrollWindow = stubScroll();
    renderAt('/');
    scrollWindow(500);
    await go('work');
    dom.deferFlush = true;
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
    await transitions[0].rawUpdate();
    expect(screen.getByTestId('page-work')).toBeInTheDocument();
    expect(offsetsCss()).toContain('::view-transition-old(page) { translate: 0px -500px;');
    expect(offsetsCss()).toContain('::view-transition-old(page-title) { translate: 0px -500px; }');
  });

  it('атрибути переходу вже зняті (reduced motion на льоту) — правила зсуву не лишаються в документі', async () => {
    renderAt('/work');
    await go('about');
    // Callback, що ще не дійшов до вимірювання нової сторінки
    const pending = transitions[0].update();
    document.documentElement.removeAttribute('data-vt');
    await pending;
    expect(offsetsCss()).toBeNull();
  });

  it('перше відкриття — без переходу й атрибутів', () => {
    renderAt('/work');
    expect(transitions).toHaveLength(0);
    expect(attr('data-transition')).toBeNull();
  });

  it('тримає стару сторінку до callback, потім показує нову з фокусом і прибирає data-vt', async () => {
    renderAt('/work');
    await go('about');
    expect(screen.getByTestId('page-work')).toBeInTheDocument();
    expect(attr('data-transition')).toBe('slide-forward');
    expect(attr('data-vt')).toBe('');
    await transitions[0].update();
    expect(screen.getByTestId('page-about')).toBeInTheDocument();
    expect(screen.getByTestId('main')).toHaveFocus();
    await transitions[0].finish();
    expect(attr('data-vt')).toBeNull();
    expect(attr('data-transition')).toBe('slide-forward');
  });

  it.each([
    ['/about', 'work', 'slide-back'],
    ['/', 'work', 'depth-in'],
    ['/contact', 'home', 'depth-out'],
  ])('%s → %s дає %s', async (from, to, kind) => {
    renderAt(from);
    await go(to);
    expect(attr('data-transition')).toBe(kind);
  });

  it('«Назад» теж іде через перехід з напрямком за парою сторінок', async () => {
    renderAt('/work');
    await go('about');
    await transitions[0].update();
    await userEvent.click(screen.getByTestId('probe-back'));
    expect(attr('data-transition')).toBe('slide-back');
    await transitions[1].update();
    expect(screen.getByTestId('page-work')).toBeInTheDocument();
  });

  it('швидкі кліки: відкрита остання вкладка, навіть коли спрацьовує callback застарілого переходу', async () => {
    renderAt('/work');
    await go('about');
    await go('contact');
    await transitions[0].update();
    expect(screen.getByTestId('page-contact')).toBeInTheDocument();
    await transitions[0].finish();
    expect(attr('data-vt')).toBe('');
    await transitions[1].update();
    await transitions[1].finish();
    expect(screen.getByTestId('page-contact')).toBeInTheDocument();
    expect(attr('data-vt')).toBeNull();
  });

  it('повернення до callback скасовує перехід і лишає поточну сторінку', async () => {
    renderAt('/work');
    await go('about');
    await go('work');
    expect(transitions).toHaveLength(1);
    expect(transitions[0].skipTransition).toHaveBeenCalled();
    await transitions[0].update();
    expect(screen.getByTestId('page-work')).toBeInTheDocument();
  });

  it('повторний клік на поточну вкладку — без переходу', async () => {
    renderAt('/work');
    await go('work');
    expect(transitions).toHaveLength(0);
  });

  it('невідома адреса перенаправляє на головну без переходу', () => {
    renderAt('/nope');
    expect(screen.getByTestId('page-home')).toBeInTheDocument();
    expect(transitions).toHaveLength(0);
  });

  it('reduced motion: сторінка міняється одразу, атрибутів немає', async () => {
    stubMotion(true);
    renderAt('/work');
    await go('about');
    expect(screen.getByTestId('page-about')).toBeInTheDocument();
    expect(transitions).toHaveLength(0);
    expect(attr('data-transition')).toBeNull();
  });

  it('без View Transitions API сторінка міняється одразу і data-transition не ставиться', async () => {
    delete (document as Partial<Document>).startViewTransition;
    renderAt('/work');
    await go('about');
    expect(screen.getByTestId('page-about')).toBeInTheDocument();
    expect(attr('data-transition')).toBeNull();
  });
});
