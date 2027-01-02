import { AgentTeam } from '../components/AgentTeam/AgentTeam';
import { CourseCard } from '../components/CourseCard/CourseCard';
import { CtaBand } from '../components/CtaBand/CtaBand';
import { GmailAgent } from '../components/GmailAgent/GmailAgent';
import { RouteLink } from '../components/RouteLink/RouteLink';
import { SectionEyebrow } from '../components/SectionEyebrow/SectionEyebrow';
import { EMAIL_HREF } from '../data/contacts';
import { COURSES } from '../data/courses';
import { AI_ANCHORS, PATHS, withAnchor } from '../data/routes';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useT } from '../i18n';
import ui from '../styles/ui.module.scss';
import { cx } from '../utils/cx';
import s from './AiPage.module.scss';

/**
 * Сторінка AI: шапка з переходами до секцій, агенти (команда розробки та Gmail → Telegram) з AI-інструментами,
 * курси й сертифікати (новіші першими) і банер з «Email me».
 */
export function AiPage() {
  // Тексти активної мови
  const t = useT();
  // Тексти цієї сторінки
  const page = t.aiPage;
  // Група AI зі стеку: той самий список, що й у розділі Stack на About
  const aiTools = t.stack.find((group) => group.id === 'ai');
  useDocumentTitle('ai');

  return (
    <div className={ui.pg} data-testid="page-ai">
      <section className={ui.pageHead}>
        <div className={cx(ui.wrap, ui.relative)}>
          <div className={cx(ui.eyebrow, ui.rise, ui.d1)} data-build="kicker">
            {t.navAi}
          </div>
          <h1 className={cx(ui.h1, ui.rise, ui.d2)}>
            {page.titleA} <span className={ui.em}>{page.titleB}</span>
          </h1>
          <p className={cx(ui.lead, ui.rise, ui.d3)} data-build="lead">
            {page.lead}
          </p>
          <div className={cx(s.jump, ui.rise, ui.d4)} data-build="jump">
            <RouteLink className={cx(ui.btn, ui.sm)} to={withAnchor(PATHS.ai, AI_ANCHORS.agents)} data-testid="ai-jump-agents">
              {page.jumpAgents}
            </RouteLink>
            <RouteLink className={cx(ui.btn, ui.sm)} to={withAnchor(PATHS.ai, AI_ANCHORS.courses)} data-testid="ai-jump-courses">
              {page.jumpCourses}
            </RouteLink>
          </div>
        </div>
      </section>

      <section className={cx(ui.sec, ui.anchor)} id={AI_ANCHORS.agents} data-testid="section-agents">
        <div className={ui.wrap}>
          <SectionEyebrow index="01" title={page.agentsEyebrow} />
          <h2 className={cx(ui.h2, ui.reveal)} data-build="heading">
            {page.agentsTitleA} <span className={ui.em}>{page.agentsTitleB}</span>
          </h2>
          <div className={s.parts}>
            <AgentTeam />
            <GmailAgent />
          </div>
          {aiTools && aiTools.items.length > 0 && (
            <div className={cx(s.tools, ui.reveal)} data-testid="ai-tools">
              <span className={ui.lbl}>{aiTools.name}</span>
              <div className={cx(ui.tags, s.chips)}>
                {aiTools.items.map((tool) => (
                  <span key={tool} className={ui.tag}>
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className={cx(ui.sec, ui.anchor)} id={AI_ANCHORS.courses} data-testid="section-courses">
        <div className={ui.wrap}>
          <SectionEyebrow index="02" title={page.coursesEyebrow} />
          <h2 className={cx(ui.h2, ui.reveal)} data-build="heading">
            {t.coursesTitleA} <span className={ui.em}>{t.coursesTitleB}</span>
          </h2>
          <p className={cx(ui.lead, ui.reveal)} data-build="courses-lead">
            {t.coursesLead}
          </p>
          {COURSES.length > 0 && (
            <div className={s.list}>
              {COURSES.map((course) => (
                <CourseCard key={course.id} course={course} text={t.courses[course.id]} />
              ))}
            </div>
          )}
          <CtaBand primary={{ href: EMAIL_HREF, label: t.emailMe }} />
        </div>
      </section>
    </div>
  );
}
