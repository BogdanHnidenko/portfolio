import { useEffect, useState, type RefObject } from 'react';
import s from './CinematicHome.module.scss';

/** Кількість сцен головної. */
const SCENES = 6;

/**
 * Декоративна шкала сцен праворуч: номер і риски, активна — та, що займає середину вікна.
 * @param props - корінь сторінки зі сценами `data-scene`
 * @returns шкала
 */
export function SceneRail({ rootRef }: { rootRef: RefObject<HTMLElement | null> }) {
  // Номер активної сцени з нуля
  const [active, setActive] = useState(0);

  useEffect(() => {
    /** Шукає останню сцену, верх якої вже вище середини вікна. */
    const onScroll = () => {
      // Сцени в порядку DOM
      const scenes = Array.from(rootRef.current?.querySelectorAll('[data-scene]') ?? []);
      // Номер останньої, що дійшла до середини
      const index = scenes.reduce((found, scene, i) => (scene.getBoundingClientRect().top <= window.innerHeight / 2 ? i : found), 0);
      setActive(index);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    // Перезавантаження посеред сторінки: активна сцена відома ще до першої прокрутки
    const frame = requestAnimationFrame(onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [rootRef]);

  return (
    <div className={s.rail} aria-hidden="true">
      <span>{`0${active + 1} / 0${SCENES}`}</span>
      {Array.from({ length: SCENES }, (_, i) => (
        <i key={i} data-on={i === active ? '' : undefined} />
      ))}
    </div>
  );
}
