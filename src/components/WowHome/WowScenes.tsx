import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { EMAIL_HREF, PHOTO_MASK_SRC } from '../../data/contacts';
import { EXTERNAL_ROWS, WORK_TILE_HREFS } from '../../data/homeLinks';
import { ABOUT_ANCHORS, PATHS, withAnchor } from '../../data/routes';
import type { SceneId } from '../../fx/motion/story';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useT } from '../../i18n';
import { cx } from '../../utils/cx';
import { externalLinkProps } from '../../utils/links';
import { ArrowRightIcon, ArrowUpRightIcon, GlobeIcon, MailIcon } from '../icons/Icons';
import { RouteLink } from '../RouteLink/RouteLink';
import { CvPill } from './CvPill';
import type { WowMode } from './engine';
import { Letters, LitWords, Odo, Phones, SceneRail } from './parts';
import { useWowEngine } from './useWowEngine';
import s from './WowHome.module.scss';

/** Стан маски вирізу фото: CSS вмикає її лише коли файл точно завантажився. */
type CutoutStatus = 'loading' | 'ready' | 'error';

/** Кути орбіт статичної сфери (звичайний режим), градуси. */
const STATIC_ORBITS = [0, 17, 34, 51, 68, 85, 102, 119, 136, 153];

/** Рядки логу «команди агентів» у превʼю третьої роботи (технічний вивід, не перекладається). */
const AGENT_LOG: readonly (readonly [string, string])[] = [
  ['designer', 'mockup ready'],
  ['backend', 'api + tests'],
  ['web', 'build passed'],
  ['mobile', 'expo ok'],
  ['qa', '0 issues'],
  ['reviewer', 'approved'],
];

/**
 * Стрілка «↗» на кнопках і посиланнях.
 * @returns SVG-стрілка
 */
function Arrow() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19 19 5M5 5h14v14" />
    </svg>
  );
}

/**
 * Усі шість сцен вау-головної, шар полотна дуги, шкала сцен і рушій руху.
 * Кожна сцена — панель `position: fixed`, яку веде прокручування (`g`); «лінія» дуги, телефони й сфера малюються спільно.
 * У режимі `classic` (prefers-reduced-motion) рушій не анімує, а сцени йдуть статично одна за одною.
 * @param props - режим рушія
 * @returns сторінка головної
 */
