/**
 * Памʼять збірки: які сторінки вже зібрані і коли відвідувач був активний востаннє. Лежить у localStorage
 * під власним ключем; якщо сховище недоступне, усе живе в памʼяті модуля до перезавантаження.
 * Список скидається лише при завантаженні сайту, якщо з останньої активності минуло ≥ 10 хв.
 * Правила дублює inline-скрипт index.html (щоб не блимав готовий вміст): міняти разом.
 */
import type { PageId } from '../i18n/types';

/** Ключ localStorage. */
export const BUILD_STORAGE_KEY = 'portfolio-build';

/** Після скількох мілісекунд неактивності всі сторінки збираються знову. */
export const IDLE_RESET_MS = 10 * 60 * 1000;

/** Не частіше, ніж раз на стільки мілісекунд, активність пишеться у сховище. */
export const ACTIVITY_WRITE_MS = 5000;

/** Дії, які вважаються активністю відвідувача. */
const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;

/** Вміст сховища. */
interface BuildMemory {
  /** Час останньої активності, мс від епохи */
  lastActive: number;
  /** Зібрані сторінки */
  pages: string[];
}

/** Стан у памʼяті; null — ще не завантажували. */
let cache: BuildMemory | null = null;

/**
 * Читає стан зі сховища.
 * @returns стан або null, якщо його немає, він пошкоджений чи сховище недоступне
 */
function readStorage(): BuildMemory | null {
  try {
    // Сирий JSON
    const raw = window.localStorage.getItem(BUILD_STORAGE_KEY);
    // Розібране значення; форму перевіряємо нижче
    const value = (raw ? JSON.parse(raw) : null) as Partial<BuildMemory> | null;
    if (!value || typeof value.lastActive !== 'number' || !Array.isArray(value.pages)) return null;
    return { lastActive: value.lastActive, pages: value.pages.filter((page) => typeof page === 'string') };
  } catch {
    return null;
  }
}

/**
 * Пише стан у сховище; помилки (квота, заборона) ігнорує.
 * @param memory - стан для збереження
 */
function writeStorage(memory: BuildMemory): void {
  try {
    window.localStorage.setItem(BUILD_STORAGE_KEY, JSON.stringify(memory));
  } catch {
    // Сховище недоступне: стан житиме лише в памʼяті
  }
}

/**
 * Повертає стан; перший виклик після завантаження читає сховище і скидає список, якщо минуло забагато часу.
 * @returns стан модуля
 */
function load(): BuildMemory {
  if (cache) return cache;
  // Поточний час
  const now = Date.now();
  // Збережене з минулих візитів
  const saved = readStorage();
  // Чи пам'ятаємо зібрані сторінки
  const fresh = saved !== null && now - saved.lastActive < IDLE_RESET_MS;
  cache = { lastActive: now, pages: fresh ? saved.pages : [] };
  writeStorage(cache);
  return cache;
}

/** Фіксує активність «зараз», не гублячи сторінки, позначені в іншій вкладці. */
function touch(): void {
  // Поточний стан
  const memory = load();
  memory.lastActive = Date.now();
  memory.pages = [...new Set([...memory.pages, ...(readStorage()?.pages ?? [])])];
  writeStorage(memory);
}

/**
 * Чи сторінку вже зібрано.
 * @param page - сторінка
 * @returns true, якщо збірка не потрібна
 */
export function isBuilt(page: PageId): boolean {
  return load().pages.includes(page);
}

/**
 * Позначає сторінку зібраною.
 * @param page - сторінка
 */
export function markBuilt(page: PageId): void {
  // Поточний стан
  const memory = load();
  if (!memory.pages.includes(page)) memory.pages.push(page);
  touch();
}

/**
 * Стежить за активністю відвідувача і зрідка записує її час.
 * @returns функція відписки
 */
export function trackActivity(): () => void {
  load();
  // Час останнього запису
  let written = Date.now();
  /** Записує активність не частіше за ACTIVITY_WRITE_MS. */
  const onActivity = () => {
    if (Date.now() - written < ACTIVITY_WRITE_MS) return;
    written = Date.now();
    touch();
  };
  for (const type of ACTIVITY_EVENTS) window.addEventListener(type, onActivity, { capture: true, passive: true });
  return () => {
    for (const type of ACTIVITY_EVENTS) window.removeEventListener(type, onActivity, true);
  };
}

/** Забуває стан у памʼяті (імітує нове завантаження); потрібно тестам. */
export function resetBuildMemory(): void {
  cache = null;
}
