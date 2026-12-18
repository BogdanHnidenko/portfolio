// Значення кожного елемента шести сцен за прогресом скролу `g`. Чисті обчислення без DOM:
// розмітка лише записує ці значення в style / CSS-змінні, тож усе оборотне, а формули перевіряються тестами.
import { clamp, easeIO, easeOut, lerp, win } from './ease';
import type { Geometry } from './geometry';
import { pinVisible, sceneIndex, ST } from './story';

/** Інлайн-стиль елемента; порожній рядок означає «прибрати значення» (діє CSS за замовчуванням). */
export interface StyleFrame {
  opacity: string;
  transform: string;
  filter: string;
}

/** Рядок галереї робіт: змінні відкриття, роздільника й виходу. */
export interface RowFrame {
  rv: string;
  dv: string;
  exo: string;
  exs: string;
  exb: string;
}

/** Показник сцени «Досвід»: поява, зсув підпису й позиції стрічок цифр. */
export interface MetricFrame {
  /** Прогрес маски появи 0..1 */
  rv: number;
  /** Зсув підпису, px */
  mty: string;
  /** Позиція стрічки кожної цифри (в одиницях висоти цифри) */
  strips: number[];
  /** Прогрес лічби 0..1: 1 — цифри на місці */
  count: number;
}

/** Кінцеві значення для всіх сцен на один кадр. */
export interface SceneFrame {
  /** Номер активної сцени 0..5 */
  index: number;
  /** Видимість панелей (pin) кожної сцени */
  pins: boolean[];
  /** Чи видимий шар телефонів */
  phonesOn: boolean;
  hero: {
    /** Прогрес розкриття героя 0..1 і його згладжена версія */
    e: number;
    wrap: StyleFrame;
    glowOpacity: string;
    first: StyleFrame;
    last: StyleFrame;
    /** Статус, роль, технології, кнопки */
    copy: StyleFrame[];
    footOpacity: string;
  };
  chapters: { opacity: string; transform: string }[];
  manifest: {
    pin: StyleFrame;
    /** `--lt` кожного слова */
    words: string[];
    lead: { opacity: string; transform: string };
    metrics: MetricFrame[];
  };
  works: {
    pin: StyleFrame;
    heading: { opacity: string; transform: string };
    rows: RowFrame[];
    dvb: string;
    hintOpacity: string;
    /** Чи треба зняти підсвітку рядка (сцена поза вікном галереї) */
    resetHot: boolean;
  };
  phone: {
    pinOpacity: string;
    /** Прогрес маски кожного з трьох слів */
    words: number[];
    caption: string;
  };
  stack: {
    pinOpacity: string;
    words: number[];
    lead: { opacity: string; transform: string };
    core: { co: string; scale: string };
    hintOpacity: string;
  };
  contact: {
    pinOpacity: string;
    words: number[];
    lead: { opacity: string; transform: string };
    links: { opacity: string; ty: string }[];
  };
}

/** Вхідні дані кадру сцен. */
export interface SceneInput {
  /** Прогрес скролу */
  g: number;
  /** Виміри */
  geom: Geometry;
  /** Висота «лінії» дуги в сцені 03 (з arcState) */
  lineY?: number;
  /** Кількість слів маніфесту */
  wordCount: number;
  /** Значення цифр кожного показника (для стрічок) */
  digits: number[][];
  /** Кількість елементів у ряду фінальних посилань */
  linkCount: number;
}

/**
 * Прозорість як рядок: ≤ 0 → «0», ≥ 1 → порожньо (діє CSS), інакше 3 знаки.
 * @param o - прозорість
 * @returns значення для style.opacity
 */
export function opacityValue(o: number): string {
  if (o <= 0) return '0';
  if (o >= 1) return '';
  return o.toFixed(3);
}

/**
 * Маска появи: зсув рядка вниз у відсотках.
 * @param p - прогрес появи 0..1
 * @param y - початковий зсув, %
 * @returns значення змінної `--wy`
 */
export function maskValue(p: number, y = 110): string {
  return ((1 - p) * y).toFixed(2) + '%';
}

/**
 * Рахує всі значення сцен.
 * @param inp - прогрес, виміри та розміри наборів
 * @returns значення для запису в розмітку
 */
