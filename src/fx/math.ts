// Чисті обчислення режиму ефектів: обмеження числа, крива expo.out і розбір лічильників. Без DOM, щоб перевіряти тестами.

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
