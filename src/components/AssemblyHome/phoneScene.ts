// Three-сцена 3D-телефона FieldQuote. Вантажиться окремим чанком (динамічний import із WorksPhone), тож three не потрапляє в основний бандл.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  CanvasTexture,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Spring } from '../../fx/motion/spring';
import {
  idleSway,
  MAX_DT,
  NEUTRAL_X,
  NEUTRAL_Y,
  NEUTRAL_Z,
  normalizePointer,
  poseTarget,
  SPRING_C,
  SPRING_K,
  stepIdleAmount,
} from './phonePose';

/** Ширина корпусу, мм. */
const BODY_W = 71.4;
/** Висота корпусу, мм. */
const BODY_H = 147.8;
/** Радіус кута корпусу, мм. */
const BODY_R = 11.8;
/** Глибина видавлювання без фасок, мм. */
const BODY_DEPTH = 6.2;
/** Розмір фаски, мм. */
const BEVEL = 0.9;
/** Ширина екрана, мм (720 : 1566). */
const SCREEN_W = 65;
/** Висота екрана, мм. */
const SCREEN_H = 141.4;
/** Радіус кута екрана, мм. */
const SCREEN_R = 8.6;
/** Частка висоти полотна, яку займає корпус. */
const FILL = 0.86;
/** Поле зору камери, градуси. */
const FOV = 28;
/** Вертикальний зсув телефона вгору, мм: центр на 49% висоти сцени, а не на 50%. */
const BASE_LIFT = 1.7;

/** Параметри створення сцени телефона. */
export interface PhoneSceneOptions {
  /** Полотно, на якому малюється сцена */
  canvas: HTMLCanvasElement;
  /** Елемент сцени: за його розміром підганяється полотно, на ньому слухаються події курсора */
  host: HTMLElement;
  /** Адреса скриншота для екрана */
  textureUrl: string;
  /** Викликається після першого відрендереного кадру */
  onReady: () => void;
  /** Викликається, якщо скриншот не завантажився */
  onTextureError: () => void;
}

/** Керування запущеною сценою. */
export interface PhoneScene {
  /** Зупиняє цикл, знімає слухачі й звільняє GPU-ресурси */
  dispose: () => void;
}

/**
 * Контур прямокутника із заокругленими кутами, центрований у нулі.
 * @param w - ширина
 * @param h - висота
 * @param r - радіус кута
 * @returns форма three.js
 */
function roundedRect(w: number, h: number, r: number): Shape {
  // Напівсторони
  const x = w / 2;
  // Напіввисота
  const y = h / 2;
  // Контур за годинниковою стрілкою від лівого верхнього кута
  const shape = new Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x, y - r);
  shape.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-x + r, y);
  shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, -y + r);
  shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

/**
 * Приводить UV плоскої геометрії до діапазону 0..1 по її обгортці.
 * @param geometry - плоска геометрія, центрована в нулі
 * @param w - ширина обгортки
 * @param h - висота обгортки
 */
function normalizeUv(geometry: ShapeGeometry, w: number, h: number): void {
  // Позиції і UV вершин
  const pos = geometry.attributes.position!;
  // Атрибут UV
  const uv = geometry.attributes.uv!;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  uv.needsUpdate = true;
}

/**
 * Текстура відблиску скла: діагональний градієнт, що згасає до країв (щоб ковзати без швів).
 * @returns текстура з повтором по X
 */
function glareTexture(): CanvasTexture {
  // Полотно градієнта
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  // Контекст малювання
  const g = c.getContext('2d')!;
  // Діагональний градієнт приблизно 115°
  const grad = g.createLinearGradient(0, 0, 512, 230);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.12, 'rgba(255,255,255,0.12)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  // Текстура: у вікні лише половина полотна, зсув ковзає
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.repeat.set(0.5, 1);
  return tex;
}

/**
 * Створює сцену телефона на полотні й запускає цикл рендеру.
 * @param options - полотно, елемент сцени, адреса скриншота й колбеки
 * @returns керування сценою
 * @throws Error якщо WebGL-контекст створити не вдалося
 */
