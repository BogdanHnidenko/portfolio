// Чиста модель збірки головної п'ятьма агентами (docs/design/agents-assemble.md, розділ «Таймлайн»).
// Без DOM: одна функція stateAt(t, layout) дає той самий кадр для того самого t. DOM-шар лише застосовує стан.
import { clamp } from './ease';

/** Ідентифікатор агента збірки; порядок у ASSEMBLY_AGENTS збігається з номером рамки `assembly-frame-N`. */
export type AssemblyAgent = 'shape' | 'text' | 'photo' | 'projects' | 'contacts';

/** Агенти в порядку рамок і легенди: Форма, Текст, Фото, Проєкти, Контакти. */
export const ASSEMBLY_AGENTS: readonly AssemblyAgent[] = ['shape', 'text', 'photo', 'projects', 'contacts'];

/** Повна тривалість збірки, с (від першого кадру до зникнення панелі). */
export const ASSEMBLY_LENGTH = 22;

/** Скільки секунд тягнеться рамка від лівого верхнього кута до правого нижнього. */
export const DRAW_SEC = 0.45;

/** Скільки секунд блок лягає в рамку (для агента «Текст» — TEXT_PLACE_SEC). */
export const PLACE_SEC = 0.75;

/** Скільки секунд «Текст» набирає блок: трохи довше, щоб каретка встигала по рядках. */
export const TEXT_PLACE_SEC = 0.8;

/** Скільки секунд наприкінці такту рамка гасне (оранжева в білу, потім зникає). */
export const SETTLE_SEC = 0.45;

/** Затримка між блоками одного такту, с. */
const STAGGER_SEC = 0.12;

/** Затримка між блоками такту агента «Текст», с. */
const TEXT_STAGGER_SEC = 0.14;

/** Найбільша пауза між тактами одного агента, з якою він ще перелітає, а не згасає, с. */
const FLY_GAP_SEC = 1.4;

/** Скільки секунд агент згасає наприкінці такту, якщо далі довга пауза. */
const FADE_OUT_SEC = 0.25;

/** Скільки секунд агент з'являється перед наступним тактом після довгої паузи. */
const FADE_IN_SEC = 0.45;

/** Зсув появи агента після довгої паузи: звідки він «підлітає», px. */
const FADE_OFFSET = { x: -40, y: -26 } as const;

/** Амплітуда погойдування агента, поки блок лягає, px. */
const BOB_AMPLITUDE = 3;

/** Частота погойдування, рад/с. */
const BOB_RATE = 2.4;

/** Скільки секунд їде камера до кадру. */
export const CAMERA_TRAVEL_SEC = 1.15;

/** Момент, коли панель замінюється на «Сторінку зібрано», с. */
const FINISH_AT = 20.8;

/** Момент, коли починає гаснути креслення, с, і скільки воно гасне. */
const BLUEPRINT_FADE = { at: 20.6, dur: 1 } as const;

/** Момент, коли починає гаснути панель, с, і скільки вона гасне. */
const BAR_FADE = { at: 21.6, dur: 0.4 } as const;

/** Після цього моменту панель уже не приймає кліків, с. */
const BAR_INERT_AT = 21.8;

/** Скільки секунд на початку стоїть суцільна темрява (без спалахів), с. */
export const INTRO_HOLD = 1.0;

/** Затримка між спалахами сусідніх агентів, с. */
export const IGNITE_STEP = 0.16;

/** Момент, коли перший агент зривається з місця, с. */
export const DASH_AT = 1.85;

/** Затримка між ривками сусідніх агентів, с. */
export const DASH_STEP = 0.06;

/** Тривалість ривка агента до свого першого такту, с. */
export const DASH_SEC = 0.45;

/** Найбільша довжина світлового сліду за агентом у ривку, px. */
export const TRAIL_MAX = 240;

/** Найбільша довжина сліду при переліті між тактами, px. */
const TRAIL_FLY_MAX = 160;

/** Найкоротший переліт між тактами, з яким агент ще лишає слід, px. */
const TRAIL_FLY_MIN_DIST = 40;

/** Скільки секунд слід стягується до нуля після прибуття, с. */
export const TRAIL_RETRACT = 0.3;

/** Прозорість сліду в ривку. */
const TRAIL_OPACITY = 0.9;

/** Прозорість сліду між тактами. */
const TRAIL_FLY_OPACITY = 0.5;

/** Амплітуда погойдування агента, що тліє у своїй точці, px. */
export const HOVER_AMPLITUDE = 2;

/** Скільки секунд погойдування наростає після ривка й гасне перед першим тактом, с. */
const HOVER_EASE_SEC = 0.2;

/** Частота погойдування тліючого агента, Гц. */
const HOVER_HZ = 1.2;

/** Пауза між ривком і першим тактом, довша за яку агент розчиняється в ривку, а не чекає на місці, с. */
const DISSOLVE_GAP = FLY_GAP_SEC;

