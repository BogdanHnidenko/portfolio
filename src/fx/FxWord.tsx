import { useT } from '../i18n';
import type { Dictionary } from '../i18n/types';
import { useFxPhase } from './useFxPhase';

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
  return (
    <div className={`fx-word fx-word-${page}`} aria-hidden="true" data-testid="fx-word">
      {`${t.fxWords[page]} — ${t.fxWords[page]}`}
    </div>
  );
}
