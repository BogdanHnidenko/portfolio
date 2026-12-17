// Фото першого екрана як поле квадратних частинок: збирається разом з іменем і розлітається біля курсора.
// Імпортується лише з heroLayer.ts (той самий лінивий чанк, що й three.js).
import { BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector2, Vector3, Vector4, type Texture } from 'three';
import { GATHER_MS, GATHER_WAVE_MS, photoParticleCount } from './sceneConfig';

/** Найменша сторона частинки, CSS-px: дрібніші не видно в польоті. */
const MIN_CELL = 3;

/**
 * Вершини: кожна частинка — клітинка сітки, прив'язаної до пікселів буфера.
 * У спокої центри й розмір цілі, тому квадрати стикуються без щілин і накладань.
 * Біля курсора радіус, напрямок, дальність і розмір у кожної свої, щоб край не був рівним колом.
 */
const VERTEX = `
  attribute vec4 aSeed;
  uniform float uCell;
  uniform float uRatio;
  uniform float uTime;
  uniform float uPush;
  uniform vec2 uOrigin;
  uniform vec2 uFrame;
  uniform vec2 uBuffer;
  uniform vec2 uMouse;
  uniform vec4 uRoot;
  varying vec2 vUv;
  void main() {
    vec2 local = (position.xy + 0.5) * uCell;
    vUv = local / uFrame;
    vec2 home = (uOrigin + local) / uRatio;
    float delay = clamp((home.x - uRoot.x) / uRoot.z, 0.0, 1.0) * ${GATHER_WAVE_MS}.0;
    float t = clamp((uTime - delay) / ${GATHER_MS}.0, 0.0, 1.0);
    float eased = t >= 1.0 ? 1.0 : 1.0 - pow(2.0, -10.0 * t);
    float angle = aSeed.x * 6.2831853;
    vec2 start = uRoot.xy + uRoot.zw * 0.5
      + vec2(cos(angle), sin(angle)) * sqrt(aSeed.y) * max(uRoot.z, uRoot.w) * 0.7;
    vec2 away = home - uMouse;
    float radius = mix(90.0, 130.0, aSeed.z);
    float push = (1.0 - smoothstep(radius * 0.3, radius, length(away))) * uPush;
    float turn = (aSeed.w - 0.5) * 1.8;
    vec2 dir = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * normalize(away + 0.001);
    float reach = mix(16.0, 80.0, fract(aSeed.w * 7.31 + aSeed.x));
    vec2 shift = (start - home) * (1.0 - eased) + dir * push * reach;
    vec2 pixel = uOrigin + local + shift * uRatio;
    gl_Position = vec4(pixel.x / uBuffer.x * 2.0 - 1.0, 1.0 - pixel.y / uBuffer.y * 2.0, 0.0, 1.0);
    gl_PointSize = uCell * (1.0 + push * (fract(aSeed.z * 5.17) - 0.5) * 0.9);
  }
`;

/**
 * Свій шматок фото в кожному квадраті: ч/б з мʼякими краями рамки. У темній темі — дуотон;
 * у світлій — чистий позитив, як DOM-фото: змішування зі світлим фоном давало б негатив.
 * Явні похідні (textureGrad) — щоб мипмапи не давали швів на краях квадратів.
 */
const FRAGMENT = `
  uniform sampler2D uMap;
  uniform float uCell;
  uniform float uNarrow;
  uniform float uLight;
  uniform vec2 uFrame;
  uniform vec2 uScale;
  uniform vec3 uBg;
  uniform vec3 uWarm;
  uniform vec3 uCool;
  varying vec2 vUv;
  void main() {
    vec2 at = vUv + (gl_PointCoord - 0.5) * uCell / uFrame;
    vec2 uv = (at - 0.5) * uScale + vec2(0.5, 0.5 - (1.0 - uScale.y) * 0.3);
    vec2 texel = uScale / uFrame;
    vec3 photo = textureGrad(uMap, uv, vec2(texel.x, 0.0), vec2(0.0, texel.y)).rgb;
    float gray = clamp((dot(photo, vec3(0.299, 0.587, 0.114)) - 0.5) * 1.15 + 0.5, 0.0, 1.0) * 0.85;
    vec3 color = mix(uBg, vec3(gray), smoothstep(0.0, 0.6, gray));
    color = mix(color, uWarm, 0.30 * (1.0 - smoothstep(0.0, 0.45, (at.x + at.y) * 0.5)));
    color = mix(color, uCool, 0.26 * smoothstep(0.55, 1.0, (at.x + at.y) * 0.5));
    color = mix(color, vec3(gray), uLight);
    float radial = 1.0 - smoothstep(0.45, 1.0, length((at - vec2(0.55, 0.35)) / vec2(0.75, 0.85)));
    float fade = (1.0 - smoothstep(0.4, 1.0, at.y)) * 0.55;
    float side = smoothstep(0.0, 0.22, at.x) * smoothstep(0.0, 0.22, 1.0 - at.x);
    float ends = smoothstep(0.0, 0.18, at.y) * smoothstep(0.0, 0.2, 1.0 - at.y);
    gl_FragColor = vec4(color, mix(radial, fade, uNarrow) * side * ends);
  }
`;

