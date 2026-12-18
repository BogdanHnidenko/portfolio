import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '../../store/settings';
import { introClock, resetIntroClock } from '../../fx/introClock';
import { WowScenes } from './WowScenes';

/** Кадри rAF, які тест запускає вручну. */
let frames: FrameRequestCallback[] = [];

/**
 * Підроблений 2D-контекст: усі методи — шпигуни, градієнти вміють `addColorStop`.
 * @returns контекст
 */
function fakeContext(): CanvasRenderingContext2D {
  // Властивості, які присвоює код
  const props: Record<string, unknown> = {};
  // Кеш шпигунів
  const spies: Record<string, unknown> = {};
  return new Proxy(props, {
    /** Повертає збережену властивість або шпигуна-метод. */
    get(target, key: string) {
      if (key in target) return target[key];
      spies[key] ??= vi.fn(() => (key.startsWith('create') ? { addColorStop: vi.fn() } : undefined));
      return spies[key];
    },
    /** Зберігає присвоєну властивість. */
    set(target, key: string, value) {
      target[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

/**
 * Ставить прокрутку й запускає один кадр рушія.
 * @param y - scrollY, px
 * @param now - час кадру, мс
 */
function runFrame(y: number, now: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  const cb = frames.shift(); // наступний запланований кадр
  act(() => cb?.(now));
}

beforeEach(() => {
  frames = [];
  useSettings.setState({ theme: 'dark', lang: 'en', effects: null });
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal('innerWidth', 1440);
  vi.stubGlobal('innerHeight', 900);
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('hover: hover'), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => fakeContext()) as never);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(420);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(120);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * Рендерить вау-головну в заданому режимі.
 * @param mode - режим рушія
 * @returns результат render
 */
function setup(mode: 'wow' | 'classic' = 'wow') {
  return render(
    <MemoryRouter>
      <WowScenes mode={mode} />
    </MemoryRouter>,
  );
}

describe('WowScenes', () => {
  it('показує шість сцен, шкалу й лише одну панель на старті', () => {
    setup();
    for (const n of [1, 2, 3, 4, 5, 6]) expect(screen.getByTestId(`wow-scene-${n}`)).toBeInTheDocument();
    expect(screen.getByTestId('wow-rail')).toHaveTextContent('01 / 06');
    runFrame(0, 16);
    // Панелі сцен
    const pins = document.querySelectorAll('[data-wow-pin]');
    expect([...pins].map((p) => p.hasAttribute('data-on'))).toEqual([true, false, false, false, false, false]);
  });

  it('скрол веде сцени: активна панель, шкала, слова, телефони й мітки стеку', () => {
    setup();
    // Точки спокою сцен у висотах вікна
    runFrame(0, 16);
    for (let i = 1; i <= 80; i++) runFrame(2.98 * 900, 16 + i * 16);
    expect(screen.getByTestId('wow-rail')).toHaveTextContent('02 / 06');
    expect(document.querySelector('[data-wow-pin="1"]')).toHaveAttribute('data-on');
    expect(document.querySelectorAll('[data-wow-word]')[0]).toHaveStyle({ '--lt': '1.000' });
    for (let i = 1; i <= 120; i++) runFrame(8.25 * 900, 2000 + i * 16);
    expect(screen.getByTestId('wow-rail')).toHaveTextContent('04 / 06');
    expect(document.querySelector('[data-wow="phones"]')).toHaveAttribute('data-on');
    for (let i = 1; i <= 120; i++) runFrame(10.15 * 900, 5000 + i * 16);
    expect(screen.getByTestId('wow-rail')).toHaveTextContent('05 / 06');
    expect(screen.getByTestId('wow-sphere')).toHaveAttribute('data-on');
    for (let i = 1; i <= 120; i++) runFrame(11.7 * 900, 8000 + i * 16);
    expect(screen.getByTestId('wow-rail')).toHaveTextContent('06 / 06');
    expect(screen.getByTestId('wow-final-email')).toBeVisible();
  });

  it('скрол назад повертає стан (сцени оборотні)', () => {
    setup();
    for (let i = 1; i <= 120; i++) runFrame(8.25 * 900, i * 16);
    for (let i = 1; i <= 200; i++) runFrame(0, 3000 + i * 16);
    expect(screen.getByTestId('wow-rail')).toHaveTextContent('01 / 06');
    expect(document.querySelector('[data-wow="phones"]')).not.toHaveAttribute('data-on');
    expect(document.querySelector('[data-wow-pin="3"]')).not.toHaveAttribute('data-on');
  });

  it('наведення на рядок робіт підсвічує його й приглушує інші', () => {
    setup();
    for (let i = 1; i <= 120; i++) runFrame(4.5 * 900, i * 16);
    // Другий рядок галереї
    const row = screen.getByTestId('wow-work-row-fieldquote');
    fireEvent.pointerEnter(row, { clientX: 300, clientY: 300, pointerType: 'mouse' });
    expect(row).toHaveAttribute('data-hot');
    expect(document.querySelector('[data-wow="rows"]')).toHaveAttribute('data-has-hot');
    fireEvent.pointerLeave(document.querySelector('[data-wow="rows"]')!);
    expect(row).not.toHaveAttribute('data-hot');
  });

  it('кнопка «Гортайте далі» прокручує до сцени 02', () => {
    setup();
    fireEvent.click(document.querySelector('[data-wow="hero-foot"] button')!);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 2.98 * 900 + 0.5, behavior: 'smooth' });
  });

  it('прибирає слухачі й зупиняє цикл при демонтажі', () => {
    // Знімок кількості підписок на window
    const remove = vi.spyOn(window, 'removeEventListener');
    // Змонтована головна
    const { unmount } = setup();
    unmount();
    expect(remove).toHaveBeenCalledWith('pointermove', expect.any(Function), expect.anything());
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it('статичний режим: без полотна, шкали й циклу кадрів, але з телефонами всередині сцени 04', () => {
    setup('classic');
    expect(screen.queryByTestId('wow-canvas')).toBeNull();
    expect(screen.queryByTestId('wow-rail')).toBeNull();
    expect(screen.queryByTestId('wow-sphere')).toBeNull();
    expect(document.querySelector('[data-wow-pin="3"] [data-wow="phones"]')).not.toBeNull();
    expect(frames).toHaveLength(0);
    expect(document.querySelector('[data-ph="center"]')?.getAttribute('style')).toContain('translate3d');
  });

  it('метрики містять одометри з цифрами зі словника, а цифри докручуються до цілі', () => {
    setup();
    expect(document.querySelectorAll('[data-wow-odo]')).toHaveLength(3);
    for (let i = 1; i <= 120; i++) runFrame(2.98 * 900, i * 16);
    // Стрічка першої цифри числа «3.5+»
    const strip = document.querySelector('[data-wow-strip]') as HTMLElement;
    expect(strip.style.getPropertyValue('--p')).toBe('13.000');
  });

  it('ставить data-wow-home на <html> лише в живому режимі й знімає при демонтажі', () => {
    // Змонтована живе-режимна головна
    const live = setup();
    expect(document.documentElement).toHaveAttribute('data-wow-home');
    live.unmount();
    expect(document.documentElement).not.toHaveAttribute('data-wow-home');
    setup('classic');
    expect(document.documentElement).not.toHaveAttribute('data-wow-home');
  });
});

describe('інтро в рушії', () => {
  afterEach(() => resetIntroClock());

  it('повідомляє, що готовий, і публікує кільце героя для польоту крапки', () => {
    introClock.active = true;
    setup();
    expect(introClock.ready).toBe(true);
    expect(introClock.ring).not.toBeNull();
  });

  it('поки інтро йде, портрет «запалюється», літери імені ховаються, текст з\'являється; після інтро стилі знімаються', () => {
    introClock.active = true;
    setup();
    introClock.started = true;
    introClock.t = 0.2;
    runFrame(0, 16);
    // Обгортка портрета і перша літера імені на початку інтро
    const wrap = document.querySelector<HTMLElement>('[data-wow="portrait-wrap"]')!;
    // Перша літера імені
    const letter = document.querySelector<HTMLElement>('[data-wow-letter]')!;
    expect(Number(wrap.style.opacity)).toBe(0);
    expect(letter.style.getPropertyValue('--ly')).toBe('110.0%');
    // Пізніше: усе проявилось
    introClock.t = 2.2;
    runFrame(0, 32);
    expect(Number(wrap.style.opacity)).toBe(1);
    expect(letter.style.getPropertyValue('--ly')).toBe('0.0%');
    // Інтро закінчилось: інлайн-стилі інтро зняті, далі веде скрол
    introClock.active = false;
    introClock.started = false;
    runFrame(0, 48);
    expect(letter.style.getPropertyValue('--ly')).toBe('');
    expect(wrap.style.transformOrigin).toBe('');
  });
});
