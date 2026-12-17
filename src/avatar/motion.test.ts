import { describe, expect, it } from 'vitest';
import { blink, follow, idle, limit } from './motion';

describe('Рухи піксельного портрета', () => {
  it('повністю закриває очі й повертається до нейтральної пози', () => {
    expect([-1, 0, 65, 100, 215, 300].map(blink)).toEqual([0, 0, 1, 1, 0, 0]);
    expect(blink(40)).toBeGreaterThan(blink(175));
  });

  it('обмежує координати та ігнорує некоректні значення', () => {
    expect([-9, -0.3, 0, 0.8, 5, NaN, Infinity].map(limit)).toEqual([-1, -0.3, 0, 0.8, 1, 0, 0]);
  });

  it('веде погляд швидше за голову незалежно від частоти кадрів', () => {
    const first = follow(0, 1, 40, 58); // затримка погляду
    expect(first).toBeGreaterThan(follow(0, 1, 40, 245));
    expect(follow(first, 1, 40, 58)).toBeCloseTo(follow(0, 1, 80, 58));
    expect(follow(-1, 0, 1000, 58)).toBeCloseTo(0);
  });

  it('після видиху плечі повертаються до початкової пози', () => {
    expect([0, 1763, 4300].map(ms => idle(ms).breath)).toEqual([0, 1, 0]);
  });
});