/** Частка ривка, після якої розчиняється агент (Проєкти, Контакти), 0..1. */
const DISSOLVE_FROM = 0.6;

/** Крок дуги запалювання між сусідніми агентами за ширини вікна 1440, px. */
const ARC_STEP = 104;

/** Частка ширини вікна, що задає крок дуги у вузькому вікні. */
const ARC_STEP_VW = 0.12;

/** Центр дуги запалювання: частка висоти вікна. */
const ARC_CENTER_Y = 0.478;

/** Опускання країв дуги на одиницю квадрата відстані від центру, px. */
const ARC_DROP = 10;

/** Креслення й зерно проявляються: момент початку й тривалість, с. */
export const BLUEPRINT_IN = { at: 2.0, dur: 0.6 } as const;

/** Панель проявляється: момент початку й тривалість, с. */
export const BAR_IN = { at: 2.0, dur: 0.4 } as const;

/** Початковий зсув панелі вниз перед появою, px. */
const BAR_RISE = 12;

/** Ядро спалаху: час наростання до піку й спаду до спокою, с, і пік масштабу. */
const CORE = { grow: 0.14, settle: 0.26, peak: 1.8 } as const;

/** Ореол спалаху: час наростання, час спаду до тління, прозорість тління, час розгортання, початковий масштаб. */
const HALO = { rise: 0.12, fall: 0.48, glow: 0.45, grow: 0.5, from: 0.3 } as const;

/** Хвиля спалаху: тривалість і найбільший масштаб, початкова прозорість. */
const WAVE = { dur: 0.55, max: 5.5, opacity: 0.9 } as const;

/** Курсор проявляється з ядра: початок і кінець, с від спалаху, початковий масштаб. */
const CURSOR_IN = { from: 0.1, to: 0.3, scale: 0.6 } as const;

/** Плашка агента проявляється: початок і кінець, с від спалаху. */
const PILL_IN = { from: 0.2, to: 0.4 } as const;

/** Частка ривка, за яку ядро гасне. */
const CORE_FADE_SHARE = 0.4;

/** Скільки секунд світиться ключове слово після появи блоку. */
const GLOW_SEC = 1.4;

/** Такт: агент обводить ділянку на старті `start` і докладає в неї блок протягом `dur` секунд. */
export interface Beat {
  agent: AssemblyAgent;
  start: number;
  dur: number;
}

/** Таймлайн: 22 такти з таблиці дизайну, зсунуті на 2 с інтро (docs/design/intro-agents-reveal.md). Підписи рамок лежать у словнику (`asm.labels`) під тим самим індексом. */
export const BEATS: readonly Beat[] = [
  { agent: 'shape', start: 2.3, dur: 1.5 },
  { agent: 'text', start: 2.7, dur: 1.9 },
  { agent: 'photo', start: 3.1, dur: 2.2 },
  { agent: 'shape', start: 4.2, dur: 1.4 },
  { agent: 'text', start: 4.7, dur: 1.6 },
  { agent: 'contacts', start: 5.6, dur: 1.6 },
  { agent: 'shape', start: 6.2, dur: 1.6 },
  { agent: 'text', start: 8.1, dur: 1.5 },
  { agent: 'projects', start: 8.4, dur: 1.6 },
  { agent: 'photo', start: 9.0, dur: 1.6 },
  { agent: 'projects', start: 10.1, dur: 1.8 },
  { agent: 'text', start: 10.0, dur: 1.7 },
  { agent: 'photo', start: 10.8, dur: 1.6 },
  { agent: 'text', start: 11.8, dur: 1.7 },
  { agent: 'projects', start: 12.6, dur: 2.0 },
  { agent: 'text', start: 13.6, dur: 1.9 },
  { agent: 'projects', start: 14.8, dur: 1.7 },
  { agent: 'contacts', start: 15.2, dur: 1.7 },
  { agent: 'shape', start: 16.9, dur: 1.6 },
  { agent: 'text', start: 17.4, dur: 1.6 },
  { agent: 'contacts', start: 18.1, dur: 1.6 },
  { agent: 'shape', start: 19.1, dur: 1.5 },
];

/** Номер такту, у якому ключове слово героя спалахує (опис, 05), і такту заклику з ключовим словом (20): індекси з 0. */
export const KEYWORD_BEATS: readonly number[] = [4, 19];

/** Прямокутник у координатах документа, px. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Виміряна ділянка такту: рамка (з відступом), радіус, блоки й кількість рядків у кожному (для «Текста»). */
export interface BeatLayout {
  rect: Rect;
  radius: number;
  pieces: Rect[];
  lines: number[];
}

