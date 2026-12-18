// DOM-шар збірки: вимірює ділянки сторінки й застосовує до неї стан із чистої моделі (src/fx/motion/assembly.ts).
import {
  ASSEMBLY_AGENTS,
  BEATS,
  stateAt,
  TRAIL_MAX,
  type AssemblyLayout,
  type AssemblyState,
  type BeatLayout,
  type Rect,
} from '../../fx/motion/assembly';
import { clamp } from '../../fx/motion/ease';

/**
 * Селектор елементів сторінки за іменем у `data-asm` (одне значення або список через пробіл).
 * @param name - ім'я блоку
 * @returns CSS-селектор
 */
function a(name: string): string {
  return `[data-asm~="${name}"]`;
}

/** Опис такту в DOM: що з'являється (`pieces`) і за яким прямокутником малюється рамка (`box`, інакше — об'єднання блоків). */
interface BeatSpec {
  pieces: string[];
  box?: string;
}

/** Хедер сайту: логотип, навігація й права група (ними займається агент «Форма» у такті 01). */
const HEADER_PIECES = ['[data-testid="logo-link"]', '[data-testid="nav-desktop"]', '[data-intro="right"]'];

/** DOM-опис 22 тактів; порядок збігається з BEATS. */
const BEAT_SPECS: readonly BeatSpec[] = [
  { pieces: HEADER_PIECES },
  { pieces: [a('who'), a('first'), a('last')] },
  { pieces: [a('sculpture')], box: a('bust') },
  { pieces: [a('langs')] },
  { pieces: [a('lead')] },
  { pieces: [a('actions-btn')], box: a('actions') },
  { pieces: [a('metrics')] },
  { pieces: [a('works-h2'), a('works-link')], box: a('works-head') },
  { pieces: [a('pos-art')] },
  { pieces: [a('pos-device')] },
  { pieces: [a('fq-art')] },
  { pieces: [a('pos-meta'), a('pos-h3'), a('pos-p')], box: a('pos-caption') },
  { pieces: [a('fq-sheet'), a('fq-phone')], box: a('fq-phone') },
  { pieces: [a('fq-meta'), a('fq-h3'), a('fq-p')], box: a('fq-caption') },
  { pieces: [a('agents')] },
  { pieces: [a('agents-meta'), a('agents-h3'), a('agents-p'), a('agents-link')], box: a('agents-text') },
  { pieces: [a('stack-h2'), a('stack-row')], box: a('stack') },
  { pieces: [a('contact-h2'), a('contact-row')], box: a('contact') },
  { pieces: [a('close')] },
  { pieces: [a('close-h2')] },
  { pieces: [a('close-btn')], box: a('cta') },
  { pieces: [a('footer')] },
];

/** Кадр камери: момент прибуття, ім'я ділянки (null — початок), яку частку ділянки тримати і де на екрані. */
type ShotSpec = readonly [number, string | null, number, number];

/** Кадри камери з таблиці дизайну (кожен: [час, ділянка, частка ділянки, позиція на екрані]). */
const SHOT_SPECS: readonly ShotSpec[] = [
  [0, null, 0, 0],
  [6.9, 'metrics', 1, 0.82],
  [8.3, 'works', 0, 0.14],
  [10.6, 'projects', 1, 0.9],
  [13.2, 'agents', 0.5, 0.5],
  [15.4, 'info', 0.5, 0.52],
  [17.3, 'close', 0.5, 0.5],
  [19.8, 'footer', 1, 1],
];

/** Відступ рамки від ділянки за агентом, px. */
const PAD: Record<string, number> = { text: 10, photo: 0 };

/** Відступ рамки за замовчуванням, px. */
const DEFAULT_PAD = 12;

/** Радіус рамки за агентом, px. */
const RADIUS: Record<string, number> = { contacts: 40, projects: 30 };

/** Радіус рамки за замовчуванням, px. */
const DEFAULT_RADIUS = 14;

/** Блоки з власним 3D-transform (планшет, телефон, аркуш): scale на них не ставимо. */
const KEEP_TRANSFORM = 'pos-device fq-phone fq-sheet';

