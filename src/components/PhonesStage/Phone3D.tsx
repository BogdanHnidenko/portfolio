// Обʼємний корпус телефона: 28 граней, спинка з камерою та екран зі скриншотами (чистий CSS 3D).
import { forwardRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  FIELDQUOTE_SCREEN_HEIGHT,
  FIELDQUOTE_SCREEN_WIDTH,
  FIELDQUOTE_SCREENS,
  SCREEN_ORDER,
  type AppScreenPosition,
} from '../../data/apps';
import type { AppScreenAlts } from '../../i18n/types';
import { cx } from '../../utils/cx';
import s from './PhonesStage.module.scss';
import { buildSides } from './sides';

/** Грані корпуса: незмінні, тож рахуються один раз. */
const SIDES = buildSides();

/**
 * Розмита заглушка екрана, чий скриншот не завантажився. Декоративна, тому прихована від скрінрідерів.
 * @param props - позиція екрана (від неї залежить набір блоків) і класи видимості
 */
function BlurredScreen({ position, className }: { position: AppScreenPosition; className: string }) {
  // Блоки «інтерфейсу» для кожного екрана, як у макеті
  const blocks: Record<AppScreenPosition, ReactNode> = {
    left: (
      <>
        <div className={cx(s.bl, s.t)} />
        <div className={cx(s.bl, s.tiles)}>
          <div className={cx(s.bl, s.tile)} />
          <div className={cx(s.bl, s.tile)} />
          <div className={cx(s.bl, s.tile)} />
          <div className={cx(s.bl, s.tile)} />
        </div>
        <div className={cx(s.bl, s.row)} />
      </>
    ),
    right: (
      <>
        <div className={cx(s.bl, s.t)} />
        <div className={cx(s.bl, s.t2)} />
        <div className={cx(s.bl, s.row)} />
        <div className={cx(s.bl, s.row)} />
        <div className={cx(s.bl, s.row)} />
        <div className={cx(s.bl, s.row)} />
      </>
    ),
    center: (
      <>
        <div className={cx(s.bl, s.t)} />
        <div className={cx(s.bl, s.t2)} />
        <div className={cx(s.bl, s.hero)} />
        <div className={cx(s.bl, s.tiles)}>
          <div className={cx(s.bl, s.tile)} />
          <div className={cx(s.bl, s.tile)} />
        </div>
        <div className={cx(s.bl, s.row)} />
      </>
    ),
  };

  return (
    <div className={cx(s.blur, className)} aria-hidden="true" data-testid={`app-screen-${position}-fallback`}>
      {blocks[position]}
    </div>
  );
}

/**
 * Один скриншот на екрані телефона; якщо файл не завантажився, замість нього заглушка.
 * @param props - позиція, alt і класи видимості
 */
function Screen({ position, alt, className }: { position: AppScreenPosition; alt: string; className: string }) {
  // Файлу немає або мережа впала
  const [failed, setFailed] = useState(false);
  if (failed) return <BlurredScreen position={position} className={className} />;
  return (
    <img
      className={cx(s.shot, className)}
      src={FIELDQUOTE_SCREENS[position]}
      alt={alt}
      width={FIELDQUOTE_SCREEN_WIDTH}
      height={FIELDQUOTE_SCREEN_HEIGHT}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      data-testid={`app-screen-${position}`}
    />
  );
}

/** Пропси корпуса телефона. */
interface Phone3DProps {
  /** Номер видимого екрана в SCREEN_ORDER */
  step: number;
  /** Номер екрана, що зникає під час оберту, або null */
  out: number | null;
  /** Підписи скриншотів активною мовою */
  alts: AppScreenAlts;
}

/**
 * Телефон із товщиною: грані, кнопки, спинка та скло з трьома скриншотами, з яких видно один.
 * `ref` вказує на корпус, який обертається.
 */
export const Phone3D = forwardRef<HTMLDivElement, Phone3DProps>(function Phone3D({ step, out, alts }, ref) {
  return (
    <div className={s.body} ref={ref} data-testid="app-phone">
      {SIDES.map((side, index) => (
        <i
          key={index}
          className={s.side}
          aria-hidden="true"
          style={{ '--x': side.x, '--y': side.y, '--t': `${side.angle}deg`, '--l': side.length, '--lit': `${side.lit}%` } as CSSProperties}
        >
          {side.keys.map((key) => (
            <s key={key.left} className={s.key} style={{ left: `${key.left}%`, width: `${key.width}%` }} />
          ))}
        </i>
      ))}
      <div className={s.back} aria-hidden="true">
        <div className={s.cam}>
          <i />
          <i />
        </div>
        <div className={s.word}>FieldQuote</div>
      </div>
      <div className={s.face}>
        <div className={s.scr}>
          {SCREEN_ORDER.map((position, index) => (
            <Screen
              key={position}
              position={position}
              alt={alts[position]}
              className={cx(index === step && s.on, index === out && s.out)}
            />
          ))}
          <div className={s.glare} aria-hidden="true" />
          <div className={s.sweep} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
});
