import { FIELDQUOTE_LINKS, type FieldQuoteLink } from '../../data/apps';
import { useT } from '../../i18n';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { externalLinkProps, isRenderableHref } from '../../utils/links';
import { ArrowUpRightIcon } from '../icons/Icons';
import s from './FieldQuoteActions.module.scss';

/** data-testid кнопки для QA за майданчиком. */
const TEST_IDS: Readonly<Record<FieldQuoteLink['id'], string>> = {
  appStore: 'app-store-link',
  googlePlay: 'google-play-link',
  site: 'app-site-link',
};

/**
 * Рядок дій картки FieldQuote на Work: кнопки-посилання на App Store, Google Play і сайт у такому порядку
 * (нова вкладка, без `window.opener`). Без офіційних бейджів магазинів — лише текстові кнопки.
 * Посилання з небезпечною чи порожньою адресою не рендеряться (див. `isRenderableHref`).
 */
export function FieldQuoteActions() {
  // Тексти активної мови
  const t = useT();
  // Тексти кнопок; сайт підписаний доменом
  const labels: Record<FieldQuoteLink['id'], string | undefined> = {
    appStore: t.appStoreCta,
    googlePlay: t.googlePlayCta,
    site: undefined,
  };

  return (
    <div className={s.actions} data-testid="app-actions">
      {FIELDQUOTE_LINKS.filter((link) => isRenderableHref(link.href)).map((link) => (
        <a
          key={link.id}
          className={cx(ui.btn, ui.sm, s.action)}
          href={link.href}
          {...externalLinkProps(link.href)}
          data-testid={TEST_IDS[link.id]}
        >
          {labels[link.id] ?? link.name}
          <ArrowUpRightIcon />
        </a>
      ))}
    </div>
  );
}
