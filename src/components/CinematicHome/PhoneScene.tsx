import { useRef, useState, type CSSProperties } from 'react';
import { FIELDQUOTE_SCREEN_HEIGHT, FIELDQUOTE_SCREEN_WIDTH, FIELDQUOTE_SCREENS } from '../../data/apps';
import { phonePose } from '../../fx/math';
import { useScrub } from '../../fx/useScrub';
import { useT } from '../../i18n';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import s from './CinematicHome.module.scss';
import type { SceneProps } from './types';

/** Середня ширина літери дисплейного слова, em (кирилиця ширша за латиницю). */
const LETTER_EM = 0.6;

/** Скриншоти в порядку замін. */
const SCREENS = [FIELDQUOTE_SCREENS.left, FIELDQUOTE_SCREENS.center, FIELDQUOTE_SCREENS.right];

/**
 * Сцена 4 «FieldQuote»: CSS 3D телефон хитається за прокруткою (екран завжди видно) і міняє скриншоти; поруч три слова.
 * Увесь вміст декоративний.
 * @param props - модуль прокрутки і чи закріплена сцена
 * @returns сцена телефона
 */
export function PhoneScene({ scrub, pinned }: SceneProps) {
  // Тексти активної мови
  const t = useT();
  // Сцена і корпус телефона
  const sectionRef = useRef<HTMLElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null); // корпус, що обертається
  // Номер видимого скриншота
  const [screen, setScreen] = useState(0);

  // Ширина найдовшого слова в em: за нею CSS підбирає спільний кегль, щоб слова не заходили під телефон
  const widest = Math.max(...t.fxPhoneWords.map((word) => word.length)) * LETTER_EM;

  useScrub(
    scrub,
    sectionRef,
    pinned ? { start: 'top 68px', end: 'bottom bottom' } : { start: 'top bottom', end: 'bottom top' },
    (progress) => {
      // Поза телефона за прогресом
      const pose = phonePose(progress, pinned);
      if (phoneRef.current) {
        phoneRef.current.style.transform = `rotateY(${pose.rotateY}deg) rotateX(8deg) rotateZ(${pose.rotateZ}deg)`;
      }
      setScreen(pose.screen);
    },
  );

  return (
    <section ref={sectionRef} className={s.phoneScene} data-scene="4" data-testid="fx-scene">
      <div className={s.sticky} aria-hidden="true">
        {t.fxPhoneWords.map((word, i) => (
          <div
            key={word}
            className={s.word}
            style={{ '--widest': widest, '--own': `${word.length * LETTER_EM}em` } as CSSProperties}
            data-word-index={i}
            data-active={i === screen ? '' : undefined}
          >
            {word}
          </div>
        ))}
        <div className={s.stage} data-testid="fx-phone-3d">
          <div ref={phoneRef} className={s.phone}>
            <div className={s.front}>
              {SCREENS.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  width={FIELDQUOTE_SCREEN_WIDTH}
                  height={FIELDQUOTE_SCREEN_HEIGHT}
                  data-shown={i === screen ? '' : undefined}
                />
              ))}
            </div>
            <div className={s.back} />
            <div className={cx(s.side, s.sideRight)} />
            <div className={cx(s.side, s.sideLeft)} />
          </div>
        </div>
        <div className={s.phoneMeta}>
          <span className={ui.lbl}>{`${t.featTitle} · iOS & Android`}</span>
          <span className={s.dots}>
            {SCREENS.map((src, i) => (
              <i key={src} data-on={i === screen ? '' : undefined} />
            ))}
          </span>
        </div>
      </div>
    </section>
  );
}
