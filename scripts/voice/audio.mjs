// Обробка звуку через ffmpeg: моно mp3, обрізані краї тиші та вирівняна гучність.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// ffmpeg і ffprobe як проміси
const exec = promisify(execFile);

/** Цільова інтегральна гучність, LUFS. */
const TARGET_LUFS = -18;
/** Стеля піків (0.84 ≈ −1.5 dBFS): обмежувач не дає підсиленню спричинити кліпінг. */
const LIMITER = 'alimiter=limit=0.84:level=disabled:attack=5:release=50';
/** Обрізання тиші на початку; кінець обрізається тим самим фільтром на розвернутому звуці. */
const TRIM_START = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08';
const TRIM = `${TRIM_START},areverse,${TRIM_START},areverse`; // обидва краї
/** Частота та бітрейт mp3: для голосу цього досить. */
const SAMPLE_RATE = '24000';
const BITRATE = '64k'; // моно

/**
 * Чи встановлений ffmpeg із ffprobe.
 * @returns false якщо хоча б один не запускається
 */
export async function hasFfmpeg() {
  try {
    await Promise.all([exec('ffmpeg', ['-version']), exec('ffprobe', ['-version'])]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Перетворює WAV на фінальний mp3 у два проходи: вимірювання гучності та підсилення з обмежувачем.
 * @param input - шлях до WAV
 * @param output - шлях до mp3
 * @returns тривалість mp3 у секундах
 * @throws Error якщо ffmpeg завершився з помилкою або звук порожній
 */
export async function encodeMp3(input, output) {
  // Перший прохід: лише вимірювання гучності
  const { stderr } = await exec('ffmpeg', ['-hide_banner', '-nostats', '-i', input, '-af', `${TRIM},ebur128`, '-f', 'null', '-']);
  // Підсумкова інтегральна гучність стоїть наприкінці звіту
  const loudness = Number([...stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)?.[1]);
  // −70 LUFS — нижня межа вимірювання, тобто тиша
  if (!(loudness > -70)) throw new Error(`у записі лише тиша: ${input}`);
  // Однакове підсилення для всіх фраз замість loudnorm, який на коротких записах дає розкид до 6 дБ
  const gain = (TARGET_LUFS - loudness).toFixed(2);
  await exec('ffmpeg', [
    '-hide_banner', '-nostats', '-y', '-i', input,
    '-af', `${TRIM},volume=${gain}dB,${LIMITER}`,
    '-ac', '1', '-ar', SAMPLE_RATE, '-b:a', BITRATE, '-map_metadata', '-1', '-f', 'mp3', output,
  ]);
  // Тривалість готового файла
  const probe = await exec('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', output]);
  // Секунди з точністю до сотих
  const duration = Math.round(Number(probe.stdout) * 100) / 100;
  if (!(duration > 0)) throw new Error(`порожній mp3: ${output}`);
  return duration;
}
