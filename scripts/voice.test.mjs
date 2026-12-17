// @vitest-environment node
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import manifest from '../src/components/Guide/voice.manifest.json';
import { en } from '../src/i18n/en.ts';
import { ua } from '../src/i18n/ua.ts';
import { clipFile, collectPhrases, VOICES } from './voice/phrases.mjs';
import { runVoice } from './voice/run.mjs';
import { SPOKEN } from './voice/spoken.mjs';
import { createStudio } from './voice/studio.mjs';

// Репліки обох словників
const lines = { en: en.guide.lines, ua: ua.guide.lines };
// Дві маленькі фрази для перевірок запуску
const sample = { en: { ai: [['Hello', 'there']] }, ua: { ai: [['Привіт']] } };

describe('фрази', () => {
  it('одна репліка — одна фраза; заміна вимови й seed міняють хеш, а не субтитри', () => {
    const plain = collectPhrases(sample).find((phrase) => phrase.lang === 'en'); // без замін
    // Та сама репліка з іншим текстом і seed
    const changed = collectPhrases(sample, { en: { 'Hello there': { say: 'Hi', seed: 1 } } }).find((phrase) => phrase.lang === 'en');
    expect(plain).toMatchObject({ lang: 'en', key: 'ai-0', text: 'Hello there', say: 'Hello there' });
    expect(changed).toMatchObject({ text: 'Hello there', say: 'Hi', seed: 1 });
    expect(changed.hash).not.toBe(plain.hash);
  });

  it('кожна заміна вимови відповідає наявній репліці', () => {
    const texts = collectPhrases(lines); // усі репліки
    for (const [lang, overrides] of Object.entries(SPOKEN)) {
      for (const text of Object.keys(overrides)) {
        expect(texts.some((phrase) => phrase.lang === lang && phrase.text === text), text).toBe(true);
      }
    }
  });

  it('AC-10: усі фрази обох мов мають актуальний mp3 у репозиторії', () => {
    for (const phrase of collectPhrases(lines, SPOKEN)) {
      const entry = manifest[phrase.lang][phrase.key]; // запис маніфесту
      expect(entry, `${phrase.lang}/${phrase.key}`).toMatchObject({ file: clipFile(phrase), text: phrase.text });
      expect(existsSync(join('public', entry.file)), entry.file).toBe(true);
    }
  });
});

describe('клієнт VoiceStudio', () => {
  it('недоступність і помилки сервера', async () => {
    const down = createStudio('http://studio', () => Promise.reject(new Error('refused'))); // сервера немає
    expect(await down.available()).toBe(false);
    const broken = createStudio('http://studio', async () => new Response('boom', { status: 500 })); // помилка
    await expect(broken.profileIds()).rejects.toThrow('HTTP 500');
    await expect(broken.generate({ text: 'a', language: 'English', profile: 'p', seed: 1 })).rejects.toThrow('boom');
    const empty = createStudio('http://studio', async () => new Response(new Uint8Array())); // порожньо
    await expect(empty.generate({ text: 'a', language: 'English', profile: 'p', seed: 1 })).rejects.toThrow('порожня');
  });

  it('надсилає форму синтезу', async () => {
    const request = vi.fn(async () => new Response('wav')); // двійник fetch
    await createStudio('http://studio', request).generate({ text: 'a', language: 'English', profile: 'p', seed: 7 });
    const [url, options] = request.mock.calls[0]; // перший виклик
    expect(url).toBe('http://studio/generate');
    expect(Object.fromEntries(options.body)).toEqual({ text: 'a', language: 'English', profile_id: 'p', seed: '7' });
  });
});

describe('runVoice', () => {
  let dir; // тимчасовий public/
  let options; // параметри запуску

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'voice-test-'));
    options = {
      phrases: collectPhrases(sample),
      publicDir: dir,
      manifestPath: join(dir, 'manifest.json'),
      studio: {
        available: vi.fn(async () => true),
        profileIds: vi.fn(async () => Object.values(VOICES).map((voice) => voice.profile)),
        generate: vi.fn(async () => Buffer.from('wav')),
      },
      encode: vi.fn(async (input, output) => {
        await writeFile(output, 'mp3');
        return 1.5;
      }),
      canEncode: async () => true,
      log: vi.fn(),
      warn: vi.fn(),
    };
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('генерує нове, вдруге нічого, видаляє зайве', async () => {
    await mkdir(join(dir, 'voice', 'en'), { recursive: true });
    await writeFile(join(dir, 'voice', 'en', 'old.mp3'), 'x');
    await expect(runVoice(options)).resolves.toEqual({ generated: 2, removed: 1, missing: [] });
    await expect(runVoice(options)).resolves.toEqual({ generated: 0, removed: 0, missing: [] });
    expect(options.studio.generate).toHaveBeenCalledTimes(2);
    const changed = collectPhrases({ ...sample, ua: {} }, { en: { 'Hello there': { say: 'Hi' } } }); // нові фрази
    await expect(runVoice({ ...options, phrases: changed })).resolves.toEqual({ generated: 1, removed: 2, missing: [] });
    expect(await readdir(join(dir, 'voice', 'en'))).toHaveLength(1);
    expect(JSON.parse(await readFile(options.manifestPath, 'utf8')).ua).toEqual({});
  });

  it('перерваний запуск продовжується з місця зупинки', async () => {
    options.studio.generate.mockResolvedValueOnce(Buffer.from('wav')).mockRejectedValue(new Error('crash'));
    await expect(runVoice(options)).rejects.toThrow('crash');
    options.studio.generate.mockReset().mockResolvedValue(Buffer.from('wav'));
    await expect(runVoice(options)).resolves.toMatchObject({ generated: 1 });
  });

  it('повторює спробу після разової помилки', async () => {
    options.studio.generate.mockRejectedValueOnce(new Error('busy'));
    await expect(runVoice(options)).resolves.toMatchObject({ generated: 2 });
  });

  it.each([
    ['без VoiceStudio', (o) => o.studio.available.mockResolvedValue(false), 'VoiceStudio недоступна'],
    ['без ffmpeg', (o) => (o.canEncode = async () => false), 'ffmpeg'],
    ['без профілю', (o) => o.studio.profileIds.mockResolvedValue([]), 'профілю'],
  ])('%s: команда падає, а збірка лише попереджає', async (_, arrange, message) => {
    arrange(options);
    await expect(runVoice(options)).rejects.toThrow(message);
    await expect(runVoice({ ...options, optional: true })).resolves.toMatchObject({ generated: 0, missing: ['ua/ai-0', 'en/ai-0'] });
    expect(options.warn).toHaveBeenCalledWith(expect.stringContaining('en/ai-0'));
  });

  it('у режимі збірки помилка синтезу не зупиняє її', async () => {
    options.studio.generate.mockRejectedValue(new Error('crash'));
    await expect(runVoice({ ...options, optional: true })).resolves.toMatchObject({ missing: ['ua/ai-0', 'en/ai-0'] });
  });
});
