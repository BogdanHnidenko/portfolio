import { FxCanvas } from './FxCanvas';
import { FxCursor } from './FxCursor';
import { FxPageTransition } from './FxPageTransition';
import { FxIntro } from './FxIntro';
import { FxTransition } from './FxTransition';
import type { FxPhase } from './useFxPhase';

/** Пропси шарів режиму ефектів. */
export interface FxLayerProps {
  /** Фаза ефектів */
  phase: FxPhase;
  /** Чи триває заставка */
  intro: boolean;
  /** Заставка закінчилась */
  onIntroDone: () => void;
}

/**
 * Декоративні шари режиму ефектів: 3D-фон, заставка, кільце ввімкнення, переходи між сторінками і курсор. Монтується лише поки режим увімкнений.
 * @param props - фаза, стан заставки і обробник її завершення
 */
export function FxLayer({ phase, intro, onIntroDone }: FxLayerProps) {
  return (
    <>
      <FxCanvas overIntro={intro} />
      {intro && <FxIntro leaving={phase !== 'on'} onDone={onIntroDone} />}
      <FxTransition />
      <FxPageTransition active={phase === 'on'} />
      <FxCursor />
    </>
  );
}