/** Виміряна сторінка: ділянки тактів, кадри камери `[момент прибуття, scrollY]` і розмір вікна. */
export interface AssemblyLayout {
  beats: BeatLayout[];
  shots: [number, number][];
  viewportW: number;
  /** Висота вікна: від неї рахується дуга запалювання агентів */
  viewportH: number;
}

/** Стиль одного блоку сторінки; порожні рядки означають «скинути інлайн-стиль». */
export interface PieceStyle {
  opacity: string;
  clipPath: string;
  transform: string;
}

/** Стан рамки агента. */
export interface FrameState {
  visible: boolean;
  /** Індекс такту в BEATS (для підпису й номера), −1 якщо рамка прихована */
  beat: number;
  rect: Rect;
  radius: number;
  /** Ярлик усередині рамки (угорі сторінки і для «Фото») */
  tagInside: boolean;
  clipPath: string;
  opacity: number;
  hotOpacity: number;
  /** Каретка «Текста»: позиція в координатах рамки й висота, або null */
  caret: { x: number; y: number; h: number } | null;
  /** Хвиля «Контактів»: позиція, масштаб і прозорість */
  ripple: { x: number; y: number; scale: number; opacity: number };
  /** Прозорість модульних колонок «Проєктів» */
  cols: number;
}

/** Стан курсора агента. */
export interface AgentState {
  visible: boolean;
  x: number;
  y: number;
  opacity: number;
  /** Плашка з лівого боку стрілки (біля правого краю вікна) */
  flip: boolean;
  /** Агент зараз працює: плашка має кант і сяйво, за кінчиком стрілки світиться ореол */
  on: boolean;
  /** Масштаб курсора (росте з ядра спалаху від 0,6 до 1) */
  scale: number;
  /** Прозорість плашки з іконкою, 0..1 */
  pill: number;
}

/** Спалах агента: ядро, ореол, хвиля й слід у кінчику курсора (координати документа). */
export interface SparkState {
  visible: boolean;
  x: number;
  y: number;
  core: { scale: number; opacity: number };
  halo: { scale: number; opacity: number };
  wave: { scale: number; opacity: number };
  /** Слід: кут у градусах (напрям руху), довжина в px (0…TRAIL_MAX) і прозорість */
  trail: { angle: number; len: number; opacity: number };
}

/** Стан панелі керування. */
export interface BarState {
  opacity: number;
  finished: boolean;
  /** Панель приймає кліки */
  show: boolean;
  /** Панель ще не з'явилась: недоступна для Tab (атрибут inert) */
  inert: boolean;
  /** Зсув панелі вниз, px (12 → 0 при появі) */
  shift: number;
  /** Панель прибрано з розмітки */
  hidden: boolean;
  /** Секунд до кінця, округлено вгору: 22…0 */
  clock: number;
  /** Прогрес 0..1 */
  progress: number;
}

/** Повний кадр збірки. */
export interface AssemblyState {
  /** Стилі блоків за тактами: `pieces[beat][piece]` */
  pieces: PieceStyle[][];
  /** Сила світіння ключового слова за тактами, 0..1 */
  glow: number[];
  frames: FrameState[];
  agents: AgentState[];
  /** Спалахи п'яти агентів за порядком агентів */
  sparks: SparkState[];
  /** Стан значка агента в легенді: працює, закінчив чи чекає */
  legend: ('on' | 'done' | 'idle')[];
  blueprint: number;
  /** Чорна завіса над сторінкою: 1 у темряві, 0 після появи креслення й зерна */
  veil: number;
  bar: BarState;
  /** Позиція камери (scrollY) */
  camera: number;
}

/**
 * Крива появи, близька до cubic-bezier(.19,.8,.24,1): швидкий старт і м'яке гальмування.
 * @param x - прогрес
 * @returns згладжений прогрес 0..1
 */
export function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - clamp(x), 3);
}

/**
 * Плавний розгін і гальмування для польоту агента та камери.
 * @param x - прогрес
 * @returns згладжений прогрес 0..1
 */
export function easeInOutCubic(x: number): number {
  // Прогрес, обмежений до 0..1
  const k = clamp(x);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}

/**
 * Скільки секунд агент кладе блок.
 * @param agent - агент такту
 * @returns тривалість появи одного блоку, с
 */
export function placeDuration(agent: AssemblyAgent): number {
  return agent === 'text' ? TEXT_PLACE_SEC : PLACE_SEC;
}

/**
 * Прогрес появи блоку такту: блоки одного такту йдуть із затримкою.
 * @param beat - такт
 * @param index - номер блоку в такті
 * @param t - час збірки, с
 * @returns прогрес, не обмежений (<0 ще не почався, >1 уже готовий)
 */
export function pieceProgress(beat: Beat, index: number, t: number): number {
  // Затримка цього блоку відносно початку укладання
  const stagger = index * (beat.agent === 'text' ? TEXT_STAGGER_SEC : STAGGER_SEC);
  return (t - beat.start - DRAW_SEC - stagger) / placeDuration(beat.agent);
}

