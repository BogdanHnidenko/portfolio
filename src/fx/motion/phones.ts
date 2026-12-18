// Телефони FieldQuote: стан кожного апарата за `g` (політ із рядка, обертання, віяло) і готові CSS-значення для розміщення.
import { easeIO, lerp, smooth, win } from './ease';
import { PHONE_ASPECT } from './geometry';

/** Ключ телефона. */
export type PhoneKey = 'left' | 'center' | 'right';

/** Порядок розміщення: центральний малюється останнім, тож лежить зверху. */
export const PHONE_ORDER: readonly PhoneKey[] = ['left', 'right', 'center'];

/** Стан одного телефона; які поля задані — залежить від ролі. */
export interface PhoneState {
  /** Прогрес польоту з рядка в центр (лише центральний) */
  fly?: number;
  /** Зсув від центру в ширинах / висотах телефона (бічні) */
  dx?: number;
  dy?: number;
  /** Поворот по осях, градуси */
  rz?: number;
  ry?: number;
  /** Глибина, px */
  z?: number;
  /** Масштаб */
  s?: number;
  /** Прозорість */
  o?: number;
  /** Освітленість екрана 0..1 (0 — темний) */
  lit?: number;
  /** Блік по металу корпусу 0..1 */
  gl?: number;
  /** Положення блику по склу, % */
  gx?: number;
}

/** Стани трьох телефонів. */
export type PhoneStates = Record<PhoneKey, PhoneState>;

/** Куди ставити телефони: ширина й центр сцени, і початок польоту (стрілка рядка). */
export interface PhoneBox {
  /** Ширина телефона, px */
  pw: number;
  /** Центр по X, px */
  cx: number;
  /** Центр по Y, px */
  cy: number;
  /** Точка вильоту телефона; без неї стартує з центру */
  arrow?: { x: number; y: number };
}

/** Готові CSS-значення для одного телефона. */
export interface PhonePlacement {
  opacity: string;
  transform: string;
  /** Значення змінної `--gl` корпусу */
  gl: string;
  /** Значення змінної `--dim` екрана */
  dim: string;
  /** Значення змінної `--gx2` блику по склу */
  gx2: string;
  /** Тінь на підлозі */
  shadow: { opacity: string; width: string; transform: string };
}

/**
 * Стан телефонів за прогресом скролу.
 * @param g - прогрес скролу
 * @param final - true: фінальна нерухома композиція (звичайний режим)
 * @returns стани лівого, центрального й правого телефонів
 */
export function phoneStates(g: number, final: boolean): PhoneStates {
  const q1 = easeIO(win(g, 4.9, 5.3)); // «прев'ю» рядка стає телефоном
  const fly = smooth(win(g, 4.85, 5.3)); // політ у центр
  const rot = easeIO(win(g, 5.65, 6.6)); // ребро → екран до глядача
  const fan = easeIO(win(g, 6.9, 7.7)); // розкриття віяла
  const back = easeIO(win(g, 8.3, 8.7)); // згортання віяла
  const edge2 = easeIO(win(g, 8.7, 9.25)); // перевертання ребром перед сферою
  const c: PhoneState = {}; // центральний телефон
  c.fly = final ? 1 : fly;
  c.ry = final ? 0 : (g < 5.65 ? 86 * q1 + 2 * win(g, 5.3, 5.65) : lerp(88, 0, rot)) + edge2 * 88;
  if (!final && g >= 8.3) c.ry = 88 * edge2;
  c.rz = lerp(0, 4, win(g, 6.6, 7.4)) * (1 - back);
  if (final) c.rz = 4;
  c.z = final ? 32 : lerp(0, 32, win(g, 6.7, 7.5)) * (1 - back);
  c.s = 1;
  c.o = final ? 1 : win(g, 4.85, 4.98) * (1 - win(g, 9.1, 9.35));
  c.lit = final ? 1 : g < 5.3 ? 1 - win(g, 5.0, 5.3) * 0.96 : win(g, 6.2, 6.85) * 0.96 + 0.04;
  c.gl = final ? 0 : win(g, 5.3, 6.0);
  c.gx = final ? 130 : lerp(-130, 130, win(g, 6.75, 7.4));
  const f = final ? 1 : fan * (1 - back); // розкриття бічних
  // Лівий телефон віяла
  const L: PhoneState = {
    dx: -0.66 * f,
    dy: 0.11 * f,
    rz: -12 * f,
    ry: 21 * f,
    z: lerp(-110, 0, f),
    s: lerp(0.94, 1, f),
    o: final ? 1 : win(g, 6.9, 7.12) * (1 - win(g, 8.6, 8.72)),
    lit: 1,
    gl: 0,
    gx: 130,
  };
  // Правий телефон віяла (дзеркальний до лівого)
  const R: PhoneState = { dx: 0.66 * f, dy: 0.02 * f, rz: 15 * f, ry: -21 * f, z: lerp(-110, 0, f), s: lerp(0.94, 1, f), o: L.o, lit: 1, gl: 0, gx: 130 };
  return { center: c, left: L, right: R };
}

