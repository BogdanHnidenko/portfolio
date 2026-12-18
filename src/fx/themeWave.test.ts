import { afterEach, describe, expect, it, vi } from 'vitest';
import { runThemeWave, THEME_WAVE_MS, waveRadius } from './themeWave';

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
  // Прибираємо підроблені API
  delete (Element.prototype as { animate?: unknown }).animate;
  delete (document as { startViewTransition?: unknown }).startViewTransition;
});

describe('waveRadius', () => {
  it('дорівнює відстані до найдальшого кута вікна', () => {
    expect(waveRadius({ x: 0, y: 0 }, 300, 400)).toBe(500);
    expect(waveRadius({ x: 300, y: 400 }, 300, 400)).toBe(500);
    expect(waveRadius({ x: 150, y: 200 }, 300, 400)).toBeCloseTo(250);
  });
});

describe('runThemeWave', () => {
  it('тривалість у межах 600–800 мс', () => {
    expect(THEME_WAVE_MS).toBeGreaterThanOrEqual(600);
    expect(THEME_WAVE_MS).toBeLessThanOrEqual(800);
  });

  it('без Web Animations тему застосовує одразу й нічого не додає', () => {
    // Шпигун застосування теми
    const apply = vi.fn();
    runThemeWave({ x: 10, y: 10 }, 'light', apply);
    expect(apply).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[data-testid="theme-wave"]')).toBeNull();
  });

  it('з View Transitions застосовує тему в колбеку переходу й малює кільце', () => {
    // Підроблені animate і startViewTransition
    const finished = new Promise<void>(() => {});
    (Element.prototype as { animate?: unknown }).animate = vi.fn(() => ({ finished }));
    // Підроблений View Transitions: викликає оновлення одразу
    const startViewTransition = vi.fn((update: () => void) => {
      update();
      return { ready: Promise.resolve() };
    });
    (document as { startViewTransition?: unknown }).startViewTransition = startViewTransition;
    // Шпигун застосування теми
    const apply = vi.fn();
    runThemeWave({ x: 10, y: 10 }, 'light', apply, { w: 800, h: 600 });
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(apply).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[data-testid="theme-wave"]')).not.toBeNull();
  });

  it('без View Transitions малює шар нового кольору й змінює тему до кінця хвилі', () => {
    vi.useFakeTimers();
    // Підроблений animate: завершення не настає, тож тему змінює таймер
    const finished = new Promise<void>(() => {});
    (Element.prototype as { animate?: unknown }).animate = vi.fn(() => ({ finished }));
    // Шпигун застосування теми
    const apply = vi.fn();
    runThemeWave({ x: 10, y: 10 }, 'light', apply, { w: 800, h: 600 });
    // Фолбек-шар нового кольору
    const fill = document.querySelector<HTMLElement>('[data-testid="theme-wave-fill"]');
    expect(fill).not.toBeNull();
    expect(fill?.style.background).toContain('rgb(246, 246, 244)');
    expect(apply).not.toHaveBeenCalled();
    vi.advanceTimersByTime(THEME_WAVE_MS);
    expect(apply).toHaveBeenCalled();
  });
});
