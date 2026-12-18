import type { CSSProperties } from 'react';
import { ArrowDownIcon, ArrowUpIcon, ArrowUpRightIcon, BrandMark, CheckIcon, DownloadIcon, EnvelopeIcon, GridIcon, LayersIcon, ReplayIcon } from '../icons/Icons';
import { RouteLink } from '../RouteLink/RouteLink';
import { CV_FILENAME, CV_HREF, EMAIL_HREF } from '../../data/contacts';
import { EXTERNAL_ROWS, WORK_TILE_HREFS } from '../../data/homeLinks';
import { ABOUT_ANCHORS, PATHS, withAnchor } from '../../data/routes';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useT } from '../../i18n';
import { cx } from '../../utils/cx';
import { externalLinkProps } from '../../utils/links';
import { AssemblyLayer } from './AssemblyLayer';
import s from './AssemblyHome.module.scss';
import { useAssembly } from './useAssembly';

/** Скільки колонок креслення під сторінкою (сітка сторінки з дизайну). */
const GRID_COLUMNS = 12;

/** Позиції чотирьох супутників на орбіті картки агентів, %: ліво і верх (з макета). */
const ORBS: readonly { x: string; y: string }[] = [
  { x: '17.42%', y: '40.24%' },
  { x: '71.45%', y: '19.29%' },
  { x: '84.19%', y: '61.9%' },
  { x: '30%', y: '81.19%' },
];

/**
 * Головна, яку збирають п'ять агентів (docs/design/agents-assemble.md): темна сторінка в стилі glass-assembly
 * з героєм, показниками, двома роботами, карткою AI-агентів, стеком і контактами, фіналом і футером.
 * На першому візиті сесії поверх неї йде збірка (useAssembly); після неї або пропуску сторінка така сама, без зсувів.
 * Підключається лінивим чанком із HomePage.
 * @returns розмітка головної
 */
