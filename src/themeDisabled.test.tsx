import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import indexHtml from '../index.html?raw';
import { App } from './App';
import { SETTINGS_STORAGE_KEY, createSettingsStore, useSettings } from './store/settings';
import { LIGHT_THEME_ENABLED } from './store/themeFlag';

/**
 * Імітує ОС зі світлою темою.
 */
function mockLightSystem(): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === '(prefers-color-scheme: light)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

/**
 * Кладе в localStorage налаштування у форматі zustand persist.
 * @param theme - збережена тема
 * @param lang - збережена мова
 */
function storeSettings(theme: string, lang: string): void {
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ state: { theme, lang }, version: 0 }));
}

/**
 * Виконує inline-скрипт з index.html, який ставить тему й мову до рендеру React.
 * @throws Error якщо скрипт у index.html не знайдено
 */
function runInlineScript(): void {
  // Вміст першого тегу script без атрибутів — це і є скрипт теми
  const code = /<script>([\s\S]*?)<\/script>/.exec(indexHtml)?.[1];
  if (!code) throw new Error('inline script not found');
  new Function(code)();
}

beforeEach(() => {
  window.localStorage.clear();
  mockLightSystem();
});

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
  document.title = '';
});

describe('світла тема вимкнена: стор', () => {
  it('прапорець вимкнений', () => {
    expect(LIGHT_THEME_ENABLED).toBe(false);
  });

  it('перший візит зі світлою ОС дає dark', () => {
    expect(createSettingsStore().getState().theme).toBe('dark');
  });

  it('збережена light ігнорується, мова лишається і після повторного збереження', () => {
    storeSettings('light', 'ua');
    // Стор поверх старого вибору світлої теми
    const store = createSettingsStore();
    expect(store.getState()).toMatchObject({ theme: 'dark', lang: 'ua' });
    store.getState().setLang('en');
    expect(createSettingsStore().getState()).toMatchObject({ theme: 'dark', lang: 'en' });
  });

  it('toggleTheme не переводить у light', () => {
    // Свіжий стор
    const store = createSettingsStore();
    store.getState().toggleTheme();
    store.getState().toggleTheme();
    store.getState().toggleTheme();
    expect(store.getState().theme).toBe('dark');
  });
});

describe('світла тема вимкнена: inline-скрипт index.html', () => {
  it('прапорець у скрипті збігається з LIGHT_THEME_ENABLED', () => {
    expect(indexHtml).toContain(`var LIGHT_THEME_ENABLED = ${String(LIGHT_THEME_ENABLED)};`);
  });

  it.each(['light', 'dark'])('зі збереженою %s і світлою ОС ставить dark та зберігає мову', (theme) => {
    storeSettings(theme, 'ua');
    runInlineScript();
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement).toHaveAttribute('lang', 'uk');
  });

  it('пошкоджене сховище → dark', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, '{not json');
    runInlineScript();
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });
});

describe('світла тема вимкнена: інтерфейс', () => {
  beforeEach(() => {
    act(() => {
      useSettings.setState({ theme: 'dark', lang: 'en' });
    });
  });

  it.each(['/', '/work', '/about', '/ai', '/contact'])('на %s тема dark, а перемикача та іконок немає', (path) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('app-root')).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.queryAllByTestId(/theme-(toggle|icon)/)).toHaveLength(0);
  });

  it('у бургер-меню Tab ходить по колу без перемикача теми, мова працює', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    await user.click(screen.getByTestId('menu-toggle'));
    await user.click(screen.getByTestId('menu-lang-toggle'));
    expect(useSettings.getState().lang).toBe('ua');
    // Останній елемент панелі тепер кнопка мови: після неї фокус повертається на бургер
    await user.tab();
    expect(document.activeElement).toBe(screen.getByTestId('menu-toggle'));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByTestId('menu-lang-toggle'));
  });
});
