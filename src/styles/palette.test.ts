/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Читає файл проєкту як текст: jsdom не обчислює CSS, тому палітру перевіряємо у джерелі.
 * @param path - шлях від кореня проєкту
 * @returns вміст файлу
 */
function read(path: string): string {
  return readFileSync(resolve(process.cwd(), path), 'utf8');
}

// Токени тем
const tokens = read('src/styles/_tokens.scss');
// Усі файли стилів застосунку
const styles = readdirSync(resolve(process.cwd(), 'src'), { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.scss'))
  .map((file) => read(join('src', file)));
// Токени другого кольору та кольорового світла, яких більше немає
const REMOVED = /--(accent|accent-text|accent-soft|accent2-soft|glow|glass-ai|glass-cool|glass-warm|aur-warm|aur-cool)\b/;

describe('строгі тони й один акцент', () => {
  it('фон документа однаковий у токенах і в index.html до завантаження бандла', () => {
    expect(tokens).toContain('$bg-dark: #0f1012;');
    expect(read('index.html')).toContain("html[data-theme='dark'] body { background: #0f1012; }");
  });

  it('акцент помаранчевий, а текст темної теми має задані тони', () => {
    expect(tokens).toContain('--accent2: #ff7a45;');
    expect(tokens).toContain('--accent2-text: #ff7a45;');
    expect(tokens).toContain('--on-accent2: #1a0a05;');
    expect(tokens).toContain('--muted: #b5b7bc;');
    expect(tokens).toContain('--faint: #9ea2a9;');
  });

  it('жоден стиль не використовує прибрані кольорові токени', () => {
    expect(styles.length).toBeGreaterThan(10);
    styles.forEach((style) => expect(style).not.toMatch(REMOVED));
  });
});
