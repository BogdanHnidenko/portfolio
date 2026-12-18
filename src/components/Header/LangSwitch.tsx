import { useLayoutEffect, useRef } from 'react';
import { useT } from '../../i18n';
import type { Lang } from '../../i18n/types';
import { useSettings } from '../../store/settings';
import { cx } from '../../utils/cx';
import s from './Header.module.scss';

/** Кнопки перемикача мов у порядку відображення. */
const LANG_OPTIONS: readonly { lang: Lang; label: string }[] = [
  { lang: 'en', label: 'EN' },
  { lang: 'ua', label: 'UA' },
];

/** Пропси перемикача мов. */
export interface LangSwitchProps {
  /** Префікс data-testid кнопок: `lang` у хедері, `menu-lang` у бургер-меню */
  testIdPrefix: 'lang' | 'menu-lang';
  /** Додатковий клас обгортки (наприклад, приховування на вузьких екранах) */
  className?: string;
}

/**
 * Сегментований перемикач EN / UA: змінює мову в глобальному сторі, активна кнопка має `aria-pressed`.
 * Скляний індикатор під активною кнопкою пружинно перетікає між EN і UA (CSS-перехід за змінними `--seg-x`, `--seg-w`).
 * Той самий контрол стоїть у хедері й у панелі бургер-меню.
 * @param props - префікс data-testid і додатковий клас
 */
export function LangSwitch({ testIdPrefix, className }: LangSwitchProps) {
  // Тексти активної мови: підпис групи кнопок
  const t = useT();
  // Активна мова — для aria-pressed і підсвітки кнопок
  const lang = useSettings((state) => state.lang);
  // Дія зміни мови
  const setLang = useSettings((state) => state.setLang);
  // Обгортка кнопок: на ній стоять змінні положення індикатора
  const groupRef = useRef<HTMLDivElement>(null);

  // Індикатор стає під активну кнопку; перемір також, коли панель відкрилась і кнопки отримали розмір
  useLayoutEffect(() => {
    // Обгортка і її активна кнопка
    const group = groupRef.current;
    // Активна кнопка мови
    const active = group?.querySelector<HTMLElement>('button[aria-pressed="true"]');
    if (!group || !active) return;
    /** Записує положення й ширину активної кнопки, якщо вона вже має розмір. */
    const place = () => {
      if (!active.offsetWidth) return;
      group.style.setProperty('--seg-x', `${active.offsetLeft}px`);
      group.style.setProperty('--seg-w', `${active.offsetWidth}px`);
    };
    place();
    if (typeof ResizeObserver === 'undefined') return;
    // Спостерігач: панель налаштувань спершу прихована (0×0), а потім розкривається
    const observer = new ResizeObserver(place);
    observer.observe(active);
    return () => observer.disconnect();
  }, [lang]);

  return (
    <div ref={groupRef} className={cx(s.seg, className)} role="group" aria-label={t.langLabel}>
      <i className={s.segI} aria-hidden="true" />
      {LANG_OPTIONS.map((option) => (
        <button
          key={option.lang}
          type="button"
          className={cx(lang === option.lang && s.on)}
          aria-pressed={lang === option.lang}
          onClick={() => setLang(option.lang)}
          data-testid={`${testIdPrefix}-${option.lang}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
