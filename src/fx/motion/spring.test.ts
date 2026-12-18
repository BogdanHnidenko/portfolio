import { describe, expect, it } from 'vitest';
import { clamp, easeIO, easeOut, lerp, smooth, win } from './ease';
import { Spring, springCurve } from './spring';

describe('Spring', () => {
  it('тягнеться до цілі й заспокоюється', () => {
    // Пружина паралакса з макета
    const sp = new Spring(90, 14);
    sp.t = 1;
    for (let i = 0; i < 240; i++) sp.step(1 / 60);
    expect(sp.x).toBeCloseTo(1, 3);
    expect(sp.isSettled()).toBe(true);
  });

  it('при слабкому демпфуванні перелітає ціль', () => {
    // Пружина кнопок із легким перельотом
    const sp = new Spring(190, 15);
    sp.t = 1;
    // Найбільше положення за час руху
    let peak = 0;
    for (let i = 0; i < 120; i++) peak = Math.max(peak, sp.step(1 / 60));
    expect(peak).toBeGreaterThan(1);
  });

  it('великий крок кадру не розганяє пружину', () => {
    // Пружина, якій дали «зависання» кадру 0.5 с
    const sp = new Spring(150, 14);
    sp.t = 10;
    sp.step(0.5);
    expect(Number.isFinite(sp.x)).toBe(true);
    expect(Math.abs(sp.x)).toBeLessThan(30);
  });
});

describe('springCurve', () => {
  it('будує linear() від 0 до 1 і час заспокоєння', () => {
    // Крива пружини кнопок
    const curve = springCurve(190, 15);
    expect(curve.css.startsWith('linear(0,')).toBe(true);
    expect(curve.css.endsWith(',1)')).toBe(true);
    expect(curve.ms).toBeGreaterThan(200);
    expect(curve.ms).toBeLessThan(2000);
  });

  it('м’якша пружина заспокоюється довше', () => {
    expect(springCurve(60, 6).ms).toBeGreaterThan(springCurve(300, 30).ms);
  });
});

describe('ease', () => {
  it('межі кривих: 0 → 0, 1 → 1', () => {
    for (const f of [smooth, easeOut, easeIO]) {
      expect(f(0)).toBeCloseTo(0, 6);
      expect(f(1)).toBeCloseTo(1, 6);
    }
  });

  it('win, clamp і lerp', () => {
    expect(win(5, 4, 6)).toBe(0.5);
    expect(win(0, 4, 6)).toBe(0);
    expect(win(9, 4, 6)).toBe(1);
    expect(clamp(3, 0, 2)).toBe(2);
    expect(lerp(10, 20, 0.25)).toBe(12.5);
  });
});
