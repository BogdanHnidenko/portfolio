import { describe, expect, it } from 'vitest';
import { FLY_MS, LEAD_MS, easeInOut, easeOut, stepMs, totalMs } from './timeline';

describe('математика збірки', () => {
  it.each([
    [1, 4400],
    [4, 4400],
    [5, 5000],
    [8, 5000],
    [9, 5800],
    [10, 5800],
  ])('%i блоків тривають %i мс', (blocks, total) => {
    expect(totalMs(blocks)).toBe(total);
  });

  it.each([2, 3])('крок з %i агентами вміщує весь конвеєр у тривалість', (agents) => {
    expect(LEAD_MS + (7 + agents - 1) * stepMs(7, agents) + FLY_MS).toBeCloseTo(totalMs(7));
  });

  it('криві починаються в 0 і закінчуються в 1', () => {
    for (const curve of [easeOut, easeInOut]) {
      expect(curve(0)).toBe(0);
      expect(curve(1)).toBe(1);
    }
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
  });
});
