/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BUILD_STORAGE_KEY, IDLE_RESET_MS } from './memory';
import { BOOT_ATTR, CLAIM_ATTR, EXPIRED_ATTR, START_TIMEOUT_MS } from './session';

// Текст inline-скрипта з index.html: перевіряємо саме той код, що виконується до бандла
const source = /<script data-build-boot-script>([\s\S]*?)<\/script>/.exec(readFileSync(resolve(process.cwd(), 'index.html'), 'utf8'))?.[1] ?? '';

/**
 * Виконує скрипт на заданій адресі.
 * @param path - шлях
 */
function boot(path: string): void {
  window.history.replaceState(null, '', path);
  new Function(source)();
}

/**
 * Зберігає памʼять збірки.
 * @param pages - зібрані сторінки
 * @param age - скільки мс тому була активність
 */
function remember(pages: string[], age = 0): void {
  window.localStorage.setItem(BUILD_STORAGE_KEY, JSON.stringify({ lastActive: Date.now() - age, pages }));
}

/** Чи прихований вміст. */
const hidden = () => document.documentElement.hasAttribute(BOOT_ATTR);

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  for (const name of [BOOT_ATTR, CLAIM_ATTR, EXPIRED_ATTR]) document.documentElement.removeAttribute(name);
  window.history.replaceState(null, '', '/');
});

describe('скрипт приховування в index.html', () => {
  it('є в документі', () => {
    expect(source).toContain(BOOT_ATTR);
  });

  it.each(['/', '/work/', '/About', '/ai', '/courses', '/contact', '/unknown'])('перший візит на %s ховає вміст', (path) => {
    boot(path);
    expect(hidden()).toBe(true);
  });

  it.each([
    ['/', 'home'],
    ['/courses', 'ai'],
    ['/work/', 'work'],
    ['/unknown', 'home'],
  ])('зібрану сторінку %s не ховає', (path, page) => {
    remember([page]);
    boot(path);
    expect(hidden()).toBe(false);
  });

  it('після 10 хв неактивності ховає знову', () => {
    remember(['home'], IDLE_RESET_MS);
    boot('/');
    expect(hidden()).toBe(true);
  });

  it('reduced motion: не ховає', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    boot('/');
    expect(hidden()).toBe(false);
  });

  it('запобіжник відкриває вміст, якщо застосунок не перебрав керування', () => {
    boot('/');
    vi.advanceTimersByTime(START_TIMEOUT_MS);
    expect(hidden()).toBe(false);
    expect(document.documentElement.hasAttribute(EXPIRED_ATTR)).toBe(true);
  });

  it('запобіжник не чіпає приховування, яке веде застосунок', () => {
    boot('/');
    document.documentElement.setAttribute(CLAIM_ATTR, '');
    vi.advanceTimersByTime(START_TIMEOUT_MS);
    expect(hidden()).toBe(true);
  });
});