export function createPhoneScene(options: PhoneSceneOptions): PhoneScene {
  // Параметри сцени
  const { canvas, host, textureUrl, onReady, onTextureError } = options;
  // Рендерер із прозорим фоном: CSS сцени видно крізь полотно
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  // Сцена, камера й відстань, на якій корпус займає FILL висоти полотна
  const scene = new Scene();
  // Камера
  const camera = new PerspectiveCamera(FOV, 1, 50, 1000);
  camera.position.set(0, 0, BODY_H / FILL / (2 * Math.tan((FOV / 2) * (Math.PI / 180))));

  // Освітлення: кімнатне оточення + м'яке небо + ключове й контрове світло
  const pmrem = new PMREMGenerator(renderer);
  // Сцена кімнатного оточення для відблисків
  const envScene = new RoomEnvironment();
  // Оброблена карта оточення
  const envTarget = pmrem.fromScene(envScene, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.5;
  scene.add(new HemisphereLight(0xffffff, 0x202020, 0.6));
  // Ключове тепле світло
  const key = new DirectionalLight(0xfff4ea, 2.2);
  key.position.set(-3, 4, 5);
  // Контрове світло ззаду
  const rim = new DirectionalLight(0xffffff, 1.6);
  rim.position.set(4, 1, -3);
  scene.add(key, rim);

  // Матеріали: рамка, передня панель, задня кришка
  const frameMat = new MeshPhysicalMaterial({ color: 0x2a2b2e, metalness: 0.9, roughness: 0.32, clearcoat: 0.4 });
  // Передня панель довкола екрана
  const faceMat = new MeshPhysicalMaterial({ color: 0x0b0b0d, roughness: 0.2 });
  // Задня кришка
  const backMat = new MeshPhysicalMaterial({ color: 0x1b1c1f, roughness: 0.55 });

  // Телефон: група, яку повертає пружина
  const phone = new Group();
  phone.rotation.order = 'YXZ';
  scene.add(phone);

  // Корпус: форма зменшена на фаску, щоб із фасками вийшли 71.4 × 147.8
  const bodyGeo = new ExtrudeGeometry(roundedRect(BODY_W - BEVEL * 2, BODY_H - BEVEL * 2, BODY_R - BEVEL), {
    depth: BODY_DEPTH,
    bevelEnabled: true,
    bevelSize: BEVEL,
    bevelThickness: BEVEL,
    bevelSegments: 6,
    curveSegments: 24,
  });
  bodyGeo.center();
  // Передня грань за Z: половина товщини
  bodyGeo.computeBoundingBox();
  // Z передньої грані корпусу
  const front = bodyGeo.boundingBox!.max.z;
  phone.add(new Mesh(bodyGeo, [faceMat, frameMat]));

  // Задня кришка: тонка пластина трохи ззаду, дивиться назад
  const backGeo = new ShapeGeometry(roundedRect(BODY_W - 0.6, BODY_H - 0.6, BODY_R - 0.3), 24);
  // Меш задньої кришки
  const back = new Mesh(backGeo, backMat);
  back.rotation.y = Math.PI;
  back.position.z = -front - 0.02;
  phone.add(back);

  // Екран: неосвітлений матеріал зі скриншотом у справжніх кольорах
  const screenGeo = new ShapeGeometry(roundedRect(SCREEN_W, SCREEN_H, SCREEN_R), 24);
  normalizeUv(screenGeo, SCREEN_W, SCREEN_H);
  // Матеріал екрана (темний, доки не завантажено скриншот)
  const screenMat = new MeshBasicMaterial({ color: 0x14161c, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  // Меш екрана
  const screen = new Mesh(screenGeo, screenMat);
  screen.position.z = front + 0.05;
  phone.add(screen);

  // Відблиск скла поверх екрана
  const glare = glareTexture();
  // Матеріал відблиску
  const glareMat = new MeshBasicMaterial({ map: glare, transparent: true, opacity: 1, blending: AdditiveBlending, depthWrite: false });
  // Меш відблиску
  const glareMesh = new Mesh(screenGeo, glareMat);
  glareMesh.position.z = front + 0.1;
  phone.add(glareMesh);

  // Бокові кнопки: дві гучності зліва, живлення справа; виступ 0.6 мм
  // Геометрії кнопок (для звільнення пам'яті)
  const buttonGeos: BufferGeometry[] = [];
  /**
   * Додає кнопку на бік корпусу.
   * @param side - -1 ліворуч, 1 праворуч
   * @param h - висота кнопки, мм
   * @param y - зсув центра по вертикалі, мм
   */
  const addButton = (side: -1 | 1, h: number, y: number): void => {
    // Геометрія кнопки
    const geo = new RoundedBoxGeometry(1.2, h, 4, 3, 0.5);
    buttonGeos.push(geo);
    // Меш кнопки
    const mesh = new Mesh(geo, frameMat);
    mesh.position.set((side * BODY_W) / 2, y, 0);
    phone.add(mesh);
  };
  addButton(-1, 13, 44);
  addButton(-1, 13, 28);
  addButton(1, 21, 36);

  // Скриншот: вантажимо окремо, до появи екран темний
  /** Чи сцену вже прибрано (пізні колбеки ігноруємо) */
  let disposed = false;
  // Завантажена текстура скриншота (для звільнення)
  let texture: Texture | null = null;
  new TextureLoader().load(
    textureUrl,
    (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      texture = tex;
      screenMat.map = tex;
      screenMat.color.set(0xffffff);
      screenMat.needsUpdate = true;
      // Перший кадр зі скриншотом: тепер можна підміняти фолбек
      renderFrame(0);
      onReady();
    },
    undefined,
    () => {
      if (!disposed) onTextureError();
    },
  );

  // Пружини: поворот Y, X, зсув по X і масштаб
  const springY = new Spring(SPRING_K, SPRING_C, NEUTRAL_Y);
  // Пружина повороту по X
  const springX = new Spring(SPRING_K, SPRING_C, NEUTRAL_X);
  // Пружина зсуву по X
  const springShift = new Spring(SPRING_K, SPRING_C, 0);
  // Пружина масштабу
  const springScale = new Spring(SPRING_K, SPRING_C, 1);
  // Нормоване положення курсора (null — курсор поза сценою)
  let pointerX: number | null = null;
  // Нормований Y курсора
  let pointerY: number | null = null;
  // Множник ідл-покачування, час сцени
  let idle = 1;
  // Час сцени, с
  let time = 0;
  // Чи сцена в полі зору й вкладка видима; ідентифікатор кадру
  let inView = true;
  // Ідентифікатор запланованого кадру (0 — немає)
  let raf = 0;
  // Мітка часу попереднього кадру, мс (0 — цикл щойно стартував)
  let last = 0;

  /**
   * Малює кадр: просуває пружини, застосовує позу й рендерить.
   * @param dt - час кадру, с
   */
  function renderFrame(dt: number): void {
    time += dt;
    idle = stepIdleAmount(idle, pointerX !== null, dt);
    // Ціль за курсором і ідл-покачування
    const target = poseTarget(pointerX, pointerY);
    springY.t = target.y;
    springX.t = target.x;
    springShift.t = target.shift;
    springScale.t = target.scale;
    // Ідл-покачування цього кадру
    const sway = idleSway(time, idle);
    if (dt > 0) {
      springY.step(dt);
      springX.step(dt);
      springShift.step(dt);
      springScale.step(dt);
    }
    phone.rotation.set(springX.x + sway.x, springY.x + sway.y, NEUTRAL_Z);
    phone.position.set(springShift.x, BASE_LIFT + sway.lift, 0);
    phone.scale.setScalar(springScale.x);
    // Відблиск ковзає проти повороту: ±35° дають зсув 0.25
    glare.offset.x = ((springY.x - NEUTRAL_Y) / (35 * (Math.PI / 180))) * -0.25;
    renderer.render(scene, camera);
  }

  /** Цикл кадрів: працює лише коли сцена видима. */
  function loop(now: number): void {
    raf = 0;
    if (disposed || !inView) return;
    // Крок часу з обмеженням, щоб після паузи поза не стрибала
    const dt = last ? Math.min((now - last) / 1000, MAX_DT) : 0;
    last = now;
    renderFrame(dt);
    raf = requestAnimationFrame(loop);
  }

  /** Запускає цикл, якщо він ще не йде. */
  function start(): void {
    if (raf || disposed || !inView) return;
    last = 0;
    raf = requestAnimationFrame(loop);
  }

  /** Підганяє полотно й камеру під розмір сцени. */
  function resize(): void {
    // Ширина сцени, px
    const w = Math.max(1, host.clientWidth);
    // Висота сцени, px
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /** Курсор над сценою: нормує положення відносно її центру. */
  function onMove(e: PointerEvent): void {
    if (e.pointerType === 'touch') return;
    // Прямокутник сцени
    const r = host.getBoundingClientRect();
    pointerX = normalizePointer(e.clientX, r.left, r.width);
    pointerY = normalizePointer(e.clientY, r.top, r.height);
  }

  /** Курсор пішов зі сцени: ціль — нейтральна поза. */
  function onLeave(): void {
    pointerX = null;
    pointerY = null;
  }

  /** Вкладка сховалась чи повернулась: пауза/відновлення циклу. */
  function onVisibility(): void {
    inView = !document.hidden && visible;
    if (inView) start();
  }

  // Видимість сцени у вікні (IntersectionObserver) і вкладки
  let visible = true;
  // Спостерігач видимості сцени у вікні
  const io =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((entries) => {
          visible = entries.some((en) => en.isIntersecting);
          onVisibility();
        })
      : null;
  io?.observe(host);
  // Спостерігач розміру сцени
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  ro?.observe(host);
  resize();
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerenter', onMove);
  host.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', onVisibility);
  start();

  return {
    /** Прибирає сцену: слухачі, спостерігачі, GPU-ресурси й WebGL-контекст. */
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      ro?.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerenter', onMove);
      host.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      // Геометрії, матеріали й текстури
      const geos: BufferGeometry[] = [bodyGeo, backGeo, screenGeo, ...buttonGeos];
      geos.forEach((g) => g.dispose());
      // Матеріали для звільнення
      const mats: Material[] = [frameMat, faceMat, backMat, screenMat, glareMat];
      mats.forEach((m) => m.dispose());
      glare.dispose();
      texture?.dispose();
      envTarget.dispose();
      envScene.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
