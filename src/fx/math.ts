// Чисті обчислення кіно-режиму: пози 3D-об'єктів і розбір лічильників. Без DOM, щоб перевіряти тестами.

/** Найбільший поворот бічної картки треку, градуси. */
const CARD_ANGLE = 38;
/** Найбільше віддалення бічної картки треку, px. */
const CARD_DEPTH = 220;
/** Наскільки тьмяніє бічна картка. */
const CARD_FADE = 0.25;
/** Золотий кут для розподілу Фібоначчі, рад. */
const GOLDEN_ANGLE = 2.39996;
/** Найбільша довжина декоративної мітки сфери, символів. */
const DECO_MAX_LENGTH = 16;
/** Найбільша кількість декоративних міток сфери. */
const DECO_MAX_COUNT = 16;
/** Частка прогресу маніфесту, на якій «загоряється» останнє слово. */
export const MANIFEST_END = 0.7;

/**
 * Обмежує число діапазоном.
 * @param value - вхідне значення
 * @param min - нижня межа
 * @param max - верхня межа
 * @returns значення в межах [min, max]
 */
export function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Крива «expo.out».
 * @param t - час 0..1
 * @returns прогрес 0..1
 */
export function expoOut(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * Math.max(0, t));
}

/**
 * Скільки слів маніфесту вже «горить».
 * @param progress - прогрес сцени 0..1
 * @param total - кількість слів
 * @returns кількість слів від початку
 */
export function litWords(progress: number, total: number): number {
  return Math.floor(clamp(progress / MANIFEST_END) * total);
}

/** Поза картки горизонтального треку. */
export interface CardPose {
  /** Зсув центру картки від центру сцени, px */
  offset: number;
  /** Поворот навколо вертикальної осі, градуси */
  rotate: number;
  /** Віддалення вглиб, px */
  depth: number;
  opacity: number;
}

/**
 * Поза картки треку: вигнута стрічка, центральна картка фронтальна.
 * @param index - номер картки з нуля
 * @param count - кількість карток
 * @param progress - прогрес сцени 0..1
 * @param step - відстань між центрами карток, px
 * @param width - ширина вікна, px
 * @returns поза картки
 */
export function cardPose(index: number, count: number, progress: number, step: number, width: number): CardPose {
  // Зсув центру картки від центру сцени
  const offset = (index - progress * (count - 1)) * step;
  // Нормований зсув -1..1
  const x = clamp(offset / (width / 2 || 1), -1, 1);
  return { offset, rotate: -x * CARD_ANGLE, depth: -Math.abs(x) * CARD_DEPTH, opacity: 1 - Math.abs(x) * CARD_FADE };
}

/** Найбільший поворот телефона від фронтального положення, градуси: екран завжди видно. */
const PHONE_SWING = 32;

/** Поза телефона FieldQuote. */
export interface PhonePose {
  rotateY: number;
  rotateZ: number;
  /** Номер видимого скриншота */
  screen: number;
}

/**
 * Поза телефона: хитається з боку в бік, не повертаючись спиною. Екран міняється в крайньому положенні:
 * на десктопі три скриншоти, на вузьких екранах — два.
 * @param progress - прогрес сцени 0..1
 * @param wide - чи широкий екран
 * @returns поза телефона
 */
export function phonePose(progress: number, wide: boolean): PhonePose {
  // Прогрес у межах сцени і кількість скриншотів
  const p = clamp(progress);
  const count = wide ? 3 : 2; // на вузьких — одна заміна
  return {
    rotateY: -PHONE_SWING * Math.cos(Math.PI * p * count),
    rotateZ: -4 + p * 8,
    screen: Math.min(count - 1, Math.floor(p * count)),
  };
}

/** Точка сфери міток після повороту. */
export interface SpherePoint {
  x: number;
  y: number;
  /** Близькість до глядача 0..1 */
  near: number;
}

/**
 * Положення мітки на сфері Фібоначчі після повороту.
 * @param index - номер мітки
 * @param count - кількість міток
 * @param radius - радіус сфери, px
 * @param tiltX - поворот навколо горизонтальної осі, градуси
 * @param turnY - поворот навколо вертикальної осі, градуси
 * @returns екранні координати і близькість
 */