/**
 * Стиль блоку на прогресі `p` за варіантом агента.
 * Форма: прямокутне розкриття з кута. Текст: сходинка за рядками. Фото: коло з центру. Проєкти: підйом знизу. Контакти: «натискання».
 * @param agent - агент такту
 * @param p - прогрес появи блоку
 * @param lines - кількість рядків блоку (для «Текста»)
 * @param isDevice - блок має власний 3D-transform, тож scale йому не ставимо
 * @returns інлайн-стилі; порожні рядки скидають стиль
 */
export function pieceStyleAt(agent: AssemblyAgent, p: number, lines: number, isDevice: boolean): PieceStyle {
  // Блок уже на місці: інлайн-стилі прибираємо, щоб не заважали hover і CSS
  if (p >= 1) return { opacity: '', clipPath: '', transform: '' };
  // Блок ще не з'явився: тримає місце в розкладці, але невидимий
  if (p <= 0) return { opacity: '0', clipPath: '', transform: '' };
  // Кубічна крива прогресу
  const e = easeOutCubic(p);
  if (agent === 'text') {
    // Кількість рядків, не менше одного
    const total = Math.max(1, lines);
    // Скільки рядків уже набрано (дробове)
    const q = clamp(p) * total; // скільки рядків уже набрано (дробове)
    // Номер поточного рядка
    const row = Math.min(total - 1, Math.floor(q)); // поточний рядок
    // Горизонтальний край набраного в поточному рядку, %
    const x = (q - row) * 100;
    // Верх і низ поточного рядка, %
    const y0 = (row / total) * 100; // верх поточного рядка, %
    const y1 = ((row + 1) / total) * 100; // низ поточного рядка, %
    // Для одного рядка низ виходить за межі, щоб не різати вирости літер
    const bottom = total === 1 ? 130 : y1;
    return {
      opacity: '1',
      clipPath: `polygon(-4% -30%, 104% -30%, 104% ${y0}%, ${x}% ${y0}%, ${x}% ${bottom}%, -4% ${bottom}%)`,
      transform: '',
    };
  }
  if (agent === 'photo') {
    return {
      opacity: String(clamp(p * 2.2)),
      clipPath: `circle(${e * 78}% at 50% 38%)`,
      transform: isDevice ? '' : `scale(${1.05 - 0.05 * e})`,
    };
  }
  if (agent === 'projects') {
    return {
      opacity: String(clamp(p * 1.8)),
      clipPath: `inset(${100 - e * 100}% 0 0 0 round 40px)`,
      transform: `translateY(${(1 - e) * 28}px)`,
    };
  }
  if (agent === 'contacts') {
    return { opacity: String(clamp(p * 2)), clipPath: '', transform: `scale(${0.86 + 0.14 * easeOutCubic(p * 1.2)})` };
  }
  return {
    opacity: String(clamp(0.15 + p * 1.6)),
    clipPath: `inset(0 ${100 - e * 100}% ${100 - e * 100}% 0 round 28px)`,
    transform: '',
  };
}

/**
 * Позиція камери (scrollY) у момент `t`: їде до кожного кадру `CAMERA_TRAVEL_SEC` і ніколи не повертається вгору.
 * @param t - час збірки, с
 * @param shots - кадри `[момент прибуття, scrollY]`, перший — старт
 * @returns scrollY
 */
export function cameraAt(t: number, shots: readonly (readonly [number, number])[]): number {
  if (shots.length === 0) return 0;
  // Поточна позиція (кадр, який камера вже минула)
  let y = shots[0]![1];
  for (let i = 1; i < shots.length; i++) {
    // Момент прибуття і ціль цього кадру
    const [at, goal] = shots[i]!;
    if (t >= at) {
      y = goal;
      continue;
    }
    // Прогрес руху до цілі
    const k = easeInOutCubic((t - (at - CAMERA_TRAVEL_SEC)) / CAMERA_TRAVEL_SEC);
    return y + (goal - y) * k;
  }
  return y;
}

/**
 * Секунди, що лишились до кінця збірки, округлені вгору для годинника 0:SS.
 * @param t - час збірки, с
 * @returns ціле число секунд, 22…0
 */
export function clockSeconds(t: number): number {
  return Math.ceil(Math.max(0, ASSEMBLY_LENGTH - t));
}

/**
 * Стан рамки агента: тягнеться, тримає блок і гасне. Без поточного такту рамка прихована.
 * @param cur - поточний такт агента (або undefined)
 * @param curIndex - індекс такту в BEATS
 * @param layout - виміряна ділянка такту
 * @param t - час збірки, с
 * @returns стан рамки
 */
