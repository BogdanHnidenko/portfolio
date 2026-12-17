import type { ScrubModule } from '../../fx/useScrub';

/** Спільні пропси сцен, прив'язаних до прокрутки. */
export interface SceneProps {
  /** Модуль gsap; null — сцена стоїть у статичному вигляді */
  scrub: ScrubModule | null;
  /** Чи закріплюється сцена на екрані */
  pinned: boolean;
}
