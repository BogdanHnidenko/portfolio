import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ASSEMBLY_BOOT_ATTR, ASSEMBLY_SEEN_KEY } from '../../fx/assemblySession';
import { useSettings } from '../../store/settings';
import { AssemblyHome } from './AssemblyHome';

// Шпигуни консолі: жодних помилок і попереджень
let errorSpy: ReturnType<typeof vi.spyOn>;
// Шпигун попереджень
let warnSpy: ReturnType<typeof vi.spyOn>;

/** Усі testid шару збірки, що мають зникнути після пропуску (кнопка «Повторити» у футері лишається). */
const LAYER_IDS = ['assembly-veil', 'assembly-root', 'assembly-bar', 'assembly-grid', 'assembly-skip', 'assembly-pause', 'assembly-clock', 'assembly-progress', 'assembly-legend'];

/**
 * Рендерить головну в роутері.
 * @param strict - чи обгорнути в StrictMode
 * @returns результат render
 */
function renderHome(strict = false) {
  // Саме дерево головної
  const tree = (
    <MemoryRouter>
      <AssemblyHome />
    </MemoryRouter>
  );
  return render(strict ? <StrictMode>{tree}</StrictMode> : tree);
}

/**
 * Прокручує фейковий час разом із промісами й кадрами анімації.
 * @param ms - мілісекунди
 */
