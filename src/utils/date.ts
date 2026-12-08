import type { Lang } from '../i18n/types';

/** Локаль форматування дат для кожної мови інтерфейсу. */
const DATE_LOCALES: Readonly<Record<Lang, string>> = { en: 'en-US', ua: 'uk-UA' };

/**
 * Форматує календарну дату мовою інтерфейсу («December 8, 2026» / «8 грудня 2026 р.»).
 * Рядок розбирається як локальна дата: `new Date('YYYY-MM-DD')` означає північ UTC
 * і на захід від Гринвіча показав би попередній день.
 * @param isoDate - дата у форматі `YYYY-MM-DD`
 * @param lang - мова інтерфейсу
 * @returns відформатована дата або null для некоректного чи неіснуючого дня (щоб помилка в даних не ламала сторінку)
 */
export function formatDate(isoDate: string, lang: Lang): string | null {
  // Рік, місяць і день з рядка
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  // Числові частини дати
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  // Локальна дата; місяці в Date рахуються з нуля
  const date = new Date(year, month - 1, day);
  // Date мовчки переносить зайві дні на наступний місяць (30 лютого → березень), тому звіряємо назад
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return new Intl.DateTimeFormat(DATE_LOCALES[lang], { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}
