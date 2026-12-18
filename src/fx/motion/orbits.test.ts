import { describe, expect, it } from 'vitest';
import { chainPulse, createOrbits, createSphere, holdTarget, LINKS, linkPoint, linkPulse, NORB, orbitPt, placeTech, projectOrbit, PULSE_MS, pulseProgress, stepSphere, TECH, techVisibility, updateOrbitSpread } from './orbits';

describe('орбіти', () => {
  it('створює 21 орбіту з чергуванням напрямку', () => {
    // Усі орбіти
    const orbits = createOrbits();
    expect(orbits).toHaveLength(NORB);
    expect(Math.sign(orbits[1]?.spin ?? 0)).toBe(1);
    expect(Math.sign(orbits[2]?.spin ?? 0)).toBe(-1);
  });

  it('точка орбіти лежить на сфері заданого радіуса', () => {
    // Розкрита орбіта з поворотами сфери
    const orbits = createOrbits();
    updateOrbitSpread(orbits, { alpha: 1, spread: 1 });
    // Точка в просторі
    const p = orbitPt(orbits[5]!, 1.2, 100, 0.7, 0.3);
    expect(Math.hypot(p[0], p[1], p[2])).toBeCloseTo(100, 3);
  });

  it('розкриття 0 складає всі орбіти в одну площину', () => {
    // Орбіти сфери
    const orbits = createOrbits();
    updateOrbitSpread(orbits, { alpha: 1, spread: 0 });
    expect(orbits.every((o) => o.spreadK === 0 && o.alpha === Math.PI / 2)).toBe(true);
  });

  it('технології відповідають 8 назвам стеку, а звʼязки посилаються на існуючі', () => {
    expect(TECH).toHaveLength(8);
    expect(LINKS.every(([a, b]) => a < TECH.length && b < TECH.length)).toBe(true);
  });

  it('мітки показуються лише у вікні сцени 05', () => {
    expect(techVisibility(9).on).toBe(false);
    expect(techVisibility(10.1).fade).toBeCloseTo(1, 5);
    expect(techVisibility(10.55).on).toBe(true);
    expect(techVisibility(10.7).on).toBe(false);
  });
});

describe('сфера', () => {
  it('сповільнюється, коли курсор над нею, і повертається до швидкості 1', () => {
    // Сфера і орбіти
    const sph = createSphere();
    // Орбіти сфери
    const orbits = createOrbits();
    // Спільні вхідні дані кадру
    const base = { dt: 1 / 60, fine: true, nx: 0, ny: 0, orbAlpha: 0, nowMs: 0 };
    for (let i = 0; i < 120; i++) stepSphere(sph, orbits, { ...base, overSphere: true });
    expect(sph.speed).toBeLessThan(0.3);
    for (let i = 0; i < 240; i++) stepSphere(sph, orbits, { ...base, overSphere: false });
    expect(sph.speed).toBeGreaterThan(0.95);
  });

  it('автоімпульс стартує ланцюгом React → Next.js → TypeScript → Node.js', () => {
    // Сфера, яка показана повністю
    const sph = createSphere();
    // Орбіти сфери
    const orbits = createOrbits();
    stepSphere(sph, orbits, { dt: 2.5, fine: false, nx: 0, ny: 0, overSphere: false, orbAlpha: 1, nowMs: 1000 });
    expect(sph.pulses.map((p) => [p.a, p.b])).toEqual([
      [0, 1],
      [1, 2],
      [2, 5],
    ]);
    expect(sph.pulses[1]?.t0).toBe(1000 + PULSE_MS);
  });

  it('імпульси технології йдуть по черзі від неї', () => {
    // Сфера після наведення на TypeScript (індекс 2)
    const sph = createSphere();
    linkPulse(sph, 2, 0);
    expect(sph.pulses.length).toBeGreaterThan(1);
    expect(sph.pulses.every((p) => p.a === 2)).toBe(true);
    expect(sph.pulses.map((p) => p.t0)).toEqual(sph.pulses.map((_, k) => k * 520));
  });

  it('голова імпульсу рухається від 0 до 1 і зникає після завершення', () => {
    // Один імпульс
    const sph = createSphere();
    chainPulse(sph, 0);
    // Перший імпульс ланцюга
    const p = sph.pulses[0]!;
    expect(pulseProgress(-1, p)).toBeNull();
    expect(pulseProgress(PULSE_MS / 2, p)).toBeCloseTo(0.5, 5);
    expect(pulseProgress(PULSE_MS * 1.3, p)).toBeNull();
  });

  it('утримана мітка повертає сферу до неї', () => {
    // Сфера з утриманою технологією
    const sph = createSphere();
    // Орбіти сфери
    const orbits = createOrbits();
    updateOrbitSpread(orbits, { alpha: 1, spread: 1 });
    sph.hold = 1;
    // Цільові кути повороту
    const target = holdTarget(sph, orbits);
    expect(Number.isFinite(target.yaw)).toBe(true);
    expect(Number.isFinite(target.pitch)).toBe(true);
  });

  it('розкладка мітки: ближчі — прозоріші менше, невидимий шар не інтерактивний', () => {
    // Проєкція повністю розкритої сфери
    const proj = projectOrbit({ alpha: 1, spread: 1, k: 0, cx: 500, cy: 400, R: 150 }, 0, 0)!;
    // Стан сфери
    const sph = createSphere();
    // Орбіти сфери
    const orbits = createOrbits();
    updateOrbitSpread(orbits, { alpha: 1, spread: 1 });
    // Розкладка видимої мітки
    const shown = placeTech(sph, orbits, proj, 0, 1);
    expect(shown.interactive).toBe(true);
    expect(shown.opacity).toBeGreaterThan(0.2);
    expect(placeTech(sph, orbits, proj, 0, 0.2).interactive).toBe(false);
  });

  it('точка звʼязку на кінцях збігається з мітками', () => {
    expect(linkPoint({ x: 0, y: 0 }, { x: 100, y: 0 }, 0)).toEqual({ x: 0, y: 0 });
    expect(linkPoint({ x: 0, y: 0 }, { x: 100, y: 0 }, 1)).toEqual({ x: 100, y: 0 });
  });
});
