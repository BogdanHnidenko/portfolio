import { create } from 'zustand';

/** Перехід увімкнення: порядковий номер і центр кільця в координатах вікна. */
export interface FxTransitionState {
  id: number;
  x: number;
  y: number;
}

/** Тимчасовий (не зберігається) стан переходу між режимами. */
interface FxState {
  transition: FxTransitionState | null;
  startTransition: (x: number, y: number) => void;
  stopTransition: () => void;
}

/** Стор переходу: кнопка його запускає, FxLayer малює. */
export const useFxStore = create<FxState>()((set) => ({
  transition: null,
  startTransition: (x, y) => set((state) => ({ transition: { id: (state.transition?.id ?? 0) + 1, x, y } })),
  stopTransition: () => set({ transition: null }),
}));
