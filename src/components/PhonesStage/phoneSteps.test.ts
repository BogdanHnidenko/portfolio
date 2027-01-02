import { describe, expect, it } from 'vitest';
import { isSteadyWheel, nearestStep, stepFromScroll, swipeDirection, zoneOf, type Points } from './phoneSteps';
import { buildSides } from './sides';

/** Точки фіксації для перевірок. */
const POINTS: Points = [100, 200, 300];

describe('phoneSteps', () => {
  it('зона: вище, всередині (разом із краями), нижче', () => {
    expect([99, 100, 300, 301].map((y) => zoneOf(y, POINTS))).toEqual([-1, 0, 0, 1]);
  });

  it('найближча точка', () => {
    expect([0, 160, 900].map((y) => nearestStep(y, POINTS))).toEqual([0, 1, 2]);
  });

  it('крок за прокруткою: вхід і не більше одного кроку', () => {
    expect(stepFromScroll({ zone: -1, step: 2 }, 250, POINTS)).toBe(0);
    expect(stepFromScroll({ zone: 1, step: 0 }, 150, POINTS)).toBe(2);
    expect(stepFromScroll({ zone: 0, step: 0 }, 290, POINTS)).toBe(1);
    expect(stepFromScroll({ zone: 0, step: 1 }, 176, POINTS)).toBe(0);
    expect(stepFromScroll({ zone: 0, step: 1 }, 210, POINTS)).toBe(1);
  });

  it('колесо без пауз: лише сильні події без спаду', () => {
    expect(isSteadyWheel([40, 40, 50])).toBe(true);
    expect(isSteadyWheel([80, 60, 40])).toBe(false);
    expect(isSteadyWheel([10, 20, 30])).toBe(false);
    expect(isSteadyWheel([50, 50])).toBe(false);
  });

  it('напрямок свайпу', () => {
    expect(swipeDirection(-40, 0)).toBe(1);
    expect(swipeDirection(40, 0)).toBe(-1);
    expect(swipeDirection(39, 0)).toBe(0);
    expect(swipeDirection(60, 40)).toBe(0);
  });

  it('корпус має 28 граней і три кнопки', () => {
    // Усі грані корпуса
    const sides = buildSides();
    expect(sides).toHaveLength(28);
    expect(sides.flatMap((item) => item.keys)).toHaveLength(3);
  });
});
