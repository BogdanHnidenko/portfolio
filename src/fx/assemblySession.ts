// Коли показувати збірку головної: раз на сесію, лише без «менше руху» і не на дуже вузькому вікні.
import { matchesMedia, REDUCED_MOTION_QUERY } from './media';

/** Ключ sessionStorage: збірку в цій сесії вже показано (окремий від `fx-intro-seen`). */
export const ASSEMBLY_SEEN_KEY = 'fx-assembly-seen';

/** Найменша ширина вікна, на якій збірка йде: нижче агенти закривали б пів екрана, px. */
export const ASSEMBLY_MIN_WIDTH = 560;

/**
 * Чи треба автоматично запускати збірку: перший візит сесії, система не просить менше руху, вікно достатньо широке.
 * Недоступне сховище означає «ні», щоб збірка не поверталась щоразу.
 * @returns true, якщо збірку треба показати
 */
export function shouldPlayAssembly(): boolean {
  try {
    return (
      window.sessionStorage.getItem(ASSEMBLY_SEEN_KEY) === null &&
      !matchesMedia(REDUCED_MOTION_QUERY) &&
      window.innerWidth >= ASSEMBLY_MIN_WIDTH
    );
  } catch {
    return false;
  }
}

/**
 * Позначає, що збірку в цій сесії показано. Недоступне сховище не ламає збірку.
 */
export function markAssemblySeen(): void {
  try {
    window.sessionStorage.setItem(ASSEMBLY_SEEN_KEY, '1');
  } catch {
    // Сховище заборонене: shouldPlayAssembly у такому разі і так не запускає збірку
  }
}
