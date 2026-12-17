import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { ua } from '../i18n/ua';
import { cursorState } from './cursor';
import { cardPose, formatCount, litWords, parseCounter, phonePose, spherePoint, sphereTags } from './math';
import { heroParticleCount } from './sceneConfig';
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

describe('пози 3D', () => {
  it('центральна картка фронтальна, бічна повернута на 25–38°', () => {
    expect(cardPose(0, 3, 0, 691, 1440)).toMatchObject({ offset: 0, opacity: 1 });
    // Сусідня картка
    const side = cardPose(1, 3, 0, 691, 1440);
    expect(Math.abs(side.rotate)).toBeGreaterThanOrEqual(25);
    expect(Math.abs(side.rotate)).toBeLessThanOrEqual(38);
  });

  it('телефон ніколи не повертається спиною і міняє екрани по черзі', () => {
    for (const wide of [true, false]) {
      for (let p = 0; p <= 1; p += 0.01) expect(Math.abs(phonePose(p, wide).rotateY)).toBeLessThanOrEqual(32);
    }
    expect([0, 0.5, 1].map((p) => phonePose(p, true).screen)).toEqual([0, 1, 2]);
    expect([0, 0.49, 0.5, 1].map((p) => phonePose(p, false).screen)).toEqual([0, 0, 1, 1]);
  });

  it('точки сфери не виходять за радіус', () => {
    for (let i = 0; i < 20; i++) {
      // Точка після повороту
      const point = spherePoint(i, 20, 250, -14, 24);
      expect(Math.hypot(point.x, point.y)).toBeLessThanOrEqual(250.001);
      expect(point.near).toBeGreaterThanOrEqual(0);
    }
  });

  it('сфера має щонайменше 20 міток без дублів', () => {
    // Мітки англійською
    const tags = sphereTags(en.stackKey, en.stack.flatMap((group) => group.items));
    expect(tags.length).toBeGreaterThanOrEqual(20);
    expect(new Set(tags.map((tag) => tag.text)).size).toBe(tags.length);
    expect(tags.filter((tag) => tag.real).map((tag) => tag.text)).toEqual(en.stackKey);
  });

  it('слова маніфесту горять повністю на 70% прогресу', () => {
    expect([litWords(0, 30), litWords(0.35, 30), litWords(0.7, 30), litWords(1, 30)]).toEqual([0, 15, 30, 30]);
  });

  it('частинок імені не більше за ліміт ширини', () => {
    expect([heroParticleCount(1440), heroParticleCount(900), heroParticleCount(390)]).toEqual([16000, 9000, 4000]);
  });
});

describe('курсор і перехоплення кліків', () => {
  it.each([
    ['<input />', 'native'],
    ['<p></p>', 'text'],
    ['<a href="/"></a>', 'link'],
    ['<a data-fx-cursor="open"></a>', 'open'],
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
