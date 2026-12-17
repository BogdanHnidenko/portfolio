import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Двійник вузла-джерела
const source = { buffer: null, onended: null as (() => void) | null, connect: vi.fn(), start: vi.fn(), stop: vi.fn(), disconnect: vi.fn() };
// Стан двійника контексту
let state = 'running';
const resume = vi.fn(() => Promise.resolve()); // дозвіл звуку

/** Мінімальний AudioContext для jsdom. */
class FakeContext {
  destination = {};
  /** Поточний стан, керований тестом. */
  get state() {
    return state;
  }
  resume = resume;
  decodeAudioData = vi.fn(() => Promise.resolve({}));
  createBufferSource = () => source;
  createAnalyser = () => ({ fftSize: 0, connect: vi.fn(), disconnect: vi.fn(), getByteTimeDomainData: vi.fn() });
}

/** Свіжий модуль без збереженого контексту. */
async function load() {
  vi.resetModules();
  return import('./voicePlayer');
}

/** Набір обробників-шпигунів. */
const events = () => ({ onStart: vi.fn(), onEnd: vi.fn(), onError: vi.fn(), onLevel: vi.fn() });

beforeEach(() => {
  state = 'running';
  vi.clearAllMocks();
  vi.stubGlobal('AudioContext', FakeContext);
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) })));
});

afterEach(() => vi.unstubAllGlobals());

describe('voicePlayer', () => {
  it('без Web Audio нічого не робить', async () => {
    vi.stubGlobal('AudioContext', undefined);
    // Свіжий модуль без Web Audio
    const { canPlayVoice, unlockVoice } = await load();
    expect(canPlayVoice()).toBe(false);
    unlockVoice();
    expect(resume).not.toHaveBeenCalled();
  });

  it('грає файл і повідомляє про початок та кінець', async () => {
    // Свіжий модуль
    const { playVoice, unlockVoice } = await load();
    unlockVoice();
    const spies = events(); // обробники
    playVoice('/a.mp3', spies);
    await vi.waitFor(() => expect(spies.onStart).toHaveBeenCalled());
    source.onended?.();
    expect(spies.onLevel).toHaveBeenLastCalledWith(0);
    expect(spies.onEnd).toHaveBeenCalled();
  });

  it('зупинка глушить джерело й скасовує події', async () => {
    // Свіжий модуль
    const { playVoice, unlockVoice } = await load();
    unlockVoice();
    const spies = events(); // обробники
    // Зупинка цього запуску
    const stop = playVoice('/a.mp3', spies);
    await vi.waitFor(() => expect(source.start).toHaveBeenCalled());
    stop();
    expect(source.stop).toHaveBeenCalled();
    expect(source.onended).toBeNull();
  });

  it.each([
    ['без дозволу кліком', () => {}, false],
    ['за відсутнього файла', () => vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: false, status: 404 }))), true],
    ['коли браузер блокує звук', () => (state = 'suspended'), true],
  ])('%s повідомляє про помилку', async (_, arrange, unlock) => {
    arrange();
    // Свіжий модуль
    const { playVoice, unlockVoice } = await load();
    if (unlock) unlockVoice();
    const spies = events(); // обробники
    playVoice('/a.mp3', spies);
    await vi.waitFor(() => expect(spies.onError).toHaveBeenCalled());
    expect(spies.onStart).not.toHaveBeenCalled();
  });
});