export function spherePoint(index: number, count: number, radius: number, tiltX: number, turnY: number): SpherePoint {
  // Висота точки на одиничній сфері
  const y = 1 - (index / Math.max(count - 1, 1)) * 2;
  // Радіус паралелі
  const ring = Math.sqrt(Math.max(0, 1 - y * y));
  // Довгота з урахуванням повороту
  const angle = index * GOLDEN_ANGLE + (turnY * Math.PI) / 180;
  // Нахил у радіанах
  const tilt = (tiltX * Math.PI) / 180;
  // Координати на паралелі
  const x = Math.cos(angle) * ring;
  const z = Math.sin(angle) * ring; // глибина до нахилу
  // Координати після нахилу
  const tiltedY = y * Math.cos(tilt) - z * Math.sin(tilt);
  const tiltedZ = y * Math.sin(tilt) + z * Math.cos(tilt); // глибина після нахилу
  return { x: x * radius, y: tiltedY * radius, near: clamp((tiltedZ + 1) / 2) };
}

/** Мітка сфери: справжній тег стеку або декоративна. */
export interface SphereTag {
  text: string;
  real: boolean;
}

/**
 * Мітки сфери: справжні теги, між якими розкладено декоративні з повного стеку (без дужок, короткі, без дублів).
 * @param real - ключові технології
 * @param items - усі пункти стеку
 * @returns мітки в порядку розкладання
 */
export function sphereTags(real: readonly string[], items: readonly string[]): SphereTag[] {
  // Декоративні назви
  const deco = [...new Set(items.map((item) => item.split(' (')[0] ?? item))]
    .filter((name) => name.length <= DECO_MAX_LENGTH && !real.includes(name))
    .slice(0, DECO_MAX_COUNT);
  return real.flatMap((text, i) => [
    { text, real: true },
    ...deco.slice(i * 2, i * 2 + 2).map((name) => ({ text: name, real: false })),
  ]);
}

/** Розібране значення лічильника. */
export interface CounterParts {
  prefix: string;
  /** Число, до якого рахувати */
  target: number;
  /** Кількість знаків після коми */
  decimals: number;
  /** Десятковий роздільник */
  point: string;
  /** Роздільник тисяч або порожній рядок */
  group: string;
  /** Початковий текст числа */
  number: string;
  suffix: string;
  /** Одиниця виміру після нерозривного пробілу */
  unit: string;
}

/**
 * Розбирає рядок словника на «префікс · число · суфікс · одиниця».
 * @param value - рядок, наприклад `3,5+ роки` чи `1 000+`
 * @returns частини або null, якщо числа немає
 */
export function parseCounter(value: string): CounterParts | null {
  // Позиція останнього нерозривного пробілу
  const space = value.lastIndexOf('\u00a0');
  // Чи після нього слово (одиниця виміру), а не група тисяч
  const hasUnit = space >= 0 && /\p{L}/u.test(value.slice(space + 1));
  // Частина з числом
  const head = hasUnit ? value.slice(0, space) : value;
  // Префікс, число і суфікс
  const match = /^(\D*?)(\d{1,3}(?:[,\u00a0 ]\d{3})+|\d+(?:[.,]\d+)?)(.*)$/s.exec(head);
  if (!match) return null;
  // Частини збігу
  const [, prefix = '', number = '', suffix = ''] = match;
  // Роздільник тисяч, якщо число розбите на трійки
  const group = /^\d{1,3}([,\u00a0 ])\d{3}/.exec(number)?.[1] ?? '';
  // Десяткова частина (лише коли це не тисячі)
  const fraction = group ? null : /([.,])(\d+)$/.exec(number);
  return {
    prefix,
    number,
    suffix,
    group,
    point: fraction?.[1] ?? '.',
    decimals: fraction?.[2]?.length ?? 0,
    target: Number(group ? number.split(group).join('') : number.replace(',', '.')),
    unit: hasUnit ? value.slice(space + 1) : '',
  };
}

/**
 * Форматує проміжне значення лічильника тими самими роздільниками, що й у словнику.
 * @param parts - розібраний рядок
 * @param value - поточне значення
 * @returns текст числа
 */
export function formatCount(parts: CounterParts, value: number): string {
  // Ціла і дробова частини
  const [whole = '0', fraction] = value.toFixed(parts.decimals).split('.');
  // Ціла частина з роздільником тисяч
  const grouped = parts.group ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, parts.group) : whole;
  return fraction ? `${grouped}${parts.point}${fraction}` : grouped;
}
