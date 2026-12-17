// Чисті правила переходів між сторінками: який тип для якої сторінки і чи перехоплювати клік.
import { PATHS } from '../data/routes';
import type { PageId } from '../i18n/types';

/** Вид переходу. */
export type TransitionKind = 'zoom' | 'shutter' | 'iris' | 'pixels' | 'curtain';

/** Вид переходу за сторінкою призначення. */
export const TRANSITION_KINDS: Readonly<Record<PageId, TransitionKind>> = {
  home: 'zoom',
  work: 'shutter',
  about: 'iris',
  courses: 'pixels',
  contact: 'curtain',
};

/** Ціль внутрішнього переходу. */
export interface PageTarget {
  page: PageId;
  /** Шлях разом із query і hash */
  to: string;
  pathname: string;
}

/**
 * Визначає, чи це звичайний клік по посиланню на одну зі сторінок сайту.
 * @param event - клік у документі
 * @returns ціль або null, якщо клік треба лишити браузеру й роутеру
 */
export function pageTarget(event: MouseEvent): PageTarget | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  // Посилання, по якому клікнули
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!link || link.hasAttribute('download')) return null;
  // Чи відкривається не в цій вкладці
  const frame = link.getAttribute('target');
  if (frame && frame !== '_self') return null;
  // Повна адреса посилання
  const url = new URL(link.getAttribute('href') ?? '', window.location.href);
  if (url.origin !== window.location.origin) return null;
  // Сторінка сайту з таким шляхом
  const page = (Object.keys(PATHS) as PageId[]).find((id) => PATHS[id] === url.pathname);
  return page ? { page, to: `${url.pathname}${url.search}${url.hash}`, pathname: url.pathname } : null;
}