function frameStateAt(cur: Beat | undefined, curIndex: number, layout: BeatLayout | undefined, t: number): FrameState {
  // Прихована рамка: нульові значення
  const hidden: FrameState = {
    visible: false,
    beat: -1,
    rect: { x: 0, y: 0, w: 0, h: 0 },
    radius: 14,
    tagInside: false,
    clipPath: '',
    opacity: 0,
    hotOpacity: 0,
    caret: null,
    ripple: { x: 0, y: 0, scale: 0.2, opacity: 0 },
    cols: 1,
  };
  if (!cur || !layout) return hidden;
  // Час від початку такту
  const ph = t - cur.start;
  // Прогрес розтягування рамки
  const draw = easeOutCubic(ph / DRAW_SEC);
  // Скільки відсікти справа й знизу, щоб кут «тягнувся» за стрілкою
  const right = layout.rect.w + 4 - draw * (layout.rect.w + 90); // відсікання справа, px
  const bottom = layout.rect.h + 4 - draw * (layout.rect.h + 70); // відсікання знизу, px
  // Скільки такт уже згасає (0..1)
  const out = clamp((ph - (cur.dur - SETTLE_SEC)) / SETTLE_SEC);
  // Каретка «Текста»: за першим блоком, що зараз набирається
  let caret: FrameState['caret'] = null;
  if (cur.agent === 'text') {
    layout.pieces.forEach((piece, i) => {
      // Прогрес набору цього блоку
      const pp = (t - cur.start - DRAW_SEC - i * TEXT_STAGGER_SEC) / TEXT_PLACE_SEC;
      if (pp <= 0 || pp >= 1.15) return;
      // Кількість рядків і поточний рядок
      const total = Math.max(1, layout.lines[i] ?? 1);
      const q = clamp(pp) * total; // скільки рядків уже набрано (дробове)
      const row = Math.min(total - 1, Math.floor(q)); // поточний рядок
      // Висота одного рядка
      const lh = piece.h / total;
      caret = {
        x: piece.x - layout.rect.x + piece.w * Math.min(1, q - row),
        y: piece.y - layout.rect.y + row * lh + lh * 0.14,
        h: lh * 0.72,
      };
    });
  }
  // Прогрес хвилі «Контактів»
  const rp = clamp((ph - DRAW_SEC) / 0.7);
  return {
    visible: true,
    beat: curIndex,
    rect: layout.rect,
    radius: layout.radius,
    tagInside: layout.rect.y < 40 || cur.agent === 'photo',
    clipPath: `inset(-40px ${right}px ${bottom}px -40px)`,
    opacity: 1 - out,
    hotOpacity: 1 - clamp(out * 1.6),
    caret,
    ripple: { x: layout.rect.w - 40, y: layout.rect.h - 24, scale: 0.2 + rp * 1.3, opacity: ph > DRAW_SEC ? (1 - rp) * 0.8 : 0 },
    cols: 1 - clamp((ph - DRAW_SEC) / PLACE_SEC),
  };
}

/** Спалах, якого немає. */
const NO_SPARK: SparkState = {
  visible: false,
  x: 0,
  y: 0,
  core: { scale: 0, opacity: 0 },
  halo: { scale: 0, opacity: 0 },
  wave: { scale: 1, opacity: 0 },
  trail: { angle: 0, len: 0, opacity: 0 },
};

/** Курсор і спалах агента в одному кадрі; `intro` — агент ще в інтро і працює (тліє або летить до першого такту). */
interface AgentFrame {
  agent: Omit<AgentState, 'on'>;
  spark: SparkState;
  intro: boolean;
}

/** План інтро одного агента: коли спалахує, куди й коли летить. */
interface IntroPlan {
  ign: number;
  dashStart: number;
  dashEnd: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
  firstStart: number;
  /** Агент розчиняється в ривку: його перший такт далеко */
  dissolve: boolean;
}

/**
 * Дуга запалювання: точка, де агент `index` спалахує. Рахується від вікна, бо камера на старті стоїть на 0.
 * @param index - номер агента 0…4
 * @param layout - виміряна сторінка (розмір вікна)
 * @returns точка у координатах вікна
 */
export function ignitePoint(index: number, layout: AssemblyLayout): { x: number; y: number } {
  // Крок дуги: у вузькому вікні стискається
  const step = Math.min(ARC_STEP, layout.viewportW * ARC_STEP_VW);
  // Відстань від центру дуги в агентах
  const k = index - 2;
  return { x: layout.viewportW / 2 + k * step, y: layout.viewportH * ARC_CENTER_Y + k * k * ARC_DROP };
}

/**
 * План інтро агента.
 * @param index - номер агента 0…4
 * @param mine - такти цього агента (індекси в BEATS)
 * @param layout - виміряна сторінка
 * @returns план або null, якщо в агента немає тактів
 */
