// Чиста модель збірки головної п'ятьма агентами (docs/design/agents-assemble.md, розділ «Таймлайн»).
// Без DOM: одна функція stateAt(t, layout) дає той самий кадр для того самого t. DOM-шар лише застосовує стан.
import { clamp } from './ease';

/** Ідентифікатор агента збірки; порядок у ASSEMBLY_AGENTS збігається з номером рамки `assembly-frame-N`. */
export type AssemblyAgent = 'shape' | 'text' | 'photo' | 'projects' | 'contacts';

/** Агенти в порядку рамок і легенди: Форма, Текст, Фото, Проєкти, Контакти. */
export const ASSEMBLY_AGENTS: readonly AssemblyAgent[] = ['shape', 'text', 'photo', 'projects', 'contacts'];

/** Повна тривалість збірки, с (від першого кадру до зникнення панелі). */
export const ASSEMBLY_LENGTH = 20;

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
const FINISH_AT = 18.8;

/** Момент, коли починає гаснути креслення, с, і скільки воно гасне. */
const BLUEPRINT_FADE = { at: 18.6, dur: 1 } as const;

/** Момент, коли починає гаснути панель, с, і скільки вона гасне. */
const BAR_FADE = { at: 19.6, dur: 0.4 } as const;

/** Після цього моменту панель уже не приймає кліків, с. */
const BAR_INERT_AT = 19.8;

/** Скільки секунд світиться ключове слово після появи блоку. */
const GLOW_SEC = 1.4;

/** Такт: агент обводить ділянку на старті `start` і докладає в неї блок протягом `dur` секунд. */
export interface Beat {
  agent: AssemblyAgent;
  start: number;
  dur: number;
}

/** Таймлайн: 22 такти з таблиці дизайну. Підписи рамок лежать у словнику (`asm.labels`) під тим самим індексом. */
export const BEATS: readonly Beat[] = [
  { agent: 'shape', start: 0.3, dur: 1.5 },
  { agent: 'text', start: 0.7, dur: 1.9 },
  { agent: 'photo', start: 1.1, dur: 2.2 },
  { agent: 'shape', start: 2.2, dur: 1.4 },
  { agent: 'text', start: 2.7, dur: 1.6 },
  { agent: 'contacts', start: 3.6, dur: 1.6 },
  { agent: 'shape', start: 4.2, dur: 1.6 },
  { agent: 'text', start: 6.1, dur: 1.5 },
  { agent: 'projects', start: 6.4, dur: 1.6 },
  { agent: 'photo', start: 7.0, dur: 1.6 },
  { agent: 'projects', start: 8.1, dur: 1.8 },
  { agent: 'text', start: 8.0, dur: 1.7 },
  { agent: 'photo', start: 8.8, dur: 1.6 },
  { agent: 'text', start: 9.8, dur: 1.7 },
  { agent: 'projects', start: 10.6, dur: 2.0 },
  { agent: 'text', start: 11.6, dur: 1.9 },
  { agent: 'projects', start: 12.8, dur: 1.7 },
  { agent: 'contacts', start: 13.2, dur: 1.7 },
  { agent: 'shape', start: 14.9, dur: 1.6 },
  { agent: 'text', start: 15.4, dur: 1.6 },
  { agent: 'contacts', start: 16.1, dur: 1.6 },
  { agent: 'shape', start: 17.1, dur: 1.5 },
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

/** Виміряна сторінка: ділянки тактів, кадри камери `[момент прибуття, scrollY]` і ширина вікна. */
export interface AssemblyLayout {
  beats: BeatLayout[];
  shots: [number, number][];
  viewportW: number;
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
  /** Агент зараз працює: стрілка і крапка оранжеві */
  on: boolean;
}

/** Стан панелі керування. */
export interface BarState {
  opacity: number;
  finished: boolean;
  /** Панель приймає кліки */
  show: boolean;
  /** Панель прибрано з розмітки */
  hidden: boolean;
  /** Секунд до кінця, округлено вгору: 20…0 */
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
  /** Стан значка агента в легенді: працює, закінчив чи чекає */
  legend: ('on' | 'done' | 'idle')[];
  blueprint: number;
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
 * @returns ціле число секунд, 20…0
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

/**
 * Стан курсора агента: кінчик стрілки веде кут рамки; між тактами агент перелітає або згасає й з'являється заново.
 * @param mine - такти цього агента (індекси в BEATS)
 * @param cur - поточний такт агента або -1
 * @param layout - виміряна сторінка
 * @param t - час збірки, с
 * @returns стан курсора без поля `on`
 */
function agentStateAt(mine: readonly number[], cur: number, layout: AssemblyLayout, t: number): Omit<AgentState, 'on'> {
  // Прихований агент
  const none = { visible: false, x: 0, y: 0, opacity: 0, flip: false };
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
        x = a.x + a.w + (b.x - (a.x + a.w)) * k;
        y = a.y + a.h + (b.y - (a.y + a.h)) * k;
        opacity = 1;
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
  if (x === null || opacity <= 0) return none;
  return { visible: true, x, y, opacity, flip: x > layout.viewportW - 150 };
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
  ASSEMBLY_AGENTS.forEach((id) => {
    // Такти цього агента (індекси)
    const mine = BEATS.flatMap((b, i) => (b.agent === id ? [i] : []));
    // Поточний такт: що вже почався і ще не скінчився
    const cur = mine.find((i) => t >= BEATS[i]!.start && t < BEATS[i]!.start + BEATS[i]!.dur) ?? -1;
    frames.push(frameStateAt(cur >= 0 ? BEATS[cur] : undefined, cur, cur >= 0 ? layout.beats[cur] : undefined, t));
    if (cur >= 0 && t - BEATS[cur]!.start < BEATS[cur]!.dur - SETTLE_SEC) active.add(id);
    agents.push({ ...agentStateAt(mine, cur, layout, t), on: active.has(id) });
  });

  return {
    pieces,
    glow,
    frames,
    agents,
    legend: ASSEMBLY_AGENTS.map((id) => {
      if (active.has(id)) return 'on';
      return BEATS.some((b) => b.agent === id && b.start + b.dur > t) ? 'idle' : 'done';
    }),
    blueprint: clamp(t / 0.6) * (1 - clamp((t - BLUEPRINT_FADE.at) / BLUEPRINT_FADE.dur)),
    bar: {
      opacity: clamp((t - 0.2) / 0.4) * (1 - clamp((t - BAR_FADE.at) / BAR_FADE.dur)),
      finished: t >= FINISH_AT,
      show: t < BAR_INERT_AT,
      hidden: t >= ASSEMBLY_LENGTH,
      clock: clockSeconds(t),
      progress: clamp(t / ASSEMBLY_LENGTH),
    },
    camera: cameraAt(t, layout.shots),
  };
}
