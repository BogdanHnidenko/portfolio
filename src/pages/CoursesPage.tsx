import { CourseCard } from '../components/CourseCard/CourseCard';
import { CtaBand } from '../components/CtaBand/CtaBand';
import { EMAIL_HREF } from '../data/contacts';
import { COURSES } from '../data/courses';
import { FxSplit } from '../fx/FxSplit';
import { FxWord } from '../fx/FxWord';
import { useEffectsOn } from '../fx/useEffectsOn';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useT } from '../i18n';
import ui from '../styles/ui.module.scss';
import { cx } from '../utils/cx';
import s from './CoursesPage.module.scss';

/**
 * Сторінка Courses: шапка «Courses & certificates», картки курсів (новіші першими) і банер з «Email me».
 */
export function CoursesPage() {
  // Тексти активної мови
  const t = useT();
  useDocumentTitle('courses');
  // Чи увімкнені ефекти: тоді заголовок розбитий на літери
  const fx = useEffectsOn();

  return (
    <div className={ui.pg} data-testid="page-courses">
      <FxWord page="courses" />
      <section className={ui.pageHead}>
        <div className={ui.pageGlow} aria-hidden="true" />
        <div className={cx(ui.wrap, ui.relative)}>
          <div className={cx(ui.eyebrow, ui.rise, ui.d1)}>{t.navCourses}</div>
          <h1 className={cx(ui.h1, ui.rise, ui.d2)} aria-label={fx ? `${t.coursesTitleA} ${t.coursesTitleB}` : undefined}>
            <FxSplit text={t.coursesTitleA} by="letter" />{' '}
            <span className={ui.em}>
              <FxSplit text={t.coursesTitleB} by="letter" from={t.coursesTitleA.length} accent />
            </span>
          </h1>
          <p className={cx(ui.lead, ui.rise, ui.d3)}>{t.coursesLead}</p>
        </div>
      </section>
      <div className={ui.wrap}>
        {COURSES.length > 0 && (
          <div className={s.list}>
            {COURSES.map((course) => (
              <CourseCard key={course.id} course={course} text={t.courses[course.id]} />
            ))}
          </div>
        )}
        <CtaBand primary={{ href: EMAIL_HREF, label: t.emailMe }} />
      </div>
    </div>
  );
}