/** Виміряна сторінка разом з елементами, до яких застосовується стан. */
export interface Measured {
  layout: AssemblyLayout;
  /** Елементи-блоки за тактами */
  elements: HTMLElement[][];
  /** Чи блок має власний transform (стиль transform йому не ставимо) */
  keepTransform: boolean[][];
  /** Елементи ключового слова за тактами (або null) */
  keywords: (HTMLElement | null)[];
}

/**
 * Прямокутник елемента в координатах документа.
 * @param el - елемент
 * @returns позиція й розмір з урахуванням прокрутки
 */
function rectOf(el: Element): Rect {
  // Прямокутник у координатах вікна
  const r = el.getBoundingClientRect();
  return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
}

/**
 * Об'єднання прямокутників; порожній список дає нульовий прямокутник.
 * @param rects - прямокутники
 * @returns найменший прямокутник, що вміщує всі
 */
function union(rects: Rect[]): Rect {
  if (rects.length === 0) return { x: 0, y: 0, w: 0, h: 0 };
  const x = Math.min(...rects.map((r) => r.x)); // ліва межа
  const y = Math.min(...rects.map((r) => r.y)); // верхня межа
  return {
    x,
    y,
    w: Math.max(...rects.map((r) => r.x + r.w)) - x,
    h: Math.max(...rects.map((r) => r.y + r.h)) - y,
  };
}

/**
 * Скільки рядків займає текст елемента (за прямокутниками Range): для побудови «сходинки» агента «Текст».
 * @param el - елемент із текстом
 * @returns кількість рядків, не менше 1
 */
function countLines(el: HTMLElement): number {
  // Висота рядка: із CSS або 1,2 від розміру шрифту
  const cs = getComputedStyle(el);
  const lineHeight = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2; // висота рядка, px
  // Діапазон, що охоплює весь вміст елемента
  const range = document.createRange();
  range.selectNodeContents(el);
  // Без getClientRects (старі рушії, jsdom) вважаємо текст одним рядком
  if (typeof range.getClientRects !== 'function') return 1;
  // Низи прямокутників тексту за зростанням
  const bottoms = Array.from(range.getClientRects())
    .filter((q) => q.width > 1)
    .map((q) => q.bottom)
    .sort((u, v) => u - v);
  // Лічильник рядків: новий рядок — коли низ стрибнув більш ніж на пів висоти рядка
  let lines = bottoms.length > 0 ? 1 : 0;
  for (let i = 1; i < bottoms.length; i++) if (bottoms[i]! - bottoms[i - 1]! > lineHeight * 0.5) lines++;
  return Math.max(1, lines);
}

/**
 * Знімає інлайн-стилі збірки з блоків сторінки: вони стають такими, як у готовій сторінці.
 * @param elements - блоки за тактами
 */
export function resetPieces(elements: HTMLElement[][]): void {
  for (const beat of elements) {
    for (const el of beat) {
      el.style.opacity = '';
      el.style.clipPath = '';
      el.style.transform = '';
    }
  }
}

/**
 * Вимірює сторінку: ділянки рамок, кількість рядків тексту й кадри камери. Інлайн-стилі блоків на час виміру скидаються
 * (щоб clip-path/transform не спотворили розмір), потім повертаються.
 * @returns виміряна сторінка або null, якщо в DOM немає жодного блоку
 */
