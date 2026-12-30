import { useT } from '../../i18n';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { externalLinkProps } from '../../utils/links';
import { ArrowUpRightIcon } from '../icons/Icons';
import s from './AgentPartHead.module.scss';

/** Пропси шапки частини секції агентів. */
export interface AgentPartHeadProps {
  /** Лейбл над назвою */
  kind: string;
  /** Назва частини */
  title: string;
  /** Короткий опис */
  text: string;
  /** Адреса репозиторію */
  repoHref: string;
  /** data-testid кнопки репозиторію */
  repoTestId: string;
}

/**
 * Шапка частини секції агентів: лейбл із ромбиком, назва, опис і кнопка репозиторію (нова вкладка).
 * @param props - тексти частини та репозиторій
 */
export function AgentPartHead({ kind, title, text, repoHref, repoTestId }: AgentPartHeadProps) {
  // Тексти активної мови
  const t = useT();
  // Видимий текст кнопок однаковий, тож у мітку додається назва частини
  const label = `${t.aiPage.repo}: ${kind}`;

  return (
    <div className={s.partHead}>
      <div>
        <div className={s.kind}>
          <span className={cx(ui.grpDot, s.dot)} aria-hidden="true" />
          <span className={cx(ui.lbl, s.kindLbl)}>{kind}</span>
        </div>
        <h3 className={ui.h3}>{title}</h3>
        <p className={cx(ui.p, s.text)}>{text}</p>
      </div>
      <a
        className={cx(ui.btn, ui.sm, s.repo)}
        href={repoHref}
        {...externalLinkProps(repoHref)}
        aria-label={t.newTabAria.replace('{label}', () => label)}
        data-testid={repoTestId}
      >
        {t.aiPage.repo}
        <ArrowUpRightIcon />
      </a>
    </div>
  );
}
