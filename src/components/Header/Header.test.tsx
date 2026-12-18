import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '../../store/settings';
import { Header } from './Header';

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
 * Рендерить хедер на заданій адресі разом із кнопкою «поза панеллю» і пробою шляху.
 * @param path - початковий шлях
 * @returns результат render з Testing Library
 */
function renderHeaderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Header />
      <button type="button" data-testid="outside">
        outside
      </button>
      <PathProbe />
    </MemoryRouter>,
  );
}

/**
 * Відкриває бургер-меню кліком і перевіряє, що панель показалась.
 * @param user - екземпляр userEvent
 */
async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByTestId('menu-toggle'));
  expect(screen.getByTestId('mobile-menu')).toBeVisible();
}

beforeEach(() => {
  act(() => {
    useSettings.setState({ theme: 'dark', lang: 'en', effects: null });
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

describe('Header — меню налаштувань', () => {
  it('відкриває панель і закриває її клавішею Escape з поверненням фокусу', async () => {
    const user = userEvent.setup(); // керування як із клавіатури
    renderHeaderAt('/');
    const button = screen.getByTestId('header-settings-toggle'); // кнопка панелі
    const panel = screen.getByTestId('header-settings-menu'); // панель перемикачів
    expect(panel).not.toBeVisible();
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(panel).toBeVisible();
    await user.keyboard('{Escape}');
    expect(panel).not.toBeVisible();
    expect(button).toHaveFocus();
  });

  it('закриває панель при натисканні поза нею', async () => {
    const user = userEvent.setup(); // імітація вказівника
    renderHeaderAt('/');
    await user.click(screen.getByTestId('header-settings-toggle'));
    await user.click(screen.getByTestId('logo-link'));
    expect(screen.getByTestId('header-settings-menu')).not.toBeVisible();
  });

  it('закриває панель, коли десктопна кнопка зникає при зміні ширини', async () => {
    let notify: ResizeObserverCallback | undefined; // подія зміни розміру кнопки
    vi.stubGlobal('ResizeObserver', class {
      /** Зберігає колбек для імітації зміни ширини. */
      constructor(callback: ResizeObserverCallback) { notify = callback; }
      /** Починає спостереження. */
      observe() {}
      /** Зупиняє спостереження. */
      disconnect() {}
    });
    const user = userEvent.setup(); // відкриття панелі користувачем
    renderHeaderAt('/');
    await user.click(screen.getByTestId('header-settings-toggle'));
    act(() => notify?.([{ contentRect: { width: 0 } } as ResizeObserverEntry], {} as ResizeObserver));
    expect(screen.getByTestId('header-settings-menu')).not.toBeVisible();
    expect(screen.getByTestId('header-settings-toggle')).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('Header — пункт Home', () => {
  it('Home активний лише на /: на /work aria-current має Work', () => {
    renderHeaderAt('/work');
    expect(screen.getByTestId('nav-link-home')).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('nav-link-home')).not.toHaveClass('on');
    expect(screen.getByTestId('nav-link-work')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('mmenu-link-home')).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('mmenu-link-work')).toHaveAttribute('aria-current', 'page');
  });

  it('на / активний Home, і в десктопному меню, і в панелі', () => {
    renderHeaderAt('/');
    expect(screen.getByTestId('nav-link-home')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('mmenu-link-home')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('mmenu-link-home')).toHaveClass('on');
  });
});

describe('Header — бургер-меню', () => {
  it('бургер — справжня кнопка з aria-expanded і aria-controls; відкриває й закриває панель', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    // Кнопка-бургер
    const toggle = screen.getByTestId('menu-toggle');
    // Панель меню
    const panel = screen.getByTestId('mobile-menu');
    expect(toggle.tagName).toBe('BUTTON');
    expect(toggle).toHaveAttribute('type', 'button');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', panel.id);
    expect(toggle).toHaveAttribute('aria-label', 'Open menu');
    expect(screen.getByTestId('menu-icon-open')).toBeInTheDocument();
    expect(panel).not.toBeVisible();

    await openMenu(user);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-label', 'Close menu');
    expect(screen.getByTestId('menu-icon-close')).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByTestId('mmenu-link-home'));

    await user.click(toggle);
    expect(panel).not.toBeVisible();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(toggle);
  });

  it('aria-label бургера перекладається українською', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    act(() => {
      useSettings.setState({ lang: 'ua' });
    });
    renderHeaderAt('/');
    expect(screen.getByTestId('menu-toggle')).toHaveAttribute('aria-label', 'Відкрити меню');
    await openMenu(user);
    expect(screen.getByTestId('menu-toggle')).toHaveAttribute('aria-label', 'Закрити меню');
    expect(screen.getByTestId('mmenu-link-home')).toHaveTextContent('Головна');
  });

  it('панель має 5 пунктів в порядку Home · Work · About · Courses · Contact з правильними адресами', () => {
    renderHeaderAt('/');
    // Пункти панелі в порядку DOM
    const links = screen.getAllByTestId(/^mmenu-link-/);
    expect(links.map((link) => link.getAttribute('data-testid'))).toEqual([
      'mmenu-link-home',
      'mmenu-link-work',
      'mmenu-link-about',
      'mmenu-link-courses',
      'mmenu-link-contact',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/work', '/about', '/courses', '/contact']);
  });

  it('Esc закриває панель і повертає фокус на бургер', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    await openMenu(user);
    await user.keyboard('{Escape}');
    expect(screen.getByTestId('mobile-menu')).not.toBeVisible();
    expect(document.activeElement).toBe(screen.getByTestId('menu-toggle'));
  });

  it('клік поза панеллю закриває її, клік усередині — ні', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    await openMenu(user);
    fireEvent.pointerDown(screen.getByTestId('mobile-menu'));
    expect(screen.getByTestId('mobile-menu')).toBeVisible();
    await user.click(screen.getByTestId('outside'));
    expect(screen.getByTestId('mobile-menu')).not.toBeVisible();
    expect(screen.getByTestId('menu-toggle')).toHaveAttribute('aria-expanded', 'false');
  });

  it('клік на пункт іншої сторінки переходить на неї і закриває панель', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    await openMenu(user);
    await user.click(screen.getByTestId('mmenu-link-about'));
    expect(screen.getByTestId('probe-path')).toHaveTextContent('/about');
    expect(screen.getByTestId('mobile-menu')).not.toBeVisible();
    expect(screen.getByTestId('mmenu-link-about')).toHaveAttribute('aria-current', 'page');
  });

  it('клік на пункт поточної сторінки закриває панель і повертає фокус на бургер', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/work');
    await openMenu(user);
    await user.click(screen.getByTestId('mmenu-link-work'));
    expect(screen.getByTestId('probe-path')).toHaveTextContent('/work');
    expect(screen.getByTestId('mobile-menu')).not.toBeVisible();
    expect(document.activeElement).toBe(screen.getByTestId('menu-toggle'));
  });

  it('клік із Ctrl/Cmd (нова вкладка) лишає панель відкритою', async () => {
    /**
     * Скасовує нативний перехід jsdom (він не вміє відкривати вкладки й пише про це в консоль).
     * @param event - клік по посиланню
     */
    const blockNativeNavigation = (event: MouseEvent) => event.preventDefault();
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    await openMenu(user);
    document.addEventListener('click', blockNativeNavigation);
    fireEvent.click(screen.getByTestId('mmenu-link-about'), { ctrlKey: true });
    document.removeEventListener('click', blockNativeNavigation);
    expect(screen.getByTestId('probe-path')).toHaveTextContent(/^\/$/);
    expect(screen.getByTestId('mobile-menu')).toBeVisible();
  });

  it('мова в панелі перекладає сайт і не закриває панель', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    await openMenu(user);
    expect(screen.getByTestId('menu-lang-en')).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByTestId('menu-lang-ua'));
    expect(useSettings.getState().lang).toBe('ua');
    expect(screen.getByTestId('menu-lang-ua')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('menu-lang-en')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('lang-ua')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('mmenu-link-about')).toHaveTextContent('Про мене');
    expect(screen.getByTestId('mobile-menu')).toBeVisible();
  });

  it('тема в панелі перемикає тему і не закриває панель', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    await openMenu(user);
    expect(screen.getByTestId('menu-theme-icon-sun')).toBeInTheDocument();
    await user.click(screen.getByTestId('menu-theme-toggle'));
    expect(useSettings.getState().theme).toBe('light');
    expect(screen.getByTestId('menu-theme-icon-moon')).toBeInTheDocument();
    expect(screen.getByTestId('menu-theme-toggle')).toHaveAttribute('aria-label', 'Toggle color theme');
    expect(screen.getByTestId('mobile-menu')).toBeVisible();
  });

  it('Tab ходить по колу «бургер → пункти й налаштування панелі → бургер»', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    await openMenu(user);
    // Бургер
    const toggle = screen.getByTestId('menu-toggle');
    screen.getByTestId('menu-effects-toggle').focus();
    await user.tab();
    expect(document.activeElement).toBe(toggle);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByTestId('menu-effects-toggle'));
    toggle.focus();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByTestId('mmenu-link-home'));
  });

  it('на сенсорному пристрої кнопок ефектів немає, а коло Tab замикається на темі', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('pointer: coarse') }));
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    await openMenu(user);
    expect(screen.queryByTestId('effects-toggle')).toBeNull();
    expect(screen.queryByTestId('menu-effects-toggle')).toBeNull();
    // Бургер
    const toggle = screen.getByTestId('menu-toggle');
    screen.getByTestId('menu-theme-toggle').focus();
    await user.tab();
    expect(document.activeElement).toBe(toggle);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByTestId('menu-theme-toggle'));
  });

  it('поки панель відкрита, сторінка не прокручується; після закриття стилі повертаються', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    await openMenu(user);
    expect(document.documentElement.style.overflow).toBe('hidden');
    await user.keyboard('{Escape}');
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('коли ширина стає > 900 px і бургер ховається (0×0), панель закривається', async () => {
    // Колбек останнього створеного спостерігача; тест викликає його вручну, як браузер при зміні розміру
    let notify: ResizeObserverCallback | undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        /**
         * Запамʼятовує колбек спостерігача.
         * @param callback - обробник змін розміру
         */
        constructor(callback: ResizeObserverCallback) {
          notify = callback;
        }
        /** Початок спостереження: у тесті нічого не робить. */
        observe() {}
        /** Кінець спостереження: у тесті нічого не робить. */
        disconnect() {}
      },
    );
    // Імітація користувача
    const user = userEvent.setup();
    renderHeaderAt('/');
    await openMenu(user);
    act(() => {
      notify?.([{ contentRect: { width: 44 } } as ResizeObserverEntry], {} as ResizeObserver);
    });
    expect(screen.getByTestId('mobile-menu')).toBeVisible();
    act(() => {
      notify?.([{ contentRect: { width: 0 } } as ResizeObserverEntry], {} as ResizeObserver);
    });
    expect(screen.getByTestId('mobile-menu')).not.toBeVisible();
    expect(document.documentElement.style.overflow).toBe('');
  });
});

