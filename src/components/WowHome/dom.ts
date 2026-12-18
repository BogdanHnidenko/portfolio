// Збір елементів вау-головної за `data-wow*` атрибутами: рушій лише пише в них стилі й змінні, а розмітку веде React.
import type { PhoneKey } from '../../fx/motion/phones';

/** Елементи одного телефона. */
export interface PhoneDom {
  /** Контейнер телефона (позиція й поворот) */
  el: HTMLElement;
  /** Тіло з шарами корпусу (змінна `--gl`) */
  box: HTMLElement;
  /** Рамка екрана (змінні `--dim`, `--gx2`) */
  fr: HTMLElement;
  /** Тінь на підлозі */
  sh: HTMLElement;
}

/** Показник сцени «Досвід»: підпис, маска числа й стрічки цифр. */
export interface MetricDom {
  /** Корінь показника */
  el: HTMLElement;
  /** Обгортка числа (маска появи) */
  mk: HTMLElement;
  /** Підпис */
  mt: HTMLElement;
  /** Число-одометр */
  odo: HTMLElement;
  /** Стрічки цифр */
  strips: HTMLElement[];
  /** Значення кожної цифри */
  digits: number[];
}

/** Усі елементи, якими керує рушій. */
export interface WowDom {
  canvas: HTMLCanvasElement | null;
  pins: HTMLElement[];
  chapters: HTMLElement[];
  anchor: HTMLElement | null;
  anchorPh: HTMLElement | null;
  anchorSp: HTMLElement | null;
  hero: {
    wrap: HTMLElement | null;
    portrait: HTMLElement | null;
    glow: HTMLElement | null;
    status: HTMLElement | null;
    first: HTMLElement | null;
    last: HTMLElement | null;
    lastT: HTMLElement | null;
    dot: HTMLElement | null;
    role: HTMLElement | null;
    tech: HTMLElement | null;
    actions: HTMLElement | null;
    foot: HTMLElement | null;
    letters: HTMLElement[];
  };
  words: HTMLElement[];
  lead2: HTMLElement | null;
  metrics: MetricDom[];
  worksHeading: HTMLElement | null;
  rowsEl: HTMLElement | null;
  rows: HTMLElement[];
  worksHint: HTMLElement | null;
  peek: HTMLElement | null;
  pk: HTMLElement[];
  phones: HTMLElement | null;
  phone: Partial<Record<PhoneKey, PhoneDom>>;
  phoneWords: HTMLElement[];
  phoneCap: HTMLElement | null;
  stackWords: HTMLElement[];
  stackLead: HTMLElement | null;
  core: HTMLElement | null;
  sphereHint: HTMLElement | null;
  techs: HTMLElement | null;
  techBtns: HTMLElement[];
  finalWords: HTMLElement[];
  finalLead: HTMLElement | null;
  finalLinks: HTMLElement[];
  /** Кнопки з магнітом до курсора (`data-magnet`), зібрані один раз, а не щокадру */
  magnets: HTMLElement[];
}

/**
 * Збирає елементи за атрибутом у порядку DOM.
 * @param root - корінь вау-головної
 * @param sel - селектор
 * @returns масив елементів
 */
function all(root: ParentNode, sel: string): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(sel));
}

/**
 * Шукає один елемент за значенням `data-wow`.
 * @param root - корінь вау-головної
 * @param name - значення атрибута `data-wow`
 * @returns елемент або null
 */
function one(root: ParentNode, name: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(`[data-wow="${name}"]`);
}

/**
 * Збирає всі елементи вау-головної; викликається після монтування і після зміни мови (перебудова слів).
 * @param root - корінь вау-головної
 * @returns знайдені елементи (відсутні — null або порожні масиви)
 */
export function collectDom(root: HTMLElement): WowDom {
  const phones = one(root, 'phones'); // шар телефонів
  const phone: WowDom['phone'] = {}; // елементи телефонів за ключами
  for (const k of ['left', 'center', 'right'] as const) {
    const el = phones?.querySelector<HTMLElement>(`[data-ph="${k}"]`); // контейнер телефона
    const box = el?.querySelector<HTMLElement>('[data-wow="phbox"]'); // тіло
    const fr = el?.querySelector<HTMLElement>('[data-wow="phfr"]'); // екран
    const sh = phones?.querySelector<HTMLElement>(`[data-wow-sh="${k}"]`); // тінь
    if (el && box && fr && sh) phone[k] = { el, box, fr, sh };
  }
  // Показники сцени «Досвід» зі стрічками цифр
  const metrics = all(root, '[data-wow-m]').map((el): MetricDom => {
    const strips = all(el, '[data-wow-strip]'); // стрічки цифр
    return {
      el,
      mk: el.querySelector<HTMLElement>('[data-wow-mk]') ?? el,
      mt: el.querySelector<HTMLElement>('[data-wow-mt]') ?? el,
      odo: el.querySelector<HTMLElement>('[data-wow-odo]') ?? el,
      strips,
      digits: strips.map((s) => Number(s.dataset.v ?? 0)),
    };
  });
  return {
    canvas: root.querySelector<HTMLCanvasElement>('canvas[data-wow="canvas"]'),
    pins: all(root, '[data-wow-pin]'),
    chapters: all(root, '[data-wow-chapter]'),
    anchor: one(root, 'anchor'),
    anchorPh: one(root, 'anchor-ph'),
    anchorSp: one(root, 'anchor-sp'),
    hero: {
      wrap: one(root, 'portrait-wrap'),
      portrait: one(root, 'portrait'),
      glow: one(root, 'stage-glow'),
      status: one(root, 'hero-status'),
      first: one(root, 'nm-first'),
      last: one(root, 'nm-last'),
      lastT: one(root, 'nm-last-t'),
      dot: one(root, 'name-dot'),
      role: one(root, 'hero-role'),
      tech: one(root, 'hero-tech'),
      actions: one(root, 'hero-actions'),
      foot: one(root, 'hero-foot'),
      letters: all(root, '[data-wow-letter]'),
    },
    words: all(root, '[data-wow-word]'),
    lead2: one(root, 'lead2'),
    metrics,
    worksHeading: one(root, 'works-h'),
    rowsEl: one(root, 'rows'),
    rows: all(root, '[data-wow-row]'),
    worksHint: one(root, 'works-hint'),
    peek: one(root, 'peek'),
    pk: all(root, '[data-wow-pk]'),
    phones,
    phone,
    phoneWords: all(root, '[data-wow-wi="phone"]'),
    phoneCap: one(root, 'phone-cap'),
    stackWords: all(root, '[data-wow-wi="stack"]'),
    stackLead: one(root, 'stack-lead'),
    core: one(root, 'core'),
    sphereHint: one(root, 'sphere-hint'),
    techs: one(root, 'techs'),
    techBtns: all(root, '[data-wow-tech]'),
    finalWords: all(root, '[data-wow-wi="final"]'),
    finalLead: one(root, 'final-lead'),
    finalLinks: all(root, '[data-wow-link]'),
    magnets: all(root, '[data-magnet]'),
  };
}
