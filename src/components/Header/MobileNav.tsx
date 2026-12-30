import { useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { NAV_ITEMS, PATHS, navLabel } from '../../data/routes';
import { useT } from '../../i18n';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { RouteNavLink } from '../RouteLink/RouteLink';
import s from './Header.module.scss';
import { navClass } from './navClass';
import { useHideOnScroll } from './useHideOnScroll';
import { useScrollStrip } from './useScrollStrip';

/**
 * Ряд вкладок під хедером (≤ 900 px): 5 пунктів Home · Work · About · AI · Contact однакової ширини,
 * з горизонтальною прокруткою, коли не вміщаються. Ховається при прокрутці сторінки вниз (`data-hidden`),
 * повертається при прокрутці вгору; місце в потоці лишається, тож вміст не стрибає.
 */
export function MobileNav() {
  // Тексти активної мови
  const t = useT();
  // Поточний шлях і ключ запису історії
  const { pathname, key } = useLocation();
  // Увесь ряд, прокручувана стрічка і список пунктів
  const rowRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null); // стрічка
  const listRef = useRef<HTMLDivElement>(null); // список
  // Чи схований ряд і дія, що повертає його при фокусі
  const { hidden, show } = useHideOnScroll(rowRef, key);
  useScrollStrip(stripRef, listRef, pathname);

  return (
    <nav ref={rowRef} className={s.mnav} aria-label={t.navPrimaryLabel} onFocus={show} data-testid="nav-mobile" data-hidden={hidden}>
      <div className={cx(ui.wrap, s.mnavSlide)}>
        <div className={s.mnavBar} data-glass>
          <div ref={stripRef} className={s.mnavStrip}>
            <div ref={listRef} className={s.mnavList}>
              {NAV_ITEMS.map((item) => (
                <RouteNavLink key={item.id} to={PATHS[item.id]} end={item.end} className={navClass} data-testid={`mnav-link-${item.id}`}>
                  {navLabel(t, item)}
                </RouteNavLink>
              ))}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