describe('Header — панель налаштувань (вау-режим)', () => {
  it('має обгортку header-settings-panel навколо header-settings-menu; обидві закриті за замовчуванням', async () => {
    const user = userEvent.setup(); // керування користувачем
    renderHeaderAt('/');
    // Обгортка, що розкривається clip-path, і рядок перемикачів усередині неї
    const panel = screen.getByTestId('header-settings-panel');
    expect(panel).toContainElement(screen.getByTestId('header-settings-menu'));
    expect(panel).not.toBeVisible();
    await user.click(screen.getByTestId('header-settings-toggle'));
    expect(panel).toBeVisible();
    expect(screen.getByTestId('header-settings-toggle')).toHaveAttribute('aria-controls', panel.id);
  });

  it('зберігає всі функції: мова, тема й ефекти працюють з панелі', async () => {
    const user = userEvent.setup(); // керування користувачем
    renderHeaderAt('/');
    await user.click(screen.getByTestId('header-settings-toggle'));
    await user.click(screen.getByTestId('lang-ua'));
    expect(useSettings.getState().lang).toBe('ua');
    expect(screen.getByTestId('lang-ua')).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByTestId('theme-toggle'));
    expect(useSettings.getState().theme).toBe('light');
    await user.click(screen.getByTestId('effects-toggle'));
    expect(useSettings.getState().effects).toBe(false);
  });

  it('скляний індикатор мови стоїть під активною кнопкою (змінні --seg-x і --seg-w)', async () => {
    // Розмір і позиція кнопок, яких jsdom не рахує
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(48);
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockReturnValue(52);
    renderHeaderAt('/');
    // Перемикач мови в панелі
    const group = screen.getAllByRole('group', { name: 'Language', hidden: true })[0];
    expect(group.style.getPropertyValue('--seg-x')).toBe('52px');
    expect(group.style.getPropertyValue('--seg-w')).toBe('48px');
  });
});

