import { useEffect } from 'react';
import { GUIDE_POSES, nextReactDelay } from './guideReact';
import { matchesMedia, REDUCED_MOTION_QUERY } from './media';

/** Селектор кнопки гіда: її тримає Guide, а цей модуль лише додає декоративні атрибути. */
const GUIDE_BUTTON = '[data-testid="avatar-toggle"]';

/** Скільки триває реакція (поза й кивок), мс. */
const REACT_MS = 1500;

/**
 * Декоративна «оболонка» кнопки гіда (docs/design/wow-motion.md §7), без зміни самої кнопки: стан, aria, текст і подія кліку лишаються за Guide.
 * Робить дві речі: раз на 15–20 с вмикає реакцію аватара (атрибути `data-pose`, `data-react`, які читає CSS у wowGuide.scss) і ставить
 * кут підсвітки контуру `--tang` за положенням курсора. Нічого не рендерить.
 * @returns null
 */
export function GuideButtonFx() {
  useEffect(() => {
    const reduced = matchesMedia(REDUCED_MOTION_QUERY); // без руху — без реакцій
    let poseIndex = 0; // яка поза наступна
    let reactTimer = 0; // таймер наступної реакції
    let clearTimer = 0; // таймер зняття реакції
    let raf = 0; // кадр оновлення кута
    let pointer: { x: number; y: number } | null = null; // останнє положення курсора

    /** Запускає реакцію аватара і планує наступну; поки панель гіда відкрита, реакції пропускаються. */
    const react = () => {
      const btn = document.querySelector<HTMLElement>(GUIDE_BUTTON); // кнопка гіда
      if (btn && btn.getAttribute('aria-expanded') !== 'true') {
        btn.setAttribute('data-pose', GUIDE_POSES[poseIndex++ % GUIDE_POSES.length]);
        btn.setAttribute('data-react', '');
        window.clearTimeout(clearTimer);
        clearTimer = window.setTimeout(() => {
          btn.removeAttribute('data-react');
          btn.removeAttribute('data-pose');
        }, REACT_MS);
      }
      reactTimer = window.setTimeout(react, nextReactDelay());
    };

    /** Рахує кут від кнопки до курсора й записує його в `--tang` (підсвітка контуру повертається до курсора). */
    const aim = () => {
      raf = 0;
      const btn = document.querySelector<HTMLElement>(GUIDE_BUTTON); // кнопка гіда
      if (!btn || !pointer) return;
      const r = btn.getBoundingClientRect(); // межі кнопки
      const angle = (Math.atan2(pointer.y - (r.top + r.height / 2), pointer.x - (r.left + r.width / 2)) * 180) / Math.PI; // кут до курсора
      btn.style.setProperty('--tang', `${(angle + 130).toFixed(0)}deg`);
    };

    /**
     * Запам'ятовує курсор і планує перерахунок кута на наступний кадр.
     * @param event - рух вказівника
     */
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pointer = { x: event.clientX, y: event.clientY };
      if (!raf) raf = requestAnimationFrame(aim);
    };

    if (!reduced) reactTimer = window.setTimeout(react, nextReactDelay());
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.clearTimeout(reactTimer);
      window.clearTimeout(clearTimer);
      cancelAnimationFrame(raf);
      document.removeEventListener('pointermove', onMove);
      // Прибираємо наші декоративні атрибути (кнопка могла лишитись у DOM)
      const btn = document.querySelector<HTMLElement>(GUIDE_BUTTON);
      btn?.removeAttribute('data-react');
      btn?.removeAttribute('data-pose');
      btn?.style.removeProperty('--tang');
    };
  }, []);

  return null;
}
