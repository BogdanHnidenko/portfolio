import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACTIVITY_WRITE_MS, BUILD_STORAGE_KEY, IDLE_RESET_MS, isBuilt, markBuilt, resetBuildMemory, trackActivity } from './memory';

/** Читає збережений стан. */
const stored = () => JSON.parse(window.localStorage.getItem(BUILD_STORAGE_KEY) ?? 'null') as { lastActive: number; pages: string[] };

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000_000 });
  window.localStorage.clear();
  resetBuildMemory();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('памʼять збірки', () => {
  it('порожнє сховище: нічого не зібрано; позначка пишеться під власним ключем', () => {
    expect(isBuilt('home')).toBe(false);
    markBuilt('home');
    markBuilt('home');
    expect(stored().pages).toEqual(['home']);
  });

  it('менш ніж через 10 хв список зберігається, а після 10 хв скидається', () => {
    markBuilt('work');
    vi.advanceTimersByTime(IDLE_RESET_MS - 1);
    resetBuildMemory();
    expect(isBuilt('work')).toBe(true);
    vi.advanceTimersByTime(IDLE_RESET_MS);
    resetBuildMemory();
    expect(isBuilt('work')).toBe(false);
  });

  it('список не скидається без нового завантаження', () => {
    markBuilt('work');
    vi.advanceTimersByTime(IDLE_RESET_MS * 3);
    expect(isBuilt('work')).toBe(true);
  });

  it('активність продовжує памʼять і пишеться не частіше за інтервал; відписка працює', () => {
    const off = trackActivity(); // стеження
    const before = stored().lastActive; // час завантаження
    window.dispatchEvent(new Event('keydown'));
    expect(stored().lastActive).toBe(before);
    vi.advanceTimersByTime(ACTIVITY_WRITE_MS);
    window.dispatchEvent(new Event('keydown'));
    expect(stored().lastActive).toBe(before + ACTIVITY_WRITE_MS);
    off();
    vi.advanceTimersByTime(ACTIVITY_WRITE_MS);
    window.dispatchEvent(new Event('keydown'));
    expect(stored().lastActive).toBe(before + ACTIVITY_WRITE_MS);
  });

  it.each(['not json', '{"pages":1}', 'null'])('пошкоджені дані (%s) не ламають', (raw) => {
    window.localStorage.setItem(BUILD_STORAGE_KEY, raw);
    expect(isBuilt('home')).toBe(false);
  });

  it('недоступне сховище: памʼять живе в модулі без помилок', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(isBuilt('ai')).toBe(false);
    markBuilt('ai');
    expect(isBuilt('ai')).toBe(true);
  });
});
