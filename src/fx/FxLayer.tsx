import { FxCanvas } from './FxCanvas';
import { FxCursor } from './FxCursor';
import { FxPageTransition } from './FxPageTransition';
import { FxTransition } from './FxTransition';
import { GuideButtonFx } from './GuideButtonFx';
import { WowIntro } from './WowIntro';
import type { FxPhase } from './useFxPhase';

/** Пропси шарів режиму ефектів. */
export interface FxLayerProps {
  /** Фаза ефектів */
  phase: FxPhase;
  /** Чи триває інтро */
  intro: boolean;
  /** Інтро закінчилось */
  onIntroDone: () => void;
}

/**
 * Декоративні шари режиму ефектів: 3D-фон, інтро, кільце ввімкнення, переходи між сторінками, курсор і оздоблення кнопки гіда. Монтується лише поки режим увімкнений.
 * @param props - фаза, стан інтро і обробник її завершення
 */
export function FxLayer({ phase, intro, onIntroDone }: FxLayerProps) {
  return (
    <>
      <FxCanvas />
      {intro && <WowIntro onDone={onIntroDone} />}
      <FxTransition />
      <FxPageTransition active={phase === 'on'} />
      <FxCursor />
      <GuideButtonFx />
    </>
  );
}
