// Пружини: фізична (напівнеявна інтеграція) і крива CSS `linear()`, що відтворює таку саму пружину в transition.

/** Результат `springCurve`: готове значення для CSS і час заспокоєння. */
export interface SpringCurve {
  /** Значення `linear(...)` для `transition-timing-function` */
  css: string;
  /** Час, за який пружина заспокоюється, мс */
  ms: number;
}

/** Крок інтеграції при побудові кривої, с (240 кроків на секунду). */
const CURVE_STEP = 1 / 240;
/** Кількість кроків, після яких побудова зупиняється, навіть якщо пружина не заспокоїлась (4 с). */
const CURVE_MAX_STEPS = 960;
/** Кожна n-та точка потрапляє в криву. */
const CURVE_EVERY = 5;
/** Допуск по положенню, нижче якого пружина вважається заспокоєною. */
const SETTLE_X = 0.0006;
/** Допуск по швидкості, нижче якого пружина вважається заспокоєною. */
const SETTLE_V = 0.006;
/** Найбільший крок фізичної інтеграції, с. */
const PHYS_STEP = 0.008;

/**
 * Будує CSS-криву `linear()` для пружини з перельотом (від 0 до 1).
 * @param k - жорсткість пружини
 * @param c - демпфування
 * @returns CSS-значення і час заспокоєння в мс
 */
export function springCurve(k: number, c: number): SpringCurve {
  let x = 0; // положення
  let v = 0; // швидкість
  let t = 0; // час, с
  let settled = 1; // час заспокоєння, с (за замовчуванням 1 с)
  const pts: number[] = []; // точки кривої
  for (let i = 0; i < CURVE_MAX_STEPS; i++) {
    v += (-k * (x - 1) - c * v) * CURVE_STEP;
    x += v * CURVE_STEP;
    t += CURVE_STEP;
    if (i % CURVE_EVERY === 0) pts.push(+x.toFixed(4));
    if (Math.abs(x - 1) < SETTLE_X && Math.abs(v) < SETTLE_V) {
      settled = t;
      break;
    }
  }
  pts.push(1);
  return { css: 'linear(0,' + pts.join(',') + ')', ms: Math.round(settled * 1000) };
}

/** Пружина з однією змінною: тягнеться до цілі `t` з інерцією (жорсткість `k`, демпфування `c`). */
export class Spring {
  /** Жорсткість */
  k: number;
  /** Демпфування */
  c: number;
  /** Поточне положення */
  x: number;
  /** Поточна швидкість */
  v = 0;
  /** Ціль, до якої тягнеться пружина */
  t: number;

  /**
   * Створює пружину в стані спокою.
   * @param k - жорсткість
   * @param c - демпфування
   * @param x - початкове положення (і ціль)
   */
  constructor(k: number, c: number, x = 0) {
    this.k = k;
    this.c = c;
    this.x = x;
    this.t = x;
  }

  /**
   * Просуває пружину на `dt` секунд дрібними кроками (стабільно навіть при великому `dt`).
   * @param dt - час кадру, с
   * @returns нове положення
   */
  step(dt: number): number {
    const n = Math.max(1, Math.ceil(dt / PHYS_STEP)); // кількість підкроків
    const h = dt / n; // розмір підкроку
    for (let i = 0; i < n; i++) {
      this.v += (-this.k * (this.x - this.t) - this.c * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }

  /**
   * Чи пружина вже заспокоїлась біля цілі.
   * @param eps - допуск по положенню й швидкості
   * @returns true, якщо далі просувати немає сенсу
   */
  isSettled(eps = 0.05): boolean {
    return Math.abs(this.x - this.t) < eps && Math.abs(this.v) < eps;
  }
}
