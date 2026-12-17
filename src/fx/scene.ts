import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  NormalBlending,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector4,
  WebGLRenderer,
} from 'three';
import { parseCssColor, type Rgba } from './color';
import { createHeroLayer } from './heroLayer';
import { particleCount, renderPixelRatio } from './sceneConfig';

/** Радіус кулі з частинками. */
const SPHERE_RADIUS = 9;
/** Відстань камери у верхній точці сторінки. */
const CAMERA_Z = 6;
/** На скільки камера «летить» уперед за всю сторінку. */
const SCROLL_DEPTH = 2.5;
/** Частка відстані до цілі за кадр. */
const LERP = 0.08;
/** Швидкість дрейфу, рад/с. */
const DRIFT = 0.012;
/** Поворот пилу на піксель прокрутки, рад. */
const SCROLL_TILT = 0.00012;
/** Найбільший зсув камери за курсором. */
const POINTER_SHIFT = 0.35;
/** Глибина «ривка» камери при зміні сторінки. */
const KICK_DEPTH = 1.2;
/** Тривалість «ривка», мс. */
const KICK_MS = 900;
/** Зсув туманностей за всю сторінку: повільніше за пил, щоб відчувалась глибина. */
const NEBULA_SHIFT = 1.2;
/** Час перетікання кольорів при зміні теми, мс. */
const COLOR_MS = 400;
/** Найбільший крок часу між кадрами, с: після паузи сцена не стрибає. */
const MAX_DT = 0.1;
/** Сторона текстури туманності, px. */
const TEXTURE_SIZE = 256;
/** Туманності: токен кольору й яскравості, позиція і масштаб. */
const NEBULAE = [
  { color: '--accent2', opacity: '--fx-nebula-a', position: [4, 3, -4], scale: 14 },
  { color: '--accent', opacity: '--fx-nebula-b', position: [-5, -4, -5], scale: 13 },
] as const;

/** Вершинний шейдер: розмір залежить від відстані, але не більший за 2.8 px. */
const VERTEX_SHADER = `
  attribute float aSize;
  attribute float aKind;
  uniform float uRatio;
  varying float vKind;
  varying float vDepth;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = min(aSize * 6.0 / -view.z, 2.8) * uRatio;
    vKind = aKind;
    vDepth = clamp((15.0 + view.z) / 12.0, 0.0, 1.0);
  }
`;

/** Фрагментний шейдер: кругла точка; кольорові частинки яскравіші ближче до камери. */
const FRAGMENT_SHADER = `
  uniform vec4 uDust;
  uniform vec4 uWarm;
  uniform vec4 uCool;
  varying float vKind;
  varying float vDepth;
  void main() {
    if (length(gl_PointCoord - 0.5) > 0.5) discard;
    if (vKind < 0.5) gl_FragColor = uDust;
    else gl_FragColor = vec4(vKind < 1.5 ? uWarm.rgb : uCool.rgb, mix(0.35, 0.85, vDepth));
  }
`;

/** Керування запущеною сценою. */
export interface FxScene {
  /** Перечитує кольори активної теми з CSS */
  updateColors: () => void;
  /** «Ривок» камери при зміні сторінки */
  kick: () => void;
  /** Зупиняє цикл і звільняє ресурси */
  dispose: () => void;
}

/**
 * Створює мʼяку радіальну текстуру для туманності.
 * @returns текстура (порожня, якщо 2D-контекст недоступний)
 */
function createGlowTexture(): CanvasTexture {
  // Полотно текстури
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  // 2D-контекст для градієнта
  const context = canvas.getContext('2d');
  if (context) {
    // Центр полотна
    const half = TEXTURE_SIZE / 2;
    // Білий центр, що згасає до прозорого краю
    const gradient = context.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.45, 'rgba(255,255,255,0.35)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  }
  return new CanvasTexture(canvas);
}

/**
 * Геометрія пилу: точки в кулі, 76% нейтральні, по 12% кожного акцентного кольору.
 * @param count - кількість частинок
 * @returns геометрія з атрибутами позиції, розміру й типу
 */
function createDust(count: number): BufferGeometry {
  // Координати, розміри й типи частинок
  const positions = new Float32Array(count * 3);
  // Розмір кожної точки, px
  const sizes = new Float32Array(count);
  // Тип кольору: 0 — пил, 1 — теплий, 2 — холодний
  const kinds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    // Рівномірна точка в кулі: напрямок і корінь кубічний для радіуса
    const radius = SPHERE_RADIUS * Math.cbrt(Math.random());
    // Кут навколо вертикальної осі
    const theta = Math.random() * Math.PI * 2;
    // Косинус полярного кута: рівномірно по сфері
    const cos = Math.random() * 2 - 1;
    // Синус полярного кута
    const sin = Math.sqrt(1 - cos * cos);
    positions.set([radius * sin * Math.cos(theta), radius * cos, radius * sin * Math.sin(theta)], i * 3);
    sizes[i] = 1.6 + Math.random() * 1.2;
    // Жереб кольору
    const roll = Math.random();
    kinds[i] = roll < 0.76 ? 0 : roll < 0.88 ? 1 : 2;
  }
  // Готова геометрія
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new BufferAttribute(sizes, 1));
  geometry.setAttribute('aKind', new BufferAttribute(kinds, 1));
  return geometry;
}

