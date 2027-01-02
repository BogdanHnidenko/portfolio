import { CtaBand } from '../components/CtaBand/CtaBand';
import { ArrowRightIcon } from '../components/icons/Icons';
import { Photo } from '../components/Photo/Photo';
import { RouteLink } from '../components/RouteLink/RouteLink';
import { SectionEyebrow } from '../components/SectionEyebrow/SectionEyebrow';
import { CV_FILENAME, CV_HREF } from '../data/contacts';
import { ABOUT_ANCHORS, PATHS } from '../data/routes';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useT } from '../i18n';
import { NB } from '../i18n/nb';
import type { ResultItem } from '../i18n/types';
import ui from '../styles/ui.module.scss';
import { cx } from '../utils/cx';
import s from './AboutPage.module.scss';

/** Номер (з нуля) результату про AI: його ромбик має окремий клас. */
const AI_RESULT_INDEX = 3;

/**
 * Картка ключового результату: лейбл із ромбиком, «було», велике число з одиницею і пояснення.
 * @param props - тексти результату і чи стосується він AI (клас ромбика)
 */
function ResultCard({ result, isAi }: { result: ResultItem; isAi: boolean }) {
  return (
    <article className={cx(ui.card, s.res, ui.reveal)} data-testid="result-item" data-glass data-tilt>
      <div className={s.resK}>
        <span className={cx(ui.grpDot, isAi && s.dotAi)} aria-hidden="true" />
        <span className={ui.lbl}>{result.k}</span>
      </div>
      <div className={s.resVal}>
        {/* Рядок «було» є завжди, щоб числа в усіх картках ряду стояли на одній лінії */}
        <span className={s.resPre}>{result.pre ?? NB}</span>
        <span className={s.resV}>
          {result.v}
          {result.u && <span className={s.resU}>{NB + result.u}</span>}
        </span>
      </div>
      <p className={s.resT}>{result.t}</p>
    </article>
  );
}

/**
 * Кнопка-вказівник під блоком: веде на вкладку з подробицями.
 * @param props - адреса сторінки, підпис активною мовою і data-testid
 */
function MoreLink({ to, label, testId }: { to: string; label: string; testId: string }) {
  return (
    <RouteLink className={cx(ui.btn, ui.sm, s.more, ui.reveal)} to={to} data-testid={testId}>
      {label}
      <ArrowRightIcon className={ui.arr} />
    </RouteLink>
  );
}

/**
 * Сторінка About: шапка з анкетою й фото (на вузьких екранах — круглий аватар), Summary, ключові результати,
 * досвід, три AI-тези, стек і банер із кнопкою CV.
 * Під результатами, досвідом і тезами стоять кнопки на вкладки з подробицями.
 */
export function AboutPage() {
  // Тексти активної мови
  const t = useT();
  useDocumentTitle('about');

  return (
    <div className={ui.pg} data-testid="page-about">
      <section className={ui.pageHead}>
        <div className={cx(ui.wrap, ui.relative)}>
          <div className={s.aboutHead} data-testid="about-head">
            <div>
              <div className={cx(s.chiprow, ui.rise, ui.d1)} data-build="chiprow">
                <div className={s.avaM} data-testid="about-avatar">
                  <Photo variant="avatar" />
                </div>
                <div className={ui.eyebrow}>{t.name}</div>
              </div>
              <h1 className={cx(ui.h1, ui.rise, ui.d2)} data-testid="about-title">
                {t.aboutTitleA} <span className={ui.em}>{t.aboutTitleB}</span>
              </h1>
              <p className={cx(ui.lead, ui.rise, ui.d3)} data-build="lead">
                {t.pitch}
              </p>
              <dl className={cx(s.profDl, ui.rise, ui.d4)} data-build="profile">
                {t.prof.map((row) => (
                  <div key={row.k} className={s.profRow} data-testid="profile-row">
                    <dt className={ui.lbl}>{row.k}</dt>
                    <dd>{row.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className={cx(s.aboutPhoto, ui.rise, ui.d3)} data-testid="about-photo">
              <Photo variant="about" />
            </div>
          </div>
        </div>
      </section>

      <section className={cx(ui.sec, s.secSummary)} data-testid="section-summary">
        <div className={ui.wrap}>
          <SectionEyebrow index="01" title={t.summaryTitle} />
          <p className={cx(s.summary, ui.reveal)} data-build="summary">
            {t.summary}
          </p>
        </div>
      </section>

      <section className={cx(ui.sec, s.secResults)} data-testid="section-results">
        <div className={ui.wrap}>
          <SectionEyebrow index="02" title={t.resultsTitle} />
          <div className={s.results}>
            {t.results.map((result, i) => (
              <ResultCard key={result.k} result={result} isAi={i === AI_RESULT_INDEX} />
            ))}
          </div>
          <MoreLink to={PATHS.work} label={t.aboutCasesLink} testId="about-results-link" />
        </div>
      </section>

      <section className={ui.sec} id="experience" data-testid="section-experience">
        <div className={ui.wrap}>
          <SectionEyebrow index="03" title={t.expTitle} />
          <div className={s.tl}>
            {t.jobs.map((job) => (
              <div key={job.role} className={cx(s.tlItem, ui.reveal)} data-testid="job">
                <div className={s.tlWhen}>
                  <span className={s.tlPeriod}>{job.period}</span>
                  <span className={ui.lbl}>{job.place}</span>
                </div>
                <div>
                  <h3 className={s.tlRole}>{job.role}</h3>
                  <div className={s.tlOrg}>{job.org}</div>
                  <ul className={s.tlList}>
                    {job.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
          <MoreLink to={PATHS.work} label={t.aboutProjectsLink} testId="about-experience-link" />
        </div>
      </section>

      <section className={cx(ui.sec, ui.anchor)} id={ABOUT_ANCHORS.ai} data-testid="section-ai">
        <div className={ui.wrap}>
          <SectionEyebrow index="04" title={t.aiEyebrow} />
          <h2 className={cx(ui.h2, ui.reveal)} data-build="heading">
            {t.aiTitleA} <span className={ui.em}>{t.aiTitleB}</span>
          </h2>
          <ul className={cx(s.takeaways, ui.reveal)} data-build="takeaways" data-glass>
            {t.aiTakeaways.map((item) => (
              <li key={item.k} data-testid="about-ai-takeaway">
                <span className={s.takeK}>
                  <span className={ui.grpDot} aria-hidden="true" />
                  <span className={ui.lbl}>{item.k}</span>
                </span>
                <h3 className={s.takeH}>{item.title}</h3>
                <p className={s.takeP}>{item.text}</p>
              </li>
            ))}
          </ul>
          <MoreLink to={PATHS.ai} label={t.aboutAiLink} testId="about-ai-link" />
        </div>
      </section>

      <section className={cx(ui.sec, ui.anchor)} id={ABOUT_ANCHORS.stack} data-testid="section-stack">
        <div className={ui.wrap}>
          <SectionEyebrow index="05" title={t.stackTitle} />
          <div className={s.stack}>
            {t.stack.map((group) => (
              <div key={group.name} className={cx(s.stRow, ui.reveal)} data-testid="stack-row">
                <span className={ui.lbl}>{group.name}</span>
                <div className={ui.tags}>
                  {group.items.map((item) => (
                    <span key={item} className={ui.tag}>
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <CtaBand primary={{ href: CV_HREF, label: t.cv, download: CV_FILENAME }} />
        </div>
      </section>
    </div>
  );
}
