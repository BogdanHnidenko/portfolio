import { GMAIL_AGENT_REPO_HREF } from '../../data/contacts';
import { useT } from '../../i18n';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { AgentPartHead } from '../AgentPartHead/AgentPartHead';
import { CheckIcon, LockIcon } from '../icons/Icons';
import s from './GmailAgent.module.scss';

/** Теги кроків історії (власні назви), у порядку `aiPage.story`. */
const STEP_TAGS: readonly (readonly string[])[] = [['Claude Code', 'Sonnet 5.5'], ['Hermes Agent'], ['Python', 'gpt-6-luna', 'SQLite']];

/** Розмір замка в плашці захисту, px. */
const LOCK_ICON_SIZE = 22;

/** Розмір галочки пункту захисту, px. */
const CHECK_ICON_SIZE = 16;

/**
 * Оцінки з моїх запусків агента: вхідні токени за запуск (діапазони) і вартість API за запуск у доларах.
 * Єдине джерело і чисел на екрані, і ширин смуг.
 */
const RUN_ESTIMATES = {
  tokens: { before: { min: 250_000, max: 300_000 }, after: { min: 7_000, max: 10_000 } },
  costUsd: { before: 0.5, after: 0.0007 },
} as const;

/** Найбільше значення графіка токенів — воно займає всю ширину доріжки. */
const TOKENS_SCALE = RUN_ESTIMATES.tokens.before.max;

/** Найбільше значення графіка вартості — воно займає всю ширину доріжки. */
const COST_SCALE = RUN_ESTIMATES.costUsd.before;

/** Скільки токенів у тисячі, позначеній літерою K. */
const TOKENS_PER_K = 1000;

/** Знаків після коми у вартості: звичайній і частках цента. */
const COST_DIGITS = { before: 2, after: 4 } as const;

/**
 * Ширина смуги відносно найбільшого значення графіка.
 * @param value - значення варіанта
 * @param scale - найбільше значення графіка
 * @returns ширина у відсотках
 */
function barWidth(value: number, scale: number): number {
  return (value / scale) * 100;
}

/**
 * Пише діапазон токенів у тисячах, наприклад «7K–10K».
 * @param range - межі діапазону в токенах
 * @returns текст діапазону
 */
function formatTokens({ min, max }: { min: number; max: number }): string {
  return `${min / TOKENS_PER_K}K–${max / TOKENS_PER_K}K`;
}

/**
 * Пише вартість у доларах із заданою точністю.
 * @param value - вартість, USD
 * @param digits - знаків після коми
 * @returns текст на кшталт «$0.50»
 */
function formatUsd(value: number, digits: number): string {
  return `$${value.toFixed(digits)}`;
}

/** Рядок графіка: значення текстом і ширини смуг у відсотках від найбільшого значення графіка. */
interface MetricRowProps {
  /** Назва варіанта */
  name: string;
  /** Уточнення під назвою */
  detail?: string;
  /** Значення, як його читає людина */
  value: string;
  /** Ширина суцільної смуги, % */
  width: number;
  /** До якої ширини тягнеться світліший діапазон, %; без нього значення точне */
  rangeWidth?: number;
  /** Чи це поточний варіант (виділяється оранжевим) */
  current?: boolean;
}

/**
 * Рядок графіка порівняння: назва, число і смуга під ними (смуга прихована від скрінрідера).
 * @param props - тексти, ширини смуг і чи це поточний варіант
 */
function MetricRow({ name, detail, value, width, rangeWidth, current }: MetricRowProps) {
  return (
    <div className={cx(s.row, current && s.now)}>
      <dt>
        {name}
        {detail && <small>{detail}</small>}
      </dt>
      <dd className={s.value}>{value}</dd>
      <dd className={s.bar} aria-hidden="true">
        {rangeWidth !== undefined && <span className={s.range} style={{ width: `${rangeWidth}%` }} />}
        <span className={s.solid} style={{ width: `${width}%` }} />
      </dd>
    </div>
  );
}

/**
 * Агент Gmail → Telegram на сторінці AI: шапка з репозиторієм, історія з трьох кроків, порівняння токенів
 * і вартості з приміткою та панель захисту від prompt injection.
 */
export function GmailAgent() {
  // Тексти активної мови
  const t = useT();
  // Тексти цієї частини
  const { gmail, story, compare, safety } = t.aiPage;
  // Числа порівняння
  const { tokens, costUsd } = RUN_ESTIMATES;
  // Вартість після переїзду: і в графіку, і в примітці
  const costAfter = formatUsd(costUsd.after, COST_DIGITS.after);

  return (
    <div data-testid="agent-gmail">
      <AgentPartHead
        kind={gmail.k}
        title={gmail.title}
        text={gmail.text}
        repoHref={GMAIL_AGENT_REPO_HREF}
        repoTestId="agent-gmail-repo-link"
      />
      <div className={cx(s.panel, s.story, ui.reveal)} data-testid="agent-gmail-story" data-glass data-tilt>
        <ol className={s.steps}>
          {story.map((step, i) => (
            <li key={step.k} className={s.step}>
              <span className={cx(ui.lbl, s.stepLbl)}>{step.k}</span>
              <h4>{step.title}</h4>
              <p>{step.text}</p>
              <div className={cx(ui.tags, s.stepTags)}>
                {STEP_TAGS[i]?.map((tag) => (
                  <span key={tag} className={ui.tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className={s.duo}>
        <div className={cx(s.panel, s.compare, ui.reveal)} data-testid="agent-gmail-compare" data-glass data-tilt>
          <figure className={s.metric}>
            <figcaption>{compare.tokensTitle}</figcaption>
            <dl className={s.rows}>
              <MetricRow
                name={compare.before}
                detail={compare.cached}
                value={formatTokens(tokens.before)}
                width={barWidth(tokens.before.min, TOKENS_SCALE)}
                rangeWidth={barWidth(tokens.before.max, TOKENS_SCALE)}
              />
              <MetricRow
                name={compare.after}
                value={formatTokens(tokens.after)}
                width={barWidth(tokens.after.min, TOKENS_SCALE)}
                rangeWidth={barWidth(tokens.after.max, TOKENS_SCALE)}
                current
              />
            </dl>
          </figure>
          <figure className={s.metric}>
            <figcaption>{compare.costTitle}</figcaption>
            <dl className={s.rows}>
              <MetricRow
                name={compare.before}
                value={formatUsd(costUsd.before, COST_DIGITS.before)}
                width={barWidth(costUsd.before, COST_SCALE)}
              />
              {/* Мінімальна ширина в CSS свідомо більша за масштаб, інакше смуги не видно */}
              <MetricRow
                name={compare.after}
                detail={compare.inputOnly}
                value={costAfter}
                width={barWidth(costUsd.after, COST_SCALE)}
                current
              />
            </dl>
          </figure>
          <p className={s.note} data-testid="agent-gmail-compare-note">
            {compare.note.replace('{cost}', () => costAfter)}
          </p>
        </div>
        <div className={cx(s.panel, s.safety, ui.reveal)} data-testid="agent-gmail-safety" data-glass data-tilt>
          <span className={s.shield} aria-hidden="true">
            <LockIcon size={LOCK_ICON_SIZE} />
          </span>
          <h4>{safety.title}</h4>
          <p>{safety.text}</p>
          <ul className={s.checks}>
            {safety.items.map((item) => (
              <li key={item}>
                <CheckIcon size={CHECK_ICON_SIZE} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
