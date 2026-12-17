import { useEffect, useState } from 'react';
import { useT } from '../i18n';
import ui from '../styles/ui.module.scss';
import { cx } from '../utils/cx';

/** Повна тривалість заставки разом із відкриттям шару, мс. */
export const INTRO_MS = 1900;

/** Тривалість відкриття шару після пропуску, мс. */
export const INTRO_SKIP_MS = 300;

/** Затримка між появою сусідніх літер імені, мс. */
const LETTER_STEP_MS = 28;

/** Пропси заставки. */
export interface FxIntroProps {
  /** Ефекти вимикають: шар швидко згасає */
  leaving: boolean;
  /** Викликається, коли шар треба прибрати з DOM */
  onDone: () => void;
}

/**
 * Заставка першого відкриття в сесії: імʼя по літерах, градієнтна лінія, роль і підказка пропуску.
 * Клік або будь-яка клавіша одразу відкривають сторінку; фокус не забирає.
 * @param props - чи згасає і обробник завершення
 */
export function FxIntro({ leaving, onDone }: FxIntroProps) {
  // Тексти активної мови
  const t = useT();
  // Чи користувач пропустив заставку
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    // Таймер прибирання шару
    const timer = window.setTimeout(onDone, skipped ? INTRO_SKIP_MS : INTRO_MS);
    return () => window.clearTimeout(timer);
  }, [skipped, onDone]);

  useEffect(() => {
    /** Пропуск клавішею; саму клавішу не перехоплюємо, щоб Tab працював. */
    const skip = () => setSkipped(true);
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, []);

  // Наскрізний номер літери для стагеру
  let letter = 0;

  return (
    <div
      className={cx('fx-intro', skipped && 'fx-intro-skip', leaving && 'fx-intro-leave')}
      aria-hidden="true"
      onClick={() => setSkipped(true)}
      data-testid="fx-intro"
    >
      <div className="fx-intro-name">
        {t.nameWords.map((word) => (
          <span key={word} className="fx-intro-word">
            {Array.from(word).map((char) => {
              // Затримка появи саме цієї літери
              const delay = `${letter++ * LETTER_STEP_MS}ms`;
              return (
                <span key={delay} style={{ animationDelay: delay }}>
                  {char}
                </span>
              );
            })}
          </span>
        ))}
      </div>
      <div className="fx-intro-line" />
      <div className={cx(ui.lbl, 'fx-intro-role')}>{t.hl[0]}</div>
      <div className={cx(ui.lbl, 'fx-intro-hint')}>{t.fxSkip}</div>
    </div>
  );
}
