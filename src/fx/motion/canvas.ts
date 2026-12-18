// Малювання на Canvas 2D: світлова дуга, орбіти сфери, горизонт, пил і імпульси. Усе без залежностей;
// функції отримують контекст і стан явно, тож їх можна перевіряти з підробленим контекстом.
import type { ArcState, OrbState, RingState } from './arc';
import { clamp, TAU } from './ease';
import { LINKS, linkControl, linkPoint, orbitPt, prunePulses, pulseProgress, screenPoint, type Orbit, type Projection, type Pt, type Sphere } from './orbits';

/** Тема сторінки. */
export type WowTheme = 'dark' | 'light';

/** Спільне оточення малювання на кадр. */
export interface DrawEnv {
  /** 2D-контекст полотна */
  ctx: CanvasRenderingContext2D;
  /** Розмір полотна в CSS-пікселях */
  W: number;
  H: number;
  theme: WowTheme;
  /** Вузький екран: менше пилу й дрібніші частинки */
  mobile: boolean;
  /** Точний вказівник (миша) */
  fine: boolean;
  /** Паралакс курсора з інерцією, −1..1 */
  parX: number;
  parY: number;
  /** Курсор: положення в px і чи він у вікні */
  ptr: { x: number; y: number; has: boolean };
  /** Кут від центру дуги до курсора (з інерцією), рад */
  curAng: number;
  /** Момент (с), від якого комета відлічує оберт */
  cometT0: number;
}

/** Палітра однієї теми. */
interface Palette {
  comp: GlobalCompositeOperation;
  rim: [string, string, string, string];
  disc: [string, string, string];
  film: string;
  dust: string;
  line: string;
  hor: [string, string, string];
  core: string;
}

/** Палітри тем: темна змішує світло («lighter»), світла малює поверх («source-over»). */
export const PAL: Record<WowTheme, Palette> = {
  dark: {
    comp: 'lighter',
    rim: ['#ffe0b8', '#ff8a3a', '#b4551f', '#ff7a45'],
    disc: ['#091018', '#291e1b', '#8d421d'],
    film: '255,164,112',
    dust: '255,216,176',
    line: '255,176,120',
    hor: ['255,222,176', '255,128,70', '234,83,13'],
    core: '255,247,202',
  },
  light: {
    comp: 'source-over',
    rim: ['#ffc896', '#f2803a', '#c2551f', '#f2683a'],
    disc: ['#fff6eb', '#ffd2ac', '#ffb37c'],
    film: '185,82,37',
    dust: '185,82,37',
    line: '185,82,37',
    hor: ['255,230,196', '255,150,92', '240,104,50'],
    core: '255,255,255',
  },
};

/** Частинка пилу: положення в частках екрана, глибина `z`, швидкість, фаза й розмір. */
export interface DustMote {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  ph: number;
  sz: number;
}

/** Геометрія горизонту, потрібна пилу для підсвітки. */
export interface HorizonGeom {
  cx: number;
  cy: number;
  R: number;
}

/** Фабрика полотна для спрайтів (у тестах підміняється). */
export type SpriteFactory = () => HTMLCanvasElement;

/** Розмір спрайта пилу, px. */
const SPRITE = 48;

/**
 * Створює шар пилу.
 * @param count - кількість частинок
 * @param rand - генератор випадкових чисел 0..1
 * @returns частинки
 */
export function createDust(count: number, rand: () => number = Math.random): DustMote[] {
  return Array.from({ length: count }, () => ({
    x: rand(),
    y: rand(),
    z: rand(),
    vx: (rand() - 0.5) * 0.006,
    vy: -0.002 - rand() * 0.005,
    ph: rand() * TAU,
    sz: 1 + rand() * 2.4,
  }));
}

/** Кеш спрайтів пилу за кольором і різкістю. */
const sprites = new Map<string, HTMLCanvasElement>();

/**
 * Радіальний спрайт частинки пилу (кешується).
 * @param rgb - колір «r,g,b»
 * @param soft - де закінчується яскраве ядро 0..1
 * @param make - фабрика полотна
 * @returns полотно зі спрайтом
 */
