import { useEffect, useRef, type RefObject } from 'react';
import { useT } from '../../i18n';
import { useSettings } from '../../store/settings';
import { createWowEngine, type WowEngine, type WowMode } from './engine';

/**
 * Запускає рушій на корені вау-головної й тримає його в синхроні з темою та мовою.
 * Рушій створюється при монтуванні (і при зміні режиму), а не при зміні теми — тема лише передається йому.
 * @param rootRef - корінь вау-головної
 * @param mode - режим рушія
 * @param onScene - викликається при зміні активної сцени
 * @returns посилання на рушій (для навігації по сценах)
 */
export function useWowEngine(rootRef: RefObject<HTMLElement | null>, mode: WowMode, onScene: (index: number) => void): RefObject<WowEngine | null> {
  // Тема сторінки
  const theme = useSettings((state) => state.theme);
  // Тексти активної мови: їх зміна перебудовує слова й цифри
  const t = useT();
  // Запущений рушій
  const engineRef = useRef<WowEngine | null>(null);
  // Тема, яку бачив рушій при створенні (для ефекту нижче без зайвих перезапусків)
  const themeAtStart = useRef(theme);
  // Тексти, для яких розмітку вже зібрано
  const seenText = useRef(t);

  useEffect(() => {
    // Корінь після монтування
    const root = rootRef.current;
    if (!root) return;
    engineRef.current = createWowEngine(root, { mode, theme: themeAtStart.current, onScene });
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [rootRef, mode, onScene]);

  useEffect(() => {
    themeAtStart.current = theme;
    engineRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (seenText.current === t) return;
    seenText.current = t;
    engineRef.current?.refresh();
  }, [t]);

  return engineRef;
}