export function AssemblyHome() {
  // Тексти активної мови
  const t = useT();
  // Тексти головної зі збіркою
  const a = t.asm;
  // Стан збірки й дії
  const { playing, paused, layerRef, skip, togglePause, replay } = useAssembly(a);
  useDocumentTitle('home');

  return (
    <div className={s.page} data-page="home" data-testid="page-home">
      <svg className={s.defs} aria-hidden="true" focusable="false">
        <defs>
          <filter id="asm-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage href="/assembly/lens.png" preserveAspectRatio="none" x="0" y="0" width="100%" height="100%" result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale="39" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="asm-pill" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage href="/assembly/pill.png" preserveAspectRatio="none" x="0" y="0" width="100%" height="100%" result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale="23" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <linearGradient id="asm-wire" x2="1" y2=".4">
            <stop stopColor="white" stopOpacity=".16" />
            <stop offset=".35" stopColor="white" stopOpacity=".6" />
            <stop offset=".5" stopColor="#ff6f32" />
            <stop offset=".65" stopColor="#fff" stopOpacity=".6" />
            <stop offset="1" stopColor="#fff" stopOpacity=".16" />
          </linearGradient>
        </defs>
      </svg>
      <div className={s.grain} aria-hidden="true" />
      {playing && (
        <div className={s.blueprint} data-testid="assembly-grid" aria-hidden="true">
          {Array.from({ length: GRID_COLUMNS }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      )}

      <div className={s.crop}>
        <div className={s.wrap}>
          <section className={s.hero}>
            <div className={s.stage}>
              <div className={s.intro}>
                <div className={s.who} data-asm="who" data-testid="hero-headline">
                  <span className={s.status} role="img" aria-label={t.status} data-testid="hero-status" />
                  {a.role}
                </div>
                <h1 className={s.name} aria-label={t.name} data-testid="hero-name">
                  <span data-asm="first" aria-hidden="true">
                    {a.first}
                  </span>
                  <em data-asm="last" aria-hidden="true">
                    {a.last}
                  </em>
                </h1>
                <p className={s.lead} data-asm="lead" data-testid="home-intro">
                  {a.leadA}{' '}
                  <span className={s.kw} data-kw="" data-testid="hero-keyword">
                    {a.leadKw}
                  </span>{' '}
                  {a.leadB}
                </p>
                <div className={s.actions} data-asm="actions">
                  <a className={cx(s.btn, s.primary)} href={CV_HREF} download={CV_FILENAME} data-asm="actions-btn" data-testid="cv-hero">
                    <DownloadIcon size={20} strokeWidth={1.65} />
                    <span>{a.cv}</span>
                    <small>{a.cvFmt}</small>
                  </a>
                  <RouteLink className={cx(s.btn, s.glass)} to={PATHS.work} data-asm="actions-btn" data-testid="view-work">
                    <span>{a.work}</span>
                    <ArrowDownIcon size={20} />
                  </RouteLink>
                </div>
              </div>
              <div className={s.scene} data-asm="scene" data-testid="home-photo">
                <div className={s.atmos} />
                <div className={s.sculpture} data-asm="sculpture">
                  <div className={cx(s.ring, s.behind)} />
                  <div className={s.bust} data-asm="bust">
                    <div className={s.photo} role="img" aria-label={a.photoAlt} data-testid="photo-img" />
                  </div>
                  <div className={cx(s.ring, s.fore)} />
                </div>
                <div className={cx(s.langs, s.glass)} data-asm="langs" data-testid="photo-badge">
                  {a.langs[0]}
                  <i />
                  {a.langs[1]}
                </div>
              </div>
            </div>
            <div className={cx(s.metrics, s.glass)} data-asm="metrics">
              {a.metrics.map((stat) => (
                <div key={stat.l} className={s.stat} data-testid="home-stat">
                  <b>{stat.v}</b>
                  <span>{stat.l}</span>
                </div>
              ))}
            </div>
          </section>

          <section id="works" data-asm="works">
            <div className={s.sectionHead} data-asm="works-head">
              <h2 data-asm="works-h2">
                {a.worksA} <em>{a.worksEm}</em>
              </h2>
              <RouteLink className={s.textlink} to={PATHS.work} data-asm="works-link">
                {a.allWork}
                <ArrowUpRightIcon size={20} />
              </RouteLink>
            </div>
            <div className={s.projects} data-asm="projects">
              <article className={s.pos}>
                <RouteLink className={s.cardLink} to={WORK_TILE_HREFS[0]} data-testid="wow-work-row-pos">
                  <div className={s.art} data-asm="pos-art">
                    <div className={cx(s.device, s.tablet)} data-asm="pos-device" aria-hidden="true">
                      <div className={s.display}>
                        <div className={s.side}>
                          <b>S</b>
                          <GridIcon size={20} />
                          <EnvelopeIcon size={20} />
                        </div>
                        <div className={s.menu}>
                          <div className={s.hbox}>{a.posMenu}</div>
                          <div className={s.categories}>
                            {a.posCats.map((cat) => (
                              <span key={cat}>{cat}</span>
                            ))}
                          </div>
                          <div className={s.beverages}>
                            {a.posDrinks.map((drink) => (
                              <div key={drink.n}>
                                <div className={s.cup} />
                                {drink.n}
                                <small>{drink.p}</small>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className={s.receipt}>
                          <strong>{a.posTable}</strong>
                          <div className={s.subtle}>{a.posOrder}</div>
                          {a.posLines.map((line) => (
                            <div key={line.n}>
                              {line.n} <span>{line.p}</span>
                            </div>
                          ))}
                          <div className={s.sum}>
                            {a.posTotal.n} <span>{a.posTotal.p}</span>
                          </div>
                          <span className={s.pay}>{a.posPay}</span>
                        </div>
                      </div>
                    </div>
                    <span className={cx(s.round, s.glass)}>
                      <ArrowUpRightIcon size={22} />
                    </span>
                  </div>
                  <div className={s.caption} data-asm="pos-caption">
                    <div className={s.meta} data-asm="pos-meta">
                      <i>01</i> Vue.js · React · Next.js
                    </div>
                    <h3 data-asm="pos-h3">SkyService POS</h3>
                    <p data-asm="pos-p">{a.posP}</p>
                  </div>
                </RouteLink>
              </article>
              <article className={s.fq}>
                <RouteLink className={s.cardLink} to={WORK_TILE_HREFS[1]} data-testid="wow-work-row-fieldquote">
                  <div className={s.art} data-asm="fq-art">
                    <div className={s.sheet} data-asm="fq-sheet" aria-hidden="true">
                      <b>{a.fqSheet}</b>
                      <span />
                    </div>
                    <div className={cx(s.device, s.phone)} data-asm="fq-phone" aria-hidden="true">
                      <div className={s.display}>
                        <h4>FieldQuote</h4>
                        <div className={s.quote}>
                          <div className={s.subtle}>{a.fqMonth}</div>
                          <strong>$ 8,450</strong>
                        </div>
                        <div>
                          {a.fqEntries.map((entry) => (
                            <div key={entry.n} className={s.entry}>
                              <div>
                                {entry.n}
                                <small>{entry.meta}</small>
                              </div>
                              <span>{entry.price}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <span className={cx(s.round, s.glass)}>
                      <ArrowUpRightIcon size={22} />
                    </span>
                  </div>
                  <div className={s.caption} data-asm="fq-caption">
                    <div className={s.meta} data-asm="fq-meta">
                      <i>02</i> React Native · Expo
                    </div>
                    <h3 data-asm="fq-h3">FieldQuote</h3>
                    <p data-asm="fq-p">{a.fqP}</p>
                  </div>
                </RouteLink>
              </article>
            </div>
            <article className={cx(s.agents, s.edge)} data-asm="agents">
              <div className={s.agentsText} data-asm="agents-text">
                <div className={s.meta} data-asm="agents-meta">
                  <i>03</i> <span>{a.ownLbl}</span>
                </div>
                <h3 data-asm="agents-h3">
                  {a.agentsA}
                  <br />
                  <em>{a.agentsEm}</em>
                </h3>
                <p data-asm="agents-p">{a.agentsP}</p>
                <RouteLink className={s.textlink} to={withAnchor(PATHS.about, ABOUT_ANCHORS.ai)} data-asm="agents-link" data-testid="wow-work-row-agents">
                  {a.how}
                  <ArrowUpRightIcon size={20} />
                </RouteLink>
              </div>
              <div className={s.cluster} aria-hidden="true">
                <svg className={s.paths} viewBox="0 0 620 420" fill="none">
                  <g stroke="url(#asm-wire)">
                    <ellipse cx="310" cy="210" rx="272" ry="127" transform="rotate(-22 310 210)" opacity=".84" />
                    <ellipse cx="310" cy="210" rx="266" ry="137" transform="rotate(-17 310 210)" opacity=".14" />
                    <path d="M108 169C200 52 172 230 310 210S462 413 522 260M186 341C162 265 215 214 310 210S422 191 443 81" strokeWidth="1.6" />
                    <path d="M108 169C228 241 260 141 310 210S447 130 522 260M186 341C286 361 214 239 310 210S358 50 443 81" strokeDasharray="3 6" />
                  </g>
                </svg>
                {ORBS.map((orb, i) => (
                  <div key={orb.x} className={cx(s.orb, s.glass)} style={{ '--x': orb.x, '--y': orb.y } as CSSProperties}>
                    {i === 0 && <LayersIcon size={24} />}
                    {i === 1 && (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round">
                        <path d="m7 6-6 6 6 6M17 6l6 6-6 6M14 3l-4 18" />
                      </svg>
                    )}
                    {i === 2 && <CheckIcon size={24} />}
                    {i === 3 && <EnvelopeIcon size={24} />}
                  </div>
                ))}
                <div className={cx(s.orb, s.glass, s.core)}>
                  <BrandMark />
                </div>
              </div>
            </article>
          </section>

          <section className={s.info} data-asm="info">
            <div data-asm="stack">
              <h2 data-asm="stack-h2">{a.stackH}</h2>
              {a.stackRows.map((name, i) => (
                <div key={name} className={s.row} data-asm="stack-row">
                  <span className={s.subtle}>{name}</span>
                  {a.stackVals[i]}
                </div>
              ))}
            </div>
            <div id="contact" data-asm="contact">
              <h2 data-asm="contact-h2">{a.contactH}</h2>
              {EXTERNAL_ROWS.map((row) => (
                <a key={row.id} className={s.row} href={row.href} {...externalLinkProps(row.href)} data-asm="contact-row" data-testid={`home-link-${row.id}`}>
                  <span>{row.label}</span>
                  <ArrowUpRightIcon size={23} />
                </a>
              ))}
              <RouteLink className={s.row} to={PATHS.contact} data-asm="contact-row" data-testid="home-link-contacts">
                <span>{a.allContacts}</span>
                <ArrowUpRightIcon size={23} />
              </RouteLink>
            </div>
          </section>

          <section className={cx(s.close, s.edge)} data-asm="close">
            <div className={s.sweep} />
            <h2 data-asm="close-h2">
              {a.closeA}{' '}
              <span className={cx(s.kw, s.closeKw)} data-kw="">
                {a.closeKw}
              </span>
            </h2>
            <div className={s.cta} data-asm="cta">
              <a className={cx(s.btn, s.primary)} href={EMAIL_HREF} data-asm="close-btn" data-testid="home-email">
                <EnvelopeIcon size={20} />
                <span>{a.email}</span>
              </a>
              <a className={cx(s.btn, s.glass)} href={CV_HREF} download={CV_FILENAME} data-asm="close-btn" data-testid="cv-close">
                <DownloadIcon size={20} strokeWidth={1.65} />
                <span>{a.cvClose}</span>
              </a>
            </div>
          </section>

          <footer className={s.foot} data-asm="footer">
            <div>
              <span className={s.brand} aria-hidden="true">
                <BrandMark />
              </span>
              <span>{a.copy}</span>
            </div>
            <div>
              <button type="button" onClick={replay} data-testid="assembly-replay">
                <ReplayIcon size={18} />
                <span>{a.replay}</span>
              </button>
              <button type="button" onClick={() => window.scrollTo(0, 0)}>
                {a.up}
                <ArrowUpIcon size={18} />
              </button>
            </div>
          </footer>
        </div>
      </div>

      {playing && <AssemblyLayer text={a} paused={paused} onPause={togglePause} onSkip={skip} layerRef={layerRef} />}
    </div>
  );
}

export default AssemblyHome;
