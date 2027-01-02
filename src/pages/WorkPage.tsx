import type { ReactNode } from 'react';
import { CaseCard, type CaseStepLabels } from '../components/CaseCard/CaseCard';
import { CtaBand } from '../components/CtaBand/CtaBand';
import { FieldQuoteActions } from '../components/FieldQuoteActions/FieldQuoteActions';
import { ArrowRightIcon, LockIcon } from '../components/icons/Icons';
import { PhonesStage } from '../components/PhonesStage/PhonesStage';
import { RouteLink } from '../components/RouteLink/RouteLink';
import { EMAIL_HREF } from '../data/contacts';
import { AI_ANCHORS, PATHS, WORK_ANCHORS, withAnchor } from '../data/routes';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useT } from '../i18n';
import ui from '../styles/ui.module.scss';
import { cx } from '../utils/cx';
import s from './WorkPage.module.scss';

/** Теги FieldQuote: стек застосунку і його ключова властивість (робота без мережі). */
const OWN_APP_TAGS: readonly string[] = ['React Native', 'Expo', 'TypeScript', 'Offline-first'];

/** Кількість карток у групі «Mobile apps»: FieldQuote і клієнтські застосунки під NDA. */
const APPS_COUNT = 2;

/** Пропси заголовка групи робіт. */
interface GroupHeadProps {
  /** Назва групи */
  title: string;
  /** Скільки робіт у групі */
  count: number;
  /** Період роботи (лише для SkyService POS) */
  meta?: string;
}

/**
 * Заголовок групи: ромбик, назва, лічильник, необовʼязковий період і лінія до краю.
 * @param props - назва, лічильник і період
 */
function GroupHead({ title, count, meta }: GroupHeadProps) {
  return (
    <div className={cx(s.grpH, ui.reveal)} data-build="group-head">
      <span className={ui.grpDot} aria-hidden="true" />
      <h2 className={s.grpT} data-testid="work-group-title">
        {title}
      </h2>
      <span className={s.grpC} data-testid="work-group-count">
        {count}
      </span>
      {meta && <span className={s.grpM}>{meta}</span>}
      <span className={s.grpLine} aria-hidden="true" />
    </div>
  );
}

/** Пропси групи робіт: заголовок, якір і вміст. */
interface GroupProps extends GroupHeadProps {
  /** `id` групи — якір, на який ведуть плитки головної */
  anchor: string;
  /** Вміст групи */
  children: ReactNode;
}

/**
 * Група робіт: заголовок і вміст; `id` дозволяє відкрити сторінку одразу на цій групі.
 * @param props - пропси заголовка, якір і вміст групи
 */
function Group({ anchor, children, ...head }: GroupProps) {
  return (
    <div id={anchor} className={ui.anchor} data-testid="work-group">
      <GroupHead {...head} />
      {children}
    </div>
  );
}

/**
 * Сторінка Work: шапка «Selected work», групи SkyService POS (3 кейси), Mobile apps (картка FieldQuote
 * з посиланнями і 3D-телефоном зі скриншотами, клієнтські застосунки під NDA), банер з «Email me».
 */
export function WorkPage() {
  // Тексти активної мови
  const t = useT();
  useDocumentTitle('work');
  // Підписи кроків кейсу активною мовою
  const labels: CaseStepLabels = { problem: t.lProblem, solution: t.lSolution, result: t.lResult };

  return (
    <div className={ui.pg} data-testid="page-work">
      <section className={ui.pageHead}>
        <div className={cx(ui.wrap, ui.relative)}>
          <div className={cx(ui.eyebrow, ui.rise, ui.d1)} data-build="kicker">
            {t.navWork}
          </div>
          <h1 className={cx(ui.h1, ui.rise, ui.d2)} data-testid="work-title">
            {t.workTitleA} <span className={ui.em}>{t.workTitleB}</span>
          </h1>
          <p className={cx(ui.lead, ui.rise, ui.d3)} data-testid="work-lead">
            {t.workLead}
          </p>
        </div>
      </section>
      <div className={ui.wrap}>
        <div className={s.groups}>
          <Group anchor={WORK_ANCHORS.sky} title={t.g1} count={t.cases.length} meta={t.g1Meta}>
            <div className={s.work}>
              {t.cases.map((item) => (
                <CaseCard key={item.title} item={item} labels={labels} className={ui.reveal} />
              ))}
            </div>
          </Group>

          <Group anchor={WORK_ANCHORS.apps} title={t.g2} count={APPS_COUNT}>
            {/* Трек дає запас висоти, поки картка стоїть і телефон перемикає екрани */}
            <div className={s.track} data-phone-track>
              <div className={s.cardPin} data-phone-pin="card">
                <article className={cx(ui.card, s.appsCard, ui.reveal)} data-testid="apps-card" data-glass data-tilt>
                  <div className={s.appsTxt}>
                    <div className={s.appItem} data-testid="app-own">
                      <div className={s.subL}>
                        <span className={ui.grpDot} aria-hidden="true" />
                        {t.appsOwn}
                      </div>
                      <div className={s.appRow}>
                        <h3 className={ui.h3} data-testid="app-title">
                          {t.featTitle}
                        </h3>
                        <span className={ui.badge} data-testid="app-live-badge">
                          <span className={ui.bd} aria-hidden="true" />
                          {t.appLive}
                        </span>
                      </div>
                      <p className={ui.p}>{t.featBody}</p>
                      <div className={ui.tags}>
                        {OWN_APP_TAGS.map((tag) => (
                          <span key={tag} className={ui.tag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                      <FieldQuoteActions />
                      <div className={s.agentsNote}>
                        <span>{t.workAgentsNote}</span>
                        <RouteLink
                          className={cx(ui.lnk, s.agentsLink)}
                          to={withAnchor(PATHS.ai, AI_ANCHORS.agents)}
                          data-testid="work-fieldquote-agents-link"
                        >
                          {t.workAgentsLink}
                          <ArrowRightIcon />
                        </RouteLink>
                      </div>
                    </div>
                    <div className={s.appItem} data-testid="app-nda">
                      <div className={s.subL}>
                        <span className={ui.grpDot} aria-hidden="true" />
                        {t.appsClient}
                      </div>
                      <div className={s.appRow}>
                        <div className={s.ndaIco} aria-hidden="true">
                          <LockIcon />
                        </div>
                        <h3 className={cx(ui.h3, ui.sm)}>{t.ndaTitle}</h3>
                        <span className={cx(ui.badge, ui.neutral)}>NDA</span>
                      </div>
                      <p className={ui.p}>{t.ndaBody}</p>
                    </div>
                  </div>
                  <PhonesStage />
                </article>
              </div>
            </div>
          </Group>
        </div>

        <CtaBand primary={{ href: EMAIL_HREF, label: t.emailMe }} />
      </div>
    </div>
  );
}
