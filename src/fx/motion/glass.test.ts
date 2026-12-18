import { describe, expect, it } from 'vitest';
import { createGlass, orbitKeyframes, stepGlass } from './glass';

describe('stepGlass', () => {
  it('перший крок ставить таблетку на пункт без польоту', () => {
    // Стан і результат першого кроку
    const st = createGlass();
    // Результат першого кроку
    const f = stepGlass(st, [100, 180], 1 / 60);
    expect(f.left).toBeCloseTo(100);
    expect(f.width).toBeCloseTo(80);
    expect(f.moving).toBe(false);
  });

  it('до нового пункту краї доганяють по-різному: передній швидший, ширина тимчасово росте', () => {
    // Стан, що стоїть на першому пункті
    const st = createGlass();
    stepGlass(st, [0, 80], 1 / 60);
    // Кілька кадрів руху до пункту праворуч
    let wide = 0;
    for (let i = 0; i < 8; i++) wide = Math.max(wide, stepGlass(st, [200, 280], 1 / 60).width);
    expect(wide).toBeGreaterThan(80);
  });

  it('за кілька секунд заспокоюється точно на пункті', () => {
    // Стан і довгий рух
    const st = createGlass();
    stepGlass(st, [0, 80], 1 / 60);
    // Результат кроку до нового пункту
    let f = stepGlass(st, [200, 300], 1 / 60);
    for (let i = 0; i < 300; i++) f = stepGlass(st, [200, 300], 1 / 60);
    expect(f.left).toBeCloseTo(200, 1);
    expect(f.width).toBeCloseTo(100, 1);
    expect(f.moving).toBe(false);
  });

  it('у спокійному режимі розтягу немає: ширина не перевищує більшу з двох ширин пунктів', () => {
    // Стан спокійного режиму
    const st = createGlass();
    stepGlass(st, [0, 80], 1 / 60, true);
    // Найбільша зафіксована ширина таблетки
    let wide = 0;
    for (let i = 0; i < 60; i++) wide = Math.max(wide, stepGlass(st, [200, 280], 1 / 60, true).width);
    expect(wide).toBeLessThan(95);
  });
});

describe('orbitKeyframes', () => {
  it('коло починається й закінчується в одній точці', () => {
    // Кадри кола
    const k = orbitKeyframes(15, 40);
    expect(k).toHaveLength(41);
    expect(k[0].transform).toBe('translate(0.00px,0.00px)');
    expect(k[40].transform).toBe('translate(-0.00px,0.00px)');
    expect(k[0].offset).toBe(0);
    expect(k[40].offset).toBe(1);
  });

  it('на половині кола крапка на діаметрі вище старту', () => {
    // Середній кадр
    const k = orbitKeyframes(15, 40);
    expect(k[20].transform).toContain(',-30.00px');
  });
});
