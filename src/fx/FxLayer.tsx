import { FxCanvas } from './FxCanvas';
import { FxCursor } from './FxCursor';
import { FxPageTransition } from './FxPageTransition';
import { FxTransition } from './FxTransition';
import { GuideButtonFx } from './GuideButtonFx';
import type { FxPhase } from './useFxPhase';

/** Пропси шарів режиму ефектів. */
export interface FxLayerProps {
  /** Фаза ефектів */
  phase: FxPhase;
}

/**
 * Декоративні шари режиму ефектів: 3D-фон, кільце ввімкнення, переходи між сторінками, курсор і оздоблення кнопки гіда. Монтується лише поки режим увімкнений.
 * @param props - фаза ефектів
 */
export function FxLayer({ phase }: FxLayerProps) {
  return (
    <>
      <FxCanvas />
      <FxTransition />
      <FxPageTransition active={phase === 'on'} />
      <FxCursor />
      <GuideButtonFx />
    </>
  );
}
