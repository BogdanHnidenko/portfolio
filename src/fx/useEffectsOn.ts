import { useSettings } from '../store/settings';
import { REDUCED_MOTION_QUERY } from './media';
import { useMediaQuery, useTouchDevice } from './useMediaQuery';

/**
 * Ефективний стан ефектів: на сенсорному пристрої завжди вимкнені; інакше вибір користувача, а поки його немає — увімкнені, якщо система не просить менше руху.
 * @returns true, якщо ефекти увімкнені
 */
export function useEffectsOn(): boolean {
  // Збережений вибір або null
  const choice = useSettings((state) => state.effects);
  // Системне налаштування руху
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  // Телефон чи планшет: збережений вибір не діє, але й не змінюється
  const touch = useTouchDevice();
  return !touch && (choice ?? !reduced);
}