describe('Header — логотип, скло навігації, CV', () => {
  it('логотип має крапку з шлейфом і запускає орбіту при наведенні (Web Animations)', () => {
    // Підроблений animate: повертає анімацію, що завершується вручну
    const animate = vi.fn(() => ({ onfinish: null, oncancel: null }));
    Object.defineProperty(HTMLElement.prototype, 'animate', { value: animate, configurable: true, writable: true });
    renderHeaderAt('/');
    // Логотип і його крапка
    const logo = screen.getByTestId('logo-link');
    expect(logo).toHaveTextContent('BH');
    expect(logo.querySelectorAll('[data-orbit="tr"]')).toHaveLength(3);
    expect(logo.querySelector('[data-orbit="d"]')).not.toBeNull();
    fireEvent.pointerEnter(logo);
    // Голова крапки + три частинки шлейфу
    expect(animate).toHaveBeenCalledTimes(4);
    // Повторне наведення в польоті не запускає другий оберт
    fireEvent.pointerEnter(logo);
    expect(animate).toHaveBeenCalledTimes(4);
    delete (HTMLElement.prototype as { animate?: unknown }).animate;
  });

  it('без ефектів орбіта не запускається', () => {
    // Підроблений animate, який повертає анімацію без завершення
    const animate = vi.fn(() => ({ onfinish: null, oncancel: null }));
    Object.defineProperty(HTMLElement.prototype, 'animate', { value: animate, configurable: true, writable: true });
    useSettings.setState({ effects: false });
    renderHeaderAt('/');
    fireEvent.pointerEnter(screen.getByTestId('logo-link'));
    expect(animate).not.toHaveBeenCalled();
    delete (HTMLElement.prototype as { animate?: unknown }).animate;
  });

  it('скляна таблетка стає під активний пункт навігації', async () => {
    // Розміри пунктів, яких jsdom не рахує
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(90);
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockReturnValue(120);
    renderHeaderAt('/work');
    // Скляна таблетка всередині навігації
    const glass = screen.getByTestId('nav-desktop').querySelector<HTMLElement>('span[aria-hidden="true"]')!;
    await waitFor(() => expect(glass.style.opacity).toBe('1'));
    expect(glass.style.width).toBe('90px');
    expect(glass.style.transform).toContain('translateX(120px)');
  });

  it('CV: після кліку показує «Готово» з галочкою і лишається посиланням на файл', () => {
    vi.useFakeTimers();
    renderHeaderAt('/');
    // Кнопка CV
    const cv = screen.getByTestId('cv-header');
    expect(cv).toHaveAttribute('href', '/cv.pdf');
    expect(cv).toHaveAttribute('download');
    expect(cv).not.toHaveAttribute('data-done');
    fireEvent.click(cv);
    expect(cv).toHaveAttribute('data-done');
    expect(cv).toHaveTextContent('✓ Saved');
    act(() => {
      vi.advanceTimersByTime(1800);
    });
    expect(cv).not.toHaveAttribute('data-done');
    expect(cv).not.toHaveTextContent('✓');
    vi.useRealTimers();
  });
});

