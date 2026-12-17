// WebGL-група першого екрана: імʼя з частинок і кольорове фото з частинок-пікселів.
// Координати сцени — CSS-пікселі вʼюпорта. Імпортується лише зі scene.ts (той самий лінивий чанк).
import {
  BufferAttribute,
  BufferGeometry,
  OrthographicCamera,
  Points,
  Scene,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { PHOTO_MASK_SRC, PHOTO_SRC } from '../data/contacts';
import { parseCssColor } from './color';
import { subscribeHero, type HeroTarget } from './heroBridge';
import { clamp } from './math';
import { FINE_POINTER_QUERY, matchesMedia, REDUCED_MOTION_QUERY } from './media';
import { createPhotoField } from './photoField';
import { GATHER_MS, GATHER_WAVE_MS, heroParticleCount } from './sceneConfig';

/** Крок семплінгу гліфів, px. */
const SAMPLE_STEP = 3;
/** Тривалість збирання разом із хвилею, мс (для ефектів, що не мають зупинятись раніше). */
const GATHER_DONE_MS = 1e7;
/** Частка відстані до курсора за кадр. */
const MOUSE_LERP = 0.12;
/** Затримка перерахунку після зміни розміру чи мови, мс. */
const REBUILD_MS = 200;
/** Ширина, до якої фото лежить тлом на всю ширину, px. */
const NARROW_WIDTH = 900;

/** Вершини частинок: збирання, розсипання за прокруткою і відштовхування від курсора. */
const POINT_VERTEX = `
  attribute vec2 aStart;
  attribute vec4 aSeed;
  attribute float aKind;
  uniform float uTime;
  uniform float uProgress;
  uniform float uRatio;
  uniform float uPush;
  uniform vec2 uOrigin;
  uniform vec2 uCenter;
  uniform vec2 uMouse;
  varying float vKind;
  varying float vAlpha;
  void main() {
    float t = clamp((uTime - aSeed.z) / ${GATHER_MS}.0, 0.0, 1.0);
    float eased = t >= 1.0 ? 1.0 : 1.0 - pow(2.0, -10.0 * t);
    vec2 pos = mix(aStart, position.xy, eased);
    float scatter = pow(uProgress, 1.4);
    pos += aSeed.xy * scatter * 520.0 + (pos - uCenter) * scatter * 0.35;
    vec2 screen = pos + uOrigin;
    vec2 away = screen - uMouse;
    float push = smoothstep(110.0, 40.0, length(away)) * uPush;
    screen += normalize(away + 0.001) * push * 46.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(screen, 0.0, 1.0);
    gl_PointSize = 3.4 * uRatio * (1.0 + scatter);
    vKind = aKind;
    vAlpha = aSeed.w * clamp(1.0 - 1.2 * uProgress, 0.0, 1.0);
  }
`;

/** Кругла точка одного з трьох кольорів теми. */
const POINT_FRAGMENT = `
  uniform vec3 uText;
  uniform vec3 uWarm;
  uniform vec3 uCool;
  varying float vKind;
  varying float vAlpha;
  void main() {
    if (length(gl_PointCoord - 0.5) > 0.5) discard;
    gl_FragColor = vec4(vKind < 0.5 ? uText : (vKind < 1.5 ? uWarm : uCool), vAlpha);
  }
`;

/** Керування групою першого екрана. */
export interface HeroLayer {
  /** Малює групу поверх уже намальованого кадру */
  render: (now: number) => void;
  /** Перечитує кольори теми */
  updateColors: () => void;
  /** Знімає слухачів і звільняє ресурси */
  dispose: () => void;
}

/**
 * Створює групу першого екрана. Нічого не малює, поки немає цілі або перший екран прокручено.
 * @param renderer - наявний рендерер сцени
 * @param canvas - його полотно
 * @returns керування групою
 */
export function createHeroLayer(renderer: WebGLRenderer, canvas: HTMLCanvasElement): HeroLayer {
  // Окрема сцена в пікселях вʼюпорта
  const scene = new Scene();
  // Камера з віссю Y донизу
  const camera = new OrthographicCamera(0, 1, 0, 1, -10, 10);
  // Значення шейдера частинок
  const uniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uRatio: { value: 1 },
    uPush: { value: 0 },
    uOrigin: { value: new Vector2() },
    uCenter: { value: new Vector2() },
    uMouse: { value: new Vector2(-999, -999) },
    uText: { value: new Vector3() },
    uWarm: { value: new Vector3() },
    uCool: { value: new Vector3() },
  };
  // Матеріал і геометрія частинок
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: POINT_VERTEX,
    fragmentShader: POINT_FRAGMENT,
    transparent: true,
    depthTest: false,
  });
  const geometry = new BufferGeometry(); // заповнюється при побудові імені
  // Частинки імені
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 1;
  points.visible = false;
  scene.add(points);
  // Фото з частинок
  const photo = createPhotoField(uniforms);
  scene.add(photo.points);

  // Поточний перший екран
  let target: HeroTarget | null = null;
  // Коли почалося збирання
  let gatherStart: number | null = null;
  // Чи вже пройшов семплінг імені: фото збирається тією ж хвилею, тож чекає на нього
  let built = false;
  // Чи вже збирали імʼя для цієї цілі (перерахунок не повторює збирання)
  let gathered = false;
  // Таймер перерахунку
  let timer = 0;
  // Чи групу вже знищено
  let disposed = false;
  // Курсор у вікні (ціль згладжування)
  const mouse = new Vector2(-999, -999);
  // Чи є точний вказівник і чи просить система менше руху
  const fine = matchesMedia(FINE_POINTER_QUERY);
  const reduced = matchesMedia(REDUCED_MOTION_QUERY); // без збирання
  // Чи курсор у вікні: коли вийшов, частинки повертаються
  let inside = false;

  // Завантажувач фото й маски
  const loader = new TextureLoader();
  /**
   * Вантажить текстуру поля фото; доки немає обох, лишається DOM-фото.
   * @param url - адреса зображення
   * @param uniform - значення шейдера, що отримає готову текстуру
   * @returns текстура, яку треба звільнити разом із групою
   */
  const loadTexture = (url: string, uniform: { value: Texture | null }) =>
    loader.load(url, (loaded) => {
      if (disposed) return;
      loaded.flipY = false;
      loaded.needsUpdate = true;
      uniform.value = loaded;
    });
  // Текстури фото та маски вирізу
  const textures = [
    loadTexture(PHOTO_SRC, photo.uniforms.uMap),
    loadTexture(PHOTO_MASK_SRC, photo.uniforms.uMask),
  ];

  /** Семплить гліфи імені в точки. */
  const build = () => {
    if (!target) return;
    // Прямокутник сцени
    const rootRect = target.root.getBoundingClientRect();
    // Розміри полотна семплінгу
    const width = Math.round(rootRect.width);
    const height = Math.round(rootRect.height); // висота сцени
    // Допоміжне полотно
    const sample = document.createElement('canvas');
    sample.width = width;
    sample.height = height;
    // Його контекст
    const context = sample.getContext('2d', { willReadFrequently: true });
    if (!context || width < 1 || height < 1) return;
    // Шрифт заголовка
    const style = getComputedStyle(target.name);
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
    context.fillStyle = '#fff';
    for (const word of target.name.querySelectorAll<HTMLElement>('[data-hero-word]')) {
      // Положення слова в сцені
      const rect = word.getBoundingClientRect();
      // Метрики шрифту для базової лінії
      const metrics = context.measureText(word.dataset.heroWord ?? '');
      // Висота гліфів шрифту
      const ascent = metrics.fontBoundingBoxAscent;
      const descent = metrics.fontBoundingBoxDescent; // нижні виносні
      context.fillText(
        word.dataset.heroWord ?? '',
        rect.left - rootRect.left,
        rect.top - rootRect.top + (rect.height - ascent - descent) / 2 + ascent,
      );
    }
    // Пікселі полотна
    const data = context.getImageData(0, 0, width, height).data;
    // Усі точки всередині гліфів
    const found: [number, number][] = [];
    for (let y = 0; y < height; y += SAMPLE_STEP) {
      for (let x = 0; x < width; x += SAMPLE_STEP) {
        if ((data[(y * width + x) * 4 + 3] ?? 0) > 127) found.push([x, y]);
      }
    }
    // Ліміт за шириною вікна; зайві точки відкидаємо рівномірно
    const count = Math.min(found.length, heroParticleCount(window.innerWidth));
    // Атрибути частинок
    const positions = new Float32Array(count * 3);
    const starts = new Float32Array(count * 2); // звідки летять
    const seeds = new Float32Array(count * 4); // напрямок, затримка, альфа
    const kinds = new Float32Array(count); // колір
    // Радіус хмари, з якої збирається імʼя
    const spread = Math.max(width, height) * 0.7;
    // Сума координат для центру імені
    let sumX = 0;
    let sumY = 0; // те саме по вертикалі
    for (let i = 0; i < count; i++) {
      // Точка, рівномірно вибрана з усіх знайдених
      const [x, y] = found[Math.floor((i * found.length) / count)] ?? [0, 0];
      // Випадковий кут і радіус старту
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.sqrt(Math.random()) * spread; // відстань старту
      positions.set([x, y, 0], i * 3);
      starts.set([width / 2 + Math.cos(angle) * radius, height / 2 + Math.sin(angle) * radius], i * 2);
      // Випадковий напрямок розсипання
      const direction = Math.random() * Math.PI * 2;
      seeds.set(
        [Math.cos(direction), Math.sin(direction), (x / width) * GATHER_WAVE_MS, 1],
        i * 4,
      );
      // Жереб кольору: переважно колір тексту, щоб імʼя читалось одразу; по 5% акцентів
      const roll = Math.random();
      kinds[i] = roll < 0.9 ? 0 : roll < 0.95 ? 1 : 2;
      sumX += x;
      sumY += y;
    }
    geometry.dispose();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('aStart', new BufferAttribute(starts, 2));
    geometry.setAttribute('aSeed', new BufferAttribute(seeds, 4));
    geometry.setAttribute('aKind', new BufferAttribute(kinds, 1));
    uniforms.uCenter.value.set(sumX / (count || 1), sumY / (count || 1));
    points.visible = count > 0;
    if (count > 0) target.root.setAttribute('data-gl', '');
    built = true;
  };

  /** Перебудовує імʼя після паузи (зміна розміру, мови, шрифтів). */
  const schedule = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(build, gathered ? REBUILD_MS : 0);
  };

  /**
   * Запамʼятовує курсор.
   * @param event - рух вказівника
   */
  const onMove = (event: PointerEvent) => {
    mouse.set(event.clientX, event.clientY);
    inside = true;
  };

  /**
   * Помічає, що курсор вийшов за межі вікна.
   * @param event - вихід вказівника; без relatedTarget означає вихід із вікна
   */
  const onOut = (event: PointerEvent) => {
    if (!event.relatedTarget) inside = false;
  };

  // Підписка на перший екран
  const unsubscribe = subscribeHero((next) => {
    if (next?.root !== target?.root) {
      target?.root.removeAttribute('data-gl');
      target?.root.removeAttribute('data-gl-photo');
      gathered = false;
      built = false;
      gatherStart = null;
      points.visible = false;
      photo.points.visible = false;
    }
    target = next;
    if (!target) return;
    // Шрифт заголовка має бути готовий до семплінгу
    const ready = document.fonts?.ready ?? Promise.resolve();
    void ready.then(() => {
      if (!disposed) schedule();
    });
  });
  window.addEventListener('resize', schedule);
  if (fine) {
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerout', onOut, { passive: true });
  }

  return {
    render: (now) => {
      if (!target) return;
      // Положення сцени у вікні
      const rootRect = target.root.getBoundingClientRect();
      // Прогрес прокрутки першого екрана
      const progress = clamp(window.scrollY / (rootRect.height || 1));
      if (progress >= 1) return;
      // Розміри полотна в CSS-пікселях
      const width = canvas.clientWidth || window.innerWidth;
      const height = canvas.clientHeight || window.innerHeight; // висота полотна
      camera.right = width;
      camera.bottom = height;
      camera.updateProjectionMatrix();
      if (built) {
        gatherStart ??= now;
        gathered = true;
        uniforms.uTime.value = reduced ? GATHER_DONE_MS : now - gatherStart;
      }
      // Після відновлення контексту атрибут повертається
      if (points.visible) target.root.setAttribute('data-gl', '');
      uniforms.uProgress.value = progress;
      uniforms.uRatio.value = renderer.getPixelRatio();
      uniforms.uOrigin.value.set(rootRect.left, rootRect.top);
      uniforms.uMouse.value.lerp(mouse, MOUSE_LERP);
      // Одна сила для імені й фото; inside вмикається лише з точним вказівником
      uniforms.uPush.value += ((inside ? 1 : 0) - uniforms.uPush.value) * MOUSE_LERP;
      // Рамка фото у вікні
      const frame = target.photo.getBoundingClientRect();
      // Зображення текстури після завантаження
      const image = photo.uniforms.uMap.value?.image as { width: number; height: number } | undefined;
      // Без маски фото показало б студійне тло, тож чекаємо на обидві текстури
      const masked = !!photo.uniforms.uMask.value;
      photo.points.visible = built && !!image && masked && frame.width > 0 && frame.height > 0;
      if (photo.points.visible && image) {
        photo.place(frame, image, renderer.getPixelRatio());
        // Ті самі CSS-розміри, що й у камери: смуга прокрутки не зсуває фото
        photo.uniforms.uBuffer.value.set(width * uniforms.uRatio.value, height * uniforms.uRatio.value);
        photo.uniforms.uRoot.value.set(rootRect.left, rootRect.top, rootRect.width || 1, rootRect.height);
        photo.uniforms.uNarrow.value = window.innerWidth <= NARROW_WIDTH ? 1 : 0;
        target.root.setAttribute('data-gl-photo', '');
      }
      // Малюємо поверх пилу, не стираючи його
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = autoClear;
    },
    updateColors: () => {
      // Токени активної теми
      const style = getComputedStyle(canvas);
      for (const [uniform, name] of [
        [uniforms.uText, '--text'],
        [uniforms.uWarm, '--accent2'],
        [uniforms.uCool, '--accent'],
      ] as const) {
        // Канали токена
        const color = parseCssColor(style.getPropertyValue(name));
        if (color) uniform.value.set(color.r, color.g, color.b);
      }
    },
    dispose: () => {
      disposed = true;
      window.clearTimeout(timer);
      unsubscribe();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerout', onOut);
      target?.root.removeAttribute('data-gl');
      target?.root.removeAttribute('data-gl-photo');
      geometry.dispose();
      material.dispose();
      photo.dispose();
      textures.forEach((texture) => texture.dispose());
    },
  };
}
