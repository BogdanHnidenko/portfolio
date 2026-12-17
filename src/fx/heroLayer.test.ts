import { afterEach, describe, expect, it, vi } from 'vitest';
import { Texture, type Points, type Scene, type ShaderMaterial, type Vector2, type WebGLRenderer } from 'three';
import { PHOTO_MASK_SRC, PHOTO_SRC } from '../data/contacts';
import { setHeroTarget } from './heroBridge';
import { createHeroLayer } from './heroLayer';

// Керований завантажувач: тест сам вирішує, коли «прийшло» фото
const loader = vi.hoisted(() => ({
  done: new Map<string, (texture: unknown) => void>(), // колбеки за адресою
  textures: [] as unknown[], // створені текстури
}));

vi.mock('three', async (importOriginal) => {
  // Справжній three.js, підмінено лише завантажувач
  const three = await importOriginal<typeof import('three')>();
  return {
    ...three,
    TextureLoader: class {
      /**
       * Запамʼятовує колбек замість мережевого запиту.
       * @param url - адреса зображення
       * @param onLoad - колбек готової текстури
       * @returns порожня текстура
       */
      load(url: string, onLoad: (texture: unknown) => void) {
        loader.done.set(url, onLoad);
        // Порожня текстура цього запиту
        const texture = new three.Texture();
        loader.textures.push(texture);
        return texture;
      }
    },
  };
});

/**
 * Віддає завантажену текстуру за однією з адрес.
 * @param url - адреса зображення
 * @param texture - текстура, що «прийшла»
 */
function arrive(url: string, texture: Texture = Object.assign(new Texture(), { image: { width: 1024, height: 1536 } })) {
  loader.done.get(url)?.(texture);
}

/** Віддає і фото, і маску вирізу. */
function arriveBoth() {
  arrive(PHOTO_SRC);
  arrive(PHOTO_MASK_SRC);
}

afterEach(() => {
  loader.done.clear();
  loader.textures.length = 0;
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
    arriveBoth();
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

  it.each([
    ['фото', PHOTO_SRC],
    ['маска', PHOTO_MASK_SRC],
  ])('поки прийшло лише одне (%s), поле приховане і DOM-фото видно', async (_label, url) => {
    // Оточення
    const { layer, target, field } = await setup();
    arrive(url);
    layer.render(0);
    expect(field().visible).toBe(false);
    expect(target.root).not.toHaveAttribute('data-gl-photo');
    layer.dispose();
  });

  it('dispose звільняє поле й обидві текстури, а пізнє завантаження ігнорується', async () => {
    // Оточення
    const { layer } = await setup();
    // Шпигуни за текстурами фото й маски
    const spies = (loader.textures as Texture[]).map((texture) => vi.spyOn(texture, 'dispose'));
    expect(spies).toHaveLength(2);
    layer.dispose();
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1);
    // Текстури, що прийшли після знищення
    for (const url of [PHOTO_SRC, PHOTO_MASK_SRC]) {
      // Пізня текстура
      const late = new Texture();
      arrive(url, late);
      expect(late.flipY).toBe(true);
    }
  });

  it('імʼя й фото мають одну силу відштовхування, яка спадає після виходу курсора', async () => {
    // Оточення
    const { layer, renderer, field } = await setup();
    arriveBoth();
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
    arriveBoth();
    layer.render(0);
    expect((field().material.uniforms.uBuffer!.value as Vector2).toArray()).toEqual([1009, 700]);
    layer.dispose();
  });

  it('оновлює координати й розміри поля за рамкою після зміни вікна', async () => {
    // Рамка відображає фактичне положення DOM-маски
    const { layer, target, field } = await setup();
    target.photo.getBoundingClientRect = () => ({ left: 100, top: 62, width: 40, height: 60 }) as DOMRect;
    arriveBoth();
    layer.render(0);
    expect((field().material.uniforms.uOrigin!.value as Vector2).toArray()).toEqual([100, 62]);
    expect((field().material.uniforms.uFrame!.value as Vector2).toArray()).toEqual([40, 60]);
    target.photo.getBoundingClientRect = () => ({ left: 80, top: 30, width: 50, height: 70 }) as DOMRect;
    window.dispatchEvent(new Event('resize'));
    layer.render(16);
    expect((field().material.uniforms.uOrigin!.value as Vector2).toArray()).toEqual([80, 30]);
    expect((field().material.uniforms.uFrame!.value as Vector2).toArray()).toEqual([50, 70]);
    layer.dispose();
  });

  it('відсвіт фото бере --accent2 теми і оновлюється при перемиканні наживо', async () => {
    // Оточення
    const { layer, canvas, field } = await setup();
    document.body.append(canvas);
    arriveBoth();
    canvas.style.setProperty('--accent2', '#ff7a45');
    layer.updateColors();
    canvas.style.setProperty('--accent2', '#f2683a');
    layer.updateColors();
    layer.render(0);
    // Канали відсвіту в шейдері фото
    const warm = field().material.uniforms.uWarm!.value as { x: number };
    expect(warm.x).toBeCloseTo(0xf2 / 255);
    layer.dispose();
    canvas.remove();
  });
});
