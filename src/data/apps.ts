/** Сторінка FieldQuote: Invoices & Quotes в App Store (власний застосунок автора для iOS та Android). */
export const FIELDQUOTE_APP_STORE_HREF = 'https://apps.apple.com/us/app/fieldquote-invoices-quotes/id6822302139';

/** Сторінка FieldQuote: Invoices & Quotes у Google Play (Android-версія того самого застосунку). */
export const FIELDQUOTE_GOOGLE_PLAY_HREF = 'https://play.google.com/store/apps/details?id=com.modernapps.devstudio.fieldquote';

/** Сайт застосунку FieldQuote. */
export const FIELDQUOTE_SITE_HREF = 'https://fieldquote.org/';

/** Зовнішня адреса FieldQuote: ідентифікатор майданчика, його назва (однакова для всіх мов) та URL. */
export interface FieldQuoteLink {
  id: 'appStore' | 'googlePlay' | 'site';
  name: string;
  href: string;
}

/** Усі зовнішні адреси FieldQuote в порядку показу: App Store → Google Play → сайт. */
export const FIELDQUOTE_LINKS: readonly FieldQuoteLink[] = [
  { id: 'appStore', name: 'App Store', href: FIELDQUOTE_APP_STORE_HREF },
  { id: 'googlePlay', name: 'Google Play', href: FIELDQUOTE_GOOGLE_PLAY_HREF },
  { id: 'site', name: 'fieldquote.org', href: FIELDQUOTE_SITE_HREF },
];

/** Позиція телефона в сцені картки застосунків: лівий, центральний або правий. */
export type AppScreenPosition = 'left' | 'center' | 'right';

/**
 * Скриншоти FieldQuote у телефонах сцени (файли в `public/app/`): лівий — кошторис #EST-030,
 * центральний — головний екран «Needs attention», правий — Preview & Sign.
 */
export const FIELDQUOTE_SCREENS: Readonly<Record<AppScreenPosition, string>> = {
  left: '/app/screen-left.webp',
  center: '/app/screen-center.webp',
  right: '/app/screen-right.webp',
};

/** Ширина файлів скриншотів у px; явні розміри в `<img>` тримають пропорції, поки файл вантажиться. */
export const FIELDQUOTE_SCREEN_WIDTH = 720;

/** Висота файлів скриншотів у px (пропорції iPhone ≈ 0.46). */
export const FIELDQUOTE_SCREEN_HEIGHT = 1566;
