import type { Course, CourseLink } from '../../data/courses';
import { useT } from '../../i18n';
import type { CourseText } from '../../i18n/types';
import { useSettings } from '../../store/settings';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { formatDate } from '../../utils/date';
import { externalLinkProps, isRenderableHref } from '../../utils/links';
import { ArrowRightIcon, ArrowUpRightIcon, CheckIcon } from '../icons/Icons';
import { RouteLink } from '../RouteLink/RouteLink';
import s from './CourseCard.module.scss';

/** Розмір галочки в печатці сертифіката, px. */
const SEAL_ICON_SIZE = 22;

/** Пропси посилання з блоку результату. */
interface ResultLinkProps {
  /** Адреса з даних: внутрішня чи зовнішня */
  link: CourseLink;
  /** Підпис активною мовою */
  label: string;
  /** data-testid посилання */
  testId: string;
}

/**
 * Посилання «що зроблено»: внутрішнє відкривається в тій самій вкладці (пряма стрілка),
 * зовнішнє — в новій (діагональна). Порожню чи небезпечну адресу не рендерить.
 * @param props - адреса, підпис і data-testid
 * @returns посилання або null
 */
function ResultLink({ link, label, testId }: ResultLinkProps) {
  // Класи текстового посилання, спільні для обох видів
  const className = cx(ui.lnk, s.resultLink);

  if (link.kind === 'internal') {
    // Роутер уміє лише шляхи від кореня; повний URL тут — помилка в даних
    if (!isRenderableHref(link.path) || !link.path.startsWith('/')) return null;
    return (
      <RouteLink className={className} to={link.path} data-testid={testId}>
        {label}
        <ArrowRightIcon />
      </RouteLink>
    );
  }
  if (!isRenderableHref(link.href)) return null;
  return (
    <a className={className} href={link.href} {...externalLinkProps(link.href)} data-testid={testId}>
      {label}
      <ArrowUpRightIcon />
    </a>
  );
}

/** Пропси картки курсу. */
export interface CourseCardProps {
  /** Неперекладні дані курсу */
  course: Course;
  /** Опис, навички й результат активною мовою */
  text: CourseText;
}

/**
 * Картка курсу: печатка, видавець, назва, дати, кнопка сертифіката, опис, навички й блок результату.
 * Необовʼязкові частини без даних не рендеряться, тож порожнього місця не лишається.
 * Кнопка сертифіката стоїть у DOM одразу після заголовка; на вузькій картці сітка переносить її донизу.
 * @param props - дані курсу і його тексти
 */
export function CourseCard({ course, text }: CourseCardProps) {
  // Тексти активної мови
  const t = useT();
  // Активна мова для форматування дат
  const lang = useSettings((state) => state.lang);
  // Дата видачі для показу
  const issued = formatDate(course.issuedAt, lang);
  // Дата завершення дії; null, якщо сертифікат безстроковий
  const validUntil = course.expiresAt ? formatDate(course.expiresAt, lang) : null;
  // Чи є безпечна адреса сертифіката
  const hasCertificate = isRenderableHref(course.certificateUrl);
  // Префікс data-testid елементів картки
  const testId = `course-${course.id}`;

  return (
    <article id={course.id} className={cx(ui.card, s.course, ui.reveal, ui.anchor)} data-testid={testId} data-glass>
      <div className={cx(s.grid, !hasCertificate && s.noCert)}>
        <span className={s.seal} aria-hidden="true">
          <CheckIcon size={SEAL_ICON_SIZE} />
        </span>
        <div className={s.head}>
          <span className={cx(ui.lbl, s.issuer)}>{course.issuer}</span>
          <h3 className={ui.h3}>{course.title}</h3>
          <dl className={s.dates}>
            {issued && (
              <div>
                <dt>{t.courseIssued}</dt>
                <dd>
                  <time dateTime={course.issuedAt}>{issued}</time>
                </dd>
              </div>
            )}
            {validUntil && (
              <div>
                <dt>{t.courseValidUntil}</dt>
                <dd>
                  <time dateTime={course.expiresAt}>{validUntil}</time>
                </dd>
              </div>
            )}
          </dl>
        </div>
        {hasCertificate && (
          <a
            className={cx(ui.btn, ui.sm, s.cert)}
            href={course.certificateUrl}
            {...externalLinkProps(course.certificateUrl)}
            aria-label={t.courseCertificateAria.replace('{title}', () => course.title)}
            data-testid={`${testId}-certificate`}
          >
            {t.courseCertificate}
            <ArrowUpRightIcon />
          </a>
        )}
        <div className={s.body}>
          <p className={s.desc}>{text.description}</p>
          {text.skills && text.skills.length > 0 && (
            <div className={s.skills}>
              <span className={ui.lbl}>{t.courseSkills}</span>
              <div className={ui.tags}>
                {text.skills.map((skill) => (
                  <span key={skill} className={ui.tag}>
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
          {text.result && (
            <div className={s.result} data-testid={`${testId}-result`}>
              <span className={cx(ui.lbl, s.resultLbl)}>
                <span className={s.resultDot} aria-hidden="true" />
                {t.courseResult}
              </span>
              <p className={s.resultText}>{text.result.text}</p>
              {course.resultLink && text.result.linkLabel && (
                <ResultLink link={course.resultLink} label={text.result.linkLabel} testId={`${testId}-result-link`} />
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
