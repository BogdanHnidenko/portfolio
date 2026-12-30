import { useId, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { CV_FILENAME, CV_HREF } from '../../data/contacts';
import { NAV_ITEMS, PATHS, navLabel } from '../../data/routes';
import { useT } from '../../i18n';
import { useSettings } from '../../store/settings';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { CloseIcon, DownloadIcon, MenuIcon } from '../icons/Icons';
import { Refraction } from '../Refraction/Refraction';
import { RouteLink, RouteNavLink } from '../RouteLink/RouteLink';
import s from './Header.module.scss';
import { LangSwitch } from './LangSwitch';
import { MobileMenu } from './MobileMenu';
import { navClass } from './navClass';
import { ThemeToggle } from './ThemeToggle';
import { useMobileMenu } from './useMobileMenu';
import { useNavDroplet } from './useNavDroplet';

/**
 * Sticky-хедер: лого (→ Home), десктопна навігація Home · Work · About · AI · Contact, перемикач мов,
 * кнопка теми (лише коли світла тема ввімкнена), компактна кнопка CV (іконка + «CV»). На ≤ 900 px навігація, мова й тема ховаються, замість них — кнопка-бургер
 * і панель меню під хедером. Пункти меню — справжні посилання на /, /work, /about, /ai, /contact.
 */
export function Header() {
  // Тексти активної мови
  const t = useT();
  // Стан і обробники бургер-меню
  const { open, toggleRef, panelRef, toggle, onLinkClick } = useMobileMenu();
  // id панелі меню для aria-controls бургера
  const menuId = useId();
  // Поточний шлях і мова: від них залежить положення краплі меню
  const { pathname } = useLocation();
  const lang = useSettings((state) => state.lang); // активна мова
  // Десктопне меню та крапля під активним пунктом
  const navRef = useRef<HTMLElement>(null);
  const dropRef = useRef<HTMLSpanElement>(null); // крапля
  useNavDroplet(navRef, dropRef, pathname, lang);

  return (
    <header className={s.top} data-testid="site-header" data-vt-layer="header">
      <div className={cx(ui.wrap, s.topIn)}>
        <RouteLink className={s.mark} to={PATHS.home} aria-label={t.homeLabel} data-testid="logo-link" data-glass>
          BH
        </RouteLink>
        <nav ref={navRef} className={s.nav} aria-label={t.navPrimaryLabel} data-testid="nav-desktop" data-glass>
          <span ref={dropRef} className={s.drop} aria-hidden="true" data-testid="nav-droplet" />
          {NAV_ITEMS.map((item) => (
            <RouteNavLink key={item.id} to={PATHS[item.id]} end={item.end} className={navClass} data-testid={`nav-link-${item.id}`}>
              {navLabel(t, item)}
            </RouteNavLink>
          ))}
        </nav>
        <Refraction targetRef={navRef} />
        <div className={s.topAct}>
          <LangSwitch testIdPrefix="lang" className={s.wideOnly} glass />
          <ThemeToggle testId="theme-toggle" className={s.wideOnly} />
          {/* Видимий підпис однаковий в обох мовах, щоб ширина не стрибала; повна назва — в aria-label і title */}
          <a className={cx(ui.btn, ui.primary, ui.sm, s.cv)} href={CV_HREF} download={CV_FILENAME} aria-label={t.cv} title={t.cv} data-testid="cv-header">
            <DownloadIcon size={15} />
            CV
          </a>
          <button
            ref={toggleRef}
            type="button"
            className={cx(s.ibtn, s.burger)}
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? t.menuClose : t.menuOpen}
            onClick={toggle}
            data-testid="menu-toggle"
            data-glass
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>
      <MobileMenu id={menuId} open={open} panelRef={panelRef} onLinkClick={onLinkClick} />
    </header>
  );
}
