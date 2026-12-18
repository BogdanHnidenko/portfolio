import { REDUCED_MOTION_QUERY } from '../../fx/media';
import { useMediaQuery } from '../../fx/useMediaQuery';
import { WowScenes } from './WowScenes';

/**
 * Вау-головна: шість сцен зі світловою дугою, що їх веде прокручування (docs/design/wow-motion).
 * Реагує на `prefers-reduced-motion` у живому режимі: при ньому сцени йдуть статично, без рушія руху
 * (зміна режиму перемонтовує розмітку, тож інлайн-стилі рушія не залишаються).
 * Підключається лінивим чанком із HomePage.
 * @returns сторінка головної
 */
export function WowHome() {
  // Чи система просить менше руху
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  return <WowScenes key={reduced ? 'classic' : 'wow'} mode={reduced ? 'classic' : 'wow'} />;
}

export default WowHome;
