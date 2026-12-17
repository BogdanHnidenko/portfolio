import { useEffect, useRef, useState } from 'react';
import { CV_FILENAME, CV_HREF, PHOTO_MASK_SRC } from '../../data/contacts';
import { PATHS } from '../../data/routes';
import { FxSplit } from '../../fx/FxSplit';
import { invalidateHero, setHeroTarget } from '../../fx/heroBridge';
import { useT } from '../../i18n';
import home from '../../pages/HomePage.module.scss';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { ArrowRightIcon, DownloadIcon, GlobeIcon } from '../icons/Icons';
import { Photo } from '../Photo/Photo';
import { RouteLink } from '../RouteLink/RouteLink';
import s from './CinematicHome.module.scss';

/** Частка висоти першого екрана, після якої підказка прокрутки зникає. */
const HINT_HIDE_PROGRESS = 0.05;

/** Стан маски вирізу фото: CSS застосовує її лише коли вона точно завантажилась. */
type CutoutStatus = 'loading' | 'ready' | 'error';

/**
 * Сцена 1 «Вхід»: фото, велике імʼя (його частинки малює WebGL), статус, ролі, кнопки й підказка прокрутки.
 * Без WebGL лишаються заголовок із побуквеною появою і DOM-фото.
 * @returns перший екран головної
 */
export function HeroScene() {
  // Тексти активної мови
  const t = useT();
  // Корінь сцени, заголовок і рамка фото для WebGL
  const rootRef = useRef<HTMLElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null); // заголовок з іменем
  const photoRef = useRef<HTMLDivElement>(null); // рамка фото з маскою
  // Чи завантажилась маска вирізу
  const [cutout, setCutout] = useState<CutoutStatus>('loading');

  useEffect(() => {
    // CSS не повідомляє про помилку url(), а невдала маска сховала б фото, тож перевіряємо самі
    const mask = new Image();
    mask.onload = () => setCutout('ready');
    mask.onerror = () => setCutout('error');
    mask.src = PHOTO_MASK_SRC;
    return () => {
      mask.onload = null;
      mask.onerror = null;
    };
  }, []);

  useEffect(() => {
    // Елементи після монтування
    const root = rootRef.current;
    const name = nameRef.current; // заголовок
    const photo = photoRef.current; // рамка фото
    if (!root || !name || !photo) return;
    setHeroTarget({ root, name, photo });
    return () => setHeroTarget(null);
  }, []);

  // Інша мова — інше імʼя, частинки треба перерахувати
  useEffect(() => invalidateHero(), [t.name]);

  useEffect(() => {
    /** Ховає підказку, щойно почали гортати. */
    const onScroll = () => {
      // Сцена, якій ставимо мітку
      const root = rootRef.current;
      root?.toggleAttribute('data-scrolled', window.scrollY > root.offsetHeight * HINT_HIDE_PROGRESS);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Номер першої літери кожного слова для наскрізного стагера
  const offsets = t.nameWords.map((_, i) => t.nameWords.slice(0, i).join('').length);

  return (
    <section ref={rootRef} className={s.hero} data-scene="1" data-testid="fx-hero">
      <div className={s.heroInner} data-testid="home-intro">
        <span className={cx(home.chip, s.status)} data-testid="hero-status">
          <span className={home.dot} aria-hidden="true" />
          {t.status}
        </span>
        <h1 ref={nameRef} className={s.name} aria-label={t.name} data-testid="hero-name">
          {t.nameWords.map((word, i) => (
            <span key={word} className={s.nameWord} data-hero-word={word} aria-hidden="true">
              <FxSplit text={word} by="letter" from={offsets[i]} />
            </span>
          ))}
        </h1>
        <div className={s.under}>
          <p className={s.headline} data-testid="hero-headline">
            {t.hl.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </p>
          <div className={s.ctas}>
            <a className={cx(ui.btn, ui.primary)} href={CV_HREF} download={CV_FILENAME} data-testid="cv-hero">
              <DownloadIcon />
              {t.cv}
            </a>
            <RouteLink className={ui.btn} to={PATHS.work} data-testid="view-work">
              {t.viewWork}
              <ArrowRightIcon className={ui.arr} />
            </RouteLink>
          </div>
        </div>
        <div className={s.photo} data-testid="home-photo">
          <div ref={photoRef} className={s.photoMask} data-cutout={cutout}>
            <Photo variant="home" />
          </div>
          <div className={s.badge} data-testid="photo-badge">
            <GlobeIcon />
            {t.langs}
          </div>
        </div>
        <div className={s.hint} aria-hidden="true">
          <span className={ui.lbl}>{t.fxScroll}</span>
          <i />
        </div>
      </div>
    </section>
  );
}
