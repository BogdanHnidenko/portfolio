import { useSyncExternalStore } from 'react';
import { useSettings } from '../store/settings';
import { matchesMedia, REDUCED_MOTION_QUERY } from './media';

/**
 * Підписується на зміну системного «менше руху».
 * @param onChange - викликається при зміні
 * @returns функція відписки
 */
function subscribe(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  // Список, що повідомляє про зміну налаштування
  const list = window.matchMedia(REDUCED_MOTION_QUERY);
  list.addEventListener?.('change', onChange);
  return () => list.removeEventListener?.('change', onChange);
}

/**
 * Ефективний стан ефектів: вибір користувача, а поки його немає — увімкнені, якщо система не просить менше руху.
 * @returns true, якщо ефекти увімкнені
 */
export function useEffectsOn(): boolean {
  // Збережений вибір або null
  const choice = useSettings((state) => state.effects);
  // Системне налаштування руху
  const reduced = useSyncExternalStore(subscribe, () => matchesMedia(REDUCED_MOTION_QUERY));
  return choice ?? !reduced;
}
