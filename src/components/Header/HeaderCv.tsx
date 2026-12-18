import { CV_FILENAME, CV_HREF } from '../../data/contacts';
import { useDoneFlash } from '../../hooks/useDoneFlash';
import { useT } from '../../i18n';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { DownloadIcon } from '../icons/Icons';
import s from './Header.module.scss';

/**
 * Кнопка CV у хедері: штатне посилання `download`; з ефектами — блік по краю (CSS), магніт до курсора (глобальні pointer-ефекти)
 * і підтвердження «Готово» з галочкою після кліку. Напис підтвердження порожній, поки його не видно, щоб текст кнопки лишався чистим.
 * Файл вантажить сам браузер, клік лише показує підтвердження.
 * @returns посилання на CV
 */
export function HeaderCv() {
  // Тексти активної мови
  const t = useT();
  // Стан підтвердження «Готово» і його запуск
  const { done, flash: onClick } = useDoneFlash();

  return (
    <a
      className={cx(ui.btn, ui.primary, ui.sm, s.cv)}
      href={CV_HREF}
      download={CV_FILENAME}
      onClick={onClick}
      data-done={done ? '' : undefined}
      data-cursor="link"
      data-testid="cv-header"
    >
      <i className={s.cvEdge} aria-hidden="true" />
      <DownloadIcon size={15} />
      <span className={s.full}>{t.cv}</span>
      <span className={s.short}>CV</span>
      <span className={s.cvDone} aria-live="polite">
        {done ? `✓ ${t.wow.cvDone}` : ''}
      </span>
    </a>
  );
}
