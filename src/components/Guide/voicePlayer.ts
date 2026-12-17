// Відтворення mp3 через Web Audio: один AudioContext, дозволений дією користувача, і гучність для руху рота.
import { mouthLevel } from './voice';

/** Розмір вікна аналізу гучності, відліків. */
const ANALYSER_SIZE = 1024;

/** Події одного відтворення. */
export interface PlaybackEvents {
  /** Звук почався */
  onStart: () => void;
  /** Звук дограв до кінця */
  onEnd: () => void;
  /** Файла немає, він не декодується або браузер не дає грати */
  onError: () => void;
  /** Відкриття рота 0..1, кожен кадр */
  onLevel: (level: number) => void;
}

// Спільний контекст; створюється лише з дії користувача
let context: AudioContext | null = null;

/**
 * Чи вміє браузер відтворювати озвучку.
 * @returns false без Web Audio
 */
export function canPlayVoice(): boolean {
  return typeof window.AudioContext === 'function';
}

/** Викликається з кліку: створює й будить AudioContext, інакше браузер заблокує звук. */
export function unlockVoice(): void {
  if (!canPlayVoice()) return;
  try {
    context ??= new AudioContext();
    // Відмова лишає контекст призупиненим — тоді відтворення чесно повідомить про помилку
    context.resume().catch(() => {});
  } catch {
    context = null;
  }
}

/**
 * Вантажить і грає mp3. Помилки приходять у `onError`, а не винятком.
 * @param url - адреса файла
 * @param events - обробники подій
 * @returns зупинка: після неї жодна подія не викликається
 */
export function playVoice(url: string, events: PlaybackEvents): () => void {
  let stopped = false; // чи скасоване відтворення
  let frame = 0; // кадр вимірювання гучності
  let source: AudioBufferSourceNode | null = null; // вузол, що грає
  // Скасування завантаження
  const abort = new AbortController();

  /** Повністю припиняє завантаження, звук і вимірювання. */
  const stop = () => {
    stopped = true;
    abort.abort();
    cancelAnimationFrame(frame);
    if (!source) return;
    source.onended = null;
    source.stop();
    source.disconnect();
    source = null;
  };

  /** Завантажує, декодує й запускає звук. */
  const run = async () => {
    // Контекст, дозволений кліком
    const audio = context;
    if (!audio) throw new Error('звук не дозволений');
    // Відповідь із mp3
    const response = await fetch(url, { signal: abort.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    // Декодовані відліки
    const buffer = await audio.decodeAudioData(await response.arrayBuffer());
    if (stopped) return;
    await audio.resume();
    if (stopped) return;
    if (audio.state !== 'running') throw new Error('звук заблокований браузером');
    // Аналізатор між джерелом і динаміками
    const analyser = audio.createAnalyser();
    analyser.fftSize = ANALYSER_SIZE;
    analyser.connect(audio.destination);
    // Буфер відліків для гучності
    const samples = new Uint8Array(analyser.fftSize);
    source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(analyser);
    source.onended = () => {
      cancelAnimationFrame(frame);
      events.onLevel(0);
      analyser.disconnect();
      events.onEnd();
    };

    /** Передає гучність поточного кадру. */
    const measure = () => {
      analyser.getByteTimeDomainData(samples);
      events.onLevel(mouthLevel(samples));
      frame = requestAnimationFrame(measure);
    };

    source.start();
    events.onStart();
    measure();
  };

  run().catch(() => {
    if (stopped) return;
    stop();
    events.onError();
  });

  return stop;
}
