import { useRef, type CSSProperties } from 'react';
import { SCREEN_ORDER } from '../../data/apps';
import { useT } from '../../i18n';
import { cx } from '../../utils/cx';
import { Phone3D } from './Phone3D';
import s from './PhonesStage.module.scss';
import { RING_STEP_DEG } from './phoneSteps';
import { usePhoneSteps } from './usePhoneSteps';

/**
 * Сцена картки застосунків на Work: один 3D-телефон зі скриншотами FieldQuote та три точки.
 * Прокрутка, свайп чи точка перемикають екран обертом на 360°. Тримання блоку на місці вмикається,
 * коли сцена лежить усередині `[data-phone-track]` і CSS задає `--hold`.
 */
export function PhonesStage() {
  // Тексти активної мови
  const t = useT();
  // Елементи сцени, з якими працює хук кроків
  const stage = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null); // липкий вміст
  const scene = useRef<HTMLDivElement>(null); // сцена для свайпу
  const body = useRef<HTMLDivElement>(null); // корпус, що обертається
  // Поточний екран, напрямок оберту і перехід за точкою
  const { view, go } = usePhoneSteps({ stage, pin, scene, body });

  return (
    <div ref={stage} className={s.stage} data-testid="apps-stage">
      <div ref={pin} className={s.pin}>
        <div
          ref={scene}
          className={s.scene}
          data-spin={view.spin ?? undefined}
          style={{ '--ring': `${RING_STEP_DEG * view.step}deg` } as CSSProperties}
        >
          <div className={s.glow} aria-hidden="true" />
          <div className={cx(s.ring, s.r1)} aria-hidden="true" />
          <div className={cx(s.ring, s.r2)} aria-hidden="true" />
          <div className={s.floor} aria-hidden="true" />
          <div className={s.float}>
            <div className={s.spinner}>
              <Phone3D ref={body} step={view.step} out={view.out} alts={t.appScreenAlts} />
            </div>
          </div>
        </div>
        <div className={s.dots} role="group" aria-label={t.appScreensNav} data-testid="app-phone-dots">
          {SCREEN_ORDER.map((position, index) => (
            <button
              key={position}
              type="button"
              className={s.dot}
              aria-label={t.appScreenAlts[position]}
              aria-current={index === view.step ? 'true' : undefined}
              onClick={() => go(index)}
              data-testid={`app-phone-dot-${index + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
