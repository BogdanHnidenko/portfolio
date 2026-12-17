import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAvatar } from './createAvatar';

// portrait.ts створює Path2D ще під час імпорту, а jsdom його не має
vi.hoisted(() => {
  vi.stubGlobal('Path2D', class {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * Створює персонажа з фальшивими canvas і зображеннями.
 * @returns персонаж і список створених зображень
 */
function setup() {
  // Усі створені зображення
  const images: { src: string; decode: () => Promise<void> }[] = [];
  vi.stubGlobal(
    'Image',
    class {
      src = '';
      decode = vi.fn(() => Promise.resolve());
      /** Запамʼятовує себе для перевірок. */
      constructor() {
        images.push(this);
      }
    },
  );
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  // Canvas із порожнім контекстом: малювання без завантажених зображень не викликається
  const canvas = document.createElement('canvas');
  vi.spyOn(canvas, 'getContext').mockReturnValue({} as CanvasRenderingContext2D);
  return { avatar: createAvatar(canvas)!, images };
}

describe('preload', () => {
  it('декодує позу один раз, і вибір бере той самий малюнок', async () => {
    // Персонаж і малюнки, які він запитав
    const { avatar, images } = setup();
    await avatar.preload('bye');
    expect(images).toHaveLength(2);
    expect(images[1].src).toContain('bye');
    expect(images[1].decode).toHaveBeenCalled();
    avatar.playGesture('bye');
    await avatar.preload('bye');
    expect(images).toHaveLength(2);
    avatar.dispose();
  });

  it('після dispose нічого не вантажить', async () => {
    // Персонаж і малюнки, які він запитав
    const { avatar, images } = setup();
    avatar.dispose();
    await avatar.preload('bye');
    expect(images).toHaveLength(1);
  });
});
