// Чиста логіка розмови гіда: що вже сказано, що далі, скільки чекати і який жест показувати.
import type { Gesture } from '../../avatar/gestures';
import { ABOUT_ANCHORS, PATHS, withAnchor } from '../../data/routes';
import type { GuideSpeech, GuideText, GuideTopicId } from '../../i18n/types';

/** Теми меню в порядку плиток. */
export const TOPIC_IDS: readonly GuideTopicId[] = ['experience', 'ai', 'projects', 'skills', 'courses', 'contacts'];

/** Адреса сторінки, яку відкриває кожна тема. */
export const TOPIC_PATHS: Readonly<Record<GuideTopicId, string>> = {
  experience: PATHS.about,
  ai: withAnchor(PATHS.about, ABOUT_ANCHORS.ai),
  projects: PATHS.work,
  skills: withAnchor(PATHS.about, ABOUT_ANCHORS.stack),
  courses: PATHS.courses,
  contacts: PATHS.contact,
};

/** Межі паузи після бульбашки, мс. */
const MIN_PAUSE_MS = 1200;
const MAX_PAUSE_MS = 3200; // довгі бульбашки не тримають розмову довше
/** Основа паузи та надбавка за кожен символ, мс. */
const BASE_PAUSE_MS = 500;
const CHAR_PAUSE_MS = 55; // темп читання
/** Додаткова пауза між репліками, мс. */
export const LINE_GAP_MS = 400;

/** Блок розмови: привітання, повторне відкриття, повернення до меню або тема. */
export type BlockKey = 'greeting' | 'again' | 'back' | GuideTopicId;

/** Стан розмови. */
export interface Conversation {
  /** Усі блоки; поточний — останній */
  blocks: BlockKey[];
  /** Номер поточної репліки блоку */
  line: number;
  /** Скільки бульбашок поточної репліки показано */
  bubble: number;
  /** Пауза між репліками */
  resting: boolean;
  /** Остання репліка блоку дочитана */
  finished: boolean;
}

/** Дії з розмовою; `speech` — репліки поточного блоку. */
export type ConversationAction =
  | { type: 'advance'; speech: GuideSpeech }
  | { type: 'skip'; speech: GuideSpeech }
  | { type: 'open'; block: BlockKey };

/**
 * Перевіряє, чи блок є темою меню.
 * @param key - блок розмови
 * @returns true для шести тем
 */
export function isTopic(key: BlockKey): key is GuideTopicId {
  return (TOPIC_IDS as readonly string[]).includes(key);
}

/**
 * Повертає репліки блоку; повторне відкриття бере лише останню репліку привітання.
 * @param lines - репліки активної мови
 * @param key - блок розмови
 * @returns репліки з бульбашками
 */
export function speechOf(lines: GuideText['lines'], key: BlockKey): GuideSpeech {
  return key === 'again' ? lines.greeting.slice(-1) : lines[key];
}

/**
 * Початок блоку: перша бульбашка першої репліки.
 * @param blocks - усі блоки разом із новим
 * @returns стан розмови
 */
export function startConversation(blocks: BlockKey[]): Conversation {
  return { blocks, line: 0, bubble: 1, resting: false, finished: false };
}

/**
 * Рухає розмову на один крок.
 * @param state - поточний стан
 * @param action - крок за таймером, пропуск репліки або новий блок
 * @returns новий стан
 */
export function conversationReducer(state: Conversation, action: ConversationAction): Conversation {
  if (action.type === 'open') return startConversation([...state.blocks, action.block]);
  // Кількість бульбашок поточної репліки
  const size = action.speech[state.line].length;
  // Чи є репліка після поточної
  const more = state.line < action.speech.length - 1;
  if (action.type === 'skip') {
    if (more) return { ...state, line: state.line + 1, bubble: 1, resting: false };
    return { ...state, bubble: size, resting: false, finished: true };
  }
  if (state.bubble < size) return { ...state, bubble: state.bubble + 1 };
  if (!more) return state.finished ? state : { ...state, finished: true };
  if (!state.resting) return { ...state, resting: true };
  return { ...state, line: state.line + 1, bubble: 1, resting: false };
}

/**
 * Час на читання бульбашки.
 * @param text - текст бульбашки
 * @returns пауза в мілісекундах
 */
export function bubblePause(text: string): number {
  return Math.min(MAX_PAUSE_MS, Math.max(MIN_PAUSE_MS, BASE_PAUSE_MS + CHAR_PAUSE_MS * text.length));
}

/**
 * Жест персонажа для поточного місця розмови.
 * @param state - стан розмови
 * @param speech - репліки поточного блоку
 * @param thinking - чи триває коротке обдумування нової теми
 * @returns поза персонажа
 */
export function gestureFor(state: Conversation, speech: GuideSpeech, thinking: boolean): Gesture {
  // Поточний блок
  const key = state.blocks[state.blocks.length - 1];
  if (isTopic(key)) {
    if (thinking) return 'think';
    if (state.finished) return key === 'contacts' ? 'smile' : 'approve';
    return state.resting ? 'idle' : 'speak';
  }
  if (state.line === speech.length - 1) return 'point';
  if (state.line === 0) return 'wave';
  return state.resting ? 'idle' : 'speak';
}
