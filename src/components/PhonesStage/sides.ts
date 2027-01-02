// Геометрія бічних граней корпуса: 4 прямі ділянки та по 6 смужок на кожен заокруглений кут.

/** Ширина корпуса, u. */
const WIDTH = 256;
/** Висота корпуса, u. */
const HEIGHT = 540;
/** Радіус кута, u. */
const RADIUS = 42;
/** Смужок на один кут. */
const CORNER_PARTS = 6;
/** Напуск смужки кута, щоб між сусідніми не було щілин, u. */
const OVERLAP = 0.8;

/** Бокова кнопка на грані: відступ і довжина у відсотках. */
export interface SideKey {
  left: number;
  width: number;
}

/** Одна грань: центр відносно центра корпуса, поворот, довжина і яскравість металу. */
export interface Side {
  x: number;
  y: number;
  angle: number;
  length: number;
  lit: number;
  keys: readonly SideKey[];
}

/** Кнопки на прямих гранях за кутом грані: одна праворуч (90°), дві ліворуч (270°). */
const KEYS: Readonly<Partial<Record<number, readonly SideKey[]>>> = {
  90: [{ left: 26, width: 15 }],
  270: [
    { left: 62, width: 10 },
    { left: 74, width: 10 },
  ],
};

/**
 * Описує грань із яскравістю, що залежить від її повороту (імітація світла).
 * @param x - центр по горизонталі, u
 * @param y - центр по вертикалі, u
 * @param angle - поворот грані, градуси
 * @param length - довжина, u
 * @returns грань
 */
function side(x: number, y: number, angle: number, length: number): Side {
  // Яскравість металу, %
  const lit = Math.round(22 + 22 * Math.cos(((angle + 40) * Math.PI) / 180));
  return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), angle, length: Number(length.toFixed(2)), lit, keys: KEYS[angle] ?? [] };
}

/**
 * Будує всі грані корпуса.
 * @returns 28 граней
 */
export function buildSides(): Side[] {
  // Кут дуги однієї смужки, градуси
  const arc = 90 / CORNER_PARTS;
  // Відстань від центра кута до середини смужки
  const radius = RADIUS * Math.cos(((arc / 2) * Math.PI) / 180);
  // Довжина смужки з напуском
  const length = 2 * RADIUS * Math.sin(((arc / 2) * Math.PI) / 180) + OVERLAP;
  // Прямі ділянки
  const straight = [
    side(0, -HEIGHT / 2, 0, WIDTH - 2 * RADIUS + 1),
    side(WIDTH / 2, 0, 90, HEIGHT - 2 * RADIUS + 1),
    side(0, HEIGHT / 2, 180, WIDTH - 2 * RADIUS + 1),
    side(-WIDTH / 2, 0, 270, HEIGHT - 2 * RADIUS + 1),
  ];
  // Кути: знак по x, знак по y, початковий поворот
  const corners: ReadonlyArray<readonly [number, number, number]> = [
    [1, -1, 0],
    [1, 1, 90],
    [-1, 1, 180],
    [-1, -1, 270],
  ];
  // Смужки кутів
  const rounded = corners.flatMap(([sx, sy, base]) =>
    Array.from({ length: CORNER_PARTS }, (_, index) => {
      // Поворот смужки
      const angle = base + arc * (index + 0.5);
      // Той самий кут у радіанах
      const rad = (angle * Math.PI) / 180;
      return side(sx * (WIDTH / 2 - RADIUS) + radius * Math.sin(rad), sy * (HEIGHT / 2 - RADIUS) - radius * Math.cos(rad), angle, length);
    }),
  );
  return [...straight, ...rounded];
}