describe('Header — бургер і меню колом', () => {
  it('центр кола розкриття — точка дотику відносно панелі', async () => {
    renderHeaderAt('/');
    // Бургер і панель меню
    fireEvent.click(screen.getByTestId('menu-toggle'), { clientX: 300, clientY: 40, detail: 1 });
    // Панель меню отримала координати центра кола
    const panel = screen.getByTestId('mobile-menu');
    expect(panel.style.getPropertyValue('--ox')).toBe('300px');
    expect(panel.style.getPropertyValue('--oy')).toBe('32px');
    expect(panel).toBeVisible();
  });

  it('бургер змінюється на «X» і назад', async () => {
    const user = userEvent.setup(); // керування користувачем
    renderHeaderAt('/');
    expect(screen.getByTestId('menu-icon-open')).toBeInTheDocument();
    await user.click(screen.getByTestId('menu-toggle'));
    expect(screen.getByTestId('menu-icon-close')).toBeInTheDocument();
    expect(screen.queryByTestId('menu-icon-open')).toBeNull();
  });
});

describe('Header — зміна теми хвилею', () => {
  it('з ефектами малює хвилю theme-wave і міняє тему до її кінця', () => {
    vi.useFakeTimers();
    // Підроблений animate: завершення не настає, тож тему міняє таймер фолбека
    const finished = new Promise<void>(() => {});
    Object.defineProperty(Element.prototype, 'animate', { value: vi.fn(() => ({ finished })), configurable: true, writable: true });
    renderHeaderAt('/');
    fireEvent.click(screen.getByTestId('theme-toggle'));
    expect(document.querySelector('[data-testid="theme-wave"]')).not.toBeNull();
    expect(useSettings.getState().theme).toBe('dark');
    act(() => {
      vi.advanceTimersByTime(720);
    });
    expect(useSettings.getState().theme).toBe('light');
    delete (Element.prototype as { animate?: unknown }).animate;
    document.querySelectorAll('[data-testid^="theme-wave"]').forEach((n) => n.remove());
    vi.useRealTimers();
  });

  it('без ефектів тема міняється одразу, без хвилі', () => {
    useSettings.setState({ effects: false });
    renderHeaderAt('/');
    fireEvent.click(screen.getByTestId('theme-toggle'));
    expect(useSettings.getState().theme).toBe('light');
    expect(document.querySelector('[data-testid="theme-wave"]')).toBeNull();
  });
});
