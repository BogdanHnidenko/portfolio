/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Читає стилі як текст без коментарів: jsdom не обчислює CSS, тому ритм відступів перевіряємо у джерелі.
 * @param path - шлях від кореня проєкту
 * @returns вміст файлу без однорядкових коментарів
 */
function read(path: string): string {
  return readFileSync(resolve(process.cwd(), path), 'utf8').replace(/\/\/.*$/gm, '');
}

// Спільні стилі сторінок
const ui = read('src/styles/ui.module.scss');

describe('Ритм відступів', () => {
  it('остання секція не додає нижнього відступу перед футером', () => {
    expect(ui).toMatch(/\n\.sec \{[^}]*padding: 72px 0;[^}]*&:last-child \{\s*padding-bottom: 0;/);
  });

  it('секція, CTA-банер і футер мають один верхній відступ на десктопі й телефоні', () => {
    // Стилі CTA-банера
    const cta = read('src/components/CtaBand/CtaBand.module.scss');
    // Стилі футера
    const footer = read('src/components/Footer/Footer.module.scss');
    expect(cta).toMatch(/margin: 72px 0 0;/);
    expect(cta).toMatch(/margin-top: 56px;/);
    expect(footer).toMatch(/margin-top: 72px;[\s\S]*margin-top: 56px;/);
    expect(ui).toMatch(/\.sec \{\s*padding: 56px 0;/);
  });
});
