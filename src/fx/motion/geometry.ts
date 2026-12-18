// Виміри сцени в пікселях: єдине джерело істини для дуги, телефонів і сфери (їх рахує DOM, а чисті модулі лише читають).

/** Виміри, які рахуються з розмітки й вікна. */
export interface Geometry {
  /** Ширина вікна, px */
  W: number;
  /** Висота вікна, px */
  H: number;
  /** Вузький екран (≤ 680 px) */
  mobile: boolean;
  /** Центр кільця героя по X, px */
  cx0: number;
  /** Центр кільця героя по Y, px */
  cy0: number;
  /** Радіус кільця героя, px */
  R0: number;
  /** Центр спільної сцени (телефони, сфера) по X, px */
  stx: number;
  /** Центр спільної сцени по Y, px */
  sty: number;
  /** Ширина телефона, px */
  pw: number;
  /** Радіус сфери, px */
  SR: number;
  /** Висота, на якій лежить «лінія» дуги в сцені 02, px */
  LY: number;
  /** Верх першого рядка робіт, px */
  rowsTop: number;
  /** Низ списку робіт, px */
  rowsBot: number;
  /** Висота одного рядка робіт, px */
  rowH: number;
  /** Верх кожного рядка робіт, px */
  rowY: number[];
  /** Точка, з якої «вилітає» телефон (стрілка рядка FieldQuote), px */
  arrow: { x: number; y: number };
}

/** Співвідношення висоти телефона до ширини. */
export const PHONE_ASPECT = 2.175;

/** Ширина, до якої вікно вважається вузьким (мобільна композиція). */
export const MOBILE_MAX_WIDTH = 680;

/**
 * Порожні виміри для старту та тестів.
 * @param W - ширина вікна, px
 * @param H - висота вікна, px
 * @returns геометрія з розумними значеннями за замовчуванням
 */
export function defaultGeometry(W = 1440, H = 900): Geometry {
  const mobile = W <= MOBILE_MAX_WIDTH; // чи вузький екран
  const R0 = Math.min(W * 0.43, H * 0.69) / 2; // радіус кільця героя за CSS-формулою
  return {
    W,
    H,
    mobile,
    R0,
    cx0: W * 0.72,
    cy0: H * 0.53,
    stx: W * 0.72,
    sty: H * 0.5,
    pw: Math.min(W * 0.17, H * 0.255),
    SR: Math.min(W * 0.19, H * 0.29),
    LY: H * (mobile ? 0.24 : 0.3),
    rowsTop: H * 0.34,
    rowsBot: H * 0.34 + 360,
    rowH: 120,
    rowY: [H * 0.34, H * 0.34 + 120, H * 0.34 + 240],
    arrow: { x: W * 0.9, y: H * 0.34 + 180 },
  };
}
