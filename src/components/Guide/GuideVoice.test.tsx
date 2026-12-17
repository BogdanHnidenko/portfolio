import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../App';
import { useSettings } from '../../store/settings';
import { useGuideStore } from './guideStore';
import { VOICE_START_TIMEOUT_MS } from './useVoice';
import { playVoice, type PlaybackEvents } from './voicePlayer';

// Двійник персонажа
const avatar = vi.hoisted(() => ({
  preload: vi.fn(() => Promise.resolve()),
  playGesture: vi.fn(),
  setMouthOpen: vi.fn(),
  lookAt: vi.fn(),
  setView: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
  dispose: vi.fn(),
}));

vi.mock('../../avatar/createAvatar', () => ({ createAvatar: () => avatar }));
vi.mock('./voicePlayer', () => ({ canPlayVoice: () => true, unlockVoice: vi.fn(), playVoice: vi.fn() }));
// Маніфест зі звуком по 10 секунд для кожної англійської репліки
vi.mock('./voice.manifest.json', async () => {
  const { en } = await import('../../i18n/en'); // репліки словника
  // Записи маніфесту для всіх реплік
  const clips = Object.entries(en.guide.lines).flatMap(([block, speech]) =>
    speech.map((bubbles, index) => [
      `${block}-${index}`,
      { file: `voice/en/${block}-${index}.mp3`, duration: 10, text: bubbles.join(' ') },
    ]),
  );
  return { default: { en: Object.fromEntries(clips), ua: {} } };
});

/** Один запуск відтворення. */
interface Playback {
  url: string;
  events: PlaybackEvents;
  stop: ReturnType<typeof vi.fn<() => void>>;
}

// Усі запуски тесту
let played: Playback[] = [];

/**
 * Прокручує фальшивий час разом із промісами.
 * @param ms - мілісекунди
 */
async function wait(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

/** Відкриває панель і чекає на персонажа. */
async function open() {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByTestId('avatar-toggle'));
  await act(async () => {
    await vi.dynamicImportSettled();
  });
  await wait();
}

/** Останній запуск відтворення. */
const last = () => played[played.length - 1];

/** Тексти бульбашок поточної репліки. */
const bubbles = () => screen.queryAllByTestId('avatar-bubble').map((element) => element.textContent);

beforeEach(() => {
  vi.useFakeTimers();
  played = [];
  vi.mocked(playVoice).mockImplementation((url, events) => {
    const stop = vi.fn<() => void>(); // зупинка цього запуску
    played.push({ url, events, stop });
    return stop;
  });
  Object.values(avatar).forEach((spy) => spy.mockClear());
  act(() => {
    useSettings.setState({ theme: 'dark', lang: 'en', guideMuted: false });
    useGuideStore.setState({ greeted: false, menuOpen: false });
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('озвучка панелі', () => {
  it('веде репліку за звуком: чекає кінця запису й рухає ротом', async () => {
    await open();
    expect(last().url).toContain('voice/en/greeting-0.mp3');
    act(() => last().events.onStart());
    act(() => last().events.onLevel(0.7));
    expect(avatar.setMouthOpen).toHaveBeenLastCalledWith(0.7);
    await wait(9000);
    expect(played).toHaveLength(1);
    act(() => last().events.onEnd());
    await wait(0);
    await wait(400);
    expect(last().url).toContain('voice/en/greeting-1.mp3');
    // Бульбашки перемикаються в межах тривалості запису
    act(() => last().events.onStart());
    expect(bubbles()).toHaveLength(1);
    await wait(5000);
    expect(bubbles()).toHaveLength(2);
  });

  it('пропуск зупиняє поточний звук і вмикає наступний, а на останній репліці — тишу', async () => {
    await open();
    const first = last(); // перше привітання
    fireEvent.click(screen.getByTestId('avatar-skip'));
    expect(first.stop).toHaveBeenCalled();
    expect(last().url).toContain('greeting-1');
    fireEvent.click(screen.getByTestId('avatar-skip'));
    fireEvent.click(screen.getByTestId('avatar-topic-contacts'));
    await wait(600);
    fireEvent.click(screen.getByTestId('avatar-skip'));
    fireEvent.click(screen.getByTestId('avatar-skip'));
    const final = last(); // остання репліка теми
    expect(final.url).toContain('contacts-2');
    act(() => final.events.onStart());
    await wait(4000);
    fireEvent.click(screen.getByTestId('avatar-skip'));
    expect(final.stop).toHaveBeenCalled();
    expect(screen.queryByTestId('avatar-skip')).not.toBeInTheDocument();
  });

  it.each([
    ['вимкнення звуку', () => fireEvent.click(screen.getByTestId('avatar-mute'))],
    ['закриття', () => fireEvent.click(screen.getByTestId('avatar-close'))],
    ['зміна мови', () => act(() => useSettings.setState({ lang: 'ua' }))],
    ['зміна теми', () => act(() => useSettings.setState({ theme: 'light' }))],
  ])('%s зупиняє звук', async (_, action) => {
    await open();
    act(() => last().events.onStart());
    action();
    expect(last().stop).toHaveBeenCalled();
    expect(played).toHaveLength(1);
  });

  it('з вимкненим звуком не вантажить mp3, а після увімкнення звучить наступна репліка', async () => {
    useSettings.setState({ guideMuted: true });
    await open();
    expect(played).toHaveLength(0);
    fireEvent.click(screen.getByTestId('avatar-mute'));
    expect(played).toHaveLength(0);
    fireEvent.click(screen.getByTestId('avatar-skip'));
    expect(last().url).toContain('greeting-1');
  });

  it.each([
    ['після помилки', () => act(() => last().events.onError())],
    ['коли звук не почався вчасно', () => wait(VOICE_START_TIMEOUT_MS)],
  ])('%s гортає бульбашки в темпі тексту', async (_, fail) => {
    await open();
    await fail();
    await wait(1400);
    await wait(400);
    expect(last().url).toContain('greeting-1');
  });
});
