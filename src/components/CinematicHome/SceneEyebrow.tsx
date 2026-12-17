import ui from '../../styles/ui.module.scss';

/**
 * Надзаголовок сцени: номер, риска і назва.
 * @param props - номер сцени і назва
 * @returns рядок надзаголовка
 */
export function SceneEyebrow({ index, title }: { index: string; title: string }) {
  return (
    <div className={ui.eyebrow}>
      <span className={ui.ix}>{index}</span>
      <span className={ui.ln} />
      {title}
    </div>
  );
}
