import { FIELDQUOTE_LINKS } from '../../data/apps';
import { AGENTS_REPO_HREF } from '../../data/contacts';
import { PATHS, WORK_ANCHORS, withAnchor } from '../../data/routes';
import { useT } from '../../i18n';
import { NB } from '../../i18n/nb';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { externalLinkProps } from '../../utils/links';
import { AgentPartHead } from '../AgentPartHead/AgentPartHead';
import { AiFlow } from '../AiFlow/AiFlow';
import { ArrowRightIcon, ArrowUpRightIcon, CheckIcon } from '../icons/Icons';
import { RouteLink } from '../RouteLink/RouteLink';
import s from './AgentTeam.module.scss';

/**
 * Команда розробки на сторінці AI: шапка з репозиторієм, схема процесу, факти про команду і панель «Зроблено з цими агентами»
 * з посиланнями на застосунок FieldQuote та його опис на Work.
 */
export function AgentTeam() {
  // Тексти активної мови
  const t = useT();
  // Тексти команди: шапка, факти й панель результату
  const { built, proof, team } = t.aiPage;

  return (
    <div data-testid="agent-team">
      <AgentPartHead
        kind={team.k}
        title={team.title}
        text={team.text}
        repoHref={AGENTS_REPO_HREF}
        repoTestId="agent-team-repo-link"
      />
      <AiFlow className={s.flow} />
      <div className={cx(s.proof, ui.reveal)} data-testid="agent-team-proof" data-glass>
        <h4 className={s.title}>{proof.title}</h4>
        <ul className={s.facts}>
          {proof.items.map((item) => (
            <li key={item.title} className={s.fact}>
              <CheckIcon />
              <div>
                <h5 className={s.factTitle}>{item.title}</h5>
                <p className={s.factText}>{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className={cx(s.built, ui.reveal)} data-testid="agent-team-built" data-glass>
        <div className={s.num}>
          <span className={cx(ui.lbl, s.kind)}>{built.k}</span>
          <span className={s.value}>
            {built.value}
            <span className={s.unit}>{NB + built.unit}</span>
          </span>
        </div>
        <div className={s.body}>
          <h4 className={s.title}>{built.title}</h4>
          <p className={s.text}>{built.text}</p>
          <div className={s.links}>
            {FIELDQUOTE_LINKS.map((link) => (
              <a
                key={link.id}
                className={ui.lnk}
                href={link.href}
                {...externalLinkProps(link.href)}
                aria-label={t.newTabAria.replace('{label}', () => `FieldQuote: ${link.name}`)}
                data-testid="agent-team-app-link"
              >
                {link.name}
                <ArrowUpRightIcon />
              </a>
            ))}
          </div>
        </div>
        <RouteLink
          className={cx(ui.btn, s.more)}
          to={withAnchor(PATHS.work, WORK_ANCHORS.apps)}
          data-testid="agent-team-fieldquote-link"
        >
          {built.more}
          <ArrowRightIcon />
        </RouteLink>
      </div>
    </div>
  );
}
