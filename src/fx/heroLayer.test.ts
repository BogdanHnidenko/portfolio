import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';
import { setHeroTarget } from './heroBridge';
import { createHeroLayer } from './heroLayer';

afterEach(() => {
  setHeroTarget(null);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/**
 * Перший екран із фейковими розмірами.
 * @returns корінь, заголовок і рамка фото
 */
function makeTarget() {
  // Елементи сцени
  const root = document.createElement('section');
  const name = document.createElement('h1'); // заголовок
  const photo = document.createElement('div'); // фото
  name.innerHTML = '<span data-hero-word="Hi"></span>';
  root.append(name, photo);
  root.getBoundingClientRect = () => ({ left: 0, top: 0, width: 40, height: 20 }) as DOMRect;
  return { root, name, photo };
}

describe('група першого екрана', () => {
  it('будує частинки з гліфів, малює, поки сцена на екрані, і прибирає мітку', async () => {
    vi.useFakeTimers();
    // Усі пікселі непрозорі
    const context = {
      fillText: vi.fn(),
      measureText: () => ({ fontBoundingBoxAscent: 10, fontBoundingBoxDescent: 2 }),
      getImageData: () => ({ data: new Uint8ClampedArray(40 * 20 * 4).fill(255) }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
    // Підроблений рендерер
    const renderer = { autoClear: true, render: vi.fn(), getPixelRatio: () => 1 };
    // Група під тестом
    const layer = createHeroLayer(renderer as unknown as WebGLRenderer, document.createElement('canvas'));
    layer.render(0);
    expect(renderer.render).not.toHaveBeenCalled();
    // Перший екран
    const target = makeTarget();
    setHeroTarget(target);
    await vi.advanceTimersByTimeAsync(10);
    expect(target.root).toHaveAttribute('data-gl');
    expect(context.fillText).toHaveBeenCalledWith('Hi', expect.any(Number), expect.any(Number));
    layer.updateColors();
    layer.render(16);
    expect(renderer.render).toHaveBeenCalledTimes(1);
    expect(renderer.autoClear).toBe(true);
    // Прокручено весь перший екран — нічого не малюємо
    vi.stubGlobal('scrollY', 100);
    layer.render(32);
    expect(renderer.render).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
    layer.dispose();
    expect(target.root).not.toHaveAttribute('data-gl');
  });
});
