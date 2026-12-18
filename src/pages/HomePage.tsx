import { lazy, Suspense } from 'react';
import { ArrowRightIcon, ArrowUpRightIcon, DownloadIcon, GlobeIcon, MailIcon } from '../components/icons/Icons';
import { Photo } from '../components/Photo/Photo';
import { RouteLink } from '../components/RouteLink/RouteLink';
import { CV_FILENAME, CV_HREF, EMAIL_HREF } from '../data/contacts';
import { EXTERNAL_ROWS, WORK_TILE_HREFS } from '../data/homeLinks';
import { ABOUT_ANCHORS, PATHS, withAnchor } from '../data/routes';
import { FxWord } from '../fx/FxWord';
import { useEffectsOn } from '../fx/useEffectsOn';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useT } from '../i18n';
import ui from '../styles/ui.module.scss';
import { cx } from '../utils/cx';
import { externalLinkProps } from '../utils/links';
import s from './HomePage.module.scss';

/**
 * Кругла стрілка в куті плитки-посилання; при наведенні на плитку стає оранжевою й повертається.
 */
function TileArrow() {
  return (
    <span className={s.arrC} aria-hidden="true">
      <ArrowUpRightIcon strokeWidth={2} />
    </span>
  );
}

/**
 * Головна сторінка — bento-огляд: інтро з іменем і показниками, фото, дві плитки робіт (→ відповідна група на /work),
 * третя в тому ж ряду — плитка власної команди AI-агентів, далі стек (обидві → свої секції
 * на /about), оранжева CTA-плитка з email і плитка контактів.
 */
function BentoHome() {
  // Тексти активної мови
  const t = useT();
  useDocumentTitle('home');

  return (
    <div className={cx(ui.pg, s.home)} data-testid="page-home">
      <FxWord page="home" />
      <div className={s.homeGlow} aria-hidden="true" />
      <div className={cx(ui.wrap, ui.relative)}>
        <div className={s.bento}>
          <section className={cx(s.tile, s.tIntro, ui.rise, ui.d1)} data-testid="home-intro">
            <div>
              <span className={s.chip} data-testid="hero-status">
                <span className={s.dot} aria-hidden="true" />
                {t.status}
              </span>
              <h1 className={s.name} aria-label={t.name} data-testid="hero-name">
                {t.nameWords.map((word) => (
                  <span key={word} aria-hidden="true">
                    {word}
                  </span>
                ))}
              </h1>
              <p className={s.headline} data-testid="hero-headline">
                {t.hl.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </p>
              <p className={s.pitch} data-testid="hero-pitch">
                {t.pitch}
              </p>
              <div className={s.cta}>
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
            <div className={s.istats}>
              {t.istats.map((stat) => (
                <div key={stat.l} data-testid="home-stat">
                  <div className={s.istatV}>{stat.v}</div>
                  <div className={s.istatL}>{stat.l}</div>
                </div>
              ))}
            </div>
          </section>

          <div className={cx(s.tile, s.tPhoto, ui.rise, ui.d2)} data-testid="home-photo">
            <Photo variant="home">
              <div className={s.photoBadge} data-testid="photo-badge">
                <GlobeIcon />
                {t.langs}
              </div>
            </Photo>
          </div>

          {t.workTiles.map((tile, i) => (
            <RouteLink
              key={tile.title}
              className={cx(s.tile, s.tW, ui.reveal)}
              to={WORK_TILE_HREFS[i] ?? PATHS.work}
              data-testid="home-work-tile"
            >
              <div className={s.tTop}>
                <span className={ui.lbl}>{tile.lbl}</span>
                <TileArrow />
              </div>
              <h2 className={s.tH}>{tile.title}</h2>
              <p className={s.tP}>{tile.text}</p>
              <span className={ui.metric}>{tile.metric}</span>
            </RouteLink>
          ))}

          <RouteLink
            className={cx(s.tile, s.tW, s.tAi, ui.reveal)}
            to={withAnchor(PATHS.about, ABOUT_ANCHORS.ai)}
            data-testid="home-ai-tile"
          >
            <div className={s.tTop}>
              <span className={cx(ui.lbl, s.ownLbl)}>
                <span className={s.ownDot} aria-hidden="true" />
                {t.teaserLbl}
              </span>
              <TileArrow />
            </div>
            <h2 className={s.tH}>{t.teaserTitle}</h2>
            <p className={s.tP}>{t.teaserText}</p>
            <span className={ui.metric}>{t.teaserMetric}</span>
          </RouteLink>

          <RouteLink
            className={cx(s.tile, s.tStack, ui.reveal)}
            to={withAnchor(PATHS.about, ABOUT_ANCHORS.stack)}
            data-testid="home-stack-tile"
          >
            <div className={s.tTop}>
              <span className={cx(ui.lbl, s.stackLbl)}>{t.stackTitle}</span>
              <TileArrow />
            </div>
            <div className={cx(ui.tags, s.stackTags)}>
              {t.stackKey.map((tech) => (
                <span key={tech} className={ui.tag}>
                  {tech}
                </span>
              ))}
            </div>
          </RouteLink>

          <div className={cx(s.tile, s.tCta, ui.reveal)} data-testid="home-cta">
            <h2 className={s.ctaH}>
              {t.cHeadA} {t.cHeadB}
            </h2>
            <p className={s.ctaS}>{t.cSub}</p>
            <a className={cx(ui.btn, s.ink)} href={EMAIL_HREF} data-testid="home-email">
              <MailIcon />
              {t.emailMe}
            </a>
          </div>

          <div className={cx(s.tile, s.tLinks, ui.reveal)} data-testid="home-links">
            <span className={ui.lbl}>{t.navContact}</span>
            <div className={s.lrows}>
              {EXTERNAL_ROWS.map((row) => (
                <a
                  key={row.id}
                  className={s.lrow}
                  href={row.href}
                  {...externalLinkProps(row.href)}
                  data-testid={`home-link-${row.id}`}
                >
                  {row.label}
                  <ArrowUpRightIcon />
                </a>
              ))}
              <RouteLink className={s.lrow} to={PATHS.contact} data-testid="home-link-contacts">
                {t.allContacts}
                <ArrowRightIcon size={14} />
              </RouteLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Вау-головна (шість сцен із дугою): окремий чанк, щоб рушій руху не потрапляв в основний бандл. */
const WowHome = lazy(() => import('../components/WowHome/WowHome'));

/**
 * Чи вміє браузер малювати на Canvas 2D (без цього вау-головна неможлива, лишається bento).
 * @returns true, якщо контекст полотна доступний
 */
function canvasSupported(): boolean {
  return typeof window.CanvasRenderingContext2D !== 'undefined';
}

/**
 * Головна: з увімкненими ефектами — вау-режим із шістьма сценами, без них (вимкнено, reduced-motion, сенсорний пристрій)
 * або без Canvas 2D — спокійна bento-сітка. Контент і data-testid основних елементів в обох варіантах збігаються.
 * @returns розмітка головної
 */
export function HomePage() {
  // Чи увімкнені ефекти: перемикаємо одразу, не чекаючи згасання шарів
  const wow = useEffectsOn() && canvasSupported();
  if (!wow) return <BentoHome />;
  return (
    <Suspense fallback={<div className={cx(ui.pg, s.home)} data-testid="page-home" />}>
      <WowHome />
    </Suspense>
  );
}
