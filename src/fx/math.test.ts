import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { ua } from '../i18n/ua';
import { cursorState } from './cursor';
import { formatCount, parseCounter } from './math';
import { pageTarget } from './transition';

describe('лічильники', () => {
  it.each([...en.istats, ...ua.istats, ...en.results, ...ua.results].map((item) => item.v))(
    'рядок «%s» розбирається, і кінцеве число збігається зі словником',
    (value) => {
      // Частини рядка
      const parts = parseCounter(value);
      expect(parts).not.toBeNull();
      expect(formatCount(parts!, parts!.target)).toBe(parts!.number);
    },
  );

  it('відділяє одиницю, тисячі й десяткові', () => {
    expect(parseCounter('3,5+ роки')).toMatchObject({ target: 3.5, unit: 'роки', suffix: '+', point: ',' });
    expect(parseCounter('1 000+')).toMatchObject({ target: 1000, unit: '', group: ' ' });
    expect(parseCounter('~1 week')).toMatchObject({ prefix: '~', target: 1, unit: 'week' });
    expect(parseCounter('без числа')).toBeNull();
  });
});

describe('курсор і перехоплення кліків', () => {
  it.each([
    ['<input />', 'native'],
    ['<p></p>', 'text'],
    ['<a href="/"></a>', 'link'],
    ['<a data-fx-cursor="open"></a>', 'open'],
    ['<a data-cursor="project"><span></span></a>', 'open'],
    ['<div data-cursor="link"></div>', 'link'],
    ['<div data-cursor="text"></div>', 'text'],
    ['<div></div>', 'default'],
  ])('%s → %s', (html, state) => {
    // Обгортка з елементом
    const box = document.createElement('div');
    box.innerHTML = html;
    expect(cursorState(box.firstElementChild)).toBe(state);
  });

  it.each([
    ['<a href="/work#work-sky"></a>', '/work#work-sky'],
    ['<a href="/cv.pdf" download></a>', undefined],
    ['<a href="/work" target="_blank"></a>', undefined],
    ['<a href="https://example.com/work"></a>', undefined],
    ['<a href="mailto:a@b.co"></a>', undefined],
    ['<span></span>', undefined],
  ])('pageTarget %s → %s', (html, expected) => {
    // Обгортка з посиланням
    const box = document.createElement('div');
    box.innerHTML = html;
    document.body.append(box);
    // Результат обробника
    let result: string | undefined;
    box.addEventListener('click', (event) => {
      result = pageTarget(event)?.to;
      event.preventDefault();
    });
    (box.firstElementChild as HTMLElement).click();
    box.remove();
    expect(result).toBe(expected);
  });
});
