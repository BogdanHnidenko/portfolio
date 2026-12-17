import { useLayoutEffect, useRef, useState } from 'react';
import { FxCounter, type CounterMode } from '../../fx/FxCounter';
import { litWords, MANIFEST_END } from '../../fx/math';
import { useScrub } from '../../fx/useScrub';
import { useT } from '../../i18n';
import s from './CinematicHome.module.scss';
import { SceneEyebrow } from './SceneEyebrow';
import type { SceneProps } from './types';

/**
 * Сцена 2 «Маніфест»: слова `pitch` «загоряються» за прокруткою, далі рахують три показники.
 * @param props - модуль прокрутки і чи закріплена сцена
 * @returns сцена маніфесту
 */
export function ManifestoScene({ scrub, pinned }: SceneProps) {
  // Тексти активної мови
  const t = useT();
  // Сцена й абзац зі словами
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null); // абзац маніфесту
  // Останній прогрес прокрутки; 1 — поки прокрутки немає, усе «горить»
  const progressRef = useRef(1);
  // Чи вже час рахувати (лише для закріпленої сцени)
  const [counting, setCounting] = useState(false);
  // Слова маніфесту (нерозривні пробіли не ділять)
  const words = t.pitch.split(' ');

  /**
   * Гасить ще не «досягнуті» слова.
   * @param progress - прогрес сцени
   */
  const paint = (progress: number) => {
    // Спани слів
    const spans = textRef.current?.querySelectorAll('[data-word]') ?? [];
    // Скільки слів горить
    const lit = litWords(progress, spans.length);
    spans.forEach((span, i) => span.toggleAttribute('data-unlit', i >= lit));
  };

  useScrub(
    scrub,
    sectionRef,
    pinned ? { start: 'top 68px', end: 'bottom bottom' } : { start: 'top 80%', end: 'bottom 70%' },
    (progress) => {
      progressRef.current = progress;
      paint(progress);
      if (progress >= MANIFEST_END) setCounting(true);
    },
  );

  // Інша мова — нові спани: фарбуємо їх за тим самим прогресом
  useLayoutEffect(() => paint(progressRef.current), [t.pitch]);

  // Коли запускати лічильники
  const mode: CounterMode = !scrub || !pinned ? 'auto' : counting ? 'run' : 'wait';

  return (
    <section ref={sectionRef} className={s.mani} data-scene="2" data-testid="fx-scene">
      <div className={s.sticky}>
        <SceneEyebrow index="02" title={t.fxWords.home} />
        <p ref={textRef} className={s.big} data-testid="hero-pitch">
          {words.map((word, i) => (
            // Порядок слів сталий, тому індекс разом зі словом — надійний ключ
            <span key={`${i}-${word}`}>
              {i > 0 && ' '}
              <span data-word="" data-digit={/\d/.test(word) ? '' : undefined}>
                {word}
              </span>
            </span>
          ))}
        </p>
        <div className={s.stats}>
          {t.istats.map((stat) => (
            <div key={stat.l} data-testid="home-stat">
              <div className={s.statV}>
                <FxCounter value={stat.v} mode={mode} />
              </div>
              <div className={s.statL}>{stat.l}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