function introPlan(index: number, mine: readonly number[], layout: AssemblyLayout): IntroPlan | null {
  // Перший такт агента: куди він летить
  const first = mine[0];
  if (first === undefined) return null;
  const rect = layout.beats[first]?.rect ?? { x: 0, y: 0, w: 0, h: 0 }; // ділянка першого такту
  const dashStart = DASH_AT + DASH_STEP * index; // початок ривка
  const dashEnd = dashStart + DASH_SEC; // кінець ривка
  const firstStart = BEATS[first]!.start; // старт першого такту
  return {
    ign: INTRO_HOLD + IGNITE_STEP * index,
    dashStart,
    dashEnd,
    from: ignitePoint(index, layout),
    to: { x: rect.x, y: rect.y },
    firstStart,
    dissolve: firstStart - dashEnd > DISSOLVE_GAP,
  };
}

/**
 * Погойдування агента, що тліє: синус по y.
 * @param t - час збірки, с
 * @param ign - момент спалаху агента, с
 * @returns зсув по y, px
 */
function hoverBob(t: number, ign: number): number {
  return HOVER_AMPLITUDE * Math.sin(2 * Math.PI * HOVER_HZ * (t - ign));
}

/**
 * Кадр агента в інтро: спалах у точці дуги, тління, ривок до першого такту (зі слідом) і очікування на місці.
 * @param plan - план інтро агента
 * @param t - час збірки, с
 * @param layout - виміряна сторінка
 * @returns кадр агента або null, якщо інтро цього агента ще не почалось або вже скінчилось
 */
function introFrameAt(plan: IntroPlan, t: number, layout: AssemblyLayout): AgentFrame | null {
  // Час від спалаху й прогрес ривка (до 0 — ще не летить, після 1 — прилетів)
  const ti = t - plan.ign;
  if (ti < 0) return null;
  const dp = clamp((t - plan.dashStart) / DASH_SEC); // прогрес ривка 0..1
  // Агент, що чекає на місці до першого такту, лишається в інтро; інакше інтро закінчується з ривком
  const holding = !plan.dissolve && t < plan.firstStart;
  if (t >= plan.dashEnd && !holding) return null;
  // Згладжений прогрес ривка й відстань між точками
  const k = easeInOutCubic(dp);
  const dx = plan.to.x - plan.from.x; // зсув ривка по x, px
  const dy = plan.to.y - plan.from.y; // зсув ривка по y, px
  const dist = Math.hypot(dx, dy); // довжина ривка, px
  // Погойдування: повне до ривка, гасне в ривку, на місці очікування гасне перед першим тактом (щоб не стрибнути)
  const bob = hoverBob(t, plan.ign);
  let sway = bob; // множник погойдування, px
  if (t >= plan.dashEnd) sway = bob * clamp((t - plan.dashEnd) / HOVER_EASE_SEC) * clamp((plan.firstStart - t) / HOVER_EASE_SEC);
  else if (t >= plan.dashStart) sway = bob * (1 - k);
  const x = plan.from.x + dx * k; // позиція курсора, px
  const y = plan.from.y + dy * k + sway; // позиція курсора з погойдуванням, px
  // Розчинення Проєктів і Контактів на останній частині ривка
  const fade = plan.dissolve ? 1 - clamp((dp - DISSOLVE_FROM) / (1 - DISSOLVE_FROM)) : 1;
  const flip = x > layout.viewportW - 150; // плашка з лівого боку біля правого краю вікна
  // Курсор проявляється з ядра
  const inK = easeOutCubic((ti - CURSOR_IN.from) / (CURSOR_IN.to - CURSOR_IN.from));
  // Прозорість плашки
  const pillK = clamp((ti - PILL_IN.from) / (PILL_IN.to - PILL_IN.from));
  // Слід: росте за агентом, після прибуття стягується
  const travelled = Math.min(dist * k, TRAIL_MAX); // скільки він уже пролетів, обмежено довжиною сліду
  // Частка сліду, що ще не стягнулась після прибуття
  const retract = 1 - clamp((t - plan.dashEnd) / TRAIL_RETRACT);
  // Довжина сліду, px
  const trailLen = dist > 1 ? (t < plan.dashEnd ? travelled : Math.min(dist, TRAIL_MAX) * retract) : 0;
  // Слід видно, поки він не стягнувся; розчинені агенти після прибуття слід уже не мають
  const sparkVisible = dp < 1 || (!plan.dissolve && retract > 0) || ti < WAVE.dur;
  const ease = easeOutCubic; // скорочення для кривої появи
  const dashCore = 1 - clamp(dp / CORE_FADE_SHARE); // гасіння ядра в ривку
  // Масштаб ядра: наростає до піку і спадає до спокою
  const coreScale = ti < CORE.grow ? CORE.peak * ease(ti / CORE.grow) : CORE.peak - (CORE.peak - 1) * ease((ti - CORE.grow) / CORE.settle);
  // Ореол: спалах до 1, спад до тління, у ривку гасне
  const haloOpacity = (ti < HALO.rise ? ti / HALO.rise : 1 - (1 - HALO.glow) * clamp((ti - HALO.rise) / HALO.fall)) * (1 - dp);
  return {
    intro: true,
    agent: {
      visible: ti >= 0 && fade > 0,
      x,
      y,
      opacity: inK * fade,
      flip,
      scale: CURSOR_IN.scale + (1 - CURSOR_IN.scale) * inK,
      pill: pillK,
    },
    spark: {
      visible: sparkVisible,
      x,
      y,
      core: { scale: coreScale, opacity: dashCore },
      halo: { scale: HALO.from + (1 - HALO.from) * ease(ti / HALO.grow), opacity: haloOpacity },
      wave: { scale: 1 + (WAVE.max - 1) * ease(ti / WAVE.dur), opacity: ti < WAVE.dur ? WAVE.opacity * (1 - ease(ti / WAVE.dur)) : 0 },
      trail: { angle: (Math.atan2(dy, dx) * 180) / Math.PI, len: trailLen, opacity: TRAIL_OPACITY * fade },
    },
  };
}