export function sprite(rgb: string, soft: number, make: SpriteFactory): HTMLCanvasElement {
  const key = rgb + soft; // ключ кешу
  const hit = sprites.get(key); // готовий спрайт
  if (hit) return hit;
  const c = make(); // нове полотно
  c.width = c.height = SPRITE;
  const x = c.getContext('2d'); // його контекст
  if (x) {
    const half = SPRITE / 2; // центр
    const g = x.createRadialGradient(half, half, 0, half, half, half); // градієнт ядра
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(soft, `rgba(${rgb},.55)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, SPRITE, SPRITE);
  }
  sprites.set(key, c);
  return c;
}

/**
 * Малює кільце героя або (при великому радіусі) пряму лінію дуги: диск, світіння, концентричні лінії, комету, блік курсора й відблиск.
 * @param fx - оточення кадру
 * @param r - стан кільця
 * @param t - час, с
 */
export function drawRing(fx: DrawEnv, r: RingState, t: number): void {
  if (r.alpha < 0.004 || !r.R) return;
  const { ctx, W, H } = fx; // контекст і розмір
  const P = PAL[fx.theme]; // палітра
  const X = (r.cx ?? 0) - fx.parX * 11; // центр з паралаксом
  const Y = (r.cy ?? 0) - fx.parY * 7; // центр з паралаксом по Y
  const R = r.R; // радіус
  const sx = r.sx ?? 1; // стиснення по X
  const huge = R > Math.max(W, H) * 2.2; // чи це вже пряма лінія
  const reveal = r.reveal ?? 1; // скільки кола намальовано
  const a0 = r.a0 ?? -2.5; // початок дуги
  const TOP = -Math.PI / 2; // верхня точка кола
  let from = a0; // початок дуги
  let to = a0 + TAU * reveal; // кінець дуги
  if (huge) {
    const d = Math.max(Math.abs(-60 - X), Math.abs(W + 60 - X)) / R + 0.01; // півкут, що покриває екран
    from = TOP - d;
    to = TOP + d;
  }
  const th = r.thick ?? 1; // товщина
  const gl = r.glow ?? 1; // світіння
  ctx.save();
  ctx.translate(X, Y);
  // Темний диск (лише поки ріст не вивів його за екран)
  if (!huge && (r.disc ?? 1) > 0.01) {
    ctx.save();
    ctx.globalAlpha = r.alpha * (r.disc ?? 1);
    ctx.scale(sx, 1);
    const g = ctx.createRadialGradient(R * 0.08, R * 0.02, 0, 0, 0, R); // заливка диска
    g.addColorStop(0, P.disc[0]);
    g.addColorStop(0.62, P.disc[0]);
    g.addColorStop(0.9, P.disc[1]);
    g.addColorStop(0.985, P.disc[2]);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalCompositeOperation = P.comp;
  let grad: CanvasGradient; // градієнт обідка
  if (huge) {
    grad = ctx.createLinearGradient(-X, 0, W - X, 0);
    const c = fx.theme === 'dark' ? '255,176,120' : '185,82,37'; // колір лінії
    grad.addColorStop(0, `rgba(${c},0)`);
    grad.addColorStop(0.18, `rgba(${c},.8)`);
    grad.addColorStop(0.5, `rgba(${c},1)`);
    grad.addColorStop(0.82, `rgba(${c},.8)`);
    grad.addColorStop(1, `rgba(${c},0)`);
  } else {
    grad = ctx.createLinearGradient(-R * sx, -R, R * sx, R);
    grad.addColorStop(0, P.rim[0]);
    grad.addColorStop(0.35, P.rim[1]);
    grad.addColorStop(0.7, P.rim[2]);
    grad.addColorStop(1, P.rim[3]);
  }
  const pulse = 1 + 0.07 * Math.sin(t * 0.8) + 0.03 * Math.sin(t * 1.9); // ледь помітна зміна інтенсивності
  const light = fx.theme === 'light'; // світла тема
  // Проходи обведення [товщина, прозорість]: від м'якого ореолу до тонкої лінії
  const pass: [number, number][] = light
    ? [
        [18, 0.05],
        [8, 0.1],
        [3.2, 0.5],
        [1.8, 1],
      ]
    : [
        [26, 0.045],
        [12, 0.09],
        [5, 0.2],
        [2.2, 0.95],
      ];
  for (const [wd, al] of pass) {
    ctx.lineWidth = Math.max(0.6, wd * th * (wd > 3 ? gl : 1));
    ctx.globalAlpha = r.alpha * al * pulse * (wd > 3 ? gl : 1);
    ctx.strokeStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, R * sx, R, 0, from, to);
    ctx.stroke();
  }
  // Прогрес-світло вздовж лінії (слова «загораються»)
  if (huge && (r.energy ?? -1) >= 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-X - 10, -R - 40, W * (r.energy ?? 0) + 10, 80);
    ctx.clip();
    for (const [wd, al] of [
      [10, 0.12],
      [3, 0.6],
      [1.6, 1],
    ] as const) {
      ctx.lineWidth = wd;
      ctx.globalAlpha = r.alpha * al;
      ctx.strokeStyle = fx.theme === 'dark' ? '#ffd6a8' : '#d4622b';
      ctx.beginPath();
      ctx.ellipse(0, 0, R, R, 0, from, to);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (!huge) {
    // Тонкі концентричні лінії з різною швидкістю
    const lines: [number, number, number, number][] = [
      [1.07, 0.2, 6, 31],
      [1.17, 0.13, 14, -23],
      [1.34, 0.08, 3, 17],
    ]; // [множник радіуса, прозорість, штрих, швидкість]
    lines.forEach(([k, al, dash, sp], i) => {
      ctx.globalAlpha = r.alpha * al * th * (1 + 0.15 * Math.sin(t * 0.6 + i));
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${P.line},1)`;
      ctx.setLineDash(i === 0 ? [] : [dash, dash * 1.6]);
      ctx.lineDashOffset = -t * sp;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * k * sx, R * k, 0, from, to);
      ctx.stroke();
    });
    ctx.setLineDash([]);
  }
  // Комета: повний оберт ≈ 25 с
  let ha: number; // кут голови комети
  const sweep = ((t * 90) % (W * 1.3)) - W * 0.15; // проходження світла по прямій лінії
  if (r.headOverride != null) ha = r.headOverride;
  else if (huge) ha = TOP + (sweep - X) / R;
  else ha = a0 + ((t - fx.cometT0) * TAU) / 25;
  const tail = 1.15; // довжина хвоста комети, рад
  /**
   * Малює хвіст комети градієнтом із коротких відрізків.
   * @param ang - кут голови
   * @param len - довжина хвоста, рад
   * @param wd - товщина
   * @param al - прозорість
   * @param dir - напрямок хвоста (1 або −1)
   */
  const cometStrip = (ang: number, len: number, wd: number, al: number, dir: number) => {
    const n = 30; // кількість відрізків
    for (let i = 0; i < n; i++) {
      const f = i / n; // позиція вздовж хвоста
      ctx.globalAlpha = r.alpha * al * Math.pow(1 - f, 1.7);
      ctx.lineWidth = wd * (1 - f * 0.55);
      ctx.strokeStyle = fx.theme === 'dark' ? '#ffd9a8' : '#e8793a';
      const a1 = ang - dir * f * len; // початок відрізка
      const a2 = ang - dir * (f + 1.2 / n) * len; // кінець відрізка
      ctx.beginPath();
      ctx.ellipse(0, 0, R * sx, R, 0, Math.min(a1, a2), Math.max(a1, a2));
      ctx.stroke();
    }
  };
  if (reveal >= 0.999 || r.headOverride != null) {
    cometStrip(ha, huge ? (W * 0.2) / R : tail, 3, 0.9, 1);
    if (!huge) cometStrip(ha + Math.PI * 0.9, 0.9, 1.6, 0.32, -1);
  }
  // Реакція підсвітки на курсор
  if ((r.curs ?? 0) > 0.02 && !huge && fx.fine && fx.ptr.has) {
    const ca = (r.curs ?? 0) * r.alpha * (fx.theme === 'dark' ? 1 : 0.6); // сила підсвітки
    for (const [span, al, wd] of [
      [0.95, 0.06, 7],
      [0.6, 0.12, 3.2],
      [0.28, 0.22, 1.8],
    ] as const) {
      ctx.globalAlpha = ca * al;
      ctx.lineWidth = wd;
      ctx.strokeStyle = '#ffe0bd';
      ctx.beginPath();
      ctx.ellipse(0, 0, R * sx, R, 0, fx.curAng - span / 2, fx.curAng + span / 2);
      ctx.stroke();
    }
  }
  // Оптичний відблиск камери
  if ((r.flare ?? 0) > 0.02 && !huge) {
    const hx = Math.cos(ha) * R * sx; // голова комети
    const hy = Math.sin(ha) * R; // голова комети по Y
    ctx.save();
    ctx.translate(hx, hy);
    ctx.globalAlpha = r.alpha * (r.flare ?? 0) * pulse;
    const g1 = ctx.createRadialGradient(0, 0, 0, 0, 0, 46); // ореол відблиску
    g1.addColorStop(0, `rgba(${P.core},1)`);
    g1.addColorStop(0.12, 'rgba(255,214,150,.95)');
    g1.addColorStop(0.35, 'rgba(255,115,5,.4)');
    g1.addColorStop(1, 'rgba(255,105,41,0)');
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, TAU);
    ctx.fill();
    ctx.rotate(-0.14);
    const L = W * 0.11; // півдовжина променя
    const g2 = ctx.createLinearGradient(-L, 0, L, 0); // промінь
    g2.addColorStop(0, 'rgba(255,216,146,0)');
    g2.addColorStop(0.42, 'rgba(255,216,146,.35)');
    g2.addColorStop(0.5, 'rgba(255,247,206,1)');
    g2.addColorStop(0.58, 'rgba(255,199,139,.3)');
    g2.addColorStop(1, 'rgba(255,199,139,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(-L, -0.9, L * 2, 1.8);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Малює орбіти сфери: далека половина слабша, ближня чіткіша.
 * @param fx - оточення кадру
 * @param o - стан орбіт
 * @param proj - проєкція сфери
 * @param orbits - орбіти (з уже оновленими alpha / spreadK)
 * @param sph - стан сфери (yaw, pitch)
 */
export function drawOrbits(fx: DrawEnv, o: OrbState, proj: Projection, orbits: Orbit[], sph: Sphere): void {
  if (o.alpha < 0.004) return;
  const { ctx } = fx; // контекст
  const P = PAL[fx.theme]; // палітра
  ctx.save();
  ctx.globalCompositeOperation = P.comp;
  ctx.lineCap = 'round';
  const N = 64; // сегментів на орбіту
  for (const ob of orbits) {
    const segs: number[][] = [[], []]; // точки далекої [0] і ближньої [1] половин
    for (let k = 0; k <= N; k++) {
      const th = (k / N) * TAU; // кут на орбіті
      const p = orbitPt(ob, th, proj.R, sph.yaw, sph.pitch); // точка в просторі
      const pt = screenPoint(proj, p); // екранна точка
      segs[(p[2] ?? 0) > 0 ? 1 : 0]?.push(pt.x, pt.y, k);
    }
    for (const near of [0, 1]) {
      ctx.strokeStyle = `rgba(${P.film},1)`;
      ctx.lineWidth = near ? 1.15 : 0.8;
      ctx.globalAlpha = o.alpha * (near ? 0.58 : 0.17) * ob.w * (fx.theme === 'dark' ? 1 : 0.8);
      ctx.beginPath();
      const a = segs[near] ?? []; // точки половини
      let last = -9; // індекс попередньої точки (розрив → moveTo)
      for (let j = 0; j < a.length; j += 3) {
        const k = a[j + 2] ?? 0; // індекс точки
        if (k - last !== 1) ctx.moveTo(a[j] ?? 0, a[j + 1] ?? 0);
        else ctx.lineTo(a[j] ?? 0, a[j + 1] ?? 0);
        last = k;
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Малює звʼязки між мітками та імпульси світла, що по них біжать (React → Next.js → TypeScript …).
 * @param fx - оточення кадру
 * @param tech - екранні позиції міток за індексом (або null, поки не розкладені)
 * @param sph - стан сфери (імпульси, вибрана мітка)
 * @param fade - прозорість шару 0..1
 * @param nowMs - поточний час, мс
 * @param onPulse - викликається для кожної мітки, яку імпульс зараз стартує або завершує (для підсвітки)
 */
export function drawPulses(fx: DrawEnv, tech: (Pt | null)[], sph: Sphere, fade: number, nowMs: number, onPulse: (i: number, active: boolean) => void): void {
  if (fade < 0.05) return;
  const { ctx } = fx; // контекст
  const P = PAL[fx.theme]; // палітра
  ctx.save();
  ctx.globalCompositeOperation = P.comp;
  for (const [a, b] of LINKS) {
    const A = tech[a]; // початок звʼязку
    const B = tech[b]; // кінець звʼязку
    if (!A || !B) continue;
    const c = linkControl(A, B); // контрольна точка
    ctx.globalAlpha = fade * 0.09 * (sph.hold >= 0 ? 0.5 : 1);
    ctx.strokeStyle = `rgba(${P.film},1)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.quadraticCurveTo(c.x, c.y, B.x, B.y);
    ctx.stroke();
  }
  prunePulses(sph, nowMs);
  for (const p of sph.pulses) {
    const A = tech[p.a]; // початок імпульсу
    const B = tech[p.b]; // кінець імпульсу
    const u = (nowMs - p.t0) / p.dur; // нормований час
    const uu = pulseProgress(nowMs, p); // позиція голови
    if (!A || !B || uu == null) continue;
    for (let k = 0; k < 14; k++) {
      const f = clamp(uu - k * 0.018); // позиція k-ї точки хвоста
      const pt = linkPoint(A, B, f); // екранна точка
      ctx.globalAlpha = fade * (1 - k / 14) * 0.9;
      ctx.fillStyle = k ? '#ffb070' : '#fff1d0';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5 * (1 - k / 18) + 1, 0, TAU);
      ctx.fill();
    }
    onPulse(p.a, u < 0.15 && u > 0);
    onPulse(p.b, u > 0.9 && u < 1.2);
  }
  ctx.restore();
}

/**
 * Малює теплий горизонт: розсіяне світло, планету-«лімб», орбіти, що розійшлись, і сонце.
 * @param fx - оточення кадру
 * @param alpha - прозорість шару 0..1
 * @param t - час, с
 * @returns геометрія горизонту (для підсвітки пилу) або null
 */
export function drawHorizon(fx: DrawEnv, alpha: number, t: number): HorizonGeom | null {
  if (alpha < 0.004) return null;
  const { ctx, W, H } = fx; // контекст і розмір
  const P = PAL[fx.theme]; // палітра
  const dark = fx.theme === 'dark'; // темна тема
  const y = H * (fx.mobile ? 0.9 : 0.88); // висота лімба
  const Rh = W * 1.7; // радіус планети
  const cx = W * 0.5 - fx.parX * 8; // центр планети по X
  const cyc = y + Rh; // центр планети по Y
  ctx.save();
  const pulse = 1 + 0.04 * Math.sin(t * 0.6); // повільна пульсація
  // Розсіяне світло над лімбом
  const g = ctx.createRadialGradient(W * 0.6, y + H * 0.12, 0, W * 0.6, y + H * 0.12, Math.max(W * 0.7, H)); // заливка зарева
  g.addColorStop(0, `rgba(${P.hor[0]},${dark ? 0.9 : 0.85})`);
  g.addColorStop(0.22, `rgba(${P.hor[1]},${dark ? 0.55 : 0.5})`);
  g.addColorStop(0.5, `rgba(${P.hor[2]},.16)`);
  g.addColorStop(1, `rgba(${P.hor[2]},0)`);
  ctx.globalAlpha = alpha * pulse;
  ctx.fillStyle = g;
  ctx.save();
  ctx.scale(1, 0.62);
  ctx.translate(0, y * (1 / 0.62 - 1) - H * 0.1);
  ctx.fillRect(0, 0, W, H / 0.62);
  ctx.restore();
  // Планета (затемнення під лімбом)
  ctx.globalAlpha = alpha;
  ctx.fillStyle = dark ? '#07080b' : '#f3ede6';
  ctx.beginPath();
  ctx.arc(cx, cyc, Rh, 0, TAU);
  ctx.fill();
  // Лімб і концентричні орбіти, що розійшлися
  ctx.globalCompositeOperation = P.comp;
  const d = Math.min(1.2, (W * 0.8) / Rh); // півкут дуги лімба
  const lg = ctx.createLinearGradient(0, 0, W, 0); // градієнт лімба
  const c = dark ? '255,200,140' : '210,98,43'; // колір лімба
  lg.addColorStop(0, `rgba(${c},0)`);
  lg.addColorStop(0.3, `rgba(${c},.8)`);
  lg.addColorStop(0.62, `rgba(${c},1)`);
  lg.addColorStop(1, `rgba(${c},0)`);
  for (const [off, al, wd] of [
    [0, 1, 2.4],
    [-10, 0.35, 8],
    [-26, 0.22, 1.2],
    [-54, 0.15, 1],
    [-95, 0.1, 1],
    [-150, 0.06, 1],
  ] as const) {
    ctx.globalAlpha = alpha * al;
    ctx.lineWidth = wd;
    ctx.strokeStyle = lg;
    ctx.beginPath();
    ctx.arc(cx, cyc, Rh - off, -Math.PI / 2 - d, -Math.PI / 2 + d);
    ctx.stroke();
  }
  // Сонце на лімбі
  const sx = W * 0.62; // положення сонця
  const sy = y - (sx - cx) ** 2 / (2 * Rh); // висота сонця на колі лімба
  ctx.globalAlpha = alpha * pulse;
  const g2 = ctx.createRadialGradient(sx, sy, 0, sx, sy, 120); // ореол сонця
  g2.addColorStop(0, `rgba(${P.core},1)`);
  g2.addColorStop(0.1, 'rgba(255,214,150,.9)');
  g2.addColorStop(0.4, 'rgba(255,120,40,.3)');
  g2.addColorStop(1, 'rgba(255,100,40,0)');
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.arc(sx, sy, 120, 0, TAU);
  ctx.fill();
  const sg = ctx.createLinearGradient(sx - W * 0.25, 0, sx + W * 0.25, 0); // промінь вздовж лімба
  sg.addColorStop(0, 'rgba(255,220,160,0)');
  sg.addColorStop(0.5, 'rgba(255,246,214,1)');
  sg.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sx - W * 0.25, sy - 0.8, W * 0.5, 1.6);
  ctx.restore();
  return { cx, cy: cyc, R: Rh };
}

/**
 * Освітленість точки променями дуги, орбіт, горизонту й курсором (для підсвітки пилу).
 * @param fx - оточення кадру
 * @param x - точка по X, px
 * @param y - точка по Y, px
 * @param A - стан полотна
 * @param hor - геометрія горизонту або null
 * @returns освітленість 0..1
 */
export function lightAt(fx: DrawEnv, x: number, y: number, A: ArcState, hor: HorizonGeom | null): number {
  let l = 0; // накопичена освітленість
  /**
   * Додає світло від кола: чим ближче точка до лінії кола, тим яскравіше.
   * @param cx - центр кола по X
   * @param cy - центр кола по Y
   * @param R - радіус
   * @param a - прозорість кола
   * @param wdt - ширина «шлейфу» світла
   */
  const f = (cx: number, cy: number, R: number | undefined, a: number, wdt: number) => {
    if (!R || a < 0.01) return;
    const d = Math.abs(Math.hypot(x - cx, y - cy) - R); // відстань до лінії кола
    l = Math.max(l, a * Math.exp(-Math.pow(d / wdt, 2)));
  };
  const r = A.ring; // кільце
  if (r.alpha > 0.01 && r.R) f(r.cx ?? 0, r.cy ?? 0, r.R, r.alpha, Math.min(r.R * 0.24, 150));
  const o = A.orb; // орбіти
  if (o.alpha > 0.01 && o.R) f(o.cx ?? 0, o.cy ?? 0, o.R * (1 + (o.k ?? 0) * 1.2), o.alpha * 0.7, o.R * 0.3);
  if (A.hor.alpha > 0.01 && hor) f(hor.cx, hor.cy, hor.R, A.hor.alpha, fx.H * 0.22);
  if (fx.ptr.has && fx.fine) l = Math.max(l, 0.45 * Math.exp(-Math.pow(Math.hypot(x - fx.ptr.x, y - fx.ptr.y) / 140, 2)));
  return l;
}

/**
 * Малює й просуває пил: дрібний, підсвічується біля променів, відсувається від курсора.
 * @param fx - оточення кадру
 * @param dust - частинки (змінюються)
 * @param A - стан полотна
 * @param hor - геометрія горизонту
 * @param dt - час кадру, с
 * @param make - фабрика полотна для спрайтів
 */
export function drawDust(fx: DrawEnv, dust: DustMote[], A: ArcState, hor: HorizonGeom | null, dt: number, make: SpriteFactory): void {
  const { ctx, W, H } = fx; // контекст і розмір
  const P = PAL[fx.theme]; // палітра
  ctx.save();
  ctx.globalCompositeOperation = P.comp;
  for (const d of dust) {
    d.x += d.vx * dt * (0.4 + d.z);
    d.y += d.vy * dt * (0.4 + d.z);
    d.ph += dt * 0.6;
    if (d.x < -0.05) d.x = 1.05;
    if (d.x > 1.05) d.x = -0.05;
    if (d.y < -0.05) d.y = 1.05;
    let x = d.x * W - fx.parX * (4 + d.z * 22); // положення з паралаксом глибини
    let y = d.y * H - fx.parY * (3 + d.z * 14) + Math.sin(d.ph) * 6 * d.z; // те саме по Y
    if (fx.ptr.has && fx.fine) {
      const dx = x - fx.ptr.x; // вектор від курсора
      const dy = y - fx.ptr.y; // те саме по Y
      const q = Math.hypot(dx, dy); // відстань до курсора
      if (q < 130) {
        const f = (1 - q / 130) * 18 * (0.3 + d.z); // сила відштовхування
        x += (dx / (q || 1)) * f;
        y += (dy / (q || 1)) * f;
      }
    }
    const lit = lightAt(fx, x, y, A, hor); // освітленість
    const out = d.z > 0.82 || d.z < 0.12; // дальні й найближчі — поза фокусом
    const size = (out ? 5 + d.z * 9 : d.sz * (0.7 + d.z * 1.2)) * (fx.mobile ? 0.8 : 1); // розмір
    const a = (0.05 + 0.95 * lit) * A.dust * (out ? 0.45 : 0.8) * (0.7 + 0.3 * Math.sin(d.ph * 1.7)) * (fx.theme === 'dark' ? 1 : 0.55); // прозорість
    if (a < 0.01) continue;
    ctx.globalAlpha = Math.min(0.9, a);
    ctx.drawImage(sprite(P.dust, out ? 0.15 : 0.4, make), x - size, y - size, size * 2, size * 2);
  }
  ctx.restore();
}
