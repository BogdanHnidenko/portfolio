import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '../../i18n/types';
import type { Theme } from '../../store/settings';
import type { VoiceClip } from './voice';
import { canPlayVoice, playVoice } from './voicePlayer';

/** Скільки чекати початку звуку, перш ніж продовжити лише бульбашками, мс. */
export const VOICE_START_TIMEOUT_MS = 4000;

/** Стан озвучки репліки: `off` — ідемо в темпі тексту. */
export type VoiceStatus = 'off' | 'loading' | 'playing' | 'ended';

/** Що й за яких умов озвучувати. */
export interface VoiceInput {
  /** Номер репліки в розмові; null — зараз нічого не звучить */
  lineId: string | null;
  /** mp3 репліки */
  clip: VoiceClip | null;
  /** Звук вимкнений або панель закривається */
  silent: boolean;
  /** Зміна мови чи теми зупиняє поточний звук */
  lang: Lang;
  theme: Theme;
  /** Приймає відкриття рота 0..1 */
  onLevel: (level: number) => void;
}

/** Поточна репліка й стан її звуку. */
interface Line {
  lineId: string | null;
  lang: Lang;
  theme: Theme;
  status: VoiceStatus;
}

/**
 * Озвучує кожну репліку один раз. Зупинений звук для тієї самої репліки не відновлюється.
 * @param input - репліка, файл і умови
 * @returns стан звуку та примусова зупинка (пропуск репліки)
 */
export function useVoice({ lineId, clip, silent, lang, theme, onLevel }: VoiceInput) {
  // Стан для поточної репліки
  const [line, setLine] = useState<Line>({ lineId: null, lang, theme, status: 'off' });
  // Зупинка поточного звуку
  const stopRef = useRef<() => void>(() => {});
  // Свіжі файл і обробник без перезапуску звуку
  const latest = useRef({ clip, onLevel });
  useEffect(() => {
    latest.current = { clip, onLevel };
  });

  // Нова репліка вирішує, чи звучати; та сама репліка може лише замовкнути
  if (line.lineId !== lineId) {
    // Чи є що й чим грати
    const voiced = lineId !== null && clip !== null && !silent && canPlayVoice();
    setLine({ lineId, lang, theme, status: voiced ? 'loading' : 'off' });
  } else if (line.lang !== lang || line.theme !== theme || (silent && line.status !== 'off')) {
    setLine({ lineId, lang, theme, status: 'off' });
  }

  // Звук живе, доки та сама репліка не вимкнена
  const alive = line.status !== 'off' && line.lineId === lineId;

  useEffect(() => {
    // Файл репліки
    const current = latest.current.clip;
    if (!alive || !current) return;

    /**
     * Змінює стан звуку цієї репліки.
     * @param status - новий стан
     */
    const update = (status: VoiceStatus) => setLine((value) => (value.lineId === lineId ? { ...value, status } : value));

    // Завантаження, що затяглося, не тримає розмову
    const timer = setTimeout(() => {
      stopRef.current();
      update('off');
    }, VOICE_START_TIMEOUT_MS);
    // Запуск відтворення
    const stop = playVoice(`${import.meta.env.BASE_URL}${current.file}`, {
      onStart: () => {
        clearTimeout(timer);
        update('playing');
      },
      onEnd: () => update('ended'),
      onError: () => {
        clearTimeout(timer);
        update('off');
      },
      onLevel: (level) => latest.current.onLevel(level),
    });
    stopRef.current = stop;
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [alive, lineId]);

  /** Негайно зупиняє звук поточної репліки. */
  const stop = useCallback(() => {
    stopRef.current();
    setLine((value) => ({ ...value, status: 'off' }));
  }, []);

  return { status: line.status, stop };
}
