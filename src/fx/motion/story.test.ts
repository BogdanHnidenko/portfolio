import { describe, expect, it } from 'vitest';
import { followScroll, LEN, nearestRest, pinVisible, REST, restScrollTop, sceneIndex, SCENE_IDS, ST, storyLength } from './story';

describe('скрол-історія', () => {
  it('має старти й довжини з макета', () => {
    expect([...ST]).toEqual([0, 1.3, 3.3, 5.3, 8.7, 10.7]);
    expect([...LEN]).toEqual([1.3, 2, 2, 3.4, 2, 1]);
    expect(REST).toEqual({ s1: 0, s2: 2.98, s3: 4.5, s4: 8.25, s5: 10.15, s6: 11.7 });
  });

  it('висота скрол-зони: сума довжин плюс екран', () => {
    expect(storyLength()).toBeCloseTo(12.7, 6);
  });

  it('кожна точка спокою потрапляє у свою сцену', () => {
    SCENE_IDS.forEach((id, i) => expect(sceneIndex(REST[id])).toBe(i));
    expect(nearestRest(4.4)).toBe(2);
  });

  it('панель видима у своєму вікні з перекриттям і не раніше', () => {
    expect(pinVisible(0, 0)).toBe(true);
    expect(pinVisible(1.0, 1)).toBe(true);
    expect(pinVisible(0.9, 1)).toBe(false);
    expect(pinVisible(20, 5)).toBe(true);
    expect(pinVisible(20, 3)).toBe(false);
  });

  it('згладжений скрол наближається до цілі й не перескакує', () => {
    // Положення після одного кадру
    const next = followScroll(0, 1000, 1 / 60);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(1000);
    expect(followScroll(999.9, 1000, 1 / 60)).toBe(1000);
  });

  it('позиція навігації береться з точки спокою', () => {
    expect(restScrollTop('s3', 900)).toBe(4.5 * 900 + 0.5);
  });
});