/**
 * Стан курсора агента: кінчик стрілки веде кут рамки; між тактами агент перелітає (зі слідом) або згасає й з'являється заново.
 * @param mine - такти цього агента (індекси в BEATS)
 * @param cur - поточний такт агента або -1
 * @param layout - виміряна сторінка
 * @param t - час збірки, с
 * @returns курсор без поля `on` і спалах (слід між тактами)
 */
function agentStateAt(mine: readonly number[], cur: number, layout: AssemblyLayout, t: number): Omit<AgentFrame, 'intro'> {
  // Прихований агент
  const none = { visible: false, x: 0, y: 0, opacity: 0, flip: false, scale: 1, pill: 1 };
  /**
   * Розташування ділянки такту.
   * @param i - індекс такту в BEATS
   * @returns прямокутник рамки
   */
  const rectOf = (i: number): Rect => layout.beats[i]!.rect;
  // Початок і кінець такту
  let x: number | null = null;
  let y = 0; // позиція курсора по вертикалі, px
  let opacity = 0; // прозорість курсора
  // Слід між тактами: лише при переліті
  let spark: SparkState = NO_SPARK;
  if (cur >= 0) {
    // Такт і час від його початку
    const beat = BEATS[cur]!;
    const r = rectOf(cur); // ділянка поточного такту
    const ph = t - beat.start; // час від початку такту, с
    // Прогрес розтягування
    const k = easeOutCubic(ph / DRAW_SEC);
    x = r.x + r.w * k;
    y = r.y + r.h * k + (ph > DRAW_SEC ? Math.sin(ph * BOB_RATE) * BOB_AMPLITUDE : 0);
    // Наступний такт цього агента і пауза до нього
    const next = mine.find((i) => BEATS[i]!.start > beat.start);
    const gap = next === undefined ? 99 : BEATS[next]!.start - (beat.start + beat.dur); // пауза до наступного такту, с
    opacity = 1 - clamp((ph - (beat.dur - FADE_OUT_SEC)) / FADE_OUT_SEC) * (gap > FLY_GAP_SEC ? 1 : 0);
  } else {
    // Попередній (закінчений) і наступний такти
    const prev = [...mine].reverse().find((i) => BEATS[i]!.start + BEATS[i]!.dur <= t);
    const next = mine.find((i) => BEATS[i]!.start > t); // наступний такт агента
    if (next !== undefined && prev !== undefined) {
      // Кінець попереднього такту й пауза до наступного
      const prevEnd = BEATS[prev]!.start + BEATS[prev]!.dur;
      const gap = BEATS[next]!.start - prevEnd; // пауза між тактами, с
      if (gap <= FLY_GAP_SEC) {
        // Переліт від правого нижнього кута попередньої рамки до лівого верхнього наступної
        const k = easeInOutCubic((t - prevEnd) / gap);
        const a = rectOf(prev); // ділянка, звідки агент відлітає
        const b = rectOf(next); // ділянка, куди він летить
        const fromX = a.x + a.w; // початок перельоту
        const fromY = a.y + a.h; // висота початку перельоту
        x = fromX + (b.x - fromX) * k;
        y = fromY + (b.y - fromY) * k;
        opacity = 1;
        // Слід за агентом, що летить далі за TRAIL_FLY_MIN_DIST: коротший за слід ривка і стягується біля цілі
        const dist = Math.hypot(b.x - fromX, b.y - fromY); // довжина перельоту, px
        if (dist > TRAIL_FLY_MIN_DIST) {
          spark = {
            ...NO_SPARK,
            visible: true,
            x,
            y,
            trail: {
              angle: (Math.atan2(b.y - fromY, b.x - fromX) * 180) / Math.PI,
              len: Math.min(dist * k, TRAIL_FLY_MAX) * clamp((1 - k) / 0.2),
              opacity: TRAIL_FLY_OPACITY,
            },
          };
        }
      }
    }
    if (x === null && next !== undefined && BEATS[next]!.start - t < FADE_IN_SEC) {
      // Довга пауза: агент проявляється біля старту наступної рамки
      const k = easeOutCubic(1 - (BEATS[next]!.start - t) / FADE_IN_SEC);
      const b = rectOf(next); // ділянка наступного такту
      x = b.x + FADE_OFFSET.x * (1 - k);
      y = b.y + FADE_OFFSET.y * (1 - k);
      opacity = k;
    }
  }
  if (x === null || opacity <= 0) return { agent: none, spark };
  return { agent: { visible: true, x, y, opacity, flip: x > layout.viewportW - 150, scale: 1, pill: 1 }, spark };
}

