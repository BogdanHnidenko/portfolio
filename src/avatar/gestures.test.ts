import { expect, it } from 'vitest';
import { portraits, speech, type Gesture } from './gestures';

it('використовує окремий малюнок для кожної пози', () => {
  expect(new Set(Object.values(portraits)).size).toBe(9);
});

it('навіть зовнішній сигнал не рухає губи поза розмовою', () => {
  for (const kind of Object.keys(portraits) as Gesture[]) {
    if (kind === 'speak') continue;
    expect(speech(kind, 220)).toBe(0);
    expect(speech(kind, 220, 1)).toBe(0);
  }
});

it('під час розмови губи рухаються з паузами', () => {
  expect(speech('speak', 220)).toBeGreaterThan(0);
  expect(speech('speak', 990)).toBe(0);
  expect(speech('speak', 220, 0)).toBe(0);
});
