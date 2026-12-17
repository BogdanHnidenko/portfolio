import { create } from 'zustand';

/** Стан гіда, спільний для компонентів; між візитами не зберігається. */
export interface GuideState {
  /** Чи відкрите бургер-меню: тоді кнопка гіда ховається */
  menuOpen: boolean;
  /** Чи вже прозвучало привітання в цьому сеансі */
  greeted: boolean;
  /** Елемент хедера, куди вставляється кнопка виклику */
  triggerSlot: HTMLElement | null;
}

/** Стор гіда. */
export const useGuideStore = create<GuideState>()(() => ({ menuOpen: false, greeted: false, triggerSlot: null }));
