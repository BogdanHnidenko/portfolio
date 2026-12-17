import idle from './assets/idle.webp';
import wave from './assets/wave.webp';
import think from './assets/think.webp';
import speak from './assets/speak.webp';
import point from './assets/point.webp';
import approve from './assets/approve.webp';
import shrug from './assets/shrug.webp';
import smile from './assets/smile.webp';
import bye from './assets/bye.webp';
import { ease } from './motion';

// Кожна поза має власний завершений малюнок.
export const portraits = { idle, wave, think, speak, point, approve, shrug, smile, bye };
export type Gesture = keyof typeof portraits;

/** Імітує склади тільки для розмови. Зовнішнє керування має пріоритет.
 * @param kind Вибрана поза.
 * @param time Час від початку репліки.
 * @param override Відкриття рота для синхронізації зі звуком.
 * @returns Частка відкриття губ.
 */
export function speech(kind: Gesture, time: number, override?: number) {
  if (kind !== 'speak') return 0;
  if (override !== undefined) return Math.max(0, Math.min(1, override));
  const phrase = time % 1080; // пауза між фразами
  const weight = ease(phrase / 100) - ease((phrase - 740) / 170); // змикання губ
  return weight * (0.45 + 0.25 * Math.sin(phrase / 39) + 0.16 * Math.sin(phrase / 62));
}
