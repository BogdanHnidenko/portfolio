import { useEffect, useState, type RefObject } from 'react';
import type { AvatarHandle } from '../../avatar/createAvatar';
import { matchesMedia } from '../../fx/media';
import { SHEET_QUERY } from './media';

/** Скільки чекати на модуль персонажа, перш ніж лишити тільки текст, мс. */
export const LOAD_TIMEOUT_MS = 8000;
/** Затримка виходу персонажа від відкриття панелі, мс: збоку і в нижній шторці. */
const ENTER_DELAY_SIDE_MS = 360;
const ENTER_DELAY_SHEET_MS = 300; // шторка виїжджає швидше

/** Стан персонажа. */
export interface Character {
  /** `fallback` — без малюнка: немає Canvas 2D, помилка чи надто довге завантаження */
  status: 'loading' | 'ready' | 'fallback';
  /** Керування анімацією, коли персонаж готовий */
  avatar: AvatarHandle | null;
  /** Скільки ще чекати з виходом, щоб панель встигла виїхати, мс */
  enterDelay: number;
  /** Малюнок прощальної пози вже декодований, тож прощання можна показати */
  canWave: boolean;
}

/**
 * Заздалегідь декодує малюнок, щоб персонаж не виходив порожнім.
 * @param source - адреса зображення
 * @returns проміс готовності
 * @throws Error якщо зображення не декодується
 */
async function preload(source: string): Promise<void> {
  // Тимчасове зображення лише для кешу браузера
  const image = new Image();
  image.src = source;
  // У старих браузерах decode немає — тоді малюнок просто з'явиться пізніше
  await image.decode?.();
}

/**
 * Лениво вантажить модуль персонажа (окремий чанк разом із малюнками), створює його на canvas і звільняє при демонтажі.
 * @param canvasRef - canvas, змонтований разом із панеллю
 * @returns стан, керування і затримка виходу
 */
export function useCharacter(canvasRef: RefObject<HTMLCanvasElement>): Character {
  // Поточний стан персонажа
  const [character, setCharacter] = useState<Character>({ status: 'loading', avatar: null, enterDelay: 0, canWave: false });

  useEffect(() => {
    // Canvas панелі
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Момент відкриття панелі
    const openedAt = performance.now();
    let cancelled = false; // панель закрита або вже перейшли на текст
    let avatar: AvatarHandle | null = null; // створений екземпляр

    /** Лишає розмову без малюнка й звільняє все, що встигли створити. */
    const fail = () => {
      cancelled = true;
      clearTimeout(timer);
      avatar?.dispose();
      avatar = null;
      setCharacter({ status: 'fallback', avatar: null, enterDelay: 0, canWave: false });
    };
    // Межа очікування
    const timer = setTimeout(fail, LOAD_TIMEOUT_MS);
    canvas.addEventListener('error', fail);

    Promise.all([import('../../avatar/createAvatar'), import('../../avatar/gestures')])
      .then(async ([{ createAvatar }, { portraits }]) => {
        await preload(portraits.idle);
        if (cancelled) return;
        avatar = createAvatar(canvas);
        if (!avatar) {
          fail();
          return;
        }
        clearTimeout(timer);
        avatar.start();
        // Затримка виходу в поточній розкладці
        const delay = matchesMedia(SHEET_QUERY) ? ENTER_DELAY_SHEET_MS : ENTER_DELAY_SIDE_MS;
        setCharacter({ status: 'ready', avatar, enterDelay: Math.max(0, delay - (performance.now() - openedAt)), canWave: false });
        // Прощальна поза має бути готова ще до закриття; без неї гід закриється без прощання
        avatar.preload('bye').then(
          () => {
            if (!cancelled) setCharacter((current) => ({ ...current, canWave: true }));
          },
          () => {},
        );
      })
      .catch(() => {
        // Помилка імпорту чи малюнка: гід говорить текстом без повідомлення про помилку
        if (!cancelled) fail();
      });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      canvas.removeEventListener('error', fail);
      avatar?.stop();
      avatar?.dispose();
    };
  }, [canvasRef]);

  return character;
}
