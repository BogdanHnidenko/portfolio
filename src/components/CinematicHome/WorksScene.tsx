import { useLayoutEffect, useRef, useState, type FocusEvent } from 'react';
import { FIELDQUOTE_SCREENS } from '../../data/apps';
import { WORK_TILE_HREFS } from '../../data/homeLinks';
import { ABOUT_ANCHORS, PATHS, withAnchor } from '../../data/routes';
import { cardPose } from '../../fx/math';
import { useScrub } from '../../fx/useScrub';
import { useT } from '../../i18n';
import ui from '../../styles/ui.module.scss';
import s from './CinematicHome.module.scss';
import { SceneEyebrow } from './SceneEyebrow';
import type { SceneProps } from './types';
import { WorkCard } from './WorkCard';

/** Кількість карток треку. */
const CARD_COUNT = 3;
/** Проміжок між картками треку, частка ширини вікна. */
const TRACK_GAP = 0.06;
/** Зсув контурного слова за весь проїзд, частка ширини вікна. */
const GHOST_SHIFT = 0.3;
/** Відступ закріпленого екрана під хедером, px. */
const HEADER_HEIGHT = 68;

/**
 * Сцена 3 «Роботи»: при вертикальній прокрутці картки їдуть горизонтально вигнутою 3D-стрічкою.
 * На вузьких екранах — стовпчик.
 * @param props - модуль прокрутки і чи закріплена сцена
 * @returns сцена робіт
 */
export function WorksScene({ scrub, pinned }: SceneProps) {
  // Тексти активної мови
  const t = useT();
  // Сцена, трек, контурне слово й заповнення прогресу
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null); // трек карток
  const ghostRef = useRef<HTMLDivElement>(null); // контурне слово
  const barRef = useRef<HTMLElement>(null); // смуга прогресу
  // Номер активної картки з нуля
  const [active, setActive] = useState(0);
  // Модуль для горизонтального проїзду
  const trackScrub = pinned ? scrub : null;

  useScrub(trackScrub, sectionRef, { start: 'top 68px', end: 'bottom bottom' }, (progress) => {
    // Картки треку
    const cards = trackRef.current?.querySelectorAll<HTMLElement>('[data-card]') ?? [];
    // Ширина вікна
    const width = window.innerWidth;
    cards.forEach((card, i) => {
      // Поза саме цієї картки
      const pose = cardPose(i, CARD_COUNT, progress, card.offsetWidth + width * TRACK_GAP, width);
      card.style.transform = `translate3d(${pose.offset}px, 0, ${pose.depth}px) rotateY(${pose.rotate}deg)`;
      card.style.opacity = String(pose.opacity);
      card.style.zIndex = String(Math.round(pose.opacity * 100));
    });
    if (ghostRef.current) ghostRef.current.style.transform = `translateX(${-progress * width * GHOST_SHIFT}px)`;
    if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
    setActive(Math.round(progress * (CARD_COUNT - 1)));
  });

  // Після переходу в стовпчик прибираємо стилі стрічки
  useLayoutEffect(() => {
    if (!trackScrub) return;
    // Картки на момент увімкнення треку
    const cards = Array.from(trackRef.current?.querySelectorAll<HTMLElement>('[data-card]') ?? []);
    return () => cards.forEach((card) => card.removeAttribute('style'));
  }, [trackScrub]);

  /**
   * Фокус з клавіатури на картці прокручує стрічку так, щоб картка була в центрі.
   * @param event - фокус усередині треку
   */
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    // Сцена та її висота прокрутки
    const section = sectionRef.current;
    if (!trackScrub || !section || !event.target.matches(':focus-visible')) return;
    // Номер картки з фокусом
    const index = Array.from(trackRef.current?.querySelectorAll('[data-card]') ?? []).indexOf(event.target);
    if (index < 0) return;
    // Відстань прокрутки, поки сцена закріплена
    const distance = section.offsetHeight - (window.innerHeight - HEADER_HEIGHT);
    // Верх сцени відносно документа
    const top = section.getBoundingClientRect().top + window.scrollY - HEADER_HEIGHT;
    window.scrollTo({ top: top + (index / (CARD_COUNT - 1)) * distance, behavior: 'smooth' });
  };

  // Модуль для появи карток стовпчиком
  const cardScrub = pinned ? null : scrub;
  // POS-термінал і FieldQuote
  const [pos, app] = t.workTiles;

  return (
    <section ref={sectionRef} className={s.works} data-scene="3" data-testid="fx-scene">
      <div className={s.sticky}>
        <div ref={ghostRef} className={s.ghost} aria-hidden="true">
          {`${t.fxWords.work} — ${t.fxWords.work}`}
        </div>
        <div className={s.worksHead}>
          <SceneEyebrow index="03" title={t.fxWords.work} />
          <span className={ui.lbl} aria-hidden="true">{`0${active + 1} — 0${CARD_COUNT}`}</span>
        </div>
        <div ref={trackRef} className={s.track} onFocus={onFocus} data-testid="fx-works-track">
          <WorkCard
            to={WORK_TILE_HREFS[0]}
            testId="home-work-tile"
            index={`01 · ${pos.lbl}`}
            title={pos.title}
            text={pos.text}
            scrub={cardScrub}
          >
            <span className={s.metricBig}>{pos.metric}</span>
          </WorkCard>
          <WorkCard
            to={WORK_TILE_HREFS[1]}
            testId="home-work-tile"
            index={`02 · ${app.lbl}`}
            title={app.title}
            text={app.text}
            scrub={cardScrub}
          >
            <span className={s.screens}>
              {Object.values(FIELDQUOTE_SCREENS).map((src) => (
                <img key={src} src={src} alt="" loading="lazy" />
              ))}
            </span>
            <span className={s.chipMetric}>{app.metric}</span>
          </WorkCard>
          <WorkCard
            to={withAnchor(PATHS.about, ABOUT_ANCHORS.ai)}
            testId="home-ai-tile"
            index={`03 · ${t.teaserLbl}`}
            title={t.teaserTitle}
            text={t.teaserText}
            ai
            scrub={cardScrub}
          >
            <span className={s.metricBig}>{t.teaserMetric}</span>
          </WorkCard>
        </div>
        <div className={s.progress} aria-hidden="true">
          <i ref={barRef} />
        </div>
      </div>
    </section>
  );
}
