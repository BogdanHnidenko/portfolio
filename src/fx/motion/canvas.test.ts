import { describe, expect, it, vi } from 'vitest';
import { arcState } from './arc';
import { createDust, drawDust, drawHorizon, drawOrbits, drawPulses, drawRing, PAL, sprite, type DrawEnv } from './canvas';
import { defaultGeometry } from './geometry';
import { chainPulse, createOrbits, createSphere, projectOrbit, updateOrbitSpread } from './orbits';

/**
 * Підроблений 2D-контекст: усі методи — шпигуни, градієнти вміють `addColorStop`.
 * @returns контекст і лічильник викликів `stroke`/`fill`/`drawImage`
 */
function fakeContext() {
  // Властивості, які присвоює код (lineWidth, globalAlpha тощо)
  const props: Record<string, unknown> = {};
  // Шпигуни методів за назвою
  const spies: Record<string, ReturnType<typeof vi.fn>> = {};
  // Проксі: метод — шпигун, градієнт — об'єкт з addColorStop
  const ctx = new Proxy(props, {
    /** Повертає збережену властивість або шпигуна-метод. */
    get(target, key: string) {
      if (key in target) return target[key];
      if (!spies[key]) spies[key] = vi.fn(() => (key.startsWith('create') ? { addColorStop: vi.fn() } : undefined));
      return spies[key];
    },
    /** Зберігає присвоєну властивість. */
    set(target, key: string, value) {
      target[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, spies };
}

/**
 * Оточення малювання з підробленим контекстом.
 * @param theme - тема
 * @returns оточення і шпигуни
 */
function makeEnv(theme: 'dark' | 'light' = 'dark') {
  // Підроблений контекст і шпигуни
  const { ctx, spies } = fakeContext();
  // Оточення малювання
  const fx: DrawEnv = { ctx, W: 1440, H: 900, theme, mobile: false, fine: true, parX: 0.2, parY: -0.1, ptr: { x: 700, y: 400, has: true }, curAng: 1, cometT0: 0 };
  return { fx, spies };
}

describe('малювання дуги', () => {
  // Типові виміри
  const geom = defaultGeometry(1440, 900);

  it.each(['dark', 'light'] as const)('кільце героя малюється в темі %s: обід, диск, комета й відблиск', (theme) => {
    // Оточення й шпигуни
    const { fx, spies } = makeEnv(theme);
    drawRing(fx, arcState(0, geom).ring, 3);
    expect(spies.ellipse?.mock.calls.length).toBeGreaterThan(10);
    expect(spies.arc).toHaveBeenCalled();
    expect(fx.ctx.globalCompositeOperation).toBe(PAL[theme].comp);
  });

  it('прозоре кільце не малюється', () => {
    // Оточення й шпигуни
    const { fx, spies } = makeEnv();
    drawRing(fx, { alpha: 0 }, 1);
    expect(spies.save).toBeUndefined();
  });

  it('велика дуга (лінія) малюється без диска й концентричних кіл', () => {
    // Оточення й шпигуни
    const { fx, spies } = makeEnv();
    drawRing(fx, arcState(2.2, geom).ring, 3);
    expect(spies.ellipse).toHaveBeenCalled();
    expect(spies.setLineDash).toBeUndefined();
  });

  it('горизонт повертає геометрію, а при нульовій прозорості — null', () => {
    // Оточення малювання
    const { fx } = makeEnv();
    expect(drawHorizon(fx, 0, 1)).toBeNull();
    expect(drawHorizon(fx, 1, 1)?.R).toBe(1440 * 1.7);
  });

  it('орбіти й імпульси малюються для розкритої сфери', () => {
    // Оточення й шпигуни
    const { fx, spies } = makeEnv();
    // Стан сцени «Стек»
    const A = arcState(10, geom);
    // Орбіти сфери
    const orbits = createOrbits();
    updateOrbitSpread(orbits, A.orb);
    // Стан сфери
    const sph = createSphere();
    chainPulse(sph, 0);
    // Проєкція сфери
    const proj = projectOrbit(A.orb, 0, 0)!;
    drawOrbits(fx, A.orb, proj, orbits, sph);
    expect(spies.stroke?.mock.calls.length).toBeGreaterThanOrEqual(42);
    drawPulses(fx, [{ x: 100, y: 100 }, { x: 200, y: 150 }, { x: 300, y: 100 }], sph, 1, 400, vi.fn());
    expect(spies.quadraticCurveTo).toHaveBeenCalled();
  });

  it('пил кладе спрайти, кешує їх і тримає частинки в межах екрана', () => {
    // Оточення й шпигуни
    const { fx, spies } = makeEnv();
    // Лічильник створених спрайтів
    const make = vi.fn(() => ({ getContext: () => null }) as unknown as HTMLCanvasElement);
    // Частинки пилу
    const dust = createDust(20, () => 0.5);
    for (let i = 0; i < 3; i++) drawDust(fx, dust, arcState(0, geom), null, 0.016, make);
    expect(spies.drawImage).toHaveBeenCalled();
    expect(make.mock.calls.length).toBeLessThanOrEqual(2);
    expect(dust.every((d) => d.x > -0.06 && d.x < 1.06)).toBe(true);
    expect(sprite('1,2,3', 0.4, make)).toBe(sprite('1,2,3', 0.4, make));
  });
});
