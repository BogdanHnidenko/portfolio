import { useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { CV_FILENAME, CV_HREF } from '../../data/contacts';
import { NAV_ITEMS, PATHS, navLabel } from '../../data/routes';
import { useT } from '../../i18n';
import { useSettings } from '../../store/settings';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { DownloadIcon } from '../icons/Icons';
import { Refraction } from '../Refraction/Refraction';
import { RouteLink, RouteNavLink } from '../RouteLink/RouteLink';
import s from './Header.module.scss';
import { LangToggle } from './LangToggle';
import { MobileNav } from './MobileNav';
import { navClass } from './navClass';
import { ThemeToggle } from './ThemeToggle';
import { useNavDroplet } from './useNavDroplet';

/**
 * Sticky-хедер: лого (→ Home), десктопна навігація Home · Work · About · AI · Contact, кнопка мови,
 * кнопка теми (лише коли світла тема ввімкнена), компактна кнопка CV (іконка + «CV»). На ≤ 900 px десктопна
 * навігація ховається, а під хедером стоїть ряд вкладок (MobileNav). Мова, тема й CV видимі на всіх ширинах.
 */
export function Header() {
  // Тексти активної мови
  const t = useT();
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
          <LangToggle />
          <ThemeToggle />
          {/* Видимий підпис однаковий в обох мовах, щоб ширина не стрибала; повна назва — в aria-label і title */}
          <a className={cx(ui.btn, ui.primary, ui.sm, s.cv)} href={CV_HREF} download={CV_FILENAME} aria-label={t.cv} title={t.cv} data-testid="cv-header">
            <DownloadIcon size={15} />
            CV
          </a>
        </div>
      </div>
      <MobileNav />
    </header>
  );
}
