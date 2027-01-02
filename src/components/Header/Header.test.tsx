import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '../../store/settings';
import { markAppScroll } from '../../utils/appScroll';
import { Header } from './Header';

// Тести цього файлу перевіряють поведінку з увімкненою світлою темою
vi.mock('../../store/themeFlag', () => ({ LIGHT_THEME_ENABLED: true }));

// Шпигун console.error: компоненти не мають писати помилок під час рендеру й взаємодії
let errorSpy: ReturnType<typeof vi.spyOn>;

/**
 * Службовий компонент для тестів: показує поточний шлях роутера.
 */
function PathProbe() {
  // Поточна адреса в MemoryRouter
  const { pathname } = useLocation();
  return <output data-testid="probe-path">{pathname}</output>;
}

/**
 * Рендерить хедер на заданій адресі разом із пробою шляху.
 * @param path - початковий шлях
 * @returns результат render з Testing Library
 */
function renderHeaderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Header />
      <PathProbe />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  act(() => {
    useSettings.setState({ theme: 'dark', lang: 'en' });
  });
  errorSpy = vi.spyOn(console, 'error');
});

afterEach(() => {
  expect(errorSpy).not.toHaveBeenCalled();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  document.documentElement.removeAttribute('style');
});

describe('Header — пункт Home', () => {
  it('Home активний лише на /: на /work aria-current має Work', () => {
    renderHeaderAt('/work');
    expect(screen.getByTestId('nav-link-home')).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('nav-link-home')).not.toHaveClass('on');
    expect(screen.getByTestId('nav-link-work')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('mnav-link-home')).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('mnav-link-work')).toHaveAttribute('aria-current', 'page');
  });

  it('на / активний Home, і в десктопному меню, і в мобільному ряді', () => {
    renderHeaderAt('/');
    expect(screen.getByTestId('nav-link-home')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('mnav-link-home')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('mnav-link-home')).toHaveClass('on');
  });
});

describe('Header — ряд вкладок і кнопки хедера', () => {
  it('бургера й панелі немає', () => {
    renderHeaderAt('/');
    for (const id of ['menu-toggle', 'mobile-menu', 'menu-lang-toggle', 'menu-theme-toggle']) {
      expect(screen.queryByTestId(id)).not.toBeInTheDocument();
    }
    expect(screen.queryAllByTestId(/^mmenu-link-/)).toHaveLength(0);
  });

  it('ряд має 5 пунктів в порядку Home · Work · About · AI · Contact з правильними адресами', () => {
    renderHeaderAt('/');
    // Пункти ряду в порядку DOM
    const links = screen.getAllByTestId(/^mnav-link-/);
    expect(links.map((link) => link.getAttribute('data-testid'))).toEqual([
      'mnav-link-home',
      'mnav-link-work',
      'mnav-link-about',
      'mnav-link-ai',
      'mnav-link-contact',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/work', '/about', '/ai', '/contact']);
    expect(screen.getByTestId('nav-mobile')).toHaveAttribute('data-hidden', 'false');
  });

  it('клік на пункт ряду переходить на сторінку й переносить aria-current', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    await user.click(screen.getByTestId('mnav-link-about'));
    expect(screen.getByTestId('probe-path')).toHaveTextContent('/about');
    expect(screen.getByTestId('mnav-link-about')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('mnav-link-home')).not.toHaveAttribute('aria-current');
  });

  it('мова перекладає ряд; кнопка працює з клавіатури (Enter і пробіл)', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    screen.getByTestId('lang-toggle').focus();
    await user.keyboard('{Enter}');
    expect(useSettings.getState().lang).toBe('ua');
    expect(screen.getByTestId('mnav-link-about')).toHaveTextContent('Про мене');
    await user.keyboard(' ');
    expect(useSettings.getState().lang).toBe('en');
  });

  it('кнопка теми перемикає тему та іконку', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    expect(screen.getByTestId('theme-icon-sun')).toBeInTheDocument();
    await user.click(screen.getByTestId('theme-toggle'));
    expect(useSettings.getState().theme).toBe('light');
    expect(screen.getByTestId('theme-icon-moon')).toBeInTheDocument();
  });
});

