import type { CSSProperties } from 'react';
import { useT } from '../i18n';
import type { Dictionary } from '../i18n/types';
import { useFxPhase } from './useFxPhase';

/** Затримка між літерами, що збираються, мс. */
const LETTER_STEP_MS = 30;

/**
 * Звідки прилітає літера: сторони чергуються, щоб слово збиралося з усіх боків.
 * @param index - номер літери
 * @returns CSS-змінні зсуву, повороту й затримки
 */
function scatter(index: number): CSSProperties {
  // Напрямок по горизонталі та вертикалі
  const x = index % 2 ? 120 : -120;
  const y = index % 3 ? -80 : 80; // вертикаль
  return {
    '--fx-x': `${x}px`,
    '--fx-y-from': `${y}px`,
    '--fx-turn': `${index % 4 < 2 ? 30 : -30}deg`,
    animationDelay: `${index * LETTER_STEP_MS}ms`,
  } as CSSProperties;
}

/**
 * Велике контурне слово сторінки за контентом; у вимкненому режимі не рендериться.
 * @param props - ключ сторінки в `fxWords`
 * @returns декоративний елемент або null
 */
export function FxWord({ page }: { page: keyof Dictionary['fxWords'] }) {
  // Тексти активної мови
  const t = useT();
  // Фаза ефектів
  const phase = useFxPhase();
  if (phase === 'off') return null;
  // Двічі повторене слово сторінки
  const text = `${t.fxWords[page]} — ${t.fxWords[page]}`;
  return (
    <div className={`fx-word fx-word-${page}`} aria-hidden="true" data-testid="fx-word">
      {page === 'contact'
        ? Array.from(text).map((char, i) => (
            // Літери не переставляються, тож індекс — надійний ключ
            <span key={i} className="fx-letter" style={scatter(i)}>
              {char}
            </span>
          ))
        : text}
    </div>
  );
}
