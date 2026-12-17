import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useT } from '../../i18n';
import { EffectsToggle } from './EffectsToggle';
import { LangSwitch } from './LangSwitch';
import { ThemeToggle } from './ThemeToggle';
import s from './Header.module.scss';

/** Обʼєднує десктопні налаштування в доступну компактну панель. */
export function HeaderSettings() {
  // Стан панелі та її межа для кліку поза нею
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null); // обгортка кнопки і панелі
  const buttonRef = useRef<HTMLButtonElement>(null); // повернення фокусу після Escape
  const menuId = useId(); // звʼязок кнопки з панеллю
  const t = useT(); // назва кнопки активною мовою
  const { pathname } = useLocation(); // закриваємо панель після переходу
  const [renderedPath, setRenderedPath] = useState(pathname); // шлях попереднього рендеру

  if (renderedPath !== pathname) {
    setRenderedPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    /** Закриває панель з клавіатури та повертає фокус до кнопки. */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    /** Закриває панель після натискання поза нею. */
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  // При переході до мобільної розкладки прибираємо обробники прихованої панелі
  useEffect(() => {
    const button = buttonRef.current; // кнопка зникає разом із десктопною панеллю
    if (!open || !button || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => { // нульова ширина означає display: none
      if (entries.some((entry) => entry.contentRect.width === 0)) setOpen(false);
    });
    observer.observe(button);
    return () => observer.disconnect();
  }, [open]);

  return (
    <div ref={containerRef} className={s.settingsWrap}>
      <button ref={buttonRef} type="button" className={s.ibtn} aria-label={t.settingsLabel} aria-expanded={open} aria-controls={menuId} onClick={() => setOpen((value) => !value)} data-testid="header-settings-toggle">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 17h16M8 4v6m8 4v6" />
        </svg>
      </button>
      <div id={menuId} className={s.settingsMenu} hidden={!open} data-testid="header-settings-menu">
        <LangSwitch testIdPrefix="lang" />
        <ThemeToggle testId="theme-toggle" />
        <EffectsToggle testId="effects-toggle" />
      </div>
    </div>
  );
}
