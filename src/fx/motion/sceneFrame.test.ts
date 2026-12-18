import { describe, expect, it } from 'vitest';
import { defaultGeometry } from './geometry';
import { maskValue, opacityValue, sceneFrame } from './sceneFrame';

/**
 * Кадр сцен для заданого g з типовими вимірами.
 * @param g - прогрес скролу
 * @returns значення сцен
 */
function frameAt(g: number) {
  return sceneFrame({ g, geom: defaultGeometry(1440, 900), wordCount: 10, digits: [[3, 5], [1, 0, 0, 0], [7]], linkCount: 5 });
}

describe('sceneFrame', () => {
  it('на старті герой чистий (без інлайн-стилів), активна сцена 01', () => {
    // Кадр на початку
    const f = frameAt(0);
    expect(f.index).toBe(0);
    expect(f.hero.wrap.transform).toBe('');
    expect(f.hero.first.opacity).toBe('');
    expect(f.pins[0]).toBe(true);
    expect(f.pins[3]).toBe(false);
  });

  it('герой відлітає й гасне в кінці вікна 01', () => {
    // Кадр наприкінці розкриття
    const f = frameAt(1.3);
    expect(f.hero.first.opacity).toBe('0');
    expect(f.hero.wrap.opacity).toBe('0.000');
    expect(f.hero.first.transform).toContain('translate3d(-9.0vw');
  });

  it('слова маніфесту загораються по черзі, одометри докручуються до цілі', () => {
    // Початок і кінець лічби
    const early = frameAt(1.6);
    // Кадр наприкінці лічби
    const late = frameAt(2.98);
    expect(Number(early.manifest.words[0])).toBeGreaterThan(Number(early.manifest.words[9]));
    expect(late.manifest.words.every((w) => w === '1.000')).toBe(true);
    expect(late.manifest.metrics[0]?.strips).toEqual([13, 15]);
    expect(late.manifest.metrics[0]?.count).toBe(1);
  });

  it('рядки робіт відкриваються лінією дуги зверху вниз', () => {
    // Кадр, коли лінія лише дійшла до першого рядка
    const f = frameAt(3.5);
    expect(Number(f.works.rows[0]?.rv)).toBeGreaterThan(Number(f.works.rows[2]?.rv));
    expect(frameAt(5).works.resetHot).toBe(true);
    expect(frameAt(4).works.resetHot).toBe(false);
  });

  it('слова FieldQuote з’являються послідовно', () => {
    // Кадр у середині появи слів
    const f = frameAt(7.9);
    expect(f.phone.words[0]).toBeCloseTo(1, 2);
    expect(f.phone.words[0]).toBeGreaterThan(f.phone.words[2] ?? 0);
    expect(f.phonesOn).toBe(true);
  });

  it('фінал показує всі посилання на точці спокою', () => {
    // Кадр на точці спокою сцени 06
    const f = frameAt(11.7);
    expect(f.index).toBe(5);
    expect(f.contact.links).toHaveLength(5);
    expect(f.contact.links.every((l) => l.opacity === '1.000')).toBe(true);
    expect(f.contact.pinOpacity).toBe('');
  });

  it('допоміжні формати: прозорість і маска', () => {
    expect(opacityValue(-1)).toBe('0');
    expect(opacityValue(2)).toBe('');
    expect(opacityValue(0.5)).toBe('0.500');
    expect(maskValue(1)).toBe('0.00%');
    expect(maskValue(0)).toBe('110.00%');
  });
});
