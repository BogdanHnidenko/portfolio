import { useEffect, useRef } from 'react';
import { usePinned, useScrubModule } from '../../fx/useScrub';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useT } from '../../i18n';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import s from './CinematicHome.module.scss';
import { FinaleScene } from './FinaleScene';
import { HeroScene } from './HeroScene';
import { ManifestoScene } from './ManifestoScene';
import { PhoneScene } from './PhoneScene';
import { SceneRail } from './SceneRail';
import { StackScene } from './StackScene';
import { WorksScene } from './WorksScene';

/** Затримка перерахунку меж сцен після зміни тексту, мс. */
const REFRESH_DELAY_MS = 200;

/**
 * Головна в кіно-режимі: шість сцен (вхід, маніфест, роботи, телефон, стек, фінал) зі шкалою праворуч.
 * Вміст і data-testid ті самі, що й у bento.
 * @returns сторінка головної
 */
export function CinematicHome() {
  // Тексти активної мови
  const t = useT();
  useDocumentTitle('home');
  // Модуль прокрутки (gsap), коли завантажений
  const scrub = useScrubModule();
  // Чи закріплюються сцени
  const pinned = usePinned();
  // Корінь для шкали сцен
  const rootRef = useRef<HTMLDivElement>(null);

  // Мова й шрифти міняють висоти — межі сцен треба перерахувати
  useEffect(() => {
    if (!scrub) return;
    // Відкладений перерахунок
    let timer = 0;
    // Чи компонент ще живий
    let alive = true;
    /** Планує перерахунок меж. */
    const refresh = () => {
      if (alive) timer = window.setTimeout(scrub.refreshScrubs, REFRESH_DELAY_MS);
    };
    void (document.fonts?.ready ?? Promise.resolve()).then(refresh);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [scrub, pinned, t]);

  return (
    <div ref={rootRef} className={cx(ui.pg, s.home)} data-pinned={scrub && pinned ? '' : undefined} data-testid="page-home">
      <HeroScene />
      <ManifestoScene scrub={scrub} pinned={pinned} />
      <WorksScene scrub={scrub} pinned={pinned} />
      <PhoneScene scrub={scrub} pinned={pinned} />
      <StackScene />
      <FinaleScene scrub={scrub} />
      <SceneRail rootRef={rootRef} />
    </div>
  );
}