/**
 * Рахує CSS-значення розміщення кожного телефона.
 * @param st - стани телефонів
 * @param box - ширина й центр сцени
 * @param parallax - зсув курсора {x, y} у діапазоні −1..1 або null без паралаксу
 * @returns розміщення за ключами телефонів
 */
export function placePhones(st: PhoneStates, box: PhoneBox, parallax: { x: number; y: number } | null): Record<PhoneKey, PhonePlacement> {
  const pw = box.pw; // ширина телефона
  const phh = pw * PHONE_ASPECT; // висота телефона
  const out = {} as Record<PhoneKey, PhonePlacement>; // результат
  for (const k of PHONE_ORDER) {
    const s = st[k]; // стан поточного телефона
    let x: number; // центр по X
    let y: number; // центр по Y
    let scale = s.s ?? 1; // масштаб
    if (k === 'center') {
      const f = s.fly ?? 1; // прогрес польоту
      x = lerp(box.arrow ? box.arrow.x : box.cx, box.cx, f);
      y = lerp(box.arrow ? box.arrow.y : box.cy, box.cy, f);
      scale = lerp(0.15, 1, f);
    } else {
      x = box.cx + (s.dx ?? 0) * pw;
      y = box.cy + (s.dy ?? 0) * phh;
    }
    const ry = (s.ry ?? 0) + (parallax ? parallax.x * 2.2 : 0); // поворот Y з паралаксом
    const rx = parallax ? -parallax.y * 1.6 : 0; // поворот X з паралаксом
    const cy = Math.cos((ry * Math.PI) / 180); // «ширина» корпусу в проєкції
    const shW = pw * (0.55 + 0.5 * Math.abs(cy)) * scale; // ширина тіні
    const flyDim = k === 'center' && (s.fly ?? 1) < 1 ? (s.fly ?? 1) : 1; // тінь з'являється разом із польотом
    out[k] = {
      opacity: (s.o ?? 1).toFixed(3),
      transform: `translate3d(${x - pw / 2}px,${y - phh / 2}px,${s.z || 0}px) rotate(${s.rz || 0}deg) rotateX(${rx}deg) rotateY(${ry}deg) scale(${scale})`,
      gl: (s.gl ?? 0).toFixed(3),
      dim: (1 - (s.lit ?? 1)).toFixed(3),
      gx2: (s.gx ?? 130) + '%',
      shadow: {
        opacity: ((s.o ?? 1) * 0.55 * (s.lit ?? 1) * flyDim).toFixed(3),
        width: shW + 'px',
        transform: `translate3d(${x - shW / 2}px,${y + phh * 0.5 * scale + 8}px,0)`,
      },
    };
  }
  return out;
}
