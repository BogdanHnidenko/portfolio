import { describe, expect, it } from 'vitest';
import { idleSway, normalizePointer, poseTarget, stepIdleAmount } from './phonePose';

/** Градуси в радіани для порівняння. */
const DEG = Math.PI / 180;

describe('poseTarget', () => {
  it('без курсора дає нейтральну позу −16° / 8°', () => {
    // Нейтральна ціль
    const p = poseTarget(null, null);
    expect(p.y).toBeCloseTo(-16 * DEG);
    expect(p.x).toBeCloseTo(8 * DEG);
    expect(p.scale).toBe(1);
  });

  it('курсор у правому нижньому куті дає Y 14° і X 22°', () => {
    // Ціль для кута сцени
    const p = poseTarget(1, 1);
    expect(p.y).toBeCloseTo(14 * DEG);
    expect(p.x).toBeCloseTo(22 * DEG);
    expect(p.scale).toBeCloseTo(1.03);
  });

  it('значення поза діапазоном обмежуються', () => {
    expect(poseTarget(5, -5).y).toBeCloseTo(14 * DEG);
    expect(poseTarget(5, -5).x).toBeCloseTo(-6 * DEG);
  });
});

describe('normalizePointer', () => {
  it('центр дає 0, краї ±1, порожня сцена 0', () => {
    expect(normalizePointer(150, 100, 100)).toBe(0);
    expect(normalizePointer(200, 100, 100)).toBe(1);
    expect(normalizePointer(100, 100, 100)).toBe(-1);
    expect(normalizePointer(10, 0, 0)).toBe(0);
  });
});

describe('ідл-покачування', () => {
  it('множник 0 вимикає покачування', () => {
    expect(idleSway(1.7, 0)).toEqual({ y: 0, x: 0, lift: 0 });
  });

  it('множник гасне за 0.3 с при наведенні й повертається за 0.6 с', () => {
    expect(stepIdleAmount(1, true, 0.3)).toBe(0);
    expect(stepIdleAmount(0, false, 0.6)).toBe(1);
    expect(stepIdleAmount(0.5, false, 0.03)).toBeCloseTo(0.55);
  });
});
