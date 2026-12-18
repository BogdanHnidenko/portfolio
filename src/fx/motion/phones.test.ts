import { describe, expect, it } from 'vitest';
import { PHONE_ORDER, phoneStates, placePhones } from './phones';

describe('phoneStates', () => {
  it('до сцени FieldQuote телефони невидимі', () => {
    // Стани на початку історії
    const st = phoneStates(0, false);
    expect(st.center.o).toBe(0);
    expect(st.left.o).toBe(0);
  });

  it('центральний телефон повернутий ребром, а потім екраном до глядача', () => {
    expect(phoneStates(5.3, false).center.ry).toBeGreaterThan(80);
    expect(phoneStates(7, false).center.ry).toBeCloseTo(0, 5);
  });

  it('віяло розкриває бічні телефони й повертає назад', () => {
    // Розкрите й згорнуте віяло
    const open = phoneStates(7.8, false);
    expect(open.left.dx).toBeCloseTo(-0.66, 5);
    expect(open.right.dx).toBeCloseTo(0.66, 5);
    expect(phoneStates(8.7, false).left.dx ?? 1).toBeCloseTo(0, 5);
  });

  it('фінальна композиція — розкрите віяло без прозорості', () => {
    // Нерухомий стан звичайного режиму
    const st = phoneStates(0, true);
    expect(st.center).toMatchObject({ fly: 1, o: 1, rz: 4, z: 32, lit: 1 });
    expect(st.left.dx).toBeCloseTo(-0.66, 5);
  });
});

describe('placePhones', () => {
  it('центральний вилітає зі стрілки й малий на старті польоту', () => {
    // Початок польоту
    const st = phoneStates(4.86, false);
    // Розміщення телефонів на початку польоту
    const place = placePhones(st, { pw: 200, cx: 1000, cy: 450, arrow: { x: 1300, y: 700 } }, null);
    expect(place.center.transform).toContain('scale(0.15');
    expect(Object.keys(place).sort()).toEqual([...PHONE_ORDER].sort());
  });

  it('паралакс додає поворот за курсором', () => {
    // Фінальні стани з паралаксом і без нього
    const st = phoneStates(0, true);
    // Ширина й центр сцени
    const box = { pw: 200, cx: 800, cy: 450 };
    // Положення без паралакса
    const still = placePhones(st, box, null).left.transform;
    // Положення з паралаксом
    const moved = placePhones(st, box, { x: 1, y: 0 }).left.transform;
    expect(moved).not.toBe(still);
  });
});
