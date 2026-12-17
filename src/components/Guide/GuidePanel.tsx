import { useEffect, useId, useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from 'react';
import { useT } from '../../i18n';
import type { GuideTopicId } from '../../i18n/types';
import { useSettings } from '../../store/settings';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, CloseIcon, SkipIcon, SoundIcon, SoundOffIcon } from '../icons/Icons';
import {
  bubblePause,
  conversationReducer,
  gestureFor,
  isTopic,
  LINE_GAP_MS,
  speechOf,
  startConversation,
  TOPIC_IDS,
  TOPIC_PATHS,
} from './conversation';
import s from './Guide.module.scss';
import { useGuideStore } from './guideStore';
import { useCharacter } from './useCharacter';
import { useDialog } from './useDialog';
import { useGaze } from './useGaze';
import { useVoice } from './useVoice';
import { bubbleShare, findClip, VOICE_MANIFEST } from './voice';
import { unlockVoice } from './voicePlayer';

/** Скільки персонаж обдумує вибрану тему, мс. */
export const THINK_MS = 600;

/** Запас понад тривалість звуку, якщо подія його кінця загубилась, мс. */
const VOICE_END_GRACE_MS = 3000;
/** Зміна відкриття рота, менша за цю, не варта перемальовування. */
const MOUTH_STEP = 0.05;

/**
 * Позначає стрічку розмови, коли частина її прокручена вгору: лише тоді потрібна маска згасання.
 * Постійна маска не дала б бульбашкам розмивати сторінку під ними.
 * @param element - стрічка розмови
 */
function markFaded(element: HTMLElement) {
  element.toggleAttribute('data-faded', element.scrollTop > 0);
}

/** Пропси панелі гіда. */
export interface GuidePanelProps {
  /** Триває анімація закриття */
  closing: boolean;
  /** Панель закрита, персонаж прощається */
  leaving: boolean;
  /** Відкрито посеред прощання: затемнення не проступає заново */
  resumed: boolean;
  /** Корінь сторінки під діалогом */
  rootRef: RefObject<HTMLElement>;
  /** Закрити; з адресою — потім перейти на неї, `farewell` — персонаж може попрощатися */
  onClose: (path?: string, farewell?: boolean) => void;
}

/**
 * Діалог гіда: затемнення, сцена з персонажем праворуч і скляні плашки біля нього (шапка, бульбашки, меню тем чи дії теми).
 * Монтується на кожне відкриття, тож розмова починається спочатку.
 * Сцена — сусід панелі, а не її дитина: `transform`-анімація панелі зламала б `position: fixed` сцени.
 * Під час прощання лишаються затемнення, сцена з персонажем і бульбашка; панель порожня й діалогом вже не є.
 * @param props - стан відкриття, закриття та прощання, корінь сторінки й обробник закриття
 */
