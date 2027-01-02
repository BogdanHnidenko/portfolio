import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';

/** Пропси надзаголовка секції. */
export interface SectionEyebrowProps {
  /** Номер секції («01») */
  index: string;
  /** Назва секції */
  title: string;
}

/**
 * Надзаголовок секції (About і AI): номер, риска і назва.
 * @param props - номер і назва секції
 */
export function SectionEyebrow({ index, title }: SectionEyebrowProps) {
  return (
    <div className={cx(ui.eyebrow, ui.reveal)} data-build="eyebrow">
      <span className={ui.ix}>{index}</span>
      <span className={ui.ln} />
      {title}
    </div>
  );
}
