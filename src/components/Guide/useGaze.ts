import { useEffect, type RefObject } from 'react';
import type { AvatarHandle } from '../../avatar/createAvatar';
import { FINE_POINTER_QUERY, matchesMedia } from '../../fx/media';

/** Напрям погляду на меню тем (ліворуч і трохи вниз). */
const MENU_GAZE = { x: -0.6, y: -0.2 };

/**
 * Веде погляд персонажа за мишею; на сенсорних пристроях він дивиться прямо.
 * @param avatar - персонаж або null
 * @param canvasRef - canvas, відносно центру якого рахується напрям
 * @param onMenu - чи показане меню: тоді персонаж спершу дивиться на нього
 */
export function useGaze(avatar: AvatarHandle | null, canvasRef: RefObject<HTMLCanvasElement>, onMenu: boolean): void {
  useEffect(() => {
    if (!avatar) return;
    if (!matchesMedia(FINE_POINTER_QUERY)) {
      avatar.lookAt(0, 0);
      return;
    }
    avatar.lookAt(onMenu ? MENU_GAZE.x : 0, onMenu ? MENU_GAZE.y : 0);

    /**
     * Переводить положення вказівника в межі −1..1.
     * @param event - рух вказівника
     */
    const onMove = (event: PointerEvent) => {
      // Положення canvas зараз
      const box = canvasRef.current?.getBoundingClientRect();
      if (!box || !box.width || !box.height) return;
      // Горизонтальне зміщення від центру в половинах ширини
      const x = (event.clientX - box.left - box.width / 2) / (box.width / 2);
      // Вертикальне зміщення; вісь y спрямована вгору
      const y = (box.top + box.height / 2 - event.clientY) / (box.height / 2);
      avatar.lookAt(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    return () => document.removeEventListener('pointermove', onMove);
  }, [avatar, canvasRef, onMenu]);
}
