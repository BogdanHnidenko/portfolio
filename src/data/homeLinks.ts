import { GITHUB_HREF, LINKEDIN_HREF, TELEGRAM_HREF } from './contacts';
import { PATHS, WORK_ANCHORS, withAnchor } from './routes';

/** Зовнішній рядок контактів на головній: суфікс data-testid, підпис і адреса. */
export const EXTERNAL_ROWS: readonly { id: string; label: string; href: string }[] = [
  { id: 'linkedin', label: 'LinkedIn', href: LINKEDIN_HREF },
  { id: 'github', label: 'GitHub', href: GITHUB_HREF },
  { id: 'telegram', label: 'Telegram', href: TELEGRAM_HREF },
];

/**
 * Адреси плиток робіт за їх порядком у `workTiles`: POS-термінал → SkyService POS, FieldQuote → Mobile apps.
 * Кортеж тієї ж довжини, що й `workTiles`, тож TypeScript не дасть їм розійтися.
 */
export const WORK_TILE_HREFS: readonly [string, string] = [
  withAnchor(PATHS.work, WORK_ANCHORS.sky),
  withAnchor(PATHS.work, WORK_ANCHORS.apps),
];