export function measure(): Measured | null {
  // Блоки за тактами
  const elements = BEAT_SPECS.map((spec) => spec.pieces.flatMap((sel) => Array.from(document.querySelectorAll<HTMLElement>(sel))));
  if (elements.every((beat) => beat.length === 0)) return null;
  // Збережені style-атрибути, які повернемо після виміру
  const saved = new Map<HTMLElement, string | null>();
  for (const beat of elements) {
    for (const el of beat) {
      saved.set(el, el.getAttribute('style'));
      el.style.clipPath = 'none';
      el.style.transform = 'none';
    }
  }
  // Виміряні ділянки тактів
  const beats: BeatLayout[] = BEAT_SPECS.map((spec, i) => {
    // Агент такту визначає відступ і радіус
    const agent = BEATS[i]!.agent;
    const pad = PAD[agent] ?? DEFAULT_PAD; // відступ рамки, px
    // Прямокутники блоків; сховані (display: none) пропускаємо
    const pieces = elements[i]!.map(rectOf);
    // Елементи, за якими малюється рамка
    const boxEls = spec.box ? Array.from(document.querySelectorAll(spec.box)) : elements[i]!;
    const visible = boxEls.map(rectOf).filter((r) => r.w > 0 && r.h > 0); // прямокутники з площею
    // Об'єднання з відступом; без видимих блоків — нульовий прямокутник (рамка не малюється)
    const box = union(visible);
    // Рамка з відступом
    const rect = visible.length > 0 ? { x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 } : box;
    return {
      rect,
      radius: RADIUS[agent] ?? DEFAULT_RADIUS,
      pieces,
      lines: agent === 'text' ? elements[i]!.map(countLines) : elements[i]!.map(() => 1),
    };
  });
  for (const [el, style] of saved) {
    if (style === null) el.removeAttribute('style');
    else el.setAttribute('style', style);
  }
  // Найбільша допустима прокрутка
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  // Кадри камери: перший — старт; наступні не вищі за попередні
  const shots: [number, number][] = SHOT_SPECS.map(([at, name, focus, point]) => {
    // Ділянка, яку камера тримає в кадрі
    const target = name ? document.querySelector(a(name)) : null;
    if (!target) return [at, 0];
    const r = rectOf(target); // ділянка кадру
    return [at, clamp(r.y + r.h * focus - window.innerHeight * point, 0, Math.max(0, maxY))];
  });
  for (let i = 1; i < shots.length; i++) shots[i]![1] = Math.max(shots[i]![1], shots[i - 1]![1]);
  return {
    layout: { beats, shots, viewportW: window.innerWidth, viewportH: window.innerHeight },
    elements,
    keepTransform: elements.map((beat) => beat.map((el) => KEEP_TRANSFORM.split(' ').some((n) => el.matches(a(n))))),
    keywords: elements.map((beat) => {
      for (const el of beat) {
        // Ключове слово всередині блоку такту
        const kw = el.matches('[data-kw]') ? el : el.querySelector<HTMLElement>('[data-kw]');
        if (kw) return kw;
      }
      return null;
    }),
  };
}

/** Елементи однієї рамки агента. */
interface FrameView {
  el: HTMLElement;
  hot: HTMLElement;
  tagLabel: HTMLElement;
  tagNum: HTMLElement;
  tag: HTMLElement;
  dim: HTMLElement;
  caret: HTMLElement;
  ripple: HTMLElement;
  cols: HTMLElement;
  /** Такт, для якого вже записано підпис (щоб не чіпати текст щокадру) */
  beat: number;
}

/** Елементи спалаху одного агента. */
interface SparkView {
  el: HTMLElement;
  core: HTMLElement;
  halo: HTMLElement;
  wave: HTMLElement;
  trail: HTMLElement;
}

/** Елементи шару збірки, до яких застосовується стан. */
export interface LayerView {
  asm: HTMLElement;
  /** Чорна завіса над сторінкою, що гасне при появі креслення */
  veil: HTMLElement | null;
  sparks: SparkView[];
  frames: FrameView[];
  agents: HTMLElement[];
  legend: HTMLElement[];
  bar: HTMLElement;
  clock: HTMLElement;
  progress: HTMLElement;
  grid: HTMLElement | null;
}

/**
 * Збирає посилання на елементи шару збірки (вони рендеряться React-компонентом AssemblyLayer).
 * @param layer - контейнер порталу шару
 * @returns елементи шару або null, якщо розмітка ще не змонтована
 */
