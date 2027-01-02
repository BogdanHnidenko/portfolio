/** Які блоки збираються на кожній сторінці і як вони міряються на екрані. */
import type { BuildBlockId, PageId } from '../i18n/types';
import { MAX_STEPS } from './timeline';

/**
 * Опис блоку: іменник статусу, селектор частин, чи кожен знайдений елемент є окремим блоком і селектор
 * елемента всередині частини, за яким малюється рамка (коли вона менша за все, що ставиться).
 */
type BlockSpec = readonly [BuildBlockId, string, boolean?, string?];

/** Нижній запас екрана на телефоні: там лежить капсула. */
const PHONE_BOTTOM = 92;

/** Скільки пікселів блоку має бути видно, щоб він став кроком. */
const MIN_VISIBLE_PX = 40;

/** Для низьких блоків достатньо такої частки висоти. */
const MIN_VISIBLE_SHARE = 0.6;

/** Поле рамки навколо тексту без картки: комп'ютер і телефон. */
const BARE_PAD = { desktop: 8, phone: 6 } as const;

/**
 * Селектор за data-testid.
 * @param id - значення data-testid
 * @returns CSS-селектор
 */
const tid = (id: string): string => `[data-testid="${id}"]`;

/**
 * Селектор за data-build (частини без власного data-testid).
 * @param name - значення data-build
 * @returns CSS-селектор
 */
const part = (name: string): string => `[data-build="${name}"]`;

/**
 * Селектор усередині секції сторінки.
 * @param section - data-testid секції
 * @param names - значення data-build
 * @returns CSS-селектор
 */
const inside = (section: string, ...names: string[]): string => names.map((name) => `${tid(section)} ${part(name)}`).join(',');

/** Плитки головної після цифр; однакові для комп'ютера й телефона. */
const HOME_TILES: readonly BlockSpec[] = [
  ['photo', tid('home-photo')],
  ['card', tid('home-work-tile'), true],
  ['card', tid('home-ai-tile')],
  ['card', tid('home-stack-tile')],
  ['card', tid('home-cta')],
  ['contact', tid('home-links')],
];

/** Секції About нижче шапки. */
const ABOUT_REST: readonly BlockSpec[] = [
  ['profile', part('profile')],
  ['photo', tid('about-photo')],
  ['section', inside('section-summary', 'eyebrow', 'summary')],
  ['section', inside('section-results', 'eyebrow')],
  ['card', tid('result-item'), true],
  ['cta', tid('about-results-link'), true],
  ['section', inside('section-experience', 'eyebrow')],
  ['card', tid('job'), true],
  ['cta', tid('about-experience-link'), true],
  ['section', inside('section-ai', 'eyebrow', 'heading')],
  ['card', part('takeaways')],
  ['cta', tid('about-ai-link'), true],
  ['section', inside('section-stack', 'eyebrow')],
  ['card', tid('stack-row'), true],
  ['card', tid('cta-band'), true],
];

/** Блоки сторінок у порядку DOM. */
const SPECS: Readonly<Record<PageId, readonly BlockSpec[]>> = {
  home: [
    ['title', tid('home-intro')],
    ['intro', `${tid('hero-pitch')},${part('cta')}`],
    ['stats', part('stats')],
    ...HOME_TILES,
  ],
  work: [
    ['title', `${part('kicker')},${tid('work-title')}`],
    ['intro', tid('work-lead')],
    ['section', part('group-head'), true],
    ['card', tid('case-card'), true],
    ['card', tid('apps-card'), false, tid('apps-frame')],
    ['card', tid('cta-band')],
  ],
  about: [['title', `${part('chiprow')},${tid('about-title')}`], ['intro', inside('about-head', 'lead')], ...ABOUT_REST],
  ai: [
    ['title', `${part('kicker')},${tid('page-ai')} h1`],
    ['intro', part('lead')],
    ['cta', part('jump')],
    ['section', `${inside('section-agents', 'eyebrow', 'heading')}`],
    ['card', `${tid('agent-team')} ${part('part-head')}`],
    ['card', `${tid('agent-team')} ${tid('ai-flow')}`],
    ['card', tid('agent-team-proof')],
    ['card', tid('agent-team-built')],
    ['card', `${tid('agent-gmail')} ${part('part-head')}`],
    ['card', tid('agent-gmail-story')],
    ['card', tid('agent-gmail-compare')],
    ['card', tid('agent-gmail-safety')],
    ['card', tid('ai-tools')],
    ['section', inside('section-courses', 'eyebrow', 'heading', 'courses-lead')],
    ['card', `${tid('section-courses')} article`, true],
    ['card', tid('cta-band')],
  ],
  contact: [
    ['title', `${part('kicker')},${tid('contact-title')}`],
    ['intro', part('lead')],
    ['email', tid('contact-email')],
    ['contact', part('contact'), true],
  ],
};

/** На телефоні перші блоки дрібніші: інакше в екран потрапляє лише 2–3 кроки. */
const PHONE_SPECS: Readonly<Record<PageId, readonly BlockSpec[]>> = {
  ...SPECS,
  home: [
    ['title', tid('home-intro')],
    ['role', tid('hero-headline')],
    ['intro', tid('hero-pitch')],
    ['cta', part('cta')],
    ['stats', part('stats')],
    ...HOME_TILES,
  ],
  about: [['photo', part('chiprow')], ['title', tid('about-title')], ['intro', inside('about-head', 'lead')], ...ABOUT_REST],
};