/** Значення, спільні з частинками імені: один годинник, курсор і кольори теми. */
export interface SharedUniforms {
  /** Час від початку збирання, мс */
  uTime: { value: number };
  /** Щільність пікселів рендерера */
  uRatio: { value: number };
  /** Згладжений курсор, CSS-px вʼюпорта */
  uMouse: { value: Vector2 };
  /** Згладжена сила відштовхування: спадає до нуля, коли курсор вийшов із вікна */
  uPush: { value: number };
  /** Теплий акцент теми */
  uWarm: { value: Vector3 };
  /** Холодний акцент теми */
  uCool: { value: Vector3 };
}

/**
 * Підбирає сітку частинок під рамку: квадрати з цілою стороною, не більше за ліміт.
 * @param width - ширина рамки, пікселі буфера
 * @param height - висота рамки, пікселі буфера
 * @param ratio - щільність пікселів рендерера
 * @param budget - найбільша кількість частинок
 * @returns сторона квадрата (пікселі буфера), кількість стовпців і рядків
 */
export function photoGrid(width: number, height: number, ratio: number, budget: number) {
  // Сторона квадрата: росте, доки сітка не вміститься в ліміт
  let cell = Math.max(Math.round(MIN_CELL * ratio), Math.ceil(Math.sqrt((width * height) / budget)));
  while (Math.ceil(width / cell) * Math.ceil(height / cell) > budget) cell++;
  return { cell, cols: Math.ceil(width / cell), rows: Math.ceil(height / cell) };
}

/**
 * Створює поле частинок фото. Приховане, доки викликач не покаже його після завантаження текстури.
 * @param shared - значення, спільні з частинками імені
 * @returns обʼєкт сцени, його значення шейдера, розміщення під рамку і звільнення ресурсів
 */
export function createPhotoField(shared: SharedUniforms) {
  // Значення шейдера фото
  const uniforms = {
    uTime: shared.uTime,
    uRatio: shared.uRatio,
    uMouse: shared.uMouse,
    uWarm: shared.uWarm,
    uCool: shared.uCool,
    uMap: { value: null as Texture | null },
    uScale: { value: new Vector2(1, 1) },
    uCell: { value: 1 },
    uPush: shared.uPush,
    uLight: { value: 0 },
    uNarrow: { value: 0 },
    uOrigin: { value: new Vector2() },
    uFrame: { value: new Vector2(1, 1) },
    uBuffer: { value: new Vector2(1, 1) },
    uRoot: { value: new Vector4(0, 0, 1, 1) },
    uBg: { value: new Vector3() },
  };
  // Матеріал частинок фото
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthTest: false,
  });
  const geometry = new BufferGeometry(); // заповнюється при першому розміщенні
  // Поле частинок
  const points = new Points(geometry, material);
  points.name = 'photo';
  points.frustumCulled = false;
  points.visible = false;
  // Розмір поточної сітки: буфери міняються лише разом із ним
  let gridKey = '';

  return {
    points,
    uniforms,
    /**
     * Ставить поле на рамку фото; сітку перебудовує лише після зміни її розміру.
     * @param frame - рамка фото у вʼюпорті, CSS-px
     * @param image - розміри зображення текстури
     * @param ratio - щільність пікселів рендерера
     */
    place: (frame: DOMRect, image: { width: number; height: number }, ratio: number) => {
      // Розміри рамки в пікселях буфера
      const width = Math.round(frame.width * ratio);
      const height = Math.round(frame.height * ratio); // висота
      // Сітка під ці розміри
      const { cell, cols, rows } = photoGrid(width, height, ratio, photoParticleCount(window.innerWidth));
      if (gridKey !== `${cols}x${rows}`) {
        gridKey = `${cols}x${rows}`;
        // Кількість частинок
        const count = cols * rows;
        // Клітинка кожної частинки та її випадкові параметри
        const cells = new Float32Array(count * 3);
        const seeds = new Float32Array(count * 4); // старт, радіус, напрямок
        for (let i = 0; i < count; i++) cells.set([i % cols, Math.floor(i / cols), 0], i * 3);
        for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
        geometry.dispose();
        geometry.setAttribute('position', new BufferAttribute(cells, 3));
        geometry.setAttribute('aSeed', new BufferAttribute(seeds, 4));
      }
      uniforms.uCell.value = cell;
      // Ціла позиція в буфері, інакше між квадратами зʼявляються щілини
      uniforms.uOrigin.value.set(Math.round(frame.left * ratio), Math.round(frame.top * ratio));
      uniforms.uFrame.value.set(width, height);
      // Обрізання «cover»: яка частка зображення видима
      const visible = frame.width / frame.height / (image.width / image.height);
      uniforms.uScale.value.set(Math.min(visible, 1), Math.min(1 / visible, 1));
    },
    /** Звільняє геометрію й матеріал; текстурою володіє викликач. */
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
