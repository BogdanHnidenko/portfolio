import { AiFlow } from '../components/AiFlow/AiFlow';
import { CtaBand } from '../components/CtaBand/CtaBand';
import { ArrowRightIcon, ArrowUpRightIcon, CheckIcon } from '../components/icons/Icons';
import { Photo } from '../components/Photo/Photo';
import { RouteLink } from '../components/RouteLink/RouteLink';
import { AGENTS_REPO_HREF, CV_FILENAME, CV_HREF, GMAIL_AGENT_REPO_HREF } from '../data/contacts';
import { COURSES, type CourseLink } from '../data/courses';
import { ABOUT_ANCHORS, PATHS, WORK_ANCHORS, withAnchor } from '../data/routes';
import { FxCounter } from '../fx/FxCounter';
import { FxSplit } from '../fx/FxSplit';
import { FxWord } from '../fx/FxWord';
import { useEffectsOn } from '../fx/useEffectsOn';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useT } from '../i18n';
import { NB } from '../i18n/nb';
import type { AiCardItem, ResultItem } from '../i18n/types';
import ui from '../styles/ui.module.scss';
import { cx } from '../utils/cx';
import { externalLinkProps, isRenderableHref } from '../utils/links';
import s from './AboutPage.module.scss';

/** Куди ведуть картки AI-проєктів, у порядку `aiCards`: команда агентів, Gmail-агент, FieldQuote на Work. */
const AI_CARD_LINKS: readonly [CourseLink, CourseLink, CourseLink] = [
  { kind: 'external', href: AGENTS_REPO_HREF },
  { kind: 'external', href: GMAIL_AGENT_REPO_HREF },
  { kind: 'internal', path: withAnchor(PATHS.work, WORK_ANCHORS.apps) },
];

/** Номер (з нуля) результату про AI: його ромбик синій, решта — оранжеві. */
const AI_RESULT_INDEX = 3;

/** Скільки найновіших сертифікатів показує блок AI. */
const AI_CERTS_LIMIT = 3;

/** Розмір галочки в плашці-доказі, px. */
const PROOF_ICON_SIZE = 16;

/** Розмір галочки в печатці сертифіката, px. */
const SEAL_ICON_SIZE = 14;

/** Пропси надзаголовка секції. */
interface SectionEyebrowProps {
  /** Номер секції («01») */
  index: string;
  /** Назва секції */
  title: string;
}

/**
 * Надзаголовок секції About: номер, риска і назва.
 * @param props - номер і назва секції
 */
function SectionEyebrow({ index, title }: SectionEyebrowProps) {
  return (
    <div className={cx(ui.eyebrow, ui.reveal)}>
      <span className={ui.ix}>{index}</span>
      <span className={ui.ln} />
      {title}
    </div>
  );
}

/**
 * Картка ключового результату: лейбл із ромбиком, «було», велике число з одиницею і пояснення.
 * @param props - тексти результату і чи стосується він AI (синій ромбик)
 */
function ResultCard({ result, isAi }: { result: ResultItem; isAi: boolean }) {
  // Чи увімкнені ефекти: тоді число рахує при появі
  const fx = useEffectsOn();
  return (
    <article className={cx(ui.card, s.res, ui.reveal)} data-testid="result-item">
      <div className={s.resK}>
        <span className={cx(ui.grpDot, isAi && s.dotAi)} aria-hidden="true" />
        <span className={ui.lbl}>{result.k}</span>
      </div>
      <div className={s.resVal}>
        {/* Рядок «було» є завжди, щоб числа в усіх картках ряду стояли на одній лінії */}
        <span className={s.resPre}>{result.pre ?? NB}</span>
        <span className={s.resV}>
          {fx ? <FxCounter value={result.v} /> : result.v}
          {result.u && <span className={s.resU}>{NB + result.u}</span>}
        </span>
      </div>
      <p className={s.resT}>{result.t}</p>
    </article>
  );
}

/** Пропси посилання картки AI-проєкту. */
interface AiCardLinkProps {
  /** Внутрішня чи зовнішня адреса */
  link: CourseLink;
  /** Підпис активною мовою */
  label: string;
}

/**
 * Посилання внизу картки AI-проєкту: внутрішнє відкривається в тій самій вкладці (пряма стрілка),
 * зовнішнє — у новій (діагональна), про що попереджає aria-label.
 * @param props - адреса й підпис
 */
function AiCardLink({ link, label }: AiCardLinkProps) {
  // Тексти активної мови
  const t = useT();
  // Класи текстового посилання, спільні для обох видів
  const className = cx(ui.lnk, s.aiLink);

  if (link.kind === 'internal') {
    return (
      <RouteLink className={className} to={link.path} data-testid="ai-card-link">
        {label}
        <ArrowRightIcon />
      </RouteLink>
    );
  }
  return (
    <a
      className={className}
      href={link.href}
      {...externalLinkProps(link.href)}
      aria-label={t.newTabAria.replace('{label}', () => label)}
      data-testid="ai-card-link"
    >
      {label}
      <ArrowUpRightIcon />
    </a>
  );
}

/**
 * Картка AI-проєкту: лейбл, назва, опис, плашка-доказ, технології та посилання.
 * @param props - тексти картки й адреса посилання
 */
