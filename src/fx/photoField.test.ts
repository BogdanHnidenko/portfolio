import { describe, expect, it, vi } from 'vitest';
import { Vector2, Vector3 } from 'three';
import { createPhotoField, photoGrid } from './photoField';
import { photoParticleCount } from './sceneConfig';

/**
 * Поле фото з порожніми спільними значеннями.
 * @returns поле під тестом
 */
function makeField() {
  return createPhotoField({
    uTime: { value: 0 },
    uRatio: { value: 2 },
    uMouse: { value: new Vector2() },
    uPush: { value: 0 },
    uWarm: { value: new Vector3() },
    uCool: { value: new Vector3() },
  });
}

/**
 * Рамка фото заданого розміру.
 * @param width - ширина, CSS-px
 * @param height - висота, CSS-px
 * @returns прямокутник із дробовою позицією
 */
function frame(width: number, height: number) {
  return { left: 10.3, top: 20.6, width, height } as DOMRect;
}

describe('сітка частинок фото', () => {
  it('ліміт частинок залежить від ширини вікна', () => {
    expect([photoParticleCount(1440), photoParticleCount(900), photoParticleCount(390)]).toEqual([24000, 14000, 8000]);
  });

  it.each([
    [980, 1430, 2, 24000],
    [585, 700, 1.5, 8000],
    [4000, 4000, 2, 24000],
    [1001, 1001, 1, 100],
  ])('рамка %i×%i вкрита повністю і в межах ліміту', (width, height, ratio, budget) => {
    // Підібрана сітка
    const { cell, cols, rows } = photoGrid(width, height, ratio, budget);
    expect(Number.isInteger(cell)).toBe(true);
    expect(cols * rows).toBeLessThanOrEqual(budget);
    expect(cols * cell).toBeGreaterThanOrEqual(width);
    expect(rows * cell).toBeGreaterThanOrEqual(height);
  });

  it('мала рамка не дробиться дрібніше за 3 CSS-px', () => {
    expect(photoGrid(120, 60, 2, 24000)).toEqual({ cell: 6, cols: 20, rows: 10 });
  });

  it('стає на цілі пікселі, обрізає кадр і перебудовує буфери лише після зміни розміру', () => {
    // Поле під тестом
    const field = makeField();
    // Портретне зображення 2:3
    const image = { width: 1024, height: 1536 };
    field.place(frame(60, 30), image, 2);
    // Перший набір клітинок
    const first = field.points.geometry.getAttribute('position');
    expect(first.count).toBe(20 * 10);
    expect(field.uniforms.uOrigin.value.toArray()).toEqual([21, 41]);
    expect(field.uniforms.uFrame.value.toArray()).toEqual([120, 60]);
    expect(field.uniforms.uScale.value.x).toBe(1);
    expect(field.uniforms.uScale.value.y).toBeCloseTo(1 / 3);
    field.place(frame(60, 30), image, 2);
    expect(field.points.geometry.getAttribute('position')).toBe(first);
    field.place(frame(30, 90), image, 2);
    expect(field.points.geometry.getAttribute('position').count).toBe(10 * 30);
    expect(field.uniforms.uScale.value.x).toBeCloseTo(0.5);
    expect(field.uniforms.uScale.value.y).toBe(1);
  });

  it('dispose звільняє геометрію й матеріал', () => {
    // Поле під тестом
    const field = makeField();
    // Шпигуни за звільненням
    const geometry = vi.spyOn(field.points.geometry, 'dispose');
    const material = vi.spyOn(field.points.material, 'dispose'); // матеріал
    field.dispose();
    expect(geometry).toHaveBeenCalledTimes(1);
    expect(material).toHaveBeenCalledTimes(1);
  });
});
