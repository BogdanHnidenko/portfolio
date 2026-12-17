import { useCallback, useSyncExternalStore } from 'react';
import { matchesMedia, TOUCH_DEVICE_QUERY } from './media';

/**
 * Стежить за media query і перерендерює компонент, коли результат змінюється.
 * @param query - текст media query
 * @returns true, якщо умова виконується; без matchMedia — false
 */
export function useMediaQuery(query: string): boolean {
  // Стабільна підписка: нова функція на кожен рендер змушувала б React перепідписуватись
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window.matchMedia !== 'function') return () => {};
      // Список, що повідомляє про зміну результату
      const list = window.matchMedia(query);
      list.addEventListener?.('change', onChange);
      return () => list.removeEventListener?.('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => matchesMedia(query));
}

/**
 * Чи це сенсорний пристрій (телефон чи планшет); реагує на підключення миші без перезавантаження.
 * @returns true, якщо основний вказівник — палець
 */
export function useTouchDevice(): boolean {
  return useMediaQuery(TOUCH_DEVICE_QUERY);
}