export function sceneFrame(inp: SceneInput): SceneFrame {
  const { g, geom } = inp; // прогрес і виміри
  const e = win(g, 0.22, 1.3); // розкриття героя
  const ee = easeIO(e); // його згладжена версія
  /**
   * Вихід героя «в глибину» для великих слів: зсув вгору-вліво й наближення.
   * @param x - зсув по X, vw
   * @param y - зсув по Y, vh
   * @param z - наближення, px
   * @returns CSS-transform або порожньо
   */
  const dz = (x: number, y: number, z: number) => (e ? `translate3d(${(-ee * x).toFixed(1)}vw,${(-ee * y).toFixed(1)}vh,${(ee * z).toFixed(0)}px)` : '');
  // Блоки тексту героя (статус, роль, технології, кнопки) зникають каскадом
  const copy = [0, 1, 2, 3].map((i) => {
    const o = 1 - win(e, 0 + i * 0.03, 0.26 + i * 0.03); // прозорість блоку тексту
    return { opacity: o >= 1 ? '' : o.toFixed(3), transform: e ? `translateY(${(-(1 - o) * 26).toFixed(1)}px)` : '', filter: '' };
  });
  // Значення героя
  const hero: SceneFrame['hero'] = {
    e,
    wrap: {
      transform: e ? `translate3d(0,0,${(ee * 320).toFixed(1)}px)` : '',
      opacity: e ? (1 - win(e, 0.55, 0.95)).toFixed(3) : '',
      filter: e ? `blur(${(win(e, 0.3, 1) * 7).toFixed(1)}px)` : '',
    },
    glowOpacity: (1 - win(e, 0.2, 0.9)).toFixed(3),
    first: { transform: dz(9, 7, 560), opacity: opacityValue(1 - win(e, 0.25, 0.62)), filter: e ? `blur(${(win(e, 0.2, 0.6) * 9).toFixed(1)}px)` : '' },
    last: { transform: dz(5, 3.5, 330), opacity: opacityValue(1 - win(e, 0.32, 0.72)), filter: '' },
    copy,
    footOpacity: opacityValue(1 - win(e, 0, 0.15)),
  };

  /**
   * Поява підпису розділу: проявлення і виїзд зліва.
   * @param a - початок
   * @param b - кінець
   * @returns стиль підпису
   */
  const chapter = (a: number, b: number) => {
    const p = win(g, a, b); // прогрес появи
    return { opacity: p >= 1 ? '' : p.toFixed(3), transform: `translateX(${(-(1 - p) * 20).toFixed(1)}px)` };
  };
  // Підписи розділів 02..06
  const chapters = [chapter(1.25, 1.55), chapter(3.35, 3.6), chapter(5.5, 5.9), chapter(9.0, 9.3), chapter(10.75, 11.0)];

  // 02 Досвід
  const in2 = win(g, 1.0, 1.32); // вхід панелі
  const out2 = win(g, 3.1, 3.32); // вихід панелі
  const L2 = win(g, 1.55, 2.45); // прогрес «світла» по словах
  const lp = win(g, 2.0, 2.3); // поява ліду
  // Три показники з одометрами
  const metrics = inp.digits.map((digs, i): MetricFrame => {
    const a = 2.1 + i * 0.1; // старт показника
    const rv = win(g, a, a + 0.3); // маска появи
    const c = win(g, a + 0.05, a + 0.75); // прогрес лічби
    return {
      rv,
      mty: ((1 - rv) * 14).toFixed(1) + 'px',
      strips: digs.map((v, k) => lerp(0, v + 10, easeOut(clamp(c * (1 + 0.22 * k))))),
      count: c,
    };
  });
  // Значення сцени «Досвід»
  const manifest: SceneFrame['manifest'] = {
    pin: { opacity: opacityValue(in2 * (1 - out2)), transform: out2 ? `translateY(${-out2 * 36}px)` : '', filter: '' },
    words: Array.from({ length: inp.wordCount }, (_, i) => clamp(L2 * (inp.wordCount + 1.4) - i - 0.2, 0, 1).toFixed(3)),
    lead: { opacity: lp.toFixed(3), transform: `translateY(${((1 - lp) * 14).toFixed(1)}px)` },
    metrics,
  };

  // 03 Роботи
  const lineY = inp.lineY ?? geom.rowsTop; // поточна висота лінії
  const hh = win(g, 3.3, 3.55); // поява заголовка
  // Рядки галереї: лінія дуги відкриває їх зверху вниз
  const rows = geom.rowY.map((top, i): RowFrame => {
    const rv = g < 3.3 ? 0 : easeOut(clamp((lineY - top + 4) / (geom.rowH * 0.6))); // відкриття рядка лінією
    const dv = g < 3.3 ? 0 : clamp((lineY - top + 30) / 70); // видимість роздільника
    const exo = i === 1 ? 1 - win(g, 5.08, 5.3) : 1 - win(g, 4.95, 5.2); // вихід рядка (FieldQuote — окремо)
    return { rv: rv.toFixed(3), dv: dv.toFixed(3), exo: exo.toFixed(3), exs: (1 - (1 - exo) * 0.06).toFixed(3), exb: ((1 - exo) * 6).toFixed(1) + 'px' };
  });
  // Значення сцени «Роботи»
  const works: SceneFrame['works'] = {
    pin: { opacity: opacityValue(win(g, 3.0, 3.32) * (1 - win(g, 5.0, 5.35))), transform: '', filter: '' },
    heading: { opacity: hh.toFixed(3), transform: `translateY(${((1 - hh) * 18).toFixed(1)}px)` },
    rows,
    dvb: (g < 3.3 ? 0 : clamp((lineY - geom.rowsBot + 40) / 70)).toFixed(3),
    hintOpacity: (win(g, 4.3, 4.5) * (1 - win(g, 4.9, 5.0))).toFixed(3),
    resetHot: g > 4.9 || g < 3.4,
  };

  // 04 FieldQuote
  // Значення сцени FieldQuote
  const phone: SceneFrame['phone'] = {
    pinOpacity: opacityValue(win(g, 5.0, 5.3) * (1 - win(g, 8.55, 8.8))),
    words: [0, 1, 2].map((i) => easeOut(win(g, 7.45 + i * 0.24, 7.95 + i * 0.24))),
    caption: (win(g, 7.9, 8.3) * (1 - win(g, 8.35, 8.6))).toFixed(3),
  };

  // 05 Стек
  const spp = win(g, 9.6, 9.9); // поява ліду
  const co = win(g, 9.5, 9.9) * (1 - win(g, 10.2, 10.55)); // видимість ядра BH
  // Значення сцени «Стек»
  const stack: SceneFrame['stack'] = {
    pinOpacity: opacityValue(win(g, 8.9, 9.15) * (1 - win(g, 10.3, 10.65))),
    words: [0, 1].map((i) => easeOut(win(g, 9.3 + i * 0.22, 9.8 + i * 0.22))),
    lead: { opacity: spp.toFixed(3), transform: `translateY(${((1 - spp) * 16).toFixed(1)}px)` },
    core: { co: co.toFixed(3), scale: (0.85 + 0.15 * win(g, 9.5, 10.0)).toFixed(3) },
    hintOpacity: (win(g, 9.9, 10.2) * (1 - win(g, 10.2, 10.45))).toFixed(3),
  };

  // 06 Контакти
  const fpp = win(g, 11.15, 11.4); // поява ліду
  // Значення сцени «Контакти»
  const contact: SceneFrame['contact'] = {
    pinOpacity: opacityValue(win(g, 10.45, 10.8)),
    words: [0, 1, 2].map((i) => easeOut(win(g, 10.85 + i * 0.12, 11.3 + i * 0.12))),
    lead: { opacity: fpp.toFixed(3), transform: `translateY(${((1 - fpp) * 14).toFixed(1)}px)` },
    links: Array.from({ length: inp.linkCount }, (_, i) => {
      const p = win(g, 11.25 + i * 0.05, 11.5 + i * 0.05); // поява посилання
      return { opacity: p.toFixed(3), ty: ((1 - p) * 16).toFixed(1) };
    }),
  };

  return {
    index: sceneIndex(g),
    pins: ST.map((_, i) => pinVisible(g, i)),
    phonesOn: g > 4.8 && g < 9.4,
    hero,
    chapters,
    manifest,
    works,
    phone,
    stack,
    contact,
  };
}