/**
 * Єдине джерело правди про кадр: що де лежить і який вигляд має в момент `t`.
 * @param t - час збірки, с (0…ASSEMBLY_LENGTH)
 * @param layout - виміряна сторінка (ділянки тактів, кадри камери)
 * @returns повний стан кадру для DOM-шару
 */
export function stateAt(t: number, layout: AssemblyLayout): AssemblyState {
  // Стилі блоків і світіння за тактами
  const pieces: PieceStyle[][] = [];
  const glow: number[] = []; // світіння ключового слова за тактами
  BEATS.forEach((beat, bi) => {
    // Виміряна ділянка такту
    const bl = layout.beats[bi];
    pieces.push((bl?.pieces ?? []).map((_, i) => pieceStyleAt(beat.agent, pieceProgress(beat, i, t), bl?.lines[i] ?? 1, false)));
    // Час від моменту, коли блок ліг
    const x = t - (beat.start + DRAW_SEC + PLACE_SEC);
    glow.push(KEYWORD_BEATS.includes(bi) && x > 0 && x < GLOW_SEC ? Math.sin((Math.PI * x) / GLOW_SEC) : 0);
  });

  // Агенти, що зараз кладуть блок
  const active = new Set<AssemblyAgent>();
  const frames: FrameState[] = []; // п'ять рамок за порядком агентів
  const agents: AgentState[] = []; // п'ять курсорів за порядком агентів
  const sparks: SparkState[] = []; // п'ять спалахів за порядком агентів
  ASSEMBLY_AGENTS.forEach((id, index) => {
    // Такти цього агента (індекси)
    const mine = BEATS.flatMap((b, i) => (b.agent === id ? [i] : []));
    // Поточний такт: що вже почався і ще не скінчився
    const cur = mine.find((i) => t >= BEATS[i]!.start && t < BEATS[i]!.start + BEATS[i]!.dur) ?? -1;
    frames.push(frameStateAt(cur >= 0 ? BEATS[cur] : undefined, cur, cur >= 0 ? layout.beats[cur] : undefined, t));
    if (cur >= 0 && t - BEATS[cur]!.start < BEATS[cur]!.dur - SETTLE_SEC) active.add(id);
    // Інтро агента має пріоритет над звичайним такт-станом, поки він спалахує, тліє, летить або чекає на перший такт
    const plan = introPlan(index, mine, layout);
    // Кадр інтро або null, коли агент уже в звичайному такт-стані
    const intro = plan ? introFrameAt(plan, t, layout) : null;
    // Підсумковий кадр агента
    const frame = intro ?? { ...agentStateAt(mine, cur, layout, t), intro: false };
    agents.push({ ...frame.agent, on: active.has(id) || frame.intro });
    sparks.push(frame.spark);
  });

  return {
    pieces,
    glow,
    frames,
    agents,
    sparks,
    legend: ASSEMBLY_AGENTS.map((id) => {
      if (active.has(id)) return 'on';
      return BEATS.some((b) => b.agent === id && b.start + b.dur > t) ? 'idle' : 'done';
    }),
    blueprint: clamp((t - BLUEPRINT_IN.at) / BLUEPRINT_IN.dur) * (1 - clamp((t - BLUEPRINT_FADE.at) / BLUEPRINT_FADE.dur)),
    veil: 1 - clamp((t - BLUEPRINT_IN.at) / BLUEPRINT_IN.dur),
    bar: {
      opacity: clamp((t - BAR_IN.at) / BAR_IN.dur) * (1 - clamp((t - BAR_FADE.at) / BAR_FADE.dur)),
      finished: t >= FINISH_AT,
      show: t >= BAR_IN.at && t < BAR_INERT_AT,
      inert: t < BAR_IN.at,
      shift: BAR_RISE * (1 - easeOutCubic((t - BAR_IN.at) / BAR_IN.dur)),
      hidden: t >= ASSEMBLY_LENGTH,
      clock: clockSeconds(t),
      progress: clamp(t / ASSEMBLY_LENGTH),
    },
    camera: cameraAt(t, layout.shots),
  };
}