export function WowScenes({ mode }: { mode: WowMode }) {
  // Тексти активної мови
  const t = useT();
  useDocumentTitle('home');
  const w = t.wow; // тексти сцен
  const classic = mode === 'classic'; // чи статична композиція
  // Корінь сторінки: рушій шукає в ньому елементи
  const rootRef = useRef<HTMLDivElement>(null);
  // Номер активної сцени для шкали
  const [active, setActive] = useState(0);
  // Стан завантаження маски вирізу фото
  const [cutout, setCutout] = useState<CutoutStatus>('loading');
  // Рушій руху
  const engineRef = useWowEngine(rootRef, mode, setActive);

  // Вау-головна «парить»: хедер стає фіксованим без смуги, а футер накриває сцену 06 суцільним тлом (CSS дивиться на цей атрибут)
  useEffect(() => {
    if (classic) return;
    // Корінь документа з позначкою
    const html = document.documentElement;
    html.setAttribute('data-wow-home', '');
    return () => html.removeAttribute('data-wow-home');
  }, [classic]);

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

  /**
   * Прокручує до сцени (кнопка «Гортайте далі»).
   * @param id - ідентифікатор сцени
   */
  const goTo = useCallback((id: SceneId) => engineRef.current?.goTo(id), [engineRef]);

  /** Перші слова імені: «Богдан» і «Гніденко». */
  const [first = '', last = ''] = t.nameWords;
  // Технології під роллю (все, крім назви ролі)
  const techLine = t.hl.slice(1);
  // Два рядки лід-тексту стеку з назв технологій словника
  const stackLead = [t.stackKey.slice(2, 5), t.stackKey.slice(5)];
  /** Змінні висоти сцен. */
  const len = (n: number): CSSProperties => ({ '--len': n }) as CSSProperties;
  // Слова фіналу: курсивне закінчення останнього рядка
  const lastFinal = w.finalLines[2];

  /**
   * Шар телефонів: у статичному режимі лежить усередині сцени 04, інакше — окремий шар на весь екран.
   * @returns елемент телефонів
   */
  const phones = <Phones />;

  return (
    <div ref={rootRef} className={s.root} data-mode={mode} data-testid="page-home">
      <div data-testid="wow-home">
        {!classic && (
          <>
            <div className={s.stage} aria-hidden="true" />
            <canvas className={s.arc} data-wow="canvas" data-testid="wow-canvas" aria-hidden="true" />
            <div className={s.grain} aria-hidden="true" />
          </>
        )}
        <i className={cx(s.measure, s.measurePw)} data-wow="anchor-ph" aria-hidden="true" />
        <i className={cx(s.measure, s.measureSr)} data-wow="anchor-sp" aria-hidden="true" />
        {!classic && phones}
        {!classic && (
          <div className={s.techs} data-wow="techs" data-testid="wow-sphere">
            {t.stackKey.map((name, i) => (
              <button key={name} type="button" className={s.tg} data-wow-tech={i} data-cursor="link">
                {name}
              </button>
            ))}
          </div>
        )}

        <div>
          {/* 01 · Портрет */}
          <section id="wow-s1" className={cx(s.scene, s.hero)} style={len(1.3)} data-testid="wow-scene-1">
            <div className={s.pin} data-wow-pin="0" style={{ '--zz': 2 } as CSSProperties}>
              <div className={s.stageGlow} data-wow="stage-glow" />
              <div className={s.ringStatic}>
                <i />
              </div>
              <div className={s.anchor} data-wow="anchor" />
              <div className={s.portraitWrap} data-wow="portrait-wrap">
                <div className={s.portrait} data-wow="portrait" data-cutout={cutout} data-testid="home-photo">
                  <div className={s.photo}>
                    <img src="/photo.webp" alt={t.name} data-testid="photo-img" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
                  </div>
                  <div className={s.photoFx} />
                </div>
              </div>
              <div className={s.introCopy} data-testid="home-intro">
                <div className={s.status} data-wow="hero-status" data-testid="hero-status">
                  {t.status}
                </div>
                <h1 className={s.name} aria-label={t.name} data-testid="hero-name">
                  <span className={s.nm} data-wow="nm-first" aria-hidden="true">
                    <Letters text={first} />
                  </span>
                  <span className={s.sn} data-wow="nm-last" aria-hidden="true">
                    <span className={s.snT} data-wow="nm-last-t">
                      {last}
                    </span>
                    <b className={s.dot} data-wow="name-dot" />
                  </span>
                </h1>
                <p className={s.role} data-wow="hero-role" data-testid="hero-headline">
                  {t.hl[0]}
                </p>
                <div className={s.tech} data-wow="hero-tech">
                  {techLine.map((item, i) => (
                    <Fragment key={item}>
                      {i > 0 && <i />}
                      <span>{item}</span>
                    </Fragment>
                  ))}
                </div>
                <div className={s.actions} data-wow="hero-actions">
                  <RouteLink className={cx(s.pill, s.hot)} to={PATHS.work} data-testid="view-work" data-magnet="5" data-cursor="link">
                    {t.viewWork}
                    <Arrow />
                  </RouteLink>
                  <CvPill testId="cv-hero" />
                </div>
              </div>
              <div className={s.foot} data-wow="hero-foot">
                <button type="button" className={s.scroll} data-cursor="link" onClick={() => goTo('s2')}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 4v15m-6-6 6 6 6-6" />
                  </svg>
                  <span>{t.fxScroll}</span>
                </button>
                <div className={s.langs} data-testid="photo-badge">
                  <GlobeIcon />
                  {t.langs}
                </div>
              </div>
            </div>
          </section>

          {/* 02 · Досвід */}
          <section id="wow-s2" className={cx(s.scene, s.manifest)} style={len(2)} data-testid="wow-scene-2">
            <div className={s.pin} data-wow-pin="1" style={{ '--zz': 3 } as CSSProperties}>
              <div className={s.chapter} data-wow-chapter="0">
                <span>02</span>
                <b />
                <span>{w.chapters[0]}</span>
              </div>
              <h2 className={s.h2} aria-label={`${w.manifestoA} ${w.manifestoEm}`}>
                <span aria-hidden="true">
                  <LitWords text={w.manifestoA} /> <em>
                    <LitWords text={w.manifestoEm} />
                  </em>
                </span>
              </h2>
              <p className={s.lead} data-wow="lead2">
                {w.lead}
              </p>
              <div className={s.metrics}>
                {w.metrics.map((m, i) => (
                  <div key={m.l} className={cx(s.m, i > 0 && s.big)} data-wow-m={i} data-testid="home-stat">
                    <div className={s.mk} data-wow-mk="">
                      <Odo value={m.v} />
                    </div>
                    <span className={s.mt} data-wow-mt="">
                      {m.l}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 03 · Роботи */}
          <section id="wow-s3" className={cx(s.scene, s.works)} style={len(2)} data-testid="wow-scene-3">
            <div className={s.pin} data-wow-pin="2" style={{ '--zz': 4 } as CSSProperties}>
              <div className={s.chapter} data-wow-chapter="1">
                <span>03</span>
                <b />
                <span>{w.chapters[1]}</span>
              </div>
              <h2 className={cx(s.h2, s.wkH)} data-wow="works-h">
                {t.workTitleA} <em>{t.workTitleB}</em>
              </h2>
              <div className={s.rows} data-wow="rows">
                {[WORK_TILE_HREFS[0], WORK_TILE_HREFS[1], withAnchor(PATHS.about, ABOUT_ANCHORS.ai)].map((href, i) => {
                  const row = w.rows[i]; // тексти рядка
                  const id = ['pos', 'fieldquote', 'agents'][i]; // суфікс data-testid
                  return (
                    <RouteLink key={href} className={s.row} to={href} data-wow-row={i} data-cursor="project" data-testid={`wow-work-row-${id}`}>
                      <div className={s.rT}>
                        <small className={s.micro}>{row?.lbl}</small>
                        <h3>{row?.title}</h3>
                      </div>
                      <p>{row?.text}</p>
                      <div className={cx(s.result, i === 0 && s.r1)}>
                        {row?.result}
                        {row?.resultEm && (
                          <>
                            {' '}
                            <em>{row.resultEm}</em>
                          </>
                        )}
                      </div>
                      <span className={s.arr} data-wow-arr="">
                        <Arrow />
                      </span>
                    </RouteLink>
                  );
                })}
              </div>
              <div className={s.peek} data-wow="peek" data-testid="wow-peek" aria-hidden="true">
                <div className={s.pk} data-wow-pk="0">
                  <div className={s.pkT}>
                    <i />
                    <i />
                    <i />
                    <span>SkyService POS</span>
                  </div>
                  <div className={s.pkGrid}>
                    {Array.from({ length: 12 }, (_, n) => (
                      <b key={n} />
                    ))}
                  </div>
                  <div className={s.pkM}>
                    <s>10–20 s</s>
                    <span>→</span>
                    <strong>&lt;1 s</strong>
                  </div>
                </div>
                <div className={cx(s.pk, s.pk1)} data-wow-pk="1">
                  <div className={s.pkPh} />
                </div>
                <div className={s.pk} data-wow-pk="2">
                  <div className={s.pkT}>
                    <i />
                    <i />
                    <i />
                    <span>claude · team</span>
                  </div>
                  <ul className={s.pkLog}>
                    {AGENT_LOG.map(([who, what]) => (
                      <li key={who}>
                        <b>{who}</b> {what}
                      </li>
                    ))}
                    <li className={s.g}>
                      <b>gmail → telegram</b> 07:30
                    </li>
                  </ul>
                </div>
              </div>
              <div className={s.ghostHint} data-wow="works-hint">
                {w.worksHint}
              </div>
            </div>
          </section>

          {/* 04 · FieldQuote */}
          <section id="wow-s4" className={cx(s.scene, s.scenePhone)} style={len(3.4)} data-testid="wow-scene-4">
            <div className={s.pin} data-wow-pin="3" style={{ '--zz': 5 } as CSSProperties}>
              <div className={s.chapter} data-wow-chapter="2">
                <span>04</span>
                <b />
                <span>{w.chapters[2]}</span>
              </div>
              <h2 className={cx(s.h2, s.words3)}>
                {t.fxPhoneWords.map((word, i) => (
                  <span key={word} className={s.wl}>
                    <span className={s.wi} data-wow-wi="phone">
                      {i === 2 ? <em>{word}</em> : word}
                    </span>
                  </span>
                ))}
              </h2>
              <div className={s.phCaption} data-wow="phone-cap">
                {w.phoneCaption}
              </div>
              {classic && phones}
            </div>
          </section>

          {/* 05 · Стек */}
          <section id="wow-s5" className={cx(s.scene, s.sceneStack)} style={len(2)} data-testid="wow-scene-5">
            <div className={s.pin} data-wow-pin="4" style={{ '--zz': 6 } as CSSProperties}>
              <div className={s.chapter} data-wow-chapter="3">
                <span>05</span>
                <b />
                <span>{w.chapters[3]}</span>
              </div>
              <h2 className={cx(s.h2, s.stkH)} aria-label={`${t.stackKey[0]}. ${t.stackKey[1]}`}>
                <span className={s.sl} aria-hidden="true">
                  <span className={s.wi} data-wow-wi="stack">
                    {t.stackKey[0]}
                    <b className={s.period}>.</b>
                  </span>
                </span>
                <span className={s.sl} aria-hidden="true">
                  <span className={s.wi} data-wow-wi="stack">
                    <em>{t.stackKey[1]}</em>
                  </span>
                </span>
              </h2>
              <p className={s.lead} data-wow="stack-lead">
                {stackLead.map((line, i) => (
                  <span key={i}>
                    {i > 0 && <br />}
                    {line.join(' · ')}
                  </span>
                ))}
              </p>
              <div className={s.orbitStatic} aria-hidden="true">
                <div className={cx(s.ringStatic, s.ringStaticO)}>
                  <i />
                </div>
                <strong>
                  BH<b className={s.period}>.</b>
                </strong>
                {STATIC_ORBITS.map((a) => (
                  <i key={a} style={{ '--a': `${a}deg` } as CSSProperties} />
                ))}
              </div>
              <div className={s.core} data-wow="core" aria-hidden="true">
                <strong>
                  BH<b className={s.period}>.</b>
                </strong>
              </div>
              <div className={s.hintSphere} data-wow="sphere-hint">
                {w.stackHint}
              </div>
            </div>
          </section>

          {/* 06 · Контакти */}
          <section id="wow-s6" className={cx(s.scene, s.sceneContact)} style={len(1)} data-testid="wow-scene-6">
            <div className={s.pin} data-wow-pin="5" style={{ '--zz': 7 } as CSSProperties}>
              <div className={s.horizonStatic} />
              <div className={s.chapter} data-wow-chapter="4">
                <span>06</span>
                <b />
                <span>{w.chapters[4]}</span>
              </div>
              <h2 className={s.h2} aria-label={`${w.finalLines.join(' ')} ${w.finalEm}`.replace(/\s+/g, ' ')}>
                {w.finalLines.map((line, i) => (
                  <span key={i} className={s.fl} aria-hidden="true">
                    <span className={s.wi} data-wow-wi="final">
                      {line}
                      {i === 2 && (
                        <>
                          {lastFinal ? ' ' : ''}
                          <em>{w.finalEm}</em>
                        </>
                      )}
                    </span>
                  </span>
                ))}
              </h2>
              <p className={s.lead} data-wow="final-lead">
                {t.cSub}
              </p>
              <div className={s.social}>
                <a className={cx(s.pill, s.hot, s.big)} href={EMAIL_HREF} data-wow-link="" data-magnet="10" data-cursor="link" data-testid="home-email">
                  <span data-testid="wow-final-email">{t.emailMe}</span>
                  <MailIcon />
                </a>
                {EXTERNAL_ROWS.map((row) => (
                  <a key={row.id} className={s.lnk} href={row.href} {...externalLinkProps(row.href)} data-wow-link="" data-cursor="link" data-testid={`home-link-${row.id}`}>
                    {row.label}
                    <ArrowUpRightIcon />
                  </a>
                ))}
                <RouteLink className={s.lnk} to={PATHS.contact} data-wow-link="" data-cursor="link" data-testid="home-link-contacts">
                  {t.allContacts}
                  <ArrowRightIcon size={14} />
                </RouteLink>
              </div>
            </div>
          </section>
        </div>

        {!classic && <SceneRail active={active} />}
      </div>
    </div>
  );
}
