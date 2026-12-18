import { describe, expect, it } from 'vitest';
import { arcState } from './arc';
import { defaultGeometry } from './geometry';

describe('arcState', () => {
  // Типові виміри 1440 × 900
  const geom = defaultGeometry(1440, 900);

  it('на старті кільце героя має свій радіус і повну прозорість', () => {
    // Стан у першому екрані
    const A = arcState(0, geom);
    expect(A.ring.alpha).toBe(1);
    expect(A.ring.R).toBe(geom.R0);
    expect(A.orb.alpha).toBe(0);
    expect(A.hor.alpha).toBe(0);
  });

  it('до кінця сцени 01 кільце стає майже прямою лінією', () => {
    // Стан наприкінці розкриття
    const A = arcState(1.3, geom);
    expect(A.ring.R ?? 0).toBeGreaterThan(Math.max(geom.W, geom.H) * 20);
    expect(A.ring.cy).toBeCloseTo((A.ring.R ?? 0) + geom.LY, 3);
  });

  it('у сцені 02 світло лінії росте разом зі скролом', () => {
    expect(arcState(2.0, geom).ring.energy).toBeGreaterThan(0);
    expect(arcState(2.5, geom).ring.energy).toBe(1);
  });

  it('лінія опускається до рядків робіт і гасне перед FieldQuote', () => {
    expect(arcState(3.4, geom).lineY).toBeCloseTo(geom.rowsTop, 3);
    expect(arcState(4.5, geom).lineY).toBeCloseTo(geom.rowsBot, 3);
    expect(arcState(5.0, geom).ring.alpha).toBe(0);
  });

  it('за телефоном дуга вдвічі коротша за радіус сфери, а потім перевертається ребром', () => {
    // Стан у сцені 04 і наприкінці перевертання
    const mid = arcState(7.5, geom);
    expect(mid.ring.R).toBeCloseTo(geom.SR * 1.15, 3);
    expect(mid.ring.alpha).toBe(1);
    expect(arcState(9.2, geom).ring.sx ?? 1).toBeLessThan(0.1);
  });

  it('орбіти з’являються у сцені 05, а горизонт — у сцені 06', () => {
    expect(arcState(10, geom).orb.alpha).toBe(1);
    expect(arcState(10, geom).orb.R).toBe(geom.SR);
    expect(arcState(11.7, geom).hor.alpha).toBe(1);
    expect(arcState(11.7, geom).orb.alpha).toBe(0);
  });
});
