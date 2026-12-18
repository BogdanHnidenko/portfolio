import { describe, expect, it } from 'vitest';
import { RING_START } from './arc';
import { INTRO_DURATION, introDotPoint, introFrame, introRingStart, introSeg } from './intro';

describe('introSeg', () => {
  it('до початку відрізка 0, після кінця 1', () => {
    expect(introSeg(0, 0.5, 1)).toBe(0);
    expect(introSeg(2, 0.5, 1)).toBe(1);
  });

  it('усередині відрізка значення між 0 і 1', () => {
    // Прогрес посередині відрізка
    const mid = introSeg(0.75, 0.5, 1);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
  });
});

describe('introFrame', () => {
  it('на старті логотип невидимий, хедер і гід сховані', () => {
    // Кадр у нульовий момент
    const f = introFrame(0);
    expect(f.logo.opacity).toBe(0);
    expect(f.nav.opacity).toBe(0);
    expect(f.guide.opacity).toBe(0);
    expect(f.ring.alpha).toBe(0);
    expect(f.portrait.opacity).toBe(0);
  });

  it('на 0,2 с логотип уже проявляється з розмиттям', () => {
    // Кадр на початку проявлення
    const f = introFrame(0.2);
    expect(f.logo.opacity).toBeGreaterThan(0);
    expect(f.logo.blur).toBeGreaterThan(0);
  });

  it('коло малюється між 0,78 і 1,5 с, голова комети веде малювання', () => {
    // Кадр посеред малювання
    const f = introFrame(1.1);
    expect(f.ring.reveal).toBeGreaterThan(0.2);
    expect(f.ring.reveal).toBeLessThan(1);
    expect(f.ring.headOverride).not.toBeNull();
    expect(introFrame(1.6).ring.headOverride).toBeNull();
  });

  it('імʼя піднімається по літерах із затримкою, прізвище дописується після', () => {
    // Кадр, коли перша літера вже майже піднялась
    const f = introFrame(1.5);
    expect(f.letter(0)).toBeGreaterThan(f.letter(5));
    expect(f.lastDraw).toBeGreaterThan(0);
    expect(introFrame(1.3).lastDraw).toBeLessThan(f.lastDraw);
  });

  it('хедер з розбіжністю 60 мс між елементами, гід — останнім', () => {
    // Кадр, коли права група ще з'являється
    const f = introFrame(1.7);
    expect(f.right(0).opacity).toBeGreaterThan(f.right(3).opacity);
    expect(f.guide.opacity).toBe(0);
    expect(introFrame(2.0).guide.opacity).toBeGreaterThan(0);
  });

  it('у кінці інтро все на місці', () => {
    // Кадр на повній тривалості
    const f = introFrame(INTRO_DURATION);
    expect(f.guide.opacity).toBe(1);
    expect(f.guide.ty).toBeCloseTo(0);
    expect(f.guide.scale).toBeCloseTo(1);
    expect(f.nav.opacity).toBe(1);
    expect(f.portrait.scale).toBeCloseTo(1);
    expect(f.copy.every((c) => c.opacity === 1 && c.ty === 0)).toBe(true);
    expect(f.nameDot.scale).toBeCloseTo(1);
    expect(f.brand.opacity).toBe(1);
  });
});

describe('політ крапки', () => {
  it('починається в точці логотипа і закінчується на початку дуги', () => {
    // Кінці польоту
    const from = { x: 100, y: 300 };
    // Початок дуги
    const to = { x: 700, y: 200 };
    expect(introDotPoint(from, to, 0)).toEqual(from);
    expect(introDotPoint(from, to, 1)).toEqual(to);
  });

  it('по дорозі підіймається над обома кінцями', () => {
    // Середина шляху
    const mid = introDotPoint({ x: 100, y: 300 }, { x: 700, y: 200 }, 0.5);
    expect(mid.y).toBeLessThan(250);
  });

  it('початок дуги лежить на колі героя під кутом старту', () => {
    // Початок кільця радіуса 100 з центром (500, 400)
    const p = introRingStart(500, 400, 100);
    expect(p.x).toBeCloseTo(500 + Math.cos(RING_START) * 100);
    expect(p.y).toBeCloseTo(400 + Math.sin(RING_START) * 100);
  });
});
