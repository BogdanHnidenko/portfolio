import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { matchesMedia, REDUCED_MOTION_QUERY } from '../../fx/media';
import { useT } from '../../i18n';
import { useSettings } from '../../store/settings';
import { cx } from '../../utils/cx';
import { GuideIcon } from '../icons/Icons';
import s from './Guide.module.scss';
import { GuidePanel } from './GuidePanel';
import { useGuideStore } from './guideStore';
import { SHEET_QUERY } from './media';
import { unlockVoice } from './voicePlayer';

/** Тривалість анімації закриття, мс: панель збоку (разом зі зникненням персонажа) і нижня шторка. */
export const CLOSE_SIDE_MS = 340;
export const CLOSE_SHEET_MS = 220; // шторка зʼїжджає вниз, персонаж окремо зникає на місці
/** Скільки персонаж прощається після закриття, мс; кінцеве згасання в Guide.module.scss входить сюди. */
export const GOODBYE_MS = 1500;

/** Пропси гіда. */
export interface GuideProps {
  /** Корінь сторінки, що стає inert під діалогом */
  rootRef: RefObject<HTMLDivElement>;
  /** `<main>` для фокусу після переходу */
  mainRef: RefObject<HTMLElement>;
}

/** Куди подітися після закриття: на сторінку теми чи лише повернути фокус. */
interface AfterClose {
  path?: string;
  focusMain?: boolean;
}

/** Стан панелі. */
interface View {
  path: string;
  /** `goodbye` — панелі вже немає, лишилися затемнення й персонаж, що прощається */
  phase: 'closed' | 'open' | 'closing' | 'goodbye';
  after: AfterClose | null;
  /** Номер відкриття: повторне під час прощання монтує панель заново */
  session: number;
  /** Панель відкрита посеред прощання, тобто затемнення вже на екрані */
  resumed: boolean;
}

/**
 * Кнопка виклику гіда й його панель. Кнопка рендериться порталом у слот хедера, тому не накриває
 * контент; панель — порталом у body, щоб `position: fixed` рахувався від вікна.
 * @param props - корінь сторінки та `<main>`
 */
export function Guide({ rootRef, mainRef }: GuideProps) {
  // Тексти активної мови
  const t = useT();
  // Тема для токенів поза коренем застосунку
  const theme = useSettings((state) => state.theme);
  // Чи відкрите бургер-меню
  const menuOpen = useGuideStore((state) => state.menuOpen);
  // Місце кнопки в хедері
  const slot = useGuideStore((state) => state.triggerSlot);
  // Поточна адреса
  const { pathname } = useLocation();
  // Навігація на сторінку теми
  const navigate = useNavigate();
  // Фаза панелі, відкладена дія й сторінка, на якій вони задані
  const [view, setView] = useState<View>({ path: pathname, phase: 'closed', after: null, session: 0, resumed: false });
  const { phase, after, session, resumed } = view; // поточні фаза, дія, номер і спосіб відкриття
  // Кнопка виклику
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Уже виконана відкладена дія
  const handled = useRef<AfterClose | null>(null);

  // Чи триває діалог (відкритий або з анімацією виходу)
  const dialog = phase === 'open' || phase === 'closing';

  // Зміна сторінки під панеллю («Назад» / «Вперед») закриває її одразу; прощання просто зникає
  if (view.path !== pathname) {
    setView({ ...view, path: pathname, phase: 'closed', after: dialog ? { focusMain: true } : null });
  }

  /**
   * Починає закриття панелі.
   * @param path - сторінка, яку відкрити після анімації
   * @param farewell - чи може персонаж попрощатися; перехід за темою проходить без прощання
   */
  const close = useCallback((path?: string, farewell?: boolean) => {
    // Без анімації, якщо система просить менше руху
    let next: View['phase'] = farewell && !path ? 'goodbye' : 'closing';
    if (matchesMedia(REDUCED_MOTION_QUERY)) next = 'closed';
    setView((current) => (current.phase === 'open' ? { ...current, phase: next, after: { path } } : current));
  }, []);

  // Чекаємо кінця анімації чи прощання
  useEffect(() => {
    if (phase !== 'closing' && phase !== 'goodbye') return;
    // Тривалість анімації поточної розкладки
    let duration = matchesMedia(SHEET_QUERY) ? CLOSE_SHEET_MS : CLOSE_SIDE_MS;
    if (phase === 'goodbye') duration = GOODBYE_MS;
    // Таймер демонтажу панелі
    const timer = setTimeout(() => setView((current) => ({ ...current, phase: 'closed' })), duration);
    return () => clearTimeout(timer);
  }, [phase]);

  // Діалогу вже немає (скрол і inert повернуті): переходимо або повертаємо фокус
  useEffect(() => {
    if (dialog || !after || handled.current === after) return;
    handled.current = after;
    if (after.focusMain) {
      mainRef.current?.focus({ preventScroll: true });
      return;
    }
    if (!after.path) {
      triggerRef.current?.focus({ preventScroll: true });
      return;
    }
    // Адреса теми, розкладена на шлях і якір
    const target = new URL(after.path, window.location.origin);
    // Перехід у межах тієї самої сторінки usePageTransition не прокручує — робимо це тут
    const samePage = target.pathname === pathname;
    navigate(after.path, { replace: samePage });
    if (!samePage) return;
    if (target.hash) document.getElementById(target.hash.slice(1))?.scrollIntoView?.();
    else window.scrollTo({ top: 0 });
    mainRef.current?.focus({ preventScroll: true });
  }, [dialog, after, pathname, navigate, mainRef]);

  // Чи ховати кнопку: відкрита панель або бургер-меню
  const gone = dialog || menuOpen;

  // Кнопка виклику в хедері
  const trigger = (
    <button
      ref={triggerRef}
      type="button"
      className={cx(s.trigger, gone && s.gone)}
      aria-haspopup="dialog"
      aria-expanded={phase === 'open'}
      title={t.guide.trigger}
      onClick={() => {
        // Дозвіл на звук браузер дає лише з кліку
        unlockVoice();
        setView((current) => ({
          ...current,
          phase: 'open',
          after: null,
          session: current.phase === 'goodbye' ? current.session + 1 : current.session,
          resumed: current.phase === 'goodbye',
        }));
      }}
      data-testid="avatar-toggle"
    >
      <GuideIcon />
      <span className={s.srOnly}>{t.guide.trigger}</span>
    </button>
  );

  return (
    <>
      {slot && createPortal(trigger, slot)}
      {createPortal(
        <div className={s.layer} data-theme={theme}>
          {phase !== 'closed' && (
            <GuidePanel
              key={session}
              closing={phase === 'closing'}
              leaving={phase === 'goodbye'}
              resumed={resumed}
              rootRef={rootRef}
              onClose={close}
            />
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
