import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { useT } from '../i18n';
import type { PageId } from '../i18n/types';
import { pageTarget, TRANSITION_KINDS, type PageTarget, type TransitionKind } from './transition';

/** Тривалість покриття, мс (ті самі значення в effects.scss). */
export const COVER_MS = 360;
/** Тривалість відкриття, мс. */
export const REVEAL_MS = 420;
/** Запобіжник: шар зникає не пізніше, мс. */
export const SAFETY_MS = 1200;
/** Кадр між зміною маршруту і відкриттям, мс. */
const FRAME_MS = 16;
/** Ширина, до якої сітка пікселів вертикальна, px. */
const NARROW_WIDTH = 900;
/** Найбільша випадкова затримка клітинки, мс. */
const CELL_DELAY_MS = 240;

/** Стан видимого шару. */
interface Layer {
  /** Номер переходу: новий номер перезапускає анімації */
  id: number;
  kind: TransitionKind;
  page: PageId;
  phase: 'cover' | 'reveal';
  /** Точка кліку для кола */
  x: number;
  y: number;
  /** Затримки клітинок для пікселів, мс */
  cells: number[];
}

/**
 * Масштабує й гасить `<main>` для переходу на головну.
 * @param phase - покриття чи відкриття
 * @returns запущена анімація або undefined без `<main>`
 */
