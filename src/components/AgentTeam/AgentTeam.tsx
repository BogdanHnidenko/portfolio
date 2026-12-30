import { FIELDQUOTE_APP_STORE_HREF, FIELDQUOTE_GOOGLE_PLAY_HREF, FIELDQUOTE_SITE_HREF } from '../../data/apps';
import { AGENTS_REPO_HREF } from '../../data/contacts';
import { PATHS, WORK_ANCHORS, withAnchor } from '../../data/routes';
import { useT } from '../../i18n';
import { NB } from '../../i18n/nb';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { externalLinkProps } from '../../utils/links';
import { AgentPartHead } from '../AgentPartHead/AgentPartHead';
import { AiFlow } from '../AiFlow/AiFlow';
import { ArrowRightIcon, ArrowUpRightIcon } from '../icons/Icons';
import { RouteLink } from '../RouteLink/RouteLink';
import s from './AgentTeam.module.scss';

/** Посилання на застосунок FieldQuote: власні назви, однакові для всіх мов. */
const APP_LINKS: readonly { label: string; href: string }[] = [
  { label: 'App Store', href: FIELDQUOTE_APP_STORE_HREF },
  { label: 'Google Play', href: FIELDQUOTE_GOOGLE_PLAY_HREF },
  { label: 'fieldquote.org', href: FIELDQUOTE_SITE_HREF },
];

/**
 * Команда розробки на сторінці AI: шапка з репозиторієм, схема процесу і панель «Зроблено з цими агентами»
 * з посиланнями на застосунок FieldQuote та його опис на Work.
 */
export function AgentTeam() {
  // Тексти активної мови
  const t = useT();
  // Тексти панелі результату
  const { built, team } = t.aiPage;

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
      <div className={cx(s.built, ui.reveal)} data-testid="agent-team-built">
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
            {APP_LINKS.map((link) => (
              <a
                key={link.label}
                className={ui.lnk}
                href={link.href}
                {...externalLinkProps(link.href)}
                aria-label={t.newTabAria.replace('{label}', () => `FieldQuote: ${link.label}`)}
                data-testid="agent-team-app-link"
              >
                {link.label}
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
