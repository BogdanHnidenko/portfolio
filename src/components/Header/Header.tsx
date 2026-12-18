import { useEffect, useId, useRef, type MouseEvent } from 'react';
import { NAV_ITEMS, PATHS, navLabel } from '../../data/routes';
import { useEffectsOn } from '../../fx/useEffectsOn';
import { useT } from '../../i18n';
import { useGuideStore } from '../Guide/guideStore';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { CloseIcon, MenuIcon } from '../icons/Icons';
import { RouteLink, RouteNavLink } from '../RouteLink/RouteLink';
import s from './Header.module.scss';
import { HeaderCv } from './HeaderCv';
import { HeaderSettings } from './HeaderSettings';
import { MobileMenu } from './MobileMenu';
import { navClass } from './navClass';
import { useLiquidGlass } from './useLiquidGlass';
import { useLogoOrbit } from './useLogoOrbit';
import { useMobileMenu } from './useMobileMenu';

/** Радіус кола меню, px: з запасом накриває панель з будь-якої точки дотику. */
const MENU_REVEAL_PX = 1400;

/**
 * Sticky-хедер: лого (→ Home) з орбітою крапки, десктопна навігація Home · Work · About · Courses · Contact на «рідкому склі»,
 * панель налаштувань (мова, тема, ефекти), кнопка CV. На ≤ 900 px навігація й налаштування ховаються, замість них — бургер,
 * що перетворюється на «X», і меню, яке розкривається колом від точки дотику. Без ефектів (вимкнені, reduced-motion, дотикові
 * пристрої) усе те саме, але спокійно й без анімацій. Пункти меню — справжні посилання на /, /work, /about, /courses, /contact.
 * Елементи з `data-intro` ховає й проявляє збірка головної (AssemblyHome).
 */
export function Header() {
  // Тексти активної мови
  const t = useT();
  // Стан і обробники бургер-меню
  const { open, toggleRef, panelRef, toggle, onLinkClick } = useMobileMenu();
  // id панелі меню для aria-controls бургера
  const menuId = useId();
  // Чи ввімкнені ефекти: від цього залежить скло навігації й орбіта лого
  const effects = useEffectsOn();
  // Навігація, її скляна «таблетка» і крапка логотипа
  const navRef = useRef<HTMLElement>(null);
  // Скляна «таблетка» навігації
  const glassRef = useRef<HTMLSpanElement>(null);
  // Обгортка крапки логотипа з шлейфом
  const dotRef = useRef<HTMLSpanElement>(null);
  useLiquidGlass(navRef, glassRef, effects);
  // Орбіта крапки при наведенні на лого
  const orbit = useLogoOrbit(dotRef, effects);

  /**
   * Бургер: ставить центр кола розкриття в точку дотику (для клавіатури — у центр бургера) і перемикає меню.
   * @param event - клік по бургеру
   */
  const onBurger = (event: MouseEvent<HTMLButtonElement>) => {
    // Панель і її обгортка (панель прихована, тож міряємо обгортку, що стоїть під хедером)
    const panel = panelRef.current;
    // Обгортка панелі меню (вона завжди в DOM, на відміну від прихованої панелі)
    const wrap = panel?.parentElement;
    if (panel && wrap && !open) {
      const box = wrap.getBoundingClientRect(); // межі обгортки меню
      const burger = event.currentTarget.getBoundingClientRect(); // межі бургера
      // Клавіатурний клік не має координат: беремо центр бургера
      const keyboard = event.detail === 0;
      // Центр кола по X: точка дотику або центр бургера
      const x = keyboard ? burger.left + burger.width / 2 : event.clientX;
      // Центр кола по Y: точка дотику або центр бургера
      const y = keyboard ? burger.top + burger.height / 2 : event.clientY;
      // Верх панелі лежить на 8 px нижче обгортки
      panel.style.setProperty('--ox', `${(x - box.left).toFixed(0)}px`);
      panel.style.setProperty('--oy', `${(y - box.top - 8).toFixed(0)}px`);
      panel.style.setProperty('--mr', `${MENU_REVEAL_PX}px`);
    }
    toggle();
  };

  // Кнопка гіда ховається, поки відкрите меню
  useEffect(() => {
    useGuideStore.setState({ menuOpen: open });
    return () => useGuideStore.setState({ menuOpen: false });
  }, [open]);

  return (
    <header className={s.top} data-testid="site-header">
      <div className={cx(ui.wrap, s.topIn)}>
        <RouteLink className={s.mark} to={PATHS.home} aria-label={t.homeLabel} onPointerEnter={orbit} data-testid="logo-link">
          <span className={s.bh} data-intro="bh">
            BH
          </span>
          <span ref={dotRef} className={s.bd} data-intro="dot" aria-hidden="true">
            <i className={s.trail} data-orbit="tr" />
            <i className={s.trail} data-orbit="tr" />
            <i className={s.trail} data-orbit="tr" />
            <i className={s.head} data-orbit="d" />
          </span>
        </RouteLink>
        <nav ref={navRef} className={s.nav} aria-label={t.navPrimaryLabel} data-intro="nav" data-testid="nav-desktop">
          <span ref={glassRef} className={s.glass} aria-hidden="true" />
          {NAV_ITEMS.map((item) => (
            <RouteNavLink key={item.id} to={PATHS[item.id]} end={item.end} className={navClass} data-testid={`nav-link-${item.id}`}>
              {navLabel(t, item)}
            </RouteNavLink>
          ))}
        </nav>
        <div className={s.topAct} data-intro="right">
          <HeaderSettings />
          <HeaderCv />
          <button
            ref={toggleRef}
            type="button"
            className={cx(s.ibtn, s.burger)}
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? t.menuClose : t.menuOpen}
            onClick={onBurger}
            data-testid="menu-toggle"
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>
      <MobileMenu id={menuId} open={open} panelRef={panelRef} onLinkClick={onLinkClick} />
    </header>
  );
}
