import type { MouseEvent } from 'react';
import { useFxStore } from '../../fx/fxStore';
import { useEffectsOn } from '../../fx/useEffectsOn';
import { useT } from '../../i18n';
import { useSettings } from '../../store/settings';
import { cx } from '../../utils/cx';
import { SparkleIcon } from '../icons/Icons';
import s from './Header.module.scss';

/** Пропси кнопки ефектів. */
export interface EffectsToggleProps {
  /** data-testid кнопки: `effects-toggle` у хедері, `menu-effects-toggle` у бургер-меню */
  testId: 'effects-toggle' | 'menu-effects-toggle';
  /** Додатковий клас кнопки (наприклад, приховування на вузьких екранах) */
  className?: string;
}

/**
 * Кнопка режиму ефектів: перемикає вибір користувача і при увімкненні запускає кільце з центру кнопки.
 * @param props - data-testid і додатковий клас
 */
export function EffectsToggle({ testId, className }: EffectsToggleProps) {
  // Тексти активної мови: підпис і підказка стану
  const t = useT();
  // Чи увімкнені ефекти зараз
  const on = useEffectsOn();
  // Дія збереження вибору
  const setEffects = useSettings((state) => state.setEffects);

  /**
   * Перемикає ефекти; кожне натискання замінює попередній перехід, тож перемагає останнє.
   * @param event - клік по кнопці, з якого береться центр кільця
   */
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    setEffects(!on);
    if (on) {
      useFxStore.getState().stopTransition();
      return;
    }
    // Прямокутник кнопки у вікні
    const rect = event.currentTarget.getBoundingClientRect();
    useFxStore.getState().startTransition(rect.left + rect.width / 2, rect.top + rect.height / 2);
  };

  return (
    <button
      type="button"
      className={cx(s.ibtn, on && s.fxOn, className)}
      aria-pressed={on}
      aria-label={t.effectsLabel}
      title={on ? t.effectsOn : t.effectsOff}
      onClick={onClick}
      data-testid={testId}
    >
      <SparkleIcon filled={on} testId={testId === 'effects-toggle' ? 'effects-icon' : 'menu-effects-icon'} />
    </button>
  );
}
