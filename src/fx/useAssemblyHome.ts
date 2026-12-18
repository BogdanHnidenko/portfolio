import { useEffectsOn } from './useEffectsOn';

/**
 * Чи вміє браузер малювати на Canvas 2D: ознака сучасного браузера, за якою головна вмикає режим «збирають агенти»
 * (так було й у попередньої вау-головної; без нього лишається спокійна bento-сітка).
 * @returns true, якщо контекст полотна доступний
 */
export function canvasSupported(): boolean {
  return typeof window.CanvasRenderingContext2D !== 'undefined';
}

/**
 * Чи показувати головну в темному режимі «збирають п'ять агентів»: ефекти ввімкнені (не touch, не reduced-motion, вибір користувача)
 * і браузер уміє Canvas 2D. Інакше головна — bento-сітка без збірки.
 * @returns true, якщо головна рендериться як AssemblyHome
 */
export function useAssemblyHomeOn(): boolean {
  // Чи ввімкнені ефекти
  const effects = useEffectsOn();
  return effects && canvasSupported();
}
