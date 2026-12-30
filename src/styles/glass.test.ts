/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { Aurora } from '../components/Aurora/Aurora';

/**
 * Читає файл проєкту як текст: jsdom не обчислює CSS, тому правила перевіряємо у джерелі.
 * @param path - шлях від кореня проєкту
 * @returns вміст файлу
 */
function read(path: string): string {
  return readFileSync(resolve(process.cwd(), path), 'utf8');
}

// Рецепти скла
const glass = read('src/styles/_glass.scss');
// Тіло міксина картки (до наступного міксина)
const cardMixin = glass
  .slice(glass.indexOf('@mixin glass-fill'), glass.indexOf('@mixin chrome'))
  .replace(/\/\/.*$/gm, ''); // без коментарів: вони згадують backdrop-filter

describe('Liquid Glass', () => {
  it('картки не мають backdrop-filter', () => {
    expect(cardMixin).not.toContain('backdrop-filter');
  });

  it('вкладене скло не успадковує координати відблиску батька', () => {
    expect(glass).toMatch(/@mixin rim \{(?:\s*\/\/.*)*\s*--mx: initial;\s*--my: initial;\s*&::after/);
  });

  it('кнопки перемикача мов стоять по центру капсули', () => {
    expect(read('src/components/Header/Header.module.scss')).toMatch(/\n\.seg \{[^}]*align-items: center;/);
  });

  it('капсули мають суцільний запасний вигляд без backdrop-filter', () => {
    expect(glass).toMatch(/@supports not \(\(backdrop-filter[\s\S]*?background: var\(--glass-solid\)/);
  });

  it('шрифти завантажуються з кирилицею, старих сімейств немає', () => {
    // Сторінка з посиланням на Google Fonts
    const html = read('index.html');
    expect(html).toContain('family=Manrope');
    expect(html).toContain('family=Cormorant');
    expect(html).not.toMatch(/family=(Geist:|Instrument|Playfair)/);
  });

  it('курсивний акцент має запас навколо літер і суцільний колір', () => {
    expect(read('src/styles/ui.module.scss')).toMatch(/padding: 0\.15em 0\.08em 0\.25em 0\.1em;[\s\S]*?box-decoration-break: clone/);
    expect(read('src/styles/ui.module.scss')).not.toContain('background-clip: text');
  });

  it('фон Aurora декоративний, порожній і без світла та анімацій', () => {
    render(createElement(Aurora));
    expect(screen.getByTestId('aurora')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('aurora')).toBeEmptyDOMElement();
    expect(read('src/components/Aurora/Aurora.module.scss')).not.toMatch(/animation|gradient|--aur-/);
  });
});