function zoomMain(phase: 'cover' | 'reveal'): Animation | undefined {
  // Вміст сторінки
  const main = document.getElementById('main');
  if (!main || typeof main.animate !== 'function') return undefined;
  if (phase === 'cover') {
    return main.animate(
      [
        { transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' },
        { transform: 'scale(0.92)', opacity: 0, filter: 'blur(6px)' },
      ],
      { duration: COVER_MS, easing: 'cubic-bezier(0.7, 0, 0.2, 1)', fill: 'forwards' },
    );
  }
  return main.animate(
    [
      { transform: 'scale(1.06)', opacity: 0 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: REVEAL_MS, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
  );
}

/**
 * Переходи між сторінками: перехоплює клік по внутрішньому посиланню, накриває сторінку,
 * міняє маршрут під покриттям і відкриває. «Назад» / «Вперед» — без шару, лише наближення.
 * Без Web Animations API кліки не чіпає.
 * @param props - чи активні переходи (під час вимкнення ефектів — ні)
 * @returns шар переходу або null
 */
export function FxPageTransition({ active }: { active: boolean }) {
  // Тексти активної мови
  const t = useT();
  // Поточна адреса і тип навігації
  const location = useLocation();
  const navigationType = useNavigationType(); // POP — «Назад» / «Вперед»
  // Навігація роутера
  const navigate = useNavigate();
  // Видимий шар
  const [layer, setLayer] = useState<Layer | null>(null);
  // Ще не виконаний перехід, фаза, номер, таймери й анімація покриття
  const pending = useRef<PageTarget | null>(null);
  const covering = useRef(false); // чи триває покриття
  const counter = useRef(0); // номер переходу
  const timers = useRef<number[]>([]); // усі заплановані кроки
  const cover = useRef<Animation | undefined>(undefined); // покриття головної
  // Актуальні значення для обробників поза рендером
  const latest = useRef({ navigate, pathname: location.pathname });
  // Шлях без кінцевої косої риски: `/work/` і `/work` — одна сторінка
  const pathname = location.pathname.replace(/(.)\/$/, '$1');
  useLayoutEffect(() => {
    latest.current = { navigate, pathname };
  });

  /** Скасовує заплановані кроки й анімацію покриття. */
  const reset = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    cover.current?.cancel();
    cover.current = undefined;
    covering.current = false;
  }, []);

  /** Виконує відкладену навігацію, якщо вона ще є. */
  const flush = useCallback(() => {
    // Ціль переходу
    const target = pending.current;
    pending.current = null;
    // Передумали під час покриття й повернулись на поточну сторінку — без дубля в історії
    if (target) latest.current.navigate(target.to, { replace: target.pathname === latest.current.pathname });
  }, []);

  /**
   * Починає новий перехід.
   * @param target - куди переходимо
   * @param x - точка кліку по горизонталі
   * @param y - точка кліку по вертикалі
   */
  const start = useCallback(
    (target: PageTarget, x: number, y: number) => {
      reset();
      pending.current = target;
      covering.current = true;
      counter.current += 1;
      // Вид переходу за сторінкою призначення
      const kind = TRANSITION_KINDS[target.page];
      // Клітинок у сітці пікселів
      const count = kind === 'pixels' ? (window.innerWidth > NARROW_WIDTH ? 16 * 9 : 8 * 14) : 0;
      // Параметри нового шару
      const next: Layer = {
        id: counter.current,
        kind,
        page: target.page,
        phase: 'cover',
        x,
        y,
        cells: Array.from({ length: count }, () => Math.round(Math.random() * CELL_DELAY_MS)),
      };
      setLayer(next);
      if (kind === 'zoom') cover.current = zoomMain('cover');
      timers.current.push(
        window.setTimeout(() => {
          covering.current = false;
          flush();
          timers.current.push(
            window.setTimeout(() => {
              cover.current?.cancel();
              if (kind === 'zoom') zoomMain('reveal');
              setLayer((current) => current && { ...current, phase: 'reveal' });
            }, FRAME_MS),
            window.setTimeout(() => setLayer(null), FRAME_MS + REVEAL_MS),
          );
        }, COVER_MS),
        window.setTimeout(() => {
          flush();
          reset();
          setLayer(null);
        }, SAFETY_MS),
      );
    },
    [flush, reset],
  );

  useEffect(() => {
    if (!active) return;
    /**
     * Перехоплює клік раніше за роутер (фаза захоплення на document).
     * @param event - клік
     */
    const onClick = (event: MouseEvent) => {
      if (typeof document.documentElement.animate !== 'function') return;
      // Внутрішня ціль або null
      const target = pageTarget(event);
      if (!target) return;
      // Та сама сторінка й переходу немає — лишаємо роутеру
      if (!pending.current && target.pathname === latest.current.pathname) return;
      event.preventDefault();
      if (covering.current) {
        // Під час покриття міняється лише призначення
        pending.current = target;
        setLayer((current) => current && { ...current, page: target.page });
        return;
      }
      start(target, event.clientX, event.clientY);
    };
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      // Ефекти вимикають посеред переходу: переходимо одразу й прибираємо шар
      flush();
      reset();
      setLayer(null);
    };
  }, [active, start, flush, reset]);

  // Запис історії попереднього рендеру: на «Назад» шар прибирається ще під час рендеру
  const [renderedKey, setRenderedKey] = useState(location.key);
  if (renderedKey !== location.key) {
    setRenderedKey(location.key);
    if (navigationType === 'POP') setLayer(null);
  }

  // «Назад» / «Вперед»: незавершений перехід скасовується, нова сторінка наближається без шару
  const handledKey = useRef(location.key);
  useLayoutEffect(() => {
    if (handledKey.current === location.key) return;
    handledKey.current = location.key;
    if (navigationType !== 'POP') return;
    pending.current = null;
    reset();
    if (active) zoomMain('reveal');
  }, [location.key, navigationType, active, reset]);

  if (!layer) return null;
  // Координати кола
  const style = { '--fx-cx': `${layer.x}px`, '--fx-cy': `${layer.y}px` } as CSSProperties;

  return (
    <div
      key={layer.id}
      className="fx-page-transition"
      data-kind={layer.kind}
      data-phase={layer.phase}
      style={style}
      aria-hidden="true"
      data-testid="fx-page-transition"
    >
      {layer.kind === 'shutter' && Array.from({ length: 5 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 40}ms` }} />)}
      {(layer.kind === 'iris' || layer.kind === 'curtain') && <i />}
      {layer.cells.map((delay, i) => (
        <i key={i} style={{ animationDelay: `${delay}ms` }} />
      ))}
      <span className="fx-page-word">{t.fxWords[layer.page]}</span>
    </div>
  );
}
