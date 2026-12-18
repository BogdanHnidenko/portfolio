// Спільний годинник інтро: оверлей (WowIntro) рахує час, а рушій вау-головної читає його й малює героя та дугу.
// Модульний обʼєкт, а не React-стан: рушій читає значення щокадру, і ререндер на кожен кадр не потрібен.

/** Положення кільця героя на екрані (його вимірює рушій). */
export interface IntroRingBox {
  cx: number;
  cy: number;
  R: number;
}

/** Стан інтро. */
export interface IntroClock {
  /** Інтро заплановане або триває */
  active: boolean;
  /** Рушій вау-головної змонтований і виміряв кільце: можна починати */
  ready: boolean;
  /** Відлік пішов */
  started: boolean;
  /** Час інтро, с */
  t: number;
  /** Кільце героя (для польоту крапки) */
  ring: IntroRingBox | null;
}

/** Єдиний годинник інтро на сторінку. */
export const introClock: IntroClock = { active: false, ready: false, started: false, t: 0, ring: null };

/** Атрибут на `<html>`: `wait` — чекаємо рушій, `run` — інтро йде. CSS ховає хедер, гід і героя, поки він стоїть. */
export const INTRO_ATTR = 'data-wow-intro';

/**
 * Повертає годинник у початковий стан (після інтро або в тестах).
 */
export function resetIntroClock(): void {
  introClock.active = false;
  introClock.ready = false;
  introClock.started = false;
  introClock.t = 0;
  introClock.ring = null;
}

/**
 * Поточний час інтро для рушія.
 * @returns секунди, або null, коли інтро немає чи воно ще не почалось
 */
export function introTime(): number | null {
  return introClock.active && introClock.started ? introClock.t : null;
}