describe('Header — ховання ряду при прокрутці', () => {
  // Штучний час: перші SETTLE_MS після переходу прокрутка не рахується
  let now = 0;

  beforeEach(() => {
    now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    // jsdom не має розкладки: висота документа 2000 px, вікна — 768 px
    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2000 });
  });

  afterEach(() => {
    Reflect.deleteProperty(document.documentElement, 'scrollHeight');
    Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: 0 });
  });

  /**
   * Ставить позицію прокрутки й надсилає подію scroll, як браузер.
   * @param y - нова позиція, px
   */
  function scrollTo(y: number) {
    Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: y });
    act(() => {
      fireEvent.scroll(window);
    });
  }

  /**
   * Перевіряє, чи схований ряд.
   * @param hidden - очікуваний стан
   */
  function expectHidden(hidden: boolean) {
    expect(screen.getByTestId('nav-mobile')).toHaveAttribute('data-hidden', String(hidden));
  }

  /** Рендерить хедер і чекає, доки мине пауза після переходу. */
  function renderSettled() {
    renderHeaderAt('/');
    now = 5000;
  }

  it('вниз ховає, вгору повертає, біля верху видимий завжди', () => {
    renderSettled();
    scrollTo(300);
    expectHidden(true);
    scrollTo(280);
    expectHidden(false);
    scrollTo(400);
    expectHidden(true);
    scrollTo(60);
    expectHidden(false);
  });

  it('рухи менші за 8 px стан не змінюють, але в один бік накопичуються', () => {
    renderSettled();
    scrollTo(300);
    scrollTo(295);
    scrollTo(300);
    scrollTo(294);
    expectHidden(true);
    scrollTo(291);
    expectHidden(false);
    scrollTo(296);
    expectHidden(false);
    scrollTo(299);
    expectHidden(true);
  });

  it('відскік за межу сторінки (iOS) не повертає ряд', () => {
    renderSettled();
    scrollTo(1232);
    scrollTo(1300);
    scrollTo(1232);
    expectHidden(true);
  });

  it('прокрутка самого застосунку після переходу не ховає ряд, а дія користувача знімає паузу', () => {
    renderHeaderAt('/');
    scrollTo(500);
    expectHidden(false);
    act(() => {
      fireEvent.wheel(window);
    });
    scrollTo(600);
    expectHidden(true);
  });

  it('вирівнювання прокрутки самим застосунком не повертає схований ряд', () => {
    renderSettled();
    scrollTo(400);
    expectHidden(true);
    markAppScroll(300);
    scrollTo(300);
    expectHidden(true);
    scrollTo(280);
    expectHidden(false);
  });

  it('після зміни маршруту ряд видимий', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderSettled();
    scrollTo(300);
    expectHidden(true);
    await user.click(screen.getByTestId('nav-link-work'));
    expectHidden(false);
    scrollTo(500);
    expectHidden(false);
  });

  it('фокус у ряду показує його, клавіатурний фокус не дає сховати', () => {
    // jsdom не відрізняє клавіатурний фокус: вважаємо будь-який фокус видимим
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
      return selector === ':focus-visible' ? this === document.activeElement : matches.call(this, selector);
    });
    renderSettled();
    scrollTo(300);
    expectHidden(true);
    act(() => screen.getByTestId('mnav-link-work').focus());
    expectHidden(false);
    scrollTo(500);
    expectHidden(false);
    act(() => screen.getByTestId('mnav-link-work').blur());
    scrollTo(600);
    expectHidden(true);
  });
});

describe('Header — горизонтальна стрічка ряду', () => {
  it('кожна пілюля скляна сама, а спільної скляної панелі навколо ряду немає', () => {
    renderHeaderAt('/');
    // Усі пілюлі мобільного ряду
    const pills = screen.getAllByTestId(/^mnav-link-/);
    expect(pills).toHaveLength(5);
    pills.forEach((pill) => expect(pill).toHaveAttribute('data-glass'));
    expect(screen.getByTestId('nav-mobile').querySelectorAll('[data-glass]')).toHaveLength(5);
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth');
  });

  it('прокручує активний пункт у центр і позначає краї із прихованими пунктами', () => {
    // Штучна розкладка: стрічка 300 px із вмістом 500 px, активний пункт — на 400–500 px
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 300 });
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get: () => 500 });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return (this.tagName === 'A' ? { left: 400, width: 100 } : { left: 0, width: 300 }) as DOMRect;
    });
    renderHeaderAt('/contact');
    // Прокручуваний блок навколо списку пунктів
    const strip = screen.getByTestId('mnav-link-contact').parentElement!.parentElement!;
    expect(strip.scrollLeft).toBe(300);
    expect(strip).toHaveAttribute('data-fade-start');
    expect(strip).not.toHaveAttribute('data-fade-end');
    strip.scrollLeft = 0;
    fireEvent.scroll(strip);
    expect(strip).not.toHaveAttribute('data-fade-start');
    expect(strip).toHaveAttribute('data-fade-end');
  });
});
