import { LEGACY_COURSES_PATH, NAV_ITEMS, PATHS } from '../data/routes';
import type { PageId } from '../i18n/types';

/** Вид переходу між вкладками; значення атрибута `data-transition` на `<html>`. */
export type TransitionKind = 'slide-forward' | 'slide-back' | 'depth-in' | 'depth-out';

/**
 * Визначає сторінку за шляхом так само поблажливо, як роутер (регістр і кінцевий слеш не важать).
 * @param pathname - шлях адреси
 * @returns ідентифікатор сторінки; `/courses` — це `ai`; null для невідомої адреси
 */
export function pageIdOf(pathname: string): PageId | null {
  // Шлях у канонічному вигляді
  const path = pathname.toLowerCase().replace(/\/+$/, '') || PATHS.home;
  if (path === LEGACY_COURSES_PATH) return 'ai';
  return NAV_ITEMS.find((item) => PATHS[item.id] === path)?.id ?? null;
}

/**
 * Обирає перехід за парою сторінок: з головної — занурення, на головну — виринання,
 * між рештою — паралакс убік у бік порядку меню.
 * @param from - шлях сторінки на екрані
 * @param to - новий шлях
 * @returns вид переходу або null, якщо сторінка та сама чи одна з адрес невідома
 */
export function transitionKind(from: string, to: string): TransitionKind | null {
  // Сторінка, з якої йдуть
  const source = pageIdOf(from);
  // Сторінка, на яку йдуть
  const target = pageIdOf(to);
  if (!source || !target || source === target) return null;
  if (source === 'home') return 'depth-in';
  if (target === 'home') return 'depth-out';
  // Позиції сторінок у меню
  const order = NAV_ITEMS.map((item) => item.id);
  return order.indexOf(target) > order.indexOf(source) ? 'slide-forward' : 'slide-back';
}