export function readLayer(layer: HTMLElement): LayerView | null {
  // Ідентифікатор обов'язкового елемента за data-testid
  const byId = (id: string): HTMLElement | null => layer.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  const asm = byId('assembly-root'); // шар рамок і курсорів
  const bar = byId('assembly-bar'); // панель керування
  const clock = byId('assembly-clock'); // годинник
  const progress = byId('assembly-progress')?.querySelector<HTMLElement>('i'); // заповнення прогресу
  if (!asm || !bar || !clock || !progress) return null;
  // Рамки й курсори п'яти агентів
  const frames: FrameView[] = []; // рамки за порядком агентів
  const agents: HTMLElement[] = []; // курсори за порядком агентів
  const sparks: SparkView[] = []; // спалахи за порядком агентів
  for (let i = 0; i < ASSEMBLY_AGENTS.length; i++) {
    const el = byId(`assembly-frame-${i + 1}`); // рамка агента
    const agent = byId(`assembly-agent-${ASSEMBLY_AGENTS[i]}`); // курсор агента
    // Частина рамки за data-part
    const part = (name: string): HTMLElement | null => el?.querySelector<HTMLElement>(`[data-part="${name}"]`) ?? null;
    const [hot, tagLabel, tagNum, tag, dim, caret, ripple, cols] = ['hot', 'tag-label', 'tag-num', 'tag', 'dim', 'caret', 'ripple', 'cols'].map(part); // частини рамки
    if (!el || !agent || !hot || !tagLabel || !tagNum || !tag || !dim || !caret || !ripple || !cols) return null;
    // Спалах агента й його частини
    const sparkEl = byId(`assembly-spark-${ASSEMBLY_AGENTS[i]}`);
    // Частина спалаху за data-part
    const sp = (name: string): HTMLElement | null => sparkEl?.querySelector<HTMLElement>(`[data-part="${name}"]`) ?? null;
    const [core, halo, wave, trail] = ['core', 'halo', 'wave', 'trail'].map(sp); // частини спалаху
    if (!sparkEl || !core || !halo || !wave || !trail) return null;
    frames.push({ el, hot, tagLabel, tagNum, tag, dim, caret, ripple, cols, beat: -1 });
    agents.push(agent);
    sparks.push({ el: sparkEl, core, halo, wave, trail });
  }
  return {
    asm,
    veil: byId('assembly-veil'),
    sparks,
    frames,
    agents,
    legend: Array.from(layer.querySelectorAll<HTMLElement>('[data-testid="assembly-legend"] [data-agent]')),
    bar,
    clock,
    progress,
    grid: document.querySelector<HTMLElement>('[data-testid="assembly-grid"]'),
  };
}

/** Підписи, що залежать від мови: назви ділянок за тактами і формат годинника. */
export interface AsmLabels {
  labels: string[];
}

/**
 * Застосовує стан кадру до сторінки й шару: блоки, рамки, курсори, легенда, панель, креслення, камера.
 * Пише лише transform, opacity і clip-path (плюс службові змінні й текст підписів).
 * @param view - елементи шару
 * @param measured - виміряна сторінка
 * @param state - стан кадру
 * @param text - підписи рамок
 * @param moveCamera - чи прокручувати вікно за камерою
 */
