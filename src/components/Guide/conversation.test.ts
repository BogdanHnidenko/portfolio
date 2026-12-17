import { describe, expect, it } from 'vitest';
import { dictionaries } from '../../i18n';
import {
  bubblePause,
  conversationReducer,
  gestureFor,
  speechOf,
  startConversation,
  TOPIC_IDS,
  TOPIC_PATHS,
  type Conversation,
} from './conversation';

// Дві репліки: з двома бульбашками і з однією
const speech = [['a', 'b'], ['c']];

describe('логіка розмови гіда', () => {
  it('показує бульбашки по черзі, відпочиває між репліками й завершує блок', () => {
    // Стан після кожного кроку
    let state: Conversation = startConversation(['ai']);
    /** Один крок за таймером. */
    const advance = () => (state = conversationReducer(state, { type: 'advance', speech }));
    expect(advance()).toMatchObject({ line: 0, bubble: 2, resting: false });
    expect(advance()).toMatchObject({ line: 0, resting: true });
    expect(advance()).toMatchObject({ line: 1, bubble: 1, resting: false });
    expect(advance()).toMatchObject({ finished: true });
    expect(advance()).toBe(state);
  });

  it('пропуск переходить до наступної репліки, а на останній показує її всю', () => {
    // Після пропуску першої репліки
    const next = conversationReducer(startConversation(['ai']), { type: 'skip', speech });
    expect(next).toMatchObject({ line: 1, bubble: 1, finished: false });
    expect(conversationReducer(next, { type: 'skip', speech })).toMatchObject({ bubble: 1, finished: true });
  });

  it('новий блок додається до історії з початку', () => {
    expect(conversationReducer(startConversation(['greeting']), { type: 'open', block: 'skills' })).toEqual(
      startConversation(['greeting', 'skills']),
    );
  });

  it('рахує паузу в межах 1200–3200 мс', () => {
    expect(bubblePause('a')).toBe(1200);
    expect(bubblePause('x'.repeat(20))).toBe(1600);
    expect(bubblePause('x'.repeat(200))).toBe(3200);
  });

  it('повторне відкриття бере лише останню репліку привітання', () => {
    // Репліки англійською
    const { lines } = dictionaries.en.guide;
    expect(speechOf(lines, 'again')).toEqual([lines.greeting[2]]);
  });

  it('вибирає жести привітання, меню й теми', () => {
    // Три репліки привітання
    const greeting = dictionaries.en.guide.lines.greeting;
    // Привітання на першій репліці
    const start = startConversation(['greeting']);
    expect(gestureFor(start, greeting, false)).toBe('wave');
    expect(gestureFor({ ...start, line: 1 }, greeting, false)).toBe('speak');
    expect(gestureFor({ ...start, line: 1, resting: true }, greeting, false)).toBe('idle');
    expect(gestureFor({ ...start, line: 2 }, greeting, false)).toBe('point');
    // Тема досвіду
    const topic = startConversation(['experience']);
    expect(gestureFor(topic, speech, true)).toBe('think');
    expect(gestureFor(topic, speech, false)).toBe('speak');
    expect(gestureFor({ ...topic, resting: true }, speech, false)).toBe('idle');
    expect(gestureFor({ ...topic, finished: true }, speech, false)).toBe('approve');
    expect(gestureFor({ ...startConversation(['contacts']), finished: true }, speech, false)).toBe('smile');
  });

  it('веде кожну тему на свою адресу', () => {
    expect(TOPIC_IDS.map((id) => TOPIC_PATHS[id])).toEqual(['/about', '/about#ai', '/work', '/about#stack', '/courses', '/contact']);
  });
});
