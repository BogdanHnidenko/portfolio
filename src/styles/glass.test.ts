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

  it('код мови стоїть по центру круглої кнопки', () => {
    expect(read('src/components/Header/Header.module.scss')).toMatch(/\n\.ibtn \{[^}]*place-items: center;/);
  });

  it('мобільні вкладки — окремі пілюлі з суцільною основою, без спільної панелі', () => {
    // Стилі хедера без коментарів
    const css = read('src/components/Header/Header.module.scss').replace(/\/\/.*$/gm, '');
    // Правила списку пілюль
    const list = css.slice(css.indexOf('.mnavList {'), css.indexOf('@include motion {\n  .mnavSlide'));
    expect(css).not.toContain('.mnavBar');
    expect(list).toContain('gap: 8px;');
    expect(list).toMatch(/a \{[^}]*var\(--glass-solid\) border-box;[^}]*@include rim;/);
    expect(list).toMatch(/a\.on \{\s*border-color: var\(--glass-ctl-line\);[^}]*var\(--glass-solid\) border-box;/);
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

  it('фон Aurora декоративний і складається з трьох шарів глибини', () => {
    render(createElement(Aurora));
    // Корінь фону
    const aurora = screen.getByTestId('aurora');
    expect(aurora).toHaveAttribute('aria-hidden', 'true');
    expect(aurora.children).toHaveLength(3);
    expect(aurora.querySelectorAll('i')).toHaveLength(4);
  });

  it('рух фону безкінечний, лише без reduced motion і лише transform / opacity', () => {
    // Стилі фону без коментарів
    const css = read('src/components/Aurora/Aurora.module.scss').replace(/\/\/.*$/gm, '');
    // Частина до блоку `motion`: тут анімацій бути не може
    const beforeMotion = css.slice(0, css.indexOf('@include motion'));
    expect(beforeMotion).not.toContain('animation:');
    expect(css.match(/animation: \w+ \d+s [a-z-]+ infinite;/g)).toHaveLength(4);
    expect(css).not.toContain('blur(');
    // Кадри анімацій змінюють лише дозволені властивості
    const frames = css.slice(css.indexOf('@keyframes'), css.indexOf('@include motion'));
    expect(frames.replace(/transform:|opacity:/g, '')).not.toMatch(/[a-z-]+:\s/);
  });

  it('на вузькому екрані лишаються дві анімації: третя пляма прихована, сітка стоїть', () => {
    // Блок вузького екрана
    const narrow = read('src/components/Aurora/Aurora.module.scss').split('@include narrow')[1];
    expect(narrow).toMatch(/\.b3 \{\s*display: none;/);
    expect(narrow).toMatch(/\.grid i \{\s*animation: none;/);
  });

  it('поява при прокрутці не анімує transform, щоб не стерти нахил карток', () => {
    // Кадри появи при прокрутці
    const frames = read('src/styles/ui.module.scss').split('@keyframes rv {')[1].split('@keyframes')[0];
    expect(frames).toContain('scale: 0.93');
    expect(frames).not.toContain('transform');
  });
});