async function advance(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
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
 * Перевіряє, що в документі немає жодного елемента шару збірки.
 */
function expectLayerGone(): void {
  for (const id of LAYER_IDS) expect(screen.queryByTestId(id)).toBeNull();
  for (const n of [1, 2, 3, 4, 5]) expect(screen.queryByTestId(`assembly-frame-${n}`)).toBeNull();
  expect(document.documentElement).not.toHaveAttribute('data-assembly');
}

beforeEach(() => {
  vi.useFakeTimers();
  window.sessionStorage.clear();
  useSettings.setState({ theme: 'dark', lang: 'en', effects: null });
  vi.stubGlobal('innerWidth', 1440);
  vi.stubGlobal('innerHeight', 900);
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

describe('збірка: старт', () => {
  it('на першому візиті показує шар: панель, креслення, п’ять рамок і п’ять агентів з іменами лише в aria-label', async () => {
    renderHome();
    expect(document.documentElement).toHaveAttribute('data-assembly', 'wait');
    await advance(100);
    expect(document.documentElement).toHaveAttribute('data-assembly', 'run');
    for (const id of LAYER_IDS) expect(screen.getByTestId(id)).toBeInTheDocument();
    for (const n of [1, 2, 3, 4, 5]) expect(screen.getByTestId(`assembly-frame-${n}`)).toBeInTheDocument();
    for (const agent of ['shape', 'text', 'photo', 'projects', 'contacts']) {
      expect(screen.getByTestId(`assembly-agent-${agent}`)).toBeInTheDocument();
      expect(screen.getByTestId(`assembly-spark-${agent}`)).toBeInTheDocument();
    }
    expect(screen.getByTestId('assembly-agent-shape')).toHaveAttribute('aria-label', 'Shape');
    expect(screen.getByTestId('assembly-agent-contacts')).toHaveAttribute('aria-label', 'Contacts');
    expect(screen.getByTestId('assembly-root')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('assembly-grid')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('assembly-bar')).toHaveAttribute('role', 'region');
    expect(screen.getByTestId('assembly-bar')).toHaveAttribute('aria-label', 'Page assembly');
    expect(window.sessionStorage.getItem(ASSEMBLY_SEEN_KEY)).toBe('1');
  });

  it('агенти без видимого підпису: плашки порожні, легенда без тексту й підказок title, імена лише в aria-label', async () => {
    renderHome();
    await advance(100);
    // Імена агентів англійською за порядком
    const names = ['Shape', 'Text', 'Photo', 'Projects', 'Contacts'];
    ['shape', 'text', 'photo', 'projects', 'contacts'].forEach((agent, i) => {
      expect(screen.getByTestId(`assembly-agent-${agent}`).textContent).toBe('');
      expect(screen.getByTestId(`assembly-agent-${agent}`)).toHaveAttribute('aria-label', names[i]);
    });
    // Кружки легенди
    const circles = screen.getByTestId('assembly-legend').querySelectorAll('[data-agent]');
    expect(circles).toHaveLength(5);
    circles.forEach((el, i) => {
      expect(el.textContent).toBe('');
      expect(el).not.toHaveAttribute('title');
      expect(el).toHaveAttribute('role', 'img');
      expect(el).toHaveAttribute('aria-label', names[i]);
    });
    for (const name of names) expect(screen.getByTestId('assembly-root')).not.toHaveTextContent(name);
  });

  it('перший кадр: темрява 1 с без спалахів, потім спалахи агентів, панель недоступна до 2 с', async () => {
    renderHome();
    await advance(100);
    expect(screen.getByTestId('assembly-veil').style.opacity).toBe('1');
    expect(screen.getByTestId('assembly-bar')).toHaveAttribute('inert');
    expect(screen.getByTestId('assembly-bar').style.opacity).toBe('0');
    expect(screen.getByTestId('assembly-spark-shape').style.visibility).toBe('hidden');
    expect(screen.getByTestId('assembly-agent-shape').style.visibility).toBe('hidden');
    await advance(1000);
    expect(screen.getByTestId('assembly-spark-shape').style.visibility).toBe('visible');
    expect(screen.getByTestId('assembly-agent-shape').style.visibility).toBe('visible');
    await advance(1100);
    expect(screen.getByTestId('assembly-bar')).not.toHaveAttribute('inert');
    expect(screen.getByTestId('assembly-veil').style.opacity).not.toBe('1');
  });

  it('стартовий чорний екран з index.html знімається, коли збірка бере екран на себе', async () => {
    document.documentElement.setAttribute(ASSEMBLY_BOOT_ATTR, '');
    renderHome();
    expect(document.documentElement).not.toHaveAttribute(ASSEMBLY_BOOT_ATTR);
    expect(document.documentElement).toHaveAttribute('data-assembly', 'wait');
  });

  it('блоки, що ще не з’явились, невидимі, але лишаються в розмітці; годинник іде від 0:22', async () => {
    renderHome();
    await advance(100);
    expect(screen.getByTestId('home-intro').style.opacity).toBe('0');
    expect(screen.getByTestId('home-intro')).toBeInTheDocument();
    expect(screen.getByTestId('assembly-clock')).toHaveTextContent('0:22');
    await advance(5000);
    expect(screen.getByTestId('assembly-clock')).toHaveTextContent('0:17');
    // Ключові елементи сторінки лишаються в DOM у фінальному порядку (скринрідер читає сторінку повністю)
    expect(screen.getByTestId('hero-name')).toHaveAttribute('aria-label', 'Bohdan Hnidenko');
  });

  it('у StrictMode шар один', async () => {
    renderHome(true);
    await advance(100);
    expect(screen.getAllByTestId('assembly-root')).toHaveLength(1);
    expect(screen.getAllByTestId('assembly-bar')).toHaveLength(1);
  });

  it('шар лежить у <body> першим, щоб панель була першою в порядку Tab', async () => {
    renderHome();
    await advance(100);
    expect(document.body.firstElementChild).toContainElement(screen.getByTestId('assembly-bar'));
  });
});

describe('збірка: завершення', () => {
  it('усі прокрутки камери й старту миттєві (behavior: instant), без scroll-behavior: smooth', async () => {
    renderHome();
    await advance(3000);
    // Усі виклики scrollTo від старту до кадру 3 с
    const calls = vi.mocked(window.scrollTo).mock.calls;
    expect(calls.length).toBeGreaterThan(1);
    calls.forEach(([options]) => expect(options).toMatchObject({ left: 0, behavior: 'instant' }));
  });

  it('після 22 с шар зникає, стилі блоків скинуті, таймерів не лишається', async () => {
    renderHome();
    await advance(100);
    await advance(22_000);
    expectLayerGone();
    expect(screen.getByTestId('home-intro').style.opacity).toBe('');
    expect(vi.getTimerCount()).toBe(0);
    expect(screen.getByTestId('assembly-replay')).toBeInTheDocument();
  });

  it.each([
    ['Esc', () => fireEvent.keyDown(window, { key: 'Escape' })],
    ['клавішею прокрутки', () => fireEvent.keyDown(window, { key: 'PageDown' })],
    ['кліком поза панеллю', () => fireEvent.pointerDown(document.body)],
    ['колесом', () => fireEvent.wheel(window)],
    ['дотиком', () => fireEvent.touchMove(window)],
    ['кнопкою пропуску', () => fireEvent.click(screen.getByTestId('assembly-skip'))],
  ])('пропускається %s: за 250 мс усе зникає, блоки в кінцевому стані, прокрутка не чіпається', async (_name, skip) => {
    renderHome();
    await advance(3000);
    // Скільки разів камера вже прокручувала вікно
    const scrolls = vi.mocked(window.scrollTo).mock.calls.length;
    act(() => {
      skip();
    });
    expect(screen.getByTestId('home-intro').style.opacity).toBe('');
    await advance(250);
    expectLayerGone();
    expect(vi.mocked(window.scrollTo).mock.calls.length).toBe(scrolls);
    expect(vi.getTimerCount()).toBe(0);
    await advance(2000);
    expect(vi.mocked(window.scrollTo).mock.calls.length).toBe(scrolls);
  });

  it('клік по панелі не пропускає, а Пробіл на кнопці панелі не пропускає, Esc на паузі пропускає', async () => {
    renderHome();
    await advance(500);
    fireEvent.pointerDown(screen.getByTestId('assembly-pause'));
    fireEvent.keyDown(screen.getByTestId('assembly-pause'), { key: ' ' });
    await advance(300);
    expect(screen.getByTestId('assembly-root')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('assembly-pause'));
    fireEvent.keyDown(screen.getByTestId('assembly-pause'), { key: 'Escape' });
    await advance(250);
    expectLayerGone();
  });

  it('звичайна клавіша не пропускає', async () => {
    renderHome();
    await advance(500);
    fireEvent.keyDown(window, { key: 'a' });
    await advance(300);
    expect(screen.getByTestId('assembly-root')).toBeInTheDocument();
  });

  it('розмонтування посеред збірки зупиняє цикл і чистить атрибут і стилі', async () => {
    const view = renderHome(); // результат рендеру для розмонтування
    await advance(2000);
    view.unmount();
    expect(document.documentElement).not.toHaveAttribute('data-assembly');
    expect(document.querySelector('[data-testid="assembly-root"]')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('збірка: пауза', () => {
  it('на паузі годинник стоїть, підпис кнопки змінюється, знову натиснули — іде далі', async () => {
    renderHome();
    await advance(3100);
    expect(screen.getByTestId('assembly-clock')).toHaveTextContent('0:19');
    expect(screen.getByTestId('assembly-pause')).toHaveAttribute('aria-label', 'Pause');
    fireEvent.click(screen.getByTestId('assembly-pause'));
    expect(screen.getByTestId('assembly-pause')).toHaveAttribute('aria-label', 'Resume');
    expect(screen.getByTestId('assembly-bar')).toHaveAttribute('data-paused', 'true');
    await advance(4000);
    expect(screen.getByTestId('assembly-clock')).toHaveTextContent('0:19');
    fireEvent.click(screen.getByTestId('assembly-pause'));
    expect(screen.getByTestId('assembly-pause')).toHaveAttribute('aria-label', 'Pause');
    await advance(2100);
    expect(screen.getByTestId('assembly-clock')).toHaveTextContent('0:17');
  });

  it('на панелі в кінці з’являється «Page assembled»', async () => {
    renderHome();
    await advance(21_500);
    expect(screen.getByTestId('assembly-bar')).toHaveAttribute('data-finished', 'true');
    expect(screen.getByTestId('assembly-bar')).toHaveTextContent('Page assembled');
  });
});

describe('збірка: коли її немає', () => {
  it('повторний візит у сесії', async () => {
    window.sessionStorage.setItem(ASSEMBLY_SEEN_KEY, '1');
    document.documentElement.setAttribute(ASSEMBLY_BOOT_ATTR, '');
    renderHome();
    expect(document.documentElement).not.toHaveAttribute(ASSEMBLY_BOOT_ATTR);
    await advance(100);
    expectLayerGone();
    expect(screen.getByTestId('home-intro').style.opacity).toBe('');
  });

  it('prefers-reduced-motion', async () => {
    stubMedia('prefers-reduced-motion');
    renderHome();
    await advance(100);
    expectLayerGone();
    expect(window.sessionStorage.getItem(ASSEMBLY_SEEN_KEY)).toBeNull();
  });

  it('вікно вужче за 560 px', async () => {
    vi.stubGlobal('innerWidth', 520);
    renderHome();
    await advance(100);
    expectLayerGone();
  });

  it('sessionStorage недоступний', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    renderHome();
    await advance(100);
    expectLayerGone();
  });
});

describe('повторити збірку', () => {
  it('запускає збірку знову, навіть коли ключ сесії вже стоїть, і прокручує нагору', async () => {
    window.sessionStorage.setItem(ASSEMBLY_SEEN_KEY, '1');
    renderHome();
    await advance(100);
    expectLayerGone();
    fireEvent.click(screen.getByTestId('assembly-replay'));
    await advance(100);
    expect(screen.getByTestId('assembly-root')).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
    expect(screen.getByTestId('assembly-clock')).toHaveTextContent('0:22');
    await advance(3000);
    fireEvent.click(screen.getByTestId('assembly-replay'));
    await advance(100);
    expect(screen.getAllByTestId('assembly-root')).toHaveLength(1);
    expect(screen.getByTestId('assembly-clock')).toHaveTextContent('0:22');
  });
});

describe('готова сторінка', () => {
  it('має всі testid героя, показників і фіналу; ключове слово й кнопки резюме на місці', async () => {
    window.sessionStorage.setItem(ASSEMBLY_SEEN_KEY, '1');
    renderHome();
    for (const id of ['page-home', 'hero-status', 'hero-name', 'hero-headline', 'home-intro', 'hero-keyword', 'cv-hero', 'view-work', 'home-photo', 'photo-img', 'photo-badge', 'cv-close', 'home-email', 'home-link-contacts', 'wow-work-row-agents']) {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    }
    expect(screen.getAllByTestId('home-stat')).toHaveLength(3);
    expect(screen.getByTestId('hero-keyword')).toHaveTextContent('end to end');
    expect(screen.getByTestId('cv-hero')).toHaveAttribute('href', '/cv.pdf');
    expect(screen.getByTestId('cv-hero')).toHaveAttribute('download');
    expect(screen.getByTestId('home-email').getAttribute('href')).toMatch(/^mailto:/);
    expect(screen.getByTestId('home-link-github')).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('українська мова змінює тексти й імена агентів в aria-label', async () => {
    useSettings.setState({ lang: 'ua' });
    renderHome();
    await advance(100);
    expect(screen.getByTestId('hero-name')).toHaveAttribute('aria-label', 'Богдан Гніденко');
    expect(screen.getByTestId('assembly-agent-photo')).toHaveAttribute('aria-label', 'Фото');
    expect(screen.getByTestId('assembly-agent-photo').textContent).toBe('');
    expect(screen.getByTestId('assembly-bar')).toHaveAttribute('aria-label', 'Збірка сторінки');
  });
});

describe('вибрані роботи', () => {
  it('POS — суто текстова картка: три рядки, метрика й жодного зображення чи canvas', () => {
    window.sessionStorage.setItem(ASSEMBLY_SEEN_KEY, '1');
    renderHome();
    // Посилання картки POS
    const pos = screen.getByTestId('wow-work-row-pos');
    expect(pos).toHaveAttribute('href', '/work#work-sky');
    expect(pos.querySelector('img, canvas, picture')).toBeNull();
    expect(pos.querySelectorAll('li')).toHaveLength(3);
    expect(pos).toHaveTextContent('10–20');
    expect(pos).toHaveTextContent('<1');
  });

  it('FieldQuote показує статичний фолбек зі скриншотом і підписом; без WebGL canvas немає', () => {
    window.sessionStorage.setItem(ASSEMBLY_SEEN_KEY, '1');
    renderHome();
    expect(screen.getByTestId('wow-work-row-fieldquote')).toHaveAttribute('href', '/work#work-apps');
    expect(screen.getByTestId('works-phone-3d')).toHaveAttribute('aria-label', 'FieldQuote — home screen');
    // Фолбек із центральним скриншотом
    const fallback = screen.getByTestId('works-phone-3d-fallback');
    expect(fallback.querySelector('img')).toHaveAttribute('src', '/app/screen-center.webp');
    expect(screen.queryByTestId('works-phone-3d-canvas')).toBeNull();
  });

  it('скриншот, що не завантажився, замінюється розмитою заглушкою', () => {
    window.sessionStorage.setItem(ASSEMBLY_SEEN_KEY, '1');
    renderHome();
    fireEvent.error(screen.getByTestId('works-phone-3d-fallback').querySelector('img')!);
    expect(screen.getByTestId('works-phone-3d-screen-fallback')).toBeInTheDocument();
    expect(screen.getByTestId('works-phone-3d-fallback').querySelector('img')).toBeNull();
  });
});
