import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '../store/settings';
import type { FxScene } from './scene';

/**
 * Canvas 3D-фону. Чанк three.js вантажиться динамічно лише тут; без WebGL 2, при помилці чанка
 * чи сцени фон просто відсутній, без повідомлень.
 * @param props - чи піднімати фон над заставкою
 */
export function FxCanvas({ overIntro }: { overIntro: boolean }) {
  // Полотно фону
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Запущена сцена
  const sceneRef = useRef<FxScene | null>(null);
  // Чи підтримує браузер WebGL 2; false також після невдалого запуску
  const [supported, setSupported] = useState(() => typeof window.WebGL2RenderingContext !== 'undefined');
  // Чи сцена вже малює (керує плавною появою)
  const [ready, setReady] = useState(false);
  // Активна тема: зміна перефарбовує сцену
  const theme = useSettings((state) => state.theme);
  // Поточний шлях: зміна дає «ривок» камери
  const { pathname } = useLocation();
  // Попередній шлях, щоб перший рендер не смикав камеру
  const previousPath = useRef(pathname);

  useEffect(() => {
    // Елемент полотна після монтування
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Ефект уже прибрано — пізню сцену не створюємо
    let cancelled = false;
    import('./scene')
      .then(({ createScene }) => {
        if (cancelled) return;
        sceneRef.current = createScene(canvas);
        if (sceneRef.current) setReady(true);
        else setSupported(false);
      })
      .catch(() => {
        if (!cancelled) setSupported(false);
      });
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.updateColors();
  }, [theme]);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    sceneRef.current?.kick();
  }, [pathname]);

  if (!supported) return null;
  return (
    <canvas
      ref={canvasRef}
      className={overIntro ? 'fx-canvas fx-canvas-intro' : 'fx-canvas'}
      data-ready={ready ? '' : undefined}
      aria-hidden="true"
      data-testid="fx-canvas"
    />
  );
}
