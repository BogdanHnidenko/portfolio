// Чиста логіка озвучки: які фрази є в словнику, що саме читає голос, що треба згенерувати чи видалити.
import { createHash } from 'node:crypto';

/** Версія обробки звуку: зміна параметрів ffmpeg чи запиту перегенерує всі файли. */
export const PIPELINE_VERSION = 1;
/** Seed за замовчуванням, щоб повторна генерація була відтворюваною. */
export const DEFAULT_SEED = 42;

/** Профілі голосу користувача у VoiceStudio; скрипт їх лише читає. */
export const VOICES = {
  ua: { profile: '397452a6', language: 'Ukrainian' },
  en: { profile: '2f1367fb', language: 'English' },
};

/**
 * Збирає фрази гіда: одна репліка — один mp3.
 * @param lines - `guide.lines` словників за мовами: блок → репліки → бульбашки
 * @param spoken - заміни для вимови за мовою та текстом субтитрів: `{ say?, seed? }`
 * @returns фрази з ключем, субтитрами, текстом озвучки, seed і хешем
 */
export function collectPhrases(lines, spoken = {}) {
  return Object.keys(VOICES).flatMap((lang) =>
    Object.entries(lines[lang]).flatMap(([block, speech]) =>
      speech.map((bubbles, index) => {
        // Субтитри репліки так, як їх порівнює сайт
        const text = bubbles.join(' ');
        // Виправлення вимови для цієї репліки
        const override = spoken[lang]?.[text] ?? {};
        // Текст для голосу та seed
        const say = override.say ?? text;
        const seed = override.seed ?? DEFAULT_SEED; // інший seed — інший дубль
        // Відбиток усього, що впливає на звук
        const hash = createHash('sha256')
          .update(JSON.stringify([PIPELINE_VERSION, say, lang, VOICES[lang].profile, seed]))
          .digest('hex');
        return { lang, key: `${block}-${index}`, text, say, seed, hash };
      }),
    ),
  );
}

/**
 * Шлях mp3 фрази відносно `public/`; хеш у назві скидає кеш браузера після зміни.
 * @param phrase - фраза
 * @returns відносний шлях
 */
export function clipFile(phrase) {
  return `voice/${phrase.lang}/${phrase.key}.${phrase.hash.slice(0, 8)}.mp3`;
}

/**
 * Ділить фрази на готові та ті, що треба генерувати.
 * @param phrases - усі фрази
 * @param manifest - поточний маніфест
 * @param exists - чи є файл за шляхом відносно `public/`
 * @returns `ready` і `missing`
 */
export function planPhrases(phrases, manifest, exists) {
  // Готові та відсутні фрази
  const ready = [];
  const missing = []; // нові, змінені або без файла
  for (const phrase of phrases) {
    // Запис маніфесту цієї фрази
    const entry = manifest[phrase.lang]?.[phrase.key];
    if (entry && entry.hash === phrase.hash && exists(entry.file)) ready.push(phrase);
    else missing.push(phrase);
  }
  return { ready, missing };
}
