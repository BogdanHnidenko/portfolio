import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FIELDQUOTE_SCREEN_HEIGHT, FIELDQUOTE_SCREEN_WIDTH, FIELDQUOTE_SCREENS } from '../../data/apps';
import { REDUCED_MOTION_QUERY } from '../../fx/media';
import { useMediaQuery, useTouchDevice } from '../../fx/useMediaQuery';
import { useT } from '../../i18n';
import s from './AssemblyHome.module.scss';

/** Скриншот, який показує і фолбек, і 3D-екран. */
const SCREEN_URL = FIELDQUOTE_SCREENS.center;

/**
 * Чи браузер підтримує WebGL 2 (без нього three.js не запуститься); у jsdom і старих браузерах — false.
 * @returns true, якщо WebGL 2 доступний
 */
function hasWebGl(): boolean {
  return typeof window.WebGL2RenderingContext !== 'undefined';
}

/** Пропси сцени телефона. */
interface WorksPhoneProps {
  /** Додаткова розмітка в кінці сцени (кругла стрілка картки) */
  children?: ReactNode;
}

/**
 * Розмита заглушка екрана для скриншота, що не завантажився; декоративна.
 * @returns блоки «інтерфейсу» під блюром
 */
function BlurredScreen() {
  return (
    <div className={s.blur} aria-hidden="true" data-testid="works-phone-3d-screen-fallback">
      <div className={s.blurTitle} />
      <div />
      <div />
      <div />
    </div>
  );
}

/**
 * Сцена FieldQuote в «Вибраних роботах»: світіння, кільця, тінь-підлога і телефон. Телефон — three.js-модель, що
 * повертається за курсором (окремий чанк); при reduced-motion, на touch, без WebGL, поки чанк вантажиться і при
 * помилці — статична CSS-рамка зі скриншотом у тій самій нейтральній позі. Підпис сцени — `appScreenAlts.center`.
 * @param props - `children` додаються в кінець сцени
 * @returns розмітка сцени
 */
export function WorksPhone({ children }: WorksPhoneProps) {
  // Тексти активної мови: підпис сцени
  const t = useT();
  // Системне «менше руху» і сенсорний пристрій вимикають 3D
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  // Основний вказівник — палець
  const touch = useTouchDevice();
  // Скриншот не завантажився: 3D не монтуємо, фолбек показує заглушку
  const [screenFailed, setScreenFailed] = useState(false);
  // Сцена не змогла стартувати (чанк, контекст): лишається фолбек
  const [sceneFailed, setSceneFailed] = useState(false);
  // Перший кадр 3D відрендерено: можна підміняти фолбек
  const [ready, setReady] = useState(false);
  // Чи 3D взагалі дозволене в цьому середовищі
  const enabled = !reduced && !touch && !screenFailed && !sceneFailed && hasWebGl();
  // Елемент сцени (слухає курсор і задає розмір полотна)
  const hostRef = useRef<HTMLDivElement>(null);
  // Полотно 3D
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!enabled) return;
    // Елементи після монтування
    const canvas = canvasRef.current;
    // Елемент сцени
    const host = hostRef.current;
    if (!canvas || !host) return;
    // Ефект уже прибрано — пізню сцену не створюємо
    let cancelled = false;
    // Запущена сцена для прибирання
    let dispose: (() => void) | null = null;
    import('./phoneScene')
      .then(({ createPhoneScene }) => {
        if (cancelled) return;
        dispose = createPhoneScene({
          canvas,
          host,
          textureUrl: SCREEN_URL,
          onReady: () => {
            if (!cancelled) setReady(true);
          },
          onTextureError: () => {
            if (!cancelled) setScreenFailed(true);
          },
        }).dispose;
      })
      .catch(() => {
        if (!cancelled) setSceneFailed(true);
      });
    return () => {
      cancelled = true;
      dispose?.();
      setReady(false);
    };
  }, [enabled]);

  return (
    <div ref={hostRef} className={s.worksStage} role="img" aria-label={t.appScreenAlts.center} data-asm="fq-stage" data-testid="works-phone-3d">
      <div className={s.glow} aria-hidden="true" />
      <div className={`${s.worksRing} ${s.r1}`} aria-hidden="true" />
      <div className={`${s.worksRing} ${s.r2}`} aria-hidden="true" />
      <div className={s.floor} aria-hidden="true" />
      <div className={s.phoneLayer} data-asm="fq-phone" aria-hidden="true">
        <div className={s.fallback} data-hidden={ready && enabled ? 'true' : 'false'} data-testid="works-phone-3d-fallback">
          <span className={s.edge} />
          <div className={s.face}>
            <div className={s.screen}>
              {screenFailed ? (
                <BlurredScreen />
              ) : (
                <img
                  src={SCREEN_URL}
                  alt=""
                  width={FIELDQUOTE_SCREEN_WIDTH}
                  height={FIELDQUOTE_SCREEN_HEIGHT}
                  decoding="async"
                  onError={() => setScreenFailed(true)}
                />
              )}
              <i className={s.sheen} />
            </div>
          </div>
          <i className={`${s.sideBtn} ${s.vol1}`} />
          <i className={`${s.sideBtn} ${s.vol2}`} />
          <i className={`${s.sideBtn} ${s.power}`} />
        </div>
        {enabled && <canvas ref={canvasRef} className={s.canvas} data-ready={ready ? '' : undefined} aria-hidden="true" data-testid="works-phone-3d-canvas" />}
      </div>
      {children}
    </div>
  );
}