export function GuidePanel({ closing, leaving, resumed, rootRef, onClose }: GuidePanelProps) {
  // Тексти активної мови
  const t = useT();
  // Вимкнений звук гіда
  const muted = useSettings((state) => state.guideMuted);
  // Мова й тема: їх зміна зупиняє звук
  const lang = useSettings((state) => state.lang);
  const theme = useSettings((state) => state.theme); // тема сайту
  // Перемикач звуку
  const toggleMuted = useSettings((state) => state.toggleGuideMuted);
  // Панель, canvas і стрічка розмови
  const panelRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null); // малюнок персонажа
  const talkRef = useRef<HTMLDivElement>(null); // прокручується до новішої бульбашки
  // id прихованого заголовка
  const titleId = useId();
  // Стан розмови; після першого привітання в сеансі починаємо з меню
  const [talk, dispatch] = useReducer(conversationReducer, undefined, () =>
    startConversation([useGuideStore.getState().greeted ? 'again' : 'greeting']),
  );
  // Персонаж
  const { status, avatar, enterDelay, canWave } = useCharacter(canvasRef);
  // Кількість блоків, для яких обдумування вже закінчилось
  const [thoughtBlocks, setThoughtBlocks] = useState(1);

  // Поки модуль вантажиться, розмова не йде
  const loading = status === 'loading';
  // Поточний блок і його репліки
  const block = talk.blocks[talk.blocks.length - 1];
  const speech = speechOf(t.guide.lines, block); // репліки з бульбашками
  const topic = isTopic(block) ? block : null; // вибрана тема
  const lastLine = talk.line === speech.length - 1; // чи це остання репліка блоку
  // Меню з'являється разом з останньою реплікою привітання
  const menu = !loading && !topic && lastLine;
  // Нова тема ще обдумується
  const thinking = topic !== null && thoughtBlocks !== talk.blocks.length;
  // Поза персонажа
  const gesture = gestureFor(talk, speech, thinking);
  // Поточна репліка та її mp3
  const bubbles = speech[talk.line] ?? speech[speech.length - 1];
  // Актуальний mp3 репліки, якщо є
  const clip = findClip(VOICE_MANIFEST, lang, block, talk.line, t.guide.lines.greeting.length, bubbles);
  // Останнє передане відкриття рота
  const mouthRef = useRef(0);
  // Озвучка репліки; поки персонаж вантажиться чи думає, мовчимо
  const voice = useVoice({
    lineId: loading || thinking ? null : `${talk.blocks.length}:${talk.line}`,
    clip,
    silent: muted || closing || leaving,
    lang,
    theme,
    onLevel: (level) => {
      if (level !== 0 && Math.abs(level - mouthRef.current) < MOUTH_STEP) return;
      mouthRef.current = level;
      avatar?.setMouthOpen(level);
    },
  });
  const voiceStatus = voice.status; // стан звуку поточної репліки
  // Чи керує ротом звук
  const voiced = voiceStatus !== 'off';
  // Пропускати є що, поки не показана чи не дозвучала вся остання репліка
  const sounding = !talk.finished && (voiceStatus === 'loading' || voiceStatus === 'playing');
  // Чи показувати кнопку пропуску
  const canSkip = !loading && !menu && !(lastLine && talk.bubble >= bubbles.length && !sounding);

  /** Закриває без переходу на сторінку; персонаж прощається, якщо поза готова. */
  const dismiss = () => onClose(undefined, canWave);

  useDialog(panelRef, rootRef, dismiss, !leaving);
  useGaze(leaving ? null : avatar, canvasRef, menu);

  // Прощаючись, персонаж більше не стежить за вказівником
  useEffect(() => {
    if (leaving) avatar?.lookAt(0, 0);
  }, [avatar, leaving]);

  // Наступна бульбашка або репліка за таймером
  useEffect(() => {
    if (loading || leaving || talk.finished) return;
    // Репліки поточного блоку
    const current = speechOf(t.guide.lines, talk.blocks[talk.blocks.length - 1]);
    // Чекаємо, поки звук почнеться: бульбашки йдуть разом із ним
    if (voiceStatus === 'loading') return;
    // Бульбашки репліки; мову могли змінити посеред неї, а їх кількість в en і ua різна
    const parts = current[talk.line];
    const index = Math.min(talk.bubble, parts.length) - 1; // остання показана
    // Пауза в темпі тексту
    let delay = bubblePause(parts[index] ?? '');
    if (talk.resting) delay = LINE_GAP_MS;
    else if (voiceStatus !== 'off' && clip) {
      // Зі звуком бульбашки ділять його тривалість, а остання чекає кінця запису
      if (talk.bubble < parts.length) delay = bubbleShare(parts, index, clip.duration);
      else delay = voiceStatus === 'ended' ? 0 : clip.duration * 1000 + VOICE_END_GRACE_MS;
    }
    // Таймер кроку
    const timer = setTimeout(() => dispatch({ type: 'advance', speech: current }), delay);
    return () => clearTimeout(timer);
  }, [loading, leaving, talk, t, voiceStatus, clip]);

  // Привітання вважається почутим, коли дійшли до меню
  useEffect(() => {
    if (menu) useGuideStore.setState({ greeted: true });
  }, [menu]);

  // Коротке обдумування нової теми
  useEffect(() => {
    if (!thinking) return;
    // Таймер переходу до розмови
    const timer = setTimeout(() => setThoughtBlocks(talk.blocks.length), THINK_MS);
    return () => clearTimeout(timer);
  }, [thinking, talk.blocks.length]);

  // Жест; повторний виклик після вимкнення звуку повертає персонажу власний рух губ
  // Layout-ефект, щоб прощальна поза була вже в першому кадрі прощання
  useLayoutEffect(() => {
    avatar?.playGesture(leaving ? 'bye' : gesture);
    mouthRef.current = 0;
  }, [avatar, gesture, voiced, leaving]);

  // Поки озвучена репліка ще не звучить або вже дограла, рот закритий
  useEffect(() => {
    if (voiceStatus === 'loading' || voiceStatus === 'ended') avatar?.setMouthOpen(0);
  }, [avatar, gesture, voiceStatus]);

  // Найновіша бульбашка завжди видна
  useEffect(() => {
    // Стрічка розмови
    const element = talkRef.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
    markFaded(element);
  }, [loading, talk.blocks.length, talk.line, talk.bubble]);

  // Фокус на головну дію кожного стану
  useEffect(() => {
    // Перший наявний із кандидатів
    const selectors = loading
      ? ['[data-testid="avatar-close"]']
      : ['[data-testid^="avatar-topic-"]', '[data-testid="avatar-skip"]', '[data-testid="avatar-go"]'];
    for (const selector of selectors) {
      // Елемент панелі за селектором
      const element = panelRef.current?.querySelector<HTMLElement>(selector);
      if (element) {
        element.focus({ preventScroll: true });
        return;
      }
    }
  }, [loading, menu, talk.blocks.length]);

  // Кнопка пропуску зникла з фокусом — переносимо його на наступну дію
  useEffect(() => {
    if (canSkip || document.activeElement !== document.body) return;
    panelRef.current?.querySelector<HTMLElement>('[data-testid="avatar-go"]')?.focus({ preventScroll: true });
  }, [canSkip]);

  /**
   * Звичайний клік закриває панель і лише тоді переходить; клік із модифікатором лишається браузеру.
   * @param event - клік по посиланню
   * @param id - тема
   */
  const onGo = (event: MouseEvent<HTMLAnchorElement>, id: GuideTopicId) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onClose(TOPIC_PATHS[id]);
  };

  return (
    <div
      className={s.dialog}
      data-closing={closing ? '' : undefined}
      data-leaving={leaving ? '' : undefined}
      data-resumed={resumed ? '' : undefined}
    >
      <div className={s.overlay} onClick={dismiss} data-testid="avatar-overlay" aria-hidden="true" />
      <div className={s.scene}>
        {status !== 'fallback' && (
          <div
            className={cx(s.stage, status === 'ready' && s.landing)}
            style={{ '--enter-delay': `${enterDelay}ms` } as CSSProperties}
            data-testid="avatar-canvas"
            aria-hidden="true"
          >
            <div className={s.spot} />
            <div className={s.pad} />
            <canvas ref={canvasRef} className={cx(s.character, status === 'ready' && s.entering)} width={887} height={1774} />
            {loading && (
              <div className={s.loader}>
                <span className={s.squares}>
                  <i />
                  <i />
                  <i />
                </span>
                <span className={s.loaderText}>{t.guide.loading}</span>
              </div>
            )}
          </div>
        )}
        {/* Жива область існує завжди, інакше скрінрідер не оголосить прощання */}
        <div className={s.farewell} aria-live="polite">
          {leaving && (
            <div className={cx(s.bubble, s.farewellBubble)} data-testid="avatar-goodbye-bubble">
              {t.guide.bye}
            </div>
          )}
        </div>
      </div>
      <div
        ref={panelRef}
        className={cx(s.panel, status === 'fallback' && s.noCanvas)}
        role={leaving ? undefined : 'dialog'}
        aria-modal={leaving ? undefined : true}
        aria-labelledby={leaving ? undefined : titleId}
        aria-busy={leaving ? undefined : loading}
        data-testid={leaving ? 'avatar-goodbye' : 'avatar-panel'}
      >
        {!leaving && (
          <h2 id={titleId} className={s.srOnly}>
            {t.guide.title}
          </h2>
        )}
        {!leaving && (
          <div className={s.head}>
            <span className={s.who}>{t.guide.who}</span>
            <button
              type="button"
              className={s.iconButton}
              aria-pressed={muted}
              aria-label={muted ? t.guide.unmute : t.guide.mute}
              onClick={() => {
                // Увімкнення звуку — теж дія користувача, що дозволяє відтворення
                if (muted) unlockVoice();
                toggleMuted();
              }}
              data-testid="avatar-mute"
            >
              {muted ? <SoundOffIcon /> : <SoundIcon />}
            </button>
            <button type="button" className={s.iconButton} aria-label={t.guide.close} onClick={dismiss} data-testid="avatar-close">
              <CloseIcon testId={null} />
            </button>
          </div>
        )}
        {!leaving && (
          <div ref={talkRef} className={s.talk} aria-live="polite" tabIndex={-1} onScroll={(event) => markFaded(event.currentTarget)}>
            {loading ? (
              <div className={cx(s.bubble, s.typing)} role="img" aria-label={t.guide.loading}>
                <i />
                <i />
                <i />
              </div>
            ) : (
              talk.blocks.map((key, blockIndex) => {
                // Чи це блок, що звучить зараз
                const current = blockIndex === talk.blocks.length - 1;
                // Репліки блоку; у поточному — лише вже розпочаті
                const lines = speechOf(t.guide.lines, key).slice(0, current ? talk.line + 1 : undefined);
                return (
                  <div key={blockIndex} className={s.block}>
                    {isTopic(key) && (
                      <div className={s.topic}>
                        <b>{String(TOPIC_IDS.indexOf(key) + 1).padStart(2, '0')}</b> · {t.guide.topics[key]}
                      </div>
                    )}
                    {lines.map((bubbles, lineIndex) => {
                      // Чи це поточна репліка
                      const live = current && lineIndex === talk.line;
                      return (
                        <div key={lineIndex} className={s.line}>
                          {bubbles.slice(0, live ? talk.bubble : undefined).map((text, index) => (
                            <div key={index} className={cx(s.bubble, !live && s.old)} data-testid={live ? 'avatar-bubble' : undefined}>
                              {text}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>
        )}
        {!leaving && !loading && (
          <div className={s.foot}>
            {!menu && (
              <div className={s.progress}>
                <span className={s.dots} aria-hidden="true">
                  {speech.map((_, index) => (
                    <i key={index} className={cx(index < talk.line && s.done, index === talk.line && s.now)} />
                  ))}
                </span>
                {canSkip && (
                  <button
                    type="button"
                    className={cx(ui.btn, s.glassButton, s.skip)}
                    onClick={() => {
                      voice.stop();
                      dispatch({ type: 'skip', speech });
                    }}
                    data-testid="avatar-skip"
                  >
                    {t.guide.skip} <SkipIcon />
                  </button>
                )}
              </div>
            )}
            {menu && (
              <ul className={s.menu} role="list" data-testid="avatar-menu">
                {TOPIC_IDS.map((id, index) => (
                  <li key={id} style={{ '--tile-index': index } as CSSProperties}>
                    <button
                      type="button"
                      className={cx(s.tile, id === 'ai' && s.tileAi)}
                      onClick={() => dispatch({ type: 'open', block: id })}
                      data-testid={`avatar-topic-${id}`}
                    >
                      <span className={s.number}>{String(index + 1).padStart(2, '0')}</span>
                      <span className={s.name}>{t.guide.topics[id]}</span>
                      <ArrowRightIcon className={s.chevron} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {topic && (
              <div className={s.actions}>
                <a
                  className={cx(ui.btn, ui.primary, s.go)}
                  href={TOPIC_PATHS[topic]}
                  onClick={(event) => onGo(event, topic)}
                  data-testid="avatar-go"
                >
                  {t.guide.go} <ArrowUpRightIcon size={15} />
                </a>
                <button
                  type="button"
                  className={cx(ui.btn, s.glassButton, s.back)}
                  onClick={() => dispatch({ type: 'open', block: 'back' })}
                  data-testid="avatar-back"
                >
                  <ArrowLeftIcon /> {t.guide.back}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
