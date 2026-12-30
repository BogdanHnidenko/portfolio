import { useT } from '../../i18n';
import type { Lang } from '../../i18n/types';
import { useSettings } from '../../store/settings';
import { cx } from '../../utils/cx';
import s from './Header.module.scss';

/** Для кожної мови: код на кнопці та мова, на яку перемкне клік. */
const LANG_TOGGLE: Record<Lang, { code: string; next: Lang }> = {
  en: { code: 'EN', next: 'ua' },
  ua: { code: 'UA', next: 'en' },
};

/**
 * Кругла кнопка мови: показує код поточної мови (EN / UA), клік перемикає сайт на іншу.
 * `aria-label` і `title` містять видимий код і дію мовою інтерфейсу.
 */
export function LangToggle() {
  // Тексти активної мови: aria-label і title кнопки
  const t = useT();
  // Активна мова — визначає напис і наступну мову
  const lang = useSettings((state) => state.lang);
  // Дія зміни мови
  const setLang = useSettings((state) => state.setLang);
  // Напис кнопки і мова після кліку
  const { code, next } = LANG_TOGGLE[lang];

  return (
    <button
      type="button"
      className={cx(s.ibtn, s.lang)}
      aria-label={t.langToggle}
      title={t.langToggle}
      onClick={() => setLang(next)}
      data-testid="lang-toggle"
      data-glass
    >
      {code}
    </button>
  );
}
