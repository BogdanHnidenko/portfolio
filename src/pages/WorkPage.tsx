import type { ReactNode } from 'react';
import { CaseCard, type CaseStepLabels } from '../components/CaseCard/CaseCard';
import { CtaBand } from '../components/CtaBand/CtaBand';
import { FieldQuoteActions } from '../components/FieldQuoteActions/FieldQuoteActions';
import { LockIcon } from '../components/icons/Icons';
import { PhonesStage } from '../components/PhonesStage/PhonesStage';
import { WorkCarousel } from '../components/WorkCarousel/WorkCarousel';
import { EMAIL_HREF } from '../data/contacts';
import { WORK_ANCHORS } from '../data/routes';
import { FxSplit } from '../fx/FxSplit';
import { FxWord } from '../fx/FxWord';
import { useEffectsOn } from '../fx/useEffectsOn';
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
    <div className={cx(s.grpH, ui.reveal)}>
      <span className={ui.grpDot} aria-hidden="true" />
      <h2 className={s.grpT} aria-label={title} data-testid="work-group-title">
        <FxSplit text={title} by="word" />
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
 * з посиланнями і скриншотами в телефонах, клієнтські застосунки під NDA), банер з «Email me».
 */
export function WorkPage() {
  // Тексти активної мови
  const t = useT();
  useDocumentTitle('work');
  // Чи увімкнені ефекти: тоді заголовок розбитий на літери
  const fx = useEffectsOn();
  // Підписи кроків кейсу активною мовою
  const labels: CaseStepLabels = { problem: t.lProblem, solution: t.lSolution, result: t.lResult };

  return (
    <div className={ui.pg} data-testid="page-work">
      <FxWord page="work" />
      <section className={ui.pageHead}>
        <div className={ui.pageGlow} aria-hidden="true" />
        <div className={cx(ui.wrap, ui.relative)}>
          <div className={cx(ui.eyebrow, ui.rise, ui.d1)}>{t.navWork}</div>
          <h1 className={cx(ui.h1, ui.rise, ui.d2)} aria-label={fx ? `${t.workTitleA} ${t.workTitleB}` : undefined} data-testid="work-title">
            <FxSplit text={t.workTitleA} by="letter" />{' '}
            <span className={ui.em}>
              <FxSplit text={t.workTitleB} by="letter" from={t.workTitleA.length} accent />
            </span>
          </h1>
          <p className={cx(ui.lead, ui.rise, ui.d3)} data-testid="work-lead">
            {t.workLead}
          </p>
        </div>
      </section>
      {fx && <WorkCarousel />}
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
            <article className={cx(ui.card, s.appsCard, ui.reveal)} data-testid="apps-card">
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
          </Group>
        </div>

        <CtaBand primary={{ href: EMAIL_HREF, label: t.emailMe }} />
      </div>
    </div>
  );
}
