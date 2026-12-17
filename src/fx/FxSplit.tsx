import { useEffectsOn } from './useEffectsOn';

/** Затримка між сусідніми літерами, мс. */
const LETTER_STEP_MS = 22;
/** Затримка між сусідніми словами, мс. */
const WORD_STEP_MS = 50;

/** Пропси розбитого тексту заголовка. */
export interface FxSplitProps {
  /** Текст заголовка без змін */
  text: string;
  /** Розбиття по літерах (h1) чи по словах (h2) */
  by: 'letter' | 'word';
  /** Скільки елементів уже було в заголовку перед цим шматком (для спільного стагера) */
  from?: number;
  /** Чи це акцентна (градієнтна) частина заголовка */
  accent?: boolean;
}

/**
 * Заголовок, що виїжджає по літерах чи словах. Без ефектів віддає звичайний текст.
 * Батько має дати повний текст в `aria-label`, бо спани приховані від скрінрідера.
 * @param props - текст, спосіб розбиття, зсув стагера й акцент
 * @returns текст або спани
 */
export function FxSplit({ text, by, from = 0, accent = false }: FxSplitProps) {
  // Чи увімкнені ефекти
  const on = useEffectsOn();
  if (!on) return <>{text}</>;
  // Крок стагера
  const step = by === 'letter' ? LETTER_STEP_MS : WORD_STEP_MS;
  // Наскрізний номер елемента анімації
  let index = from;
  return (
    <span className={accent ? 'fx-split fx-split-accent' : 'fx-split'} aria-hidden="true">
      {text.split(' ').map((word, w) => (
        // Порядок слів сталий для даного тексту, тому індекс — надійний ключ
        <span key={`${w}-${word}`}>
          {w > 0 && ' '}
          <span className="fx-split-mask">
            {(by === 'letter' ? Array.from(word) : [word]).map((piece, i) => (
              <span key={i} className="fx-split-piece" style={{ animationDelay: `${index++ * step}ms` }}>
                {piece}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
