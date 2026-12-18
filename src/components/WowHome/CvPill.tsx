import { CV_FILENAME, CV_HREF } from '../../data/contacts';
import { useDoneFlash } from '../../hooks/useDoneFlash';
import { useT } from '../../i18n';
import { cx } from '../../utils/cx';
import s from './WowHome.module.scss';

/** Стрілка-завантаження (дві копії: одна виїжджає, інша заїжджає при наведенні). */
function DownArrow() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M12 3v12m-5-5 5 5 5-5M4 20h16" />
    </svg>
  );
}

/**
 * Кнопка CV: скляна таблетка зі стрілкою-завантаженням, блік по краю на hover і підтвердженням «Готово» після кліку.
 * Файл вантажиться штатним посиланням `download`; сам клік тільки показує підтвердження.
 * @param props - `testId` для QA
 * @returns посилання на CV
 */
export function CvPill({ testId }: { testId: string }) {
  // Тексти активної мови
  const t = useT();
  // Стан підтвердження «Готово» і його запуск
  const { done, flash: onClick } = useDoneFlash();

  return (
    <a
      className={cx(s.pill, s.cv)}
      href={CV_HREF}
      download={CV_FILENAME}
      data-testid={testId}
      data-magnet="5"
      data-cursor="link"
      data-done={done ? '' : undefined}
      onClick={onClick}
    >
      <i className={s.edge} aria-hidden="true" />
      <span className={s.ar} aria-hidden="true">
        <DownArrow />
        <DownArrow />
      </span>
      <span className={s.ok} aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M5 13l4 4L19 7" />
        </svg>
      </span>
      <span className={s.lab}>{t.cv}</span>
      <span className={cx(s.lab, s.labDone)} aria-live="polite">
        {done ? t.wow.cvDone : ''}
      </span>
    </a>
  );
}
