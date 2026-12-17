// `npm run voice`: озвучує фрази гіда голосом власника через локальний VoiceStudio.
// З `--if-available` (перед збіркою) без VoiceStudio лише попереджає.
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';
import { encodeMp3, hasFfmpeg } from './voice/audio.mjs';
import { collectPhrases } from './voice/phrases.mjs';
import { runVoice } from './voice/run.mjs';
import { SPOKEN } from './voice/spoken.mjs';
import { createStudio } from './voice/studio.mjs';

// Корінь проєкту
const root = fileURLToPath(new URL('..', import.meta.url));
// Режим збірки: помилки не зупиняють її
const optional = process.argv.includes('--if-available');

/**
 * Читає репліки гіда зі словника TypeScript через Vite.
 * @param lang - мова
 * @returns `guide.lines` словника
 */
async function loadLines(lang) {
  // Модуль словника
  const { module } = await runnerImport(`${root}src/i18n/${lang}.ts`, { root, configFile: false, logLevel: 'error' });
  return module[lang].guide.lines;
}

try {
  // Фрази обох мов
  const phrases = collectPhrases({ en: await loadLines('en'), ua: await loadLines('ua') }, SPOKEN);
  await runVoice({
    phrases,
    publicDir: `${root}public`,
    manifestPath: `${root}src/components/Guide/voice.manifest.json`,
    studio: createStudio(process.env.VOICESTUDIO_URL || undefined),
    encode: encodeMp3,
    canEncode: hasFfmpeg,
    log: (message) => process.stdout.write(`${message}\n`),
    warn: (message) => process.stderr.write(`${message}\n`),
    optional,
  });
} catch (error) {
  process.stderr.write(`Озвучка не вдалась: ${error.message}\n`);
  if (!optional) process.exitCode = 1;
}
