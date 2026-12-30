import { useT } from '../../i18n';
import { useSettings } from '../../store/settings';
import { LIGHT_THEME_ENABLED } from '../../store/themeFlag';
import { MoonIcon, SunIcon } from '../icons/Icons';
import s from './Header.module.scss';

/**
 * Квадратна кнопка перемикання теми dark / light; іконка показує тему, на яку перемкнеться сайт.
 * Коли `LIGHT_THEME_ENABLED` вимкнений, не рендерить нічого.
 */
export function ThemeToggle() {
  // Тексти активної мови: aria-label кнопки
  const t = useT();
  // Активна тема — визначає іконку на кнопці
  const theme = useSettings((state) => state.theme);
  // Дія перемикання теми
  const toggleTheme = useSettings((state) => state.toggleTheme);
  if (!LIGHT_THEME_ENABLED) return null;

  return (
    <button type="button" className={s.ibtn} aria-label={t.themeLabel} onClick={toggleTheme} data-testid="theme-toggle" data-glass>
      {theme === 'dark' ? <SunIcon testId="theme-icon-sun" /> : <MoonIcon testId="theme-icon-moon" />}
    </button>
  );
}
