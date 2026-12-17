// Генерація озвучки: лише нові чи змінені фрази, маніфест оновлюється після кожного файла, тож перерваний запуск продовжується.
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clipFile, planPhrases, VOICES } from './phrases.mjs';

/** Скільки разів пробувати згенерувати фразу. */
const ATTEMPTS = 2;

/**
 * Читає маніфест; відсутній файл — порожній.
 * @param path - шлях маніфесту
 * @returns записи за мовами
 * @throws SyntaxError якщо файл пошкоджений
 */
async function readManifest(path) {
  // Порожні розділи всіх мов
  const empty = Object.fromEntries(Object.keys(VOICES).map((lang) => [lang, {}]));
  if (!existsSync(path)) return empty;
  return { ...empty, ...JSON.parse(await readFile(path, 'utf8')) };
}

/**
 * Атомарно записує маніфест із відсортованими ключами.
 * @param path - шлях маніфесту
 * @param manifest - записи за мовами
 */
async function writeManifest(path, manifest) {
  // Стабільний порядок ключів, щоб git показував лише справжні зміни
  const sorted = Object.fromEntries(
    Object.entries(manifest).map(([lang, entries]) => [
      lang,
      Object.fromEntries(Object.entries(entries).sort(([a], [b]) => a.localeCompare(b))),
    ]),
  );
  await writeFile(`${path}.tmp`, `${JSON.stringify(sorted, null, 2)}\n`);
  await rename(`${path}.tmp`, path);
}

/**
 * Видаляє з маніфесту зниклі фрази, а з диска — файли, на які ніхто не посилається.
 * @param manifest - маніфест, змінюється на місці
 * @param phrases - актуальні фрази
 * @param publicDir - каталог `public/`
 * @returns кількість видалених файлів
 */
async function prune(manifest, phrases, publicDir) {
  // Скільки файлів прибрано
  let removed = 0;
  for (const lang of Object.keys(VOICES)) {
    // Актуальні ключі мови
    const keys = new Set(phrases.filter((phrase) => phrase.lang === lang).map((phrase) => phrase.key));
    for (const key of Object.keys(manifest[lang])) if (!keys.has(key)) delete manifest[lang][key];
    // Файли, які лишаються
    const used = new Set(Object.values(manifest[lang]).map((entry) => entry.file));
    // Каталог мови
    const folder = join(publicDir, 'voice', lang);
    if (!existsSync(folder)) continue;
    for (const name of await readdir(folder)) {
      if (!/\.(mp3|tmp)$/.test(name) || used.has(`voice/${lang}/${name}`)) continue;
      await rm(join(folder, name));
      removed += 1;
    }
  }
  return removed;
}

/**
 * Приводить файли озвучки у відповідність до фраз.
 * @param options - `phrases`, `publicDir`, `manifestPath`, `studio`, `encode`, `canEncode`, `log`, `warn`;
 * `optional` — режим збірки: без VoiceStudio чи ffmpeg і за помилок лише попереджає
 * @returns `generated`, `removed` і `missing` (ключі фраз без актуального mp3)
 * @throws Error поза режимом збірки, якщо генерувати нема чим або фраза не вдалась
 */
export async function runVoice({ phrases, publicDir, manifestPath, studio, encode, canEncode, log, warn, optional = false }) {
  // Поточний маніфест і план роботи
  const manifest = await readManifest(manifestPath);
  // Фрази без актуального mp3
  const { missing } = planPhrases(phrases, manifest, (file) => existsSync(join(publicDir, file)));
  // Ключі фраз без актуального звуку
  const left = new Set(missing.map((phrase) => `${phrase.lang}/${phrase.key}`));
  // Скільки згенеровано
  let generated = 0;

  if (missing.length) {
    // Причина, з якої генерувати неможливо
    let blocker = null;
    if (!(await studio.available())) blocker = 'VoiceStudio недоступна';
    else if (!(await canEncode())) blocker = 'немає ffmpeg або ffprobe';
    else {
      // Профілі, що є в застосунку
      const profiles = await studio.profileIds();
      // Відсутній потрібний профіль
      const absent = Object.values(VOICES).find((voice) => !profiles.includes(voice.profile));
      if (absent) blocker = `немає профілю голосу ${absent.profile}`;
    }
    if (blocker) {
      if (!optional) throw new Error(blocker);
      warn(`Озвучка: ${blocker}. Без актуального mp3 фрази (${left.size}): ${[...left].join(', ')}`);
      return { generated: 0, removed: 0, missing: [...left] };
    }
  }

  for (const [number, phrase] of missing.entries()) {
    // Назва фрази для журналу
    const name = `${phrase.lang}/${phrase.key}`;
    // Фінальний шлях і тимчасові файли
    const file = clipFile(phrase);
    const target = join(publicDir, file); // готовий mp3
    const wav = join(tmpdir(), `voice-${process.pid}-${phrase.hash.slice(0, 8)}.wav`); // сирий синтез
    log(`[${number + 1}/${missing.length}] ${name}: ${phrase.say}`);
    await mkdir(join(publicDir, 'voice', phrase.lang), { recursive: true });
    for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
      try {
        await writeFile(wav, await studio.generate({ text: phrase.say, seed: phrase.seed, ...VOICES[phrase.lang] }));
        // Спершу тимчасовий mp3, щоб перерваний запуск не лишив обрізаний файл
        const duration = await encode(wav, `${target}.tmp`);
        await rename(`${target}.tmp`, target);
        manifest[phrase.lang][phrase.key] = { file, duration, text: phrase.text, hash: phrase.hash };
        await writeManifest(manifestPath, manifest);
        generated += 1;
        left.delete(name);
        break;
      } catch (error) {
        warn(`${name}: спроба ${attempt} з ${ATTEMPTS} не вдалась — ${error.message}`);
        if (attempt === ATTEMPTS && !optional) throw error;
      } finally {
        await rm(wav, { force: true });
        await rm(`${target}.tmp`, { force: true });
      }
    }
  }

  // Прибирання лише після повного проходу: перервана генерація нічого не втрачає
  const removed = await prune(manifest, phrases, publicDir);
  await writeManifest(manifestPath, manifest);
  log(`Озвучка: згенеровано ${generated}, видалено ${removed}, фраз ${phrases.length}, без mp3 ${left.size}`);
  return { generated, removed, missing: [...left] };
}
