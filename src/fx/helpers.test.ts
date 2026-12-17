/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSettingsStore, SETTINGS_STORAGE_KEY } from '../store/settings';
import { parseCssColor } from './color';
import { TOUCH_DEVICE_QUERY } from './media';
import { magnetOffset } from './pointer';
import { createScene } from './scene';
import { particleCount, renderPixelRatio } from './sceneConfig';

// Inline-скрипт з index.html, який ставить атрибути до рендеру React
const inlineScript = /<script>([\s\S]*?)<\/script>/.exec(readFileSync(resolve(process.cwd(), 'index.html'), 'utf8'))?.[1] ?? '';

/**
 * Імітує системне налаштування «менше руху».
 * @param reduced - чи просить система менше руху
 */
function stubReducedMotion(reduced: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced && query.includes('reduced-motion') }));
}

/**
 * Виконує inline-скрипт і повертає виставлений атрибут.
 * @returns значення data-effects на `<html>`
 */
function runInlineScript(): string | null {
  new Function(inlineScript)();
  return document.documentElement.getAttribute('data-effects');
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-effects');
});

describe('inline-скрипт index.html — data-effects', () => {
  it.each([
    [false, 'on'],
    [true, 'off'],
  ])('без вибору: reduce=%s → %s', (reduced, expected) => {
    stubReducedMotion(reduced);
    expect(runInlineScript()).toBe(expected);
  });

  it('збережений вибір перемагає системне налаштування', () => {
    stubReducedMotion(true);
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ state: { effects: true }, version: 0 }));
    expect(runInlineScript()).toBe('on');
  });

  it.each([null, true])('сенсорний пристрій: вибір %s → off, сховище не змінюється', (effects) => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === TOUCH_DEVICE_QUERY }));
    // Збережений стан до запуску скрипта
    const raw = JSON.stringify({ state: effects === null ? {} : { effects }, version: 0 });
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, raw);
    expect(runInlineScript()).toBe('off');
    expect(window.localStorage.getItem(SETTINGS_STORAGE_KEY)).toBe(raw);
  });

  it('без matchMedia ефекти увімкнені', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(runInlineScript()).toBe('on');
  });
});

describe('стор — effects', () => {
  it('без вибору поле не зберігається, після вибору — зберігається й читається', () => {
    // Перший стор: вибору ще немає
    const store = createSettingsStore();
    expect(store.getState().effects).toBeNull();
    store.getState().toggleTheme();
    expect(window.localStorage.getItem(SETTINGS_STORAGE_KEY)).not.toContain('effects');
    store.getState().setEffects(false);
    expect(createSettingsStore().getState().effects).toBe(false);
  });

  it('ігнорує пошкоджене значення', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ state: { effects: 'yes' }, version: 0 }));
    expect(createSettingsStore().getState().effects).toBeNull();
  });
});

describe('допоміжні функції фону', () => {
  it.each([
    ['#ff7a45', { r: 1, g: 122 / 255, b: 69 / 255, a: 1 }],
    ['#fff', { r: 1, g: 1, b: 1, a: 1 }],
    [' rgba(255, 255, 255, .55)', { r: 1, g: 1, b: 1, a: 0.55 }],
    ['rgb(0 0 0)', { r: 0, g: 0, b: 0, a: 1 }],
  ])('parseCssColor(%s)', (value, expected) => {
    expect(parseCssColor(value)).toEqual(expected);
  });

  it.each(['', 'red', 'rgb(1, 2)', 'rgb(a, b, c)'])('parseCssColor(«%s») → null', (value) => {
    expect(parseCssColor(value)).toBeNull();
  });

  it('менше частинок і нижча щільність на вузьких екранах', () => {
    expect([particleCount(1440), particleCount(1100), particleCount(720)]).toEqual([1400, 800, 450]);
    expect([renderPixelRatio(1440, 3), renderPixelRatio(390, 3), renderPixelRatio(390, 0)]).toEqual([2, 1.5, 1]);
  });

  it('createScene без WebGL-контексту повертає null і нічого не пише в консоль', () => {
    // Шпигун помилок консолі
    const error = vi.spyOn(console, 'error');
    // Полотно, що не віддає контекст
    const canvas = document.createElement('canvas');
    canvas.getContext = vi.fn(() => null);
    expect(createScene(canvas)).toBeNull();
    expect(error).not.toHaveBeenCalled();
  });

  it('магнітна кнопка тягнеться лише в радіусі і не далі 6×4 px', () => {
    // Кнопка 100×48 у точці (100, 100)
    const rect = { left: 100, top: 100, right: 200, bottom: 148, width: 100, height: 48 } as DOMRect;
    expect(magnetOffset(rect, 400, 124)).toBeNull();
    expect(magnetOffset(rect, 150, 124)).toEqual({ x: 0, y: 0 });
    // Курсор біля краю радіуса
    const far = magnetOffset(rect, 279, 124);
    expect(far?.x).toBeGreaterThan(5);
    expect(far?.x).toBeLessThanOrEqual(6);
  });
});
