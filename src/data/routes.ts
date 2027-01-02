import type { Dictionary, PageId } from '../i18n/types';

/** Адреси сторінок сайту (BrowserRouter, справжні шляхи). */
export const PATHS: Readonly<Record<PageId, string>> = {
  home: '/',
  work: '/work',
  about: '/about',
  ai: '/ai',
  contact: '/contact',
};

/** Колишня адреса сторінки курсів: лишається лише для перенаправлення на секцію курсів сторінки AI. */
export const LEGACY_COURSES_PATH = '/courses';

/** Пункт навігації: сторінка, ключ словника з її назвою і чи активний він лише при точному збігу адреси. */
export interface NavItem {
  id: PageId;
  labelKey: 'navHome' | 'navWork' | 'navAbout' | 'navAi' | 'navContact';
  /** `end` для NavLink: Home (`/`) інакше був би активним на кожній сторінці */
  end: boolean;
}

/** Пункти навігації в порядку Home, Work, AI, About, Contact (однакові для десктопу й мобільного ряду вкладок); цей порядок задає й напрям переходу між сторінками. */
export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'home', labelKey: 'navHome', end: true },
  { id: 'work', labelKey: 'navWork', end: false },
  { id: 'ai', labelKey: 'navAi', end: false },
  { id: 'about', labelKey: 'navAbout', end: false },
  { id: 'contact', labelKey: 'navContact', end: false },
];

/**
 * Повертає підпис пункту навігації активною мовою.
 * @param t - словник активної мови
 * @param item - пункт навігації
 * @returns текст посилання
 */
export function navLabel(t: Dictionary, item: NavItem): string {
  return t[item.labelKey];
}

/** Якорі (атрибут `id`) груп на сторінці Work; однакові для всіх мов, тому не в словнику. */
export const WORK_ANCHORS = {
  sky: 'work-sky',
  apps: 'work-apps',
} as const;

/** Якорі (атрибут `id`) секцій сторінки About, на які ведуть плитки головної. */
export const ABOUT_ANCHORS = {
  ai: 'ai',
  stack: 'stack',
} as const;

/** Якорі (атрибут `id`) секцій сторінки AI: кнопки в шапці, посилання з Work і картки курсу. */
export const AI_ANCHORS = {
  agents: 'agents',
  courses: 'courses',
} as const;

/**
 * Будує внутрішню адресу з якорем на блок сторінки.
 * @param path - шлях сторінки з PATHS
 * @param anchor - `id` цільового блоку
 * @returns адреса виду `/work#work-apps`
 */
export function withAnchor(path: string, anchor: string): string {
  return `${path}#${anchor}`;
}