export function applyState(view: LayerView, measured: Measured, state: AssemblyState, text: AsmLabels, moveCamera: boolean): void {
  // Блоки сторінки
  state.pieces.forEach((beat, bi) => {
    beat.forEach((style, pi) => {
      const el = measured.elements[bi]?.[pi]; // елемент блоку
      if (!el) return;
      el.style.opacity = style.opacity;
      el.style.clipPath = style.clipPath;
      el.style.transform = measured.keepTransform[bi]?.[pi] ? '' : style.transform;
    });
    // Ключове слово такту
    measured.keywords[bi]?.style.setProperty('--glow', String(state.glow[bi] ?? 0));
  });

  // Рамки
  state.frames.forEach((f, i) => {
    const v = view.frames[i]!; // елементи рамки
    // Рамка без площі (ділянка схована, напр. навігація на вузькому вікні) не малюється
    const drawable = f.visible && f.rect.w > 0 && f.rect.h > 0;
    v.el.style.visibility = drawable ? 'visible' : 'hidden';
    if (!drawable) {
      v.el.style.opacity = '0';
      return;
    }
    v.el.dataset.tagInside = f.tagInside ? 'true' : 'false';
    v.el.style.transform = `translate(${f.rect.x}px,${f.rect.y}px)`;
    v.el.style.width = `${f.rect.w}px`;
    v.el.style.height = `${f.rect.h}px`;
    v.el.style.setProperty('--r', `${f.radius}px`);
    v.el.style.clipPath = f.clipPath;
    v.el.style.opacity = String(f.opacity);
    v.hot.style.opacity = String(f.hotOpacity);
    if (v.beat !== f.beat) {
      v.beat = f.beat;
      v.tagLabel.textContent = text.labels[f.beat] ?? '';
      v.tagNum.textContent = String(f.beat + 1).padStart(2, '0');
    }
    v.dim.textContent = `${Math.round(f.rect.w)} × ${Math.round(f.rect.h)}`;
    if (f.caret) {
      v.caret.style.transform = `translate(${f.caret.x}px,${f.caret.y}px)`;
      v.caret.style.setProperty('--ch', `${f.caret.h}px`);
      v.caret.style.opacity = '1';
    } else v.caret.style.opacity = '0';
    v.ripple.style.left = `${f.ripple.x}px`;
    v.ripple.style.top = `${f.ripple.y}px`;
    v.ripple.style.transform = `scale(${f.ripple.scale})`;
    v.ripple.style.opacity = String(f.ripple.opacity);
    v.cols.style.setProperty('--cols', String(f.cols));
  });

  // Курсори агентів
  state.agents.forEach((ag, i) => {
    const el = view.agents[i]!; // елемент курсора
    el.style.visibility = ag.visible ? 'visible' : 'hidden';
    el.style.opacity = ag.visible ? String(ag.opacity) : '0';
    if (ag.visible) el.style.transform = `translate(${ag.x}px,${ag.y}px) scale(${ag.scale})`;
    el.style.setProperty('--pill', String(ag.pill));
    el.dataset.flip = ag.flip ? 'true' : 'false';
    el.dataset.on = ag.on ? 'true' : 'false';
  });

  // Спалахи агентів: ядро, ореол, хвиля й слід (лише transform і opacity)
  state.sparks.forEach((sp, i) => {
    const v = view.sparks[i]!; // елементи спалаху
    v.el.style.visibility = sp.visible ? 'visible' : 'hidden';
    if (!sp.visible) return;
    v.el.style.transform = `translate(${sp.x}px,${sp.y}px)`;
    v.core.style.transform = `translate(-50%,-50%) scale(${sp.core.scale})`;
    v.core.style.opacity = String(sp.core.opacity);
    v.halo.style.transform = `translate(-50%,-50%) scale(${sp.halo.scale})`;
    v.halo.style.opacity = String(sp.halo.opacity);
    v.wave.style.transform = `translate(-50%,-50%) scale(${sp.wave.scale})`;
    v.wave.style.opacity = String(sp.wave.opacity);
    v.trail.style.transform = `rotate(${sp.trail.angle}deg) scaleX(${sp.trail.len / TRAIL_MAX})`;
    v.trail.style.opacity = String(sp.trail.opacity);
  });

  // Легенда, годинник, прогрес, панель, креслення
  view.legend.forEach((el, i) => {
    el.dataset.state = state.legend[i] ?? 'idle';
  });
  view.clock.textContent = `0:${String(state.bar.clock).padStart(2, '0')}`;
  view.progress.style.transform = `scaleX(${state.bar.progress})`;
  view.bar.style.opacity = String(state.bar.opacity);
  view.bar.dataset.finished = state.bar.finished ? 'true' : 'false';
  view.bar.dataset.show = state.bar.show ? 'true' : 'false';
  view.bar.style.transform = `translateY(${state.bar.shift}px)`;
  // Панель недоступна для Tab, поки невидима (до появи)
  view.bar.toggleAttribute('inert', state.bar.inert);
  if (view.veil) view.veil.style.opacity = String(state.veil);
  if (view.grid) view.grid.style.opacity = String(state.blueprint);
  // 'instant' перекриває scroll-behavior: smooth на <html>, інакше камера смикається
  if (moveCamera) window.scrollTo({ top: state.camera, left: 0, behavior: 'instant' });
}

/**
 * Відмальовує кадр `t` за виміряною сторінкою.
 * @param view - елементи шару
 * @param measured - виміряна сторінка
 * @param t - час збірки, с
 * @param text - підписи рамок
 * @param moveCamera - чи прокручувати вікно
 */
export function renderAt(view: LayerView, measured: Measured, t: number, text: AsmLabels, moveCamera: boolean): void {
  // Висота шару рамок дорівнює висоті документа, щоб координати документа збігались
  view.asm.style.height = `${document.documentElement.scrollHeight}px`;
  applyState(view, measured, stateAt(t, measured.layout), text, moveCamera);
}
