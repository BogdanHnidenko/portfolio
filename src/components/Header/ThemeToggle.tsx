import type { MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { runThemeWave } from '../../fx/themeWave';
import { useEffectsOn } from '../../fx/useEffectsOn';
import { useT } from '../../i18n';
import { useSettings } from '../../store/settings';
import { cx } from '../../utils/cx';
import { MoonIcon, SunIcon } from '../icons/Icons';
import s from './Header.module.scss';

/** Пропси кнопки теми. */
export interface ThemeToggleProps {
  /** data-testid кнопки: `theme-toggle` у хедері, `menu-theme-toggle` у бургер-меню */
  testId: 'theme-toggle' | 'menu-theme-toggle';
  /** Додатковий клас кнопки (наприклад, приховування на вузьких екранах) */
  className?: string;
}

/**
 * Квадратна кнопка перемикання теми dark / light; іконка показує тему, на яку перемкнеться сайт.
 * З увімкненими ефектами нова тема розходиться хвилею від кнопки (View Transitions або фолбек, 720 мс); без них — миттєво.
 * @param props - data-testid і додатковий клас
 */
export function ThemeToggle({ testId, className }: ThemeToggleProps) {
  // Тексти активної мови: aria-label кнопки
  const t = useT();
  // Активна тема — визначає іконку на кнопці
  const theme = useSettings((state) => state.theme);
  // Дія перемикання теми
  const toggleTheme = useSettings((state) => state.toggleTheme);
  // Чи грають ефекти: без них тема міняється миттєво
  const effects = useEffectsOn();
  // Префікс data-testid іконок: у бургер-меню свій, щоб не дублювати іконки хедера
  const iconPrefix = testId === 'theme-toggle' ? 'theme-icon' : 'menu-theme-icon';

  /**
   * Перемикає тему; з ефектами — хвилею від центру кнопки.
   * @param event - клік по кнопці, з якого береться центр хвилі
   */
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!effects) {
      toggleTheme();
      return;
    }
    // Тема, на яку перемкнемось, і центр кнопки у вікні
    const next = theme === 'dark' ? 'light' : 'dark';
    // Межі кнопки у вікні
    const rect = event.currentTarget.getBoundingClientRect();
    runThemeWave({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, next, () => {
      // Ідемпотентно: фолбек може викликати застосування двічі; flushSync — щоб DOM змінився до знімка нового вигляду
      if (useSettings.getState().theme !== next) flushSync(toggleTheme);
    });
  };

  return (
    <button type="button" className={cx(s.ibtn, className)} aria-label={t.themeLabel} onClick={onClick} data-testid={testId}>
      {theme === 'dark' ? <SunIcon testId={`${iconPrefix}-sun`} /> : <MoonIcon testId={`${iconPrefix}-moon`} />}
    </button>
  );
}