function AiCard({ card, link }: { card: AiCardItem; link: CourseLink }) {
  return (
    <article className={cx(ui.card, s.aiCard, ui.reveal)} data-testid="ai-card">
      <span className={s.aiK}>
        <span className={cx(ui.grpDot, s.dotAi)} aria-hidden="true" />
        <span className={cx(ui.lbl, s.aiLbl)}>{card.k}</span>
      </span>
      <h3 className={s.aiH}>{card.title}</h3>
      <p className={s.aiP}>{card.text}</p>
      <div className={s.proof}>
        <CheckIcon size={PROOF_ICON_SIZE} />
        <span>{card.proof}</span>
      </div>
      <div className={ui.tags}>
        {card.tags.map((tag) => (
          <span key={tag} className={ui.tag}>
            {tag}
          </span>
        ))}
      </div>
      <AiCardLink link={link} label={card.link} />
    </article>
  );
}

/**
 * Панель під картками AI: інструменти (з групи AI у стеку) і найновіші сертифікати з переходом на /courses.
 */
function AiToolbox() {
  // Тексти активної мови
  const t = useT();
  // Інструменти з групи AI стеку, щоб список не розходився з розділом Stack
  const tools = t.stack.find((group) => group.id === 'ai')?.items ?? [];
  // Найновіші сертифікати з безпечною адресою перевірки
  const certs = COURSES.filter((course) => isRenderableHref(course.certificateUrl)).slice(0, AI_CERTS_LIMIT);

  return (
    <div className={cx(s.toolbox, ui.reveal)}>
      <div className={s.tbCol} data-testid="ai-tools">
        <span className={ui.lbl}>{t.tools}</span>
        <div className={cx(ui.tags, s.toolTags)}>
          {tools.map((tool) => (
            <span key={tool} className={ui.tag}>
              {tool}
            </span>
          ))}
        </div>
      </div>
      <div className={s.tbCol} data-testid="ai-certs">
        <span className={ui.lbl}>{t.certsTitle}</span>
        <ul className={s.certs}>
          {certs.map((course) => (
            <li key={course.id}>
              <a
                className={s.cert}
                href={course.certificateUrl}
                {...externalLinkProps(course.certificateUrl)}
                aria-label={t.courseCertificateAria.replace('{title}', () => course.title)}
                data-testid="ai-cert-link"
              >
                <span className={s.seal} aria-hidden="true">
                  <CheckIcon size={SEAL_ICON_SIZE} />
                </span>
                <span>
                  <span className={s.certT}>{course.title}</span>
                  <span className={s.certI}>{course.issuer}</span>
                </span>
                <ArrowUpRightIcon className={s.certArr} />
              </a>
            </li>
          ))}
        </ul>
        <RouteLink className={cx(ui.lnk, s.allCourses)} to={PATHS.courses} data-testid="ai-courses-link">
          {t.allCourses}
          <ArrowRightIcon />
        </RouteLink>
      </div>
    </div>
  );
}

/**
 * Сторінка About: шапка з анкетою й фото (на вузьких екранах — круглий аватар), Summary, ключові результати,
 * досвід, AI-розробка (схема, картки проєктів, інструменти й сертифікати), стек і банер із кнопкою CV.
 */
export function AboutPage() {
  // Тексти активної мови
  const t = useT();
  useDocumentTitle('about');
  // Чи увімкнені ефекти: тоді заголовок розбитий на літери
  const fx = useEffectsOn();

  return (
    <div className={ui.pg} data-testid="page-about">
      <FxWord page="about" />
      <section className={ui.pageHead}>
        <div className={ui.pageGlow} aria-hidden="true" />
        <div className={cx(ui.wrap, ui.relative)}>
          <div className={s.aboutHead} data-testid="about-head">
            <div>
              <div className={cx(s.chiprow, ui.rise, ui.d1)}>
                <div className={s.avaM} data-testid="about-avatar">
                  <Photo variant="avatar" />
                </div>
                <div className={ui.eyebrow}>{t.name}</div>
              </div>
              <h1 className={cx(ui.h1, ui.rise, ui.d2)} aria-label={fx ? `${t.aboutTitleA} ${t.aboutTitleB}` : undefined} data-testid="about-title">
                <FxSplit text={t.aboutTitleA} by="letter" />{' '}
            <span className={ui.em}>
              <FxSplit text={t.aboutTitleB} by="letter" from={t.aboutTitleA.length} accent />
            </span>
              </h1>
              <p className={cx(ui.lead, ui.rise, ui.d3)}>{t.pitch}</p>
              <dl className={cx(s.profDl, ui.rise, ui.d4)}>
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
          <p className={cx(s.summary, ui.reveal)}>{t.summary}</p>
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
        </div>
      </section>

      <section className={cx(ui.sec, ui.anchor)} id={ABOUT_ANCHORS.ai} data-testid="section-ai">
        <div className={ui.wrap}>
          <SectionEyebrow index="04" title={t.aiEyebrow} />
          <h2 className={cx(ui.h2, ui.reveal)} aria-label={fx ? `${t.aiTitleA} ${t.aiTitleB}` : undefined}>
            <FxSplit text={t.aiTitleA} by="word" />{' '}
            <span className={ui.em}>
              <FxSplit text={t.aiTitleB} by="word" from={t.aiTitleA.split(' ').length} accent />
            </span>
          </h2>
          <p className={cx(ui.lead, ui.reveal)}>{t.aiLead}</p>
          <AiFlow />
          <div className={s.aiCards}>
            {t.aiCards.map((card, i) => (
              <AiCard key={card.k} card={card} link={AI_CARD_LINKS[i] ?? AI_CARD_LINKS[0]} />
            ))}
          </div>
          <AiToolbox />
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
