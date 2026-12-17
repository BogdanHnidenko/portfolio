import { useEffect, useRef, type RefObject } from 'react';

/** Елементи панелі, по яких ходить Tab. */
const FOCUSABLE = 'a[href], button:not([disabled])';

/**
 * Поведінка модального діалогу: блокує прокрутку, робить решту сторінки inert, тримає фокус у панелі
 * і закриває її по Esc. Усе повертається як було при демонтажі або коли діалог перестає бути активним.
 * @param panelRef - панель діалогу (поза `rootRef`)
 * @param rootRef - корінь сторінки, який треба вимкнути
 * @param onClose - запит на закриття
 * @param active - чи панель ще є діалогом
 */
export function useDialog(
  panelRef: RefObject<HTMLElement>,
  rootRef: RefObject<HTMLElement>,
  onClose: () => void,
  active: boolean,
): void {
  // Актуальний обробник без перепідписки
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active) return;
    // Корінь документа, що прокручує сторінку
    const html = document.documentElement;
    // Попередні inline-стилі
    const prevOverflow = html.style.overflow;
    const prevGutter = html.style.scrollbarGutter; // резерв під смугу прокрутки
    // Сторінка під діалогом
    const root = rootRef.current;
    html.style.overflow = 'hidden';
    html.style.scrollbarGutter = 'stable';
    root?.setAttribute('inert', '');

    /**
     * Esc закриває; Tab і Shift+Tab ходять по колу всередині панелі.
     * @param event - натискання клавіші
     */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      // Фокусовані елементи в порядку DOM
      const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
      if (items.length === 0) return;
      // Позиція фокусу; -1 — фокус не на елементі панелі
      const index = items.indexOf(document.activeElement as HTMLElement);
      // Куди перенести фокус; null — браузер впорається сам
      let next: HTMLElement | null = null;
      if (index === -1) next = items[0];
      else if (event.shiftKey && index === 0) next = items[items.length - 1];
      else if (!event.shiftKey && index === items.length - 1) next = items[0];
      if (next) {
        event.preventDefault();
        next.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      html.style.overflow = prevOverflow;
      html.style.scrollbarGutter = prevGutter;
      root?.removeAttribute('inert');
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [panelRef, rootRef, active]);
}