/**
 * Запускає фон «пил і туманності» на canvas. Контекст беремо самі: інакше three.js пише помилку в консоль,
 * коли WebGL недоступний.
 * @param canvas - полотно на весь вʼюпорт
 * @returns керування сценою або null без WebGL 2
 */
export function createScene(canvas: HTMLCanvasElement): FxScene | null {
  // Контекст WebGL 2 або null
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false });
  if (!context) return null;
  // Рендерер поверх готового контексту
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: false });
  // Сцена з пилом і туманностями
  const scene = new Scene();
  // Камера, що «летить» крізь пил
  const camera = new PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.z = CAMERA_Z;

  // Спільні значення шейдера
  const uniforms = {
    uRatio: { value: 1 },
    uDust: { value: new Vector4() },
    uWarm: { value: new Vector4() },
    uCool: { value: new Vector4() },
  };
  // Точки пилу за шириною вікна
  const geometry = createDust(particleCount(window.innerWidth));
  // Шейдерний матеріал: свій розмір і колір кожної точки
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
  });
  // Обʼєкт пилу в сцені
  const points = new Points(geometry, material);
  scene.add(points);

  // Спільна текстура туманностей
  const texture = createGlowTexture();
  // Спрайти туманностей разом із їхніми налаштуваннями
  const nebulae = NEBULAE.map((config) => {
    // Спрайт однієї туманності
    const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
    sprite.position.set(config.position[0], config.position[1], config.position[2]);
    sprite.scale.setScalar(config.scale);
    scene.add(sprite);
    return { config, sprite };
  });

  // Група першого екрана головної: імʼя з частинок і фото
  const hero = createHeroLayer(renderer, canvas);

  // Цільові кольори активної теми; null — токен не прочитався
  let palette: { dust: Vector4; warm: Vector4; cool: Vector4; opacity: number[] } | null = null;
  // Коли закінчиться перетікання кольорів
  let colorsUntil = 0;

  /**
   * Читає CSS-колір токена.
   * @param style - обчислені стилі canvas
   * @param name - імʼя токена
   * @returns канали кольору; прозорий чорний, якщо токен не розібрано
   */
  const readColor = (style: CSSStyleDeclaration, name: string): Vector4 => {
    // Канали токена або прозорий колір
    const color: Rgba = parseCssColor(style.getPropertyValue(name)) ?? { r: 0, g: 0, b: 0, a: 0 };
    return new Vector4(color.r, color.g, color.b, color.a);
  };

  /**
   * Наближає поточні кольори до палітри.
   * @param amount - частка шляху, 1 — одразу
   */
  const applyColors = (amount: number) => {
    if (!palette) return;
    uniforms.uDust.value.lerp(palette.dust, amount);
    uniforms.uWarm.value.lerp(palette.warm, amount);
    uniforms.uCool.value.lerp(palette.cool, amount);
    nebulae.forEach(({ sprite }, i) => {
      // Ціль кольору цієї туманності
      const target = i === 0 ? uniforms.uWarm.value : uniforms.uCool.value;
      sprite.material.color.setRGB(target.x, target.y, target.z, SRGBColorSpace);
      sprite.material.opacity += ((palette?.opacity[i] ?? 0) - sprite.material.opacity) * amount;
    });
  };

  /** Перечитує токени теми і задає режим змішування туманностей. */
  const updateColors = () => {
    // Обчислені стилі з токенами активної теми
    const style = getComputedStyle(canvas);
    // Чи це перше читання: тоді без перетікання
    const first = palette === null;
    palette = {
      dust: readColor(style, '--fx-dust'),
      warm: readColor(style, '--accent2'),
      cool: readColor(style, '--accent'),
      opacity: NEBULAE.map((config) => Number(style.getPropertyValue(config.opacity)) || 0),
    };
    hero.updateColors();
    // Світла тема: адитивне змішування на світлому фоні не видно
    const light = canvas.closest('[data-theme]')?.getAttribute('data-theme') === 'light';
    for (const { sprite } of nebulae) sprite.material.blending = light ? NormalBlending : AdditiveBlending;
    // Із запасом: крокове наближення за два інтервали практично досягає цілі
    colorsUntil = performance.now() + COLOR_MS * 2;
    if (first) applyColors(1);
  };

  // CSS-розмір полотна, під який зараз виставлено буфер
  const size = { width: 0, height: 0 };

  /** Підганяє буфер і камеру під полотно: воно вужче за вікно на класичну смугу прокрутки. */
  const resize = () => {
    // Щільність пікселів із обмеженням
    const ratio = renderPixelRatio(window.innerWidth, window.devicePixelRatio);
    uniforms.uRatio.value = ratio;
    renderer.setPixelRatio(ratio);
    size.width = canvas.clientWidth || window.innerWidth;
    size.height = canvas.clientHeight || window.innerHeight;
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / Math.max(size.height, 1);
    camera.updateProjectionMatrix();
  };

  // Курсор у межах -1..1
  const pointer = { x: 0, y: 0 };
  // Чи реагувати на курсор
  const fine = window.matchMedia?.('(pointer: fine)').matches ?? false;
  /**
   * Запамʼятовує положення курсора.
   * @param event - рух вказівника
   */
  const onPointer = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };

  // Згладжені значення камери
  const eased = { x: 0, y: 0, depth: 0, scroll: window.scrollY };
  // Запланований кадр, час попереднього кадру і старт «ривка»
  let frame = 0;
  // Час попереднього кадру; 0 — після паузи
  let last = 0;
  // Початок останнього «ривка»
  let kickStart = -KICK_MS;

  /**
   * Малює кадр і планує наступний.
   * @param now - час кадру, мс
   */
  const tick = (now: number) => {
    // Секунди від попереднього кадру
    const dt = last ? Math.min((now - last) / 1000, MAX_DT) : 0;
    last = now;
    // Смуга прокрутки зʼявляється чи зникає без події resize
    if (canvas.clientWidth && (canvas.clientWidth !== size.width || canvas.clientHeight !== size.height)) resize();
    // Прокручена частка сторінки
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    // Частка прокрученої сторінки, 0..1
    const progress = scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0;
    eased.x += (pointer.x * POINTER_SHIFT - eased.x) * LERP;
    eased.y += (-pointer.y * POINTER_SHIFT - eased.y) * LERP;
    eased.depth += (progress - eased.depth) * LERP;
    eased.scroll += (window.scrollY - eased.scroll) * LERP;
    // Фаза «ривка» від 0 до 1
    const kick = Math.min(Math.max((now - kickStart) / KICK_MS, 0), 1);
    camera.position.set(eased.x, eased.y, CAMERA_Z - eased.depth * SCROLL_DEPTH - Math.sin(kick * Math.PI) * KICK_DEPTH);
    points.rotation.y += DRIFT * dt;
    points.rotation.x = eased.scroll * SCROLL_TILT;
    for (const { config, sprite } of nebulae) sprite.position.y = config.position[1] - eased.depth * NEBULA_SHIFT;
    if (now < colorsUntil) applyColors(Math.min((dt * 1000 * 3) / COLOR_MS, 1));
    renderer.render(scene, camera);
    hero.render(now);
    frame = requestAnimationFrame(tick);
  };

  /** Зупиняє цикл. */
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  /** Запускає цикл, якщо вкладка видима. */
  const start = () => {
    last = 0;
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  };

  /** Пауза на прихованій вкладці. */
  const onVisibility = () => (document.hidden ? stop() : start());

  /**
   * Втрата контексту: зупиняємо цикл і дозволяємо браузеру відновити контекст.
   * @param event - подія webglcontextlost
   */
  const onLost = (event: Event) => {
    event.preventDefault();
    stop();
    canvas.removeAttribute('data-ready');
    // Без контексту перший екран знову малює DOM
    for (const element of document.querySelectorAll('[data-gl], [data-gl-photo]')) {
      element.removeAttribute('data-gl');
      element.removeAttribute('data-gl-photo');
    }
  };

  /** Контекст повернувся — малюємо далі. */
  const onRestored = () => {
    canvas.setAttribute('data-ready', '');
    start();
  };

  resize();
  updateColors();
  window.addEventListener('resize', resize);
  if (fine) window.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  start();

  return {
    updateColors,
    kick: () => {
      kickStart = performance.now();
    },
    dispose: () => {
      stop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      hero.dispose();
      geometry.dispose();
      material.dispose();
      texture.dispose();
      for (const { sprite } of nebulae) sprite.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
