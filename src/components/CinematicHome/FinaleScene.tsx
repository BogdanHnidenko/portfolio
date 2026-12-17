import { useRef } from 'react';
import { EMAIL_HREF } from '../../data/contacts';
import { EXTERNAL_ROWS } from '../../data/homeLinks';
import { PATHS } from '../../data/routes';
import { useScrub, type ScrubModule } from '../../fx/useScrub';
import { useT } from '../../i18n';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { externalLinkProps } from '../../utils/links';
import { ArrowRightIcon, ArrowUpRightIcon, MailIcon } from '../icons/Icons';
import { RouteLink } from '../RouteLink/RouteLink';
import s from './CinematicHome.module.scss';

/** Масштаб панелі на вході. */
const START_SCALE = 0.82;
/** Радіус панелі на вході й у фіналі, px. */
const START_RADIUS = 64;
const END_RADIUS = 28; // після входу

/**
 * Сцена 6 «Фінал»: оранжева панель із закликом, email і посиланнями; на вході росте за прокруткою.
 * @param props - модуль прокрутки
 * @returns фінальна сцена
 */
export function FinaleScene({ scrub }: { scrub: ScrubModule | null }) {
  // Тексти активної мови
  const t = useT();
  // Сцена і панель
  const sectionRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null); // панель CTA

  useScrub(scrub, sectionRef, { start: 'top 80%', end: 'top 40%' }, (progress) => {
    // Панель, яку масштабуємо
    const panel = panelRef.current;
    if (!panel) return;
    panel.style.transform = `scale(${START_SCALE + (1 - START_SCALE) * progress})`;
    panel.style.borderRadius = `${START_RADIUS + (END_RADIUS - START_RADIUS) * progress}px`;
  });

  return (
    <section ref={sectionRef} className={s.finale} data-scene="6" data-testid="fx-scene">
      <div ref={panelRef} className={s.panel} data-testid="home-cta">
        <span className={s.sub}>{`06 · ${t.fxWords.contact}`}</span>
        <h2 className={s.finaleH}>
          <span className={ui.reveal}>{t.cHeadA}</span> <span className={cx(ui.reveal, s.serif)}>{t.cHeadB}</span>
        </h2>
        <div className={s.row}>
          <div className={s.mailBox}>
            <span className={s.sub}>{t.cSub}</span>
            <a className={s.ink} href={EMAIL_HREF} data-fx-magnet-el="email" data-testid="home-email">
              <MailIcon />
              {t.emailMe}
            </a>
          </div>
          <div className={s.links} data-testid="home-links">
            {EXTERNAL_ROWS.map((row) => (
              <a key={row.id} href={row.href} {...externalLinkProps(row.href)} data-testid={`home-link-${row.id}`}>
                {row.label}
                <ArrowUpRightIcon />
              </a>
            ))}
            <RouteLink to={PATHS.contact} data-testid="home-link-contacts">
              {t.allContacts}
              <ArrowRightIcon size={14} />
            </RouteLink>
          </div>
        </div>
      </div>
    </section>
  );
}
