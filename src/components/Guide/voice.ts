// Чиста логіка озвучки панелі: який mp3 належить репліці, коли гортати бульбашки й наскільки відкривати рот.
import type { Lang } from '../../i18n/types';
import type { BlockKey } from './conversation';
import data from './voice.manifest.json';

/** Запис маніфесту, який створює `npm run voice`. */
export interface VoiceClip {
  /** Шлях відносно кореня сайту */
  file: string;
  /** Тривалість, секунди */
  duration: number;
  /** Субтитри, для яких згенеровано звук */
  text: string;
}

/** Записи за мовою та ключем репліки. */
export type VoiceManifest = Record<Lang, Record<string, VoiceClip>>;

/** Маніфест із репозиторію. */
export const VOICE_MANIFEST = data as VoiceManifest;

/** Тихіше за цю гучність (RMS) рот закритий; множник переводить гучність мовлення у відкриття. */
const SILENCE_RMS = 0.015;
const MOUTH_GAIN = 5; // мовлення з вирівняною гучністю має RMS близько 0.15

/**
 * Знаходить mp3 репліки. Застарілий звук (субтитри вже інші) не грає.
 * @param manifest - маніфест озвучки
 * @param lang - активна мова
 * @param block - блок розмови
 * @param line - номер репліки блоку
 * @param speechLength - кількість реплік привітання: повторне відкриття бере останню
 * @param bubbles - бульбашки репліки
 * @returns запис або null
 */
export function findClip(
  manifest: VoiceManifest,
  lang: Lang,
  block: BlockKey,
  line: number,
  speechLength: number,
  bubbles: string[],
): VoiceClip | null {
  // Ключ репліки: `again` — це остання репліка привітання
  const key = block === 'again' ? `greeting-${speechLength - 1}` : `${block}-${line}`;
  // Запис маніфесту
  const clip = manifest[lang][key];
  return clip && clip.text === bubbles.join(' ') ? clip : null;
}

/**
 * Скільки тримати бульбашку, поки звучить репліка: частка тривалості за довжиною тексту.
 * @param bubbles - бульбашки репліки
 * @param index - номер бульбашки
 * @param duration - тривалість репліки, секунди
 * @returns пауза в мілісекундах
 */
export function bubbleShare(bubbles: string[], index: number, duration: number): number {
  // Довжина всієї репліки
  const total = bubbles.reduce((sum, text) => sum + text.length, 0);
  return total ? (duration * 1000 * bubbles[index].length) / total : 0;
}

/**
 * Відкриття рота за гучністю фрагмента звуку.
 * @param samples - відліки з AnalyserNode, тиша дорівнює 128
 * @returns значення 0..1
 */
export function mouthLevel(samples: Uint8Array): number {
  // Сума квадратів відхилень від тиші
  let sum = 0;
  for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
  // Середньоквадратична гучність
  const rms = Math.sqrt(sum / samples.length);
  return Math.min(1, Math.max(0, (rms - SILENCE_RMS) * MOUTH_GAIN));
}