/** Прямокутник рамки в координатах вікна. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Радіус кутів блоку; 0 для групи й тексту без картки */
  radius: number;
}

/** Блок збірки: що ставиться одним кроком. */
export interface Block extends Box {
  noun: BuildBlockId;
  els: HTMLElement[];
}

/**
 * Позначає елементи частиною збірки: стилі вимикають їхні власні появи.
 * @param els - елементи
 */
function claim(els: HTMLElement[]): void {
  for (const el of els) el.setAttribute('data-b', '');
}

/**
 * Міряє блок: об'єднує прямокутники частин і для тексту без картки звужує рамку до тексту.
 * @param els - частини блоку
 * @param phone - чи екран телефонний
 * @returns прямокутник і його низ та верх без поля, або null, якщо блок прихований
 */
function measure(els: HTMLElement[], phone: boolean): { box: Box; top: number; bottom: number } | null {
  // Видимі прямокутники частин
  const rects = els.map((el) => el.getBoundingClientRect()).filter((rect) => rect.width > 0);
  const first = els[0]; // перша частина визначає стиль блоку
  if (!rects.length || !first) return null;
  const left = Math.min(...rects.map((r) => r.left)); // межі блоку
  // Верхній край спільного прямокутника частин
  const top = Math.min(...rects.map((r) => r.top));
  // Правий край спільного прямокутника частин
  const right = Math.max(...rects.map((r) => r.right));
  // Нижній край спільного прямокутника частин
  const bottom = Math.max(...rects.map((r) => r.bottom));
  // Стиль першої частини
  const style = window.getComputedStyle(first);
  // Чи це текст без картки: йому потрібне поле рамки
  const bare = (style.boxShadow === 'none' || style.boxShadow === '') && first.tagName !== 'ARTICLE';
  const pad = bare ? (phone ? BARE_PAD.phone : BARE_PAD.desktop) : 0; // поле рамки
  // Підсумкова рамка
  const box: Box = {
    x: left - pad,
    y: top - pad,
    w: right - left + 2 * pad,
    h: bottom - top + 2 * pad,
    radius: els.length === 1 ? parseFloat(style.borderTopLeftRadius) || 0 : 0,
  };
  if (bare) {
    // Правий край самого тексту
    let textRight = 0;
    for (const el of els) {
      // Діапазон по вмісту елемента; у середовищах без розкладки прямокутників немає
      const range = document.createRange();
      range.selectNodeContents(el);
      for (const rect of Array.from(range.getClientRects?.() ?? [])) textRight = Math.max(textRight, rect.right);
    }
    if (textRight) box.w = Math.min(box.w, textRight - left + 2 * pad);
  }
  return { box, top, bottom };
}

/**
 * Збирає блоки, видимі на поточному екрані, і «хвіст» — те, чого видно лише краєчок.
 * Позначає їх `data-b`; блоки понад межу зливаються з останнім.
 * @param main - елемент `<main>` зі сторінкою
 * @param page - сторінка
 * @param phone - чи екран телефонний
 * @returns блоки в порядку DOM і хвіст
 */
export function collectBlocks(main: HTMLElement, page: PageId, phone: boolean): { blocks: Block[]; tail: HTMLElement[] } {
  // Кандидати: кожен — набір елементів з іменником
  const candidates: { noun: BuildBlockId; els: HTMLElement[]; outline?: string }[] = [];
  for (const [noun, selector, each, outline] of (phone ? PHONE_SPECS : SPECS)[page]) {
    // Знайдені елементи блоку
    const els = Array.from(main.querySelectorAll<HTMLElement>(selector));
    if (!els.length) continue;
    for (const group of each ? els.map((el) => [el]) : [els]) candidates.push({ noun, els: group, outline });
  }
  // Спершу вимикаємо власні появи в усіх, щоб виміри не містили зсуву анімації
  for (const { els } of candidates) claim(els);

  const height = window.innerHeight; // висота екрана
  const limit = phone ? height - PHONE_BOTTOM : height; // нижня межа зони кроків
  const blocks: Block[] = []; // кроки
  const tail: HTMLElement[] = []; // краєчки
  for (const { noun, els, outline } of candidates) {
    // Елементи, за якими міряється рамка; без окремого селектора це самі частини
    const outlined = outline ? els.flatMap((el) => Array.from(el.querySelectorAll<HTMLElement>(outline))) : els;
    // Виміри блоку
    const measured = measure(outlined, phone);
    // Чи достатньо видно для власного кроку
    const visible =
      measured !== null &&
      Math.min(measured.bottom, limit) - Math.max(measured.top, 0) >= Math.min(MIN_VISIBLE_PX, (measured.bottom - measured.top) * MIN_VISIBLE_SHARE);
    if (measured && visible) blocks.push({ noun, els, ...measured.box });
    else if (measured && measured.bottom > 0 && measured.top < height) tail.push(...els);
    else for (const el of els) el.removeAttribute('data-b');
  }
  // Порядок DOM, а не порядок опису
  blocks.sort((a, b) => ((a.els[0]?.compareDocumentPosition(b.els[0] as Node) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  // Зайві ставляться разом з останнім дозволеним
  const extra = blocks.splice(MAX_STEPS);
  blocks[MAX_STEPS - 1]?.els.push(...extra.flatMap((block) => block.els));
  return { blocks, tail };
}
