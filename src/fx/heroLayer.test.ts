import { afterEach, describe, expect, it, vi } from 'vitest';
import { Texture, type Points, type Scene, type ShaderMaterial, type Vector2, type WebGLRenderer } from 'three';
import { setHeroTarget } from './heroBridge';
import { createHeroLayer } from './heroLayer';

// Керований завантажувач: тест сам вирішує, коли «прийшло» фото
const loader = vi.hoisted(() => ({ done: null as null | ((texture: unknown) => void), texture: null as unknown }));

vi.mock('three', async (importOriginal) => {
  // Справжній three.js, підмінено лише завантажувач
  const three = await importOriginal<typeof import('three')>();
  return {
    ...three,
    TextureLoader: class {
      /**
       * Запамʼятовує колбек замість мережевого запиту.
       * @param _url - адреса фото
       * @param onLoad - колбек готової текстури
       * @returns порожня текстура
       */
      load(_url: string, onLoad: (texture: unknown) => void) {
        loader.done = onLoad;
        loader.texture = new three.Texture();
        return loader.texture;
      }
    },
  };
});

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

describe('фото з частинок', () => {
  /**
   * Готує групу з побудованим іменем і рамкою фото 40×60.
   * @returns група, рендерер, ціль і функція читання поля фото
   */
  async function setup() {
    vi.useFakeTimers();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillText: vi.fn(),
      measureText: () => ({ fontBoundingBoxAscent: 10, fontBoundingBoxDescent: 2 }),
      getImageData: () => ({ data: new Uint8ClampedArray(40 * 20 * 4).fill(255) }),
    } as unknown as CanvasRenderingContext2D);
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('hover: hover') }));
    // Підроблений рендерер
    const renderer = { autoClear: true, render: vi.fn(), getPixelRatio: () => 1 };
    // Полотно, група під тестом і перший екран
    const canvas = document.createElement('canvas');
    const layer = createHeroLayer(renderer as unknown as WebGLRenderer, canvas); // група
    const target = makeTarget(); // елементи сцени
    target.photo.getBoundingClientRect = () => ({ left: 0, top: 0, width: 40, height: 60 }) as DOMRect;
    setHeroTarget(target);
    await vi.advanceTimersByTimeAsync(10);
    /**
     * Дістає поле фото з останнього намальованого кадру.
     * @returns точки фото
     */
    const field = () =>
      (renderer.render.mock.lastCall?.[0] as Scene).getObjectByName('photo') as Points & { material: ShaderMaterial };
    return { layer, renderer, target, canvas, field };
  }

  afterEach(() => vi.unstubAllGlobals());

  it('чекає на фото, потім ховає DOM-копію й розкидає пікселі лише доки курсор у вікні', async () => {
    // Оточення
    const { layer, target, field } = await setup();
    layer.render(0);
    expect(field().visible).toBe(false);
    expect(target.root).not.toHaveAttribute('data-gl-photo');
    loader.done?.(Object.assign(new Texture(), { image: { width: 1024, height: 1536 } }));
    layer.render(16);
    expect(field().visible).toBe(true);
    expect(target.root).toHaveAttribute('data-gl-photo');
    // Сила відштовхування
    const push = field().material.uniforms.uPush!;
    expect(push.value).toBe(0);
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 5, clientY: 5 }));
    layer.render(32);
    // Сила, поки курсор у вікні
    const pushed = push.value as number;
    expect(pushed).toBeGreaterThan(0);
    // Перехід між елементами — не вихід із вікна
    window.dispatchEvent(new MouseEvent('pointerout', { relatedTarget: document.body }));
    layer.render(48);
    expect(push.value).toBeGreaterThan(pushed);
    // Сила перед виходом
    const before = push.value as number;
    window.dispatchEvent(new MouseEvent('pointerout'));
    layer.render(64);
    expect(push.value).toBeLessThan(before);
    layer.dispose();
    expect(target.root).not.toHaveAttribute('data-gl-photo');
  });

  it('dispose звільняє поле й текстуру, а пізнє завантаження ігнорується', async () => {
    // Оточення
    const { layer } = await setup();
    // Шпигун за текстурою
    const disposed = vi.spyOn(loader.texture as Texture, 'dispose');
    layer.dispose();
    expect(disposed).toHaveBeenCalledTimes(1);
    // Текстура, що прийшла після знищення
    const late = new Texture();
    loader.done?.(late);
    expect(late.flipY).toBe(true);
  });

  it('імʼя й фото мають одну силу відштовхування, яка спадає після виходу курсора', async () => {
    // Оточення
    const { layer, renderer, field } = await setup();
    loader.done?.(Object.assign(new Texture(), { image: { width: 1024, height: 1536 } }));
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 5, clientY: 5 }));
    layer.render(0);
    // Частинки імені — єдині інші точки сцени
    const name = (renderer.render.mock.lastCall?.[0] as Scene).children.find(
      (child) => child.name !== 'photo',
    ) as Points & { material: ShaderMaterial };
    // Сила імені
    const push = name.material.uniforms.uPush!;
    expect(field().material.uniforms.uPush).toBe(push);
    // Сила, поки курсор у вікні
    const before = push.value as number;
    window.dispatchEvent(new MouseEvent('pointerout'));
    layer.render(16);
    expect(push.value).toBeLessThan(before);
    layer.dispose();
  });

  it('переводить у NDC через CSS-розмір полотна, а не через буфер', async () => {
    // Оточення: полотно вужче за вікно на смугу прокрутки
    const { layer, canvas, field } = await setup();
    vi.spyOn(canvas, 'clientWidth', 'get').mockReturnValue(1009);
    vi.spyOn(canvas, 'clientHeight', 'get').mockReturnValue(700);
    loader.done?.(Object.assign(new Texture(), { image: { width: 1024, height: 1536 } }));
    layer.render(0);
    expect((field().material.uniforms.uBuffer!.value as Vector2).toArray()).toEqual([1009, 700]);
    layer.dispose();
  });

  it.each([
    ['#f6f6f4', 1],
    ['#08090d', 0],
  ])('фон %s: фото світлої теми малюється позитивом (uLight = %i)', async (bg, light) => {
    // Оточення
    const { layer, canvas, field } = await setup();
    document.body.append(canvas);
    // Спершу інша тема: перемикання наживо має перечитати ознаку
    canvas.style.setProperty('--bg', light ? '#08090d' : '#f6f6f4');
    layer.updateColors();
    canvas.style.setProperty('--bg', bg);
    layer.updateColors();
    layer.render(0);
    expect(field().material.uniforms.uLight!.value).toBe(light);
    layer.dispose();
    canvas.remove();
  });
});
