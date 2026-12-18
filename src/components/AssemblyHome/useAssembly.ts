import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import { clearAssemblyBoot, markAssemblySeen, shouldPlayAssembly } from '../../fx/assemblySession';
import { ASSEMBLY_LENGTH } from '../../fx/motion/assembly';
import { clamp } from '../../fx/motion/ease';
import type { AsmText } from '../../i18n/types';
import { measure, readLayer, renderAt, resetPieces, type LayerView, type Measured } from './assemblyDom';

/** Атрибут на `<html>`: `wait` — чекаємо шрифти, `run` — збірка йде, `leaving` — пропуск (200 мс). CSS ховає й блокує сторінку, поки він стоїть. */
export const ASSEMBLY_ATTR = 'data-assembly';

/** Скільки найдовше чекаємо шрифти перед стартом, мс: без них збірка однаково стартує. */
const FONT_WAIT_MS = 1500;

/** Скільки мс гаснуть креслення, рамки, агенти й панель після пропуску. */
const LEAVE_MS = 200;

/** Найбільший крок часу за кадр, с: у прихованій вкладці час не «перескакує». */
const MAX_FRAME_DT = 0.075;

/** Клавіші, що пропускають збірку (як прокрутка клавіатурою). */
const SKIP_KEYS: readonly string[] = ['Escape', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '];

/** Результат хука: стан збірки і дії. */
export interface AssemblyControls {
  /** Збірка активна: шар і креслення змонтовані */
  playing: boolean;
  paused: boolean;
  /** Сюди AssemblyLayer кладе контейнер шару */
  layerRef: MutableRefObject<HTMLElement | null>;
  skip: () => void;
  togglePause: () => void;
  replay: () => void;
}

/**
 * Керує збіркою головної: чекає шрифти, вимірює сторінку, ганяє rAF-цикл за чистою моделлю (fx/motion/assembly)
 * і прибирає за собою: таймери, слухачі, інлайн-стилі, атрибут на `<html>`.
 * Стартує лише на першому візиті сесії (ключ `fx-assembly-seen`), не при «менше руху» і не на вікні вужчому за 560 px;
 * кнопка «Повторити збірку» ігнорує ключ. Esc, клік, колесо, дотик і клавіші прокрутки пропускають її.
 * @param text - тексти активної мови (підписи рамок); зміна мови перемірює сторінку без скидання часу
 * @returns стан збірки й дії skip/togglePause/replay
 */
export function useAssembly(text: AsmText): AssemblyControls {
  // Чи йде збірка; початкове значення рахується один раз, тож перерендер не запускає її знову
  const [playing, setPlaying] = useState(shouldPlayAssembly);
  // Чи стоїть збірка на паузі (для підписів панелі)
  const [paused, setPaused] = useState(false);
  // Номер запуску: його зміна перезапускає збірку з нуля (кнопка «Повторити»)
  const [runId, setRunId] = useState(0);
  // Контейнер шару збірки (порталу)
  const layerRef = useRef<HTMLElement | null>(null);
  // Пауза для rAF-циклу: читається щокадру без перерендеру
  const pausedRef = useRef(false);
  // Актуальні підписи рамок
  const textRef = useRef(text);
  // Сторінку треба перемірити (resize, зміна мови, шрифти)
  const dirtyRef = useRef(false);
  // Дія «пропустити» поточного запуску
  const skipRef = useRef<() => void>(() => {});

  // Атрибут на <html> ставимо до першого малювання: блоки сторінки лишаються схованими, а гід недоступним
  useLayoutEffect(() => {
    if (!playing) {
      // Збірки не буде: знімаємо чорний стартовий екран з index.html
      clearAssemblyBoot();
      return;
    }
    document.documentElement.setAttribute(ASSEMBLY_ATTR, 'wait');
    // Тепер екран тримає сама збірка (атрибут wait і завіса в шарі), стартовий чорний екран більше не потрібен
    clearAssemblyBoot();
    return () => document.documentElement.removeAttribute(ASSEMBLY_ATTR);
  }, [playing]);

  // Зміна мови міняє підписи й розкладку тексту: перемірюємо на найближчому кадрі
  useEffect(() => {
    textRef.current = text;
    dirtyRef.current = true;
  }, [text]);

  useEffect(() => {
    if (!playing) return;
    markAssemblySeen();
    // Запуск скасовано (розмонтування, StrictMode, перезапуск)
    let cancelled = false;
    // Збірка вже стартувала
    let started = false;
    // Йде пропуск: нові кадри не малюємо
    let leaving = false;
    // Час збірки, с
    let t = 0;
    // Мітка попереднього кадру, мс
    let last = 0;
    // Ідентифікатор rAF
    let raf = 0;
    // Таймер очікування шрифтів
    let fontTimer: ReturnType<typeof setTimeout> | undefined;
    // Таймер завершення пропуску
    let leaveTimer: ReturnType<typeof setTimeout> | undefined;
    let view: LayerView | null = null; // елементи шару
    let measured: Measured | null = null; // виміряна сторінка
    // Позначка, що слухачі додано
    let listening = false;

    /** Малює кадр `t` і, якщо треба, спершу перемірює сторінку. */
    const draw = () => {
      if (!view || !measured) return;
      if (dirtyRef.current) {
        dirtyRef.current = false;
        measured = measure() ?? measured;
      }
      renderAt(view, measured, t, textRef.current, true);
    };

    /**
     * Крок циклу: рухає годинник (на паузі стоїть) і малює кадр; після 20 с завершує збірку.
     * @param now - мітка часу rAF, мс
     */
    const tick = (now: number) => {
      // Крок часу, обмежений зверху
      const dt = clamp((now - last) / 1000, 0, MAX_FRAME_DT);
      last = now;
      if (!pausedRef.current) t += dt;
      if (t >= ASSEMBLY_LENGTH) {
        stopLoop();
        if (measured) resetPieces(measured.elements);
        setPlaying(false);
        return;
      }
      draw();
      raf = requestAnimationFrame(tick);
    };

    /**
     * Пропуск: блоки одразу у фінальному стані, шар гасне за LEAVE_MS, прокрутка лишається де була.
     * Атрибут `leaving` ще 200 мс не пускає кліки в сторінку, щоб клік-пропуск не натиснув посилання під курсором.
     */
    const skip = () => {
      if (leaving || cancelled) return;
      leaving = true;
      stopLoop();
      if (measured) {
        resetPieces(measured.elements);
        for (const kw of measured.keywords) kw?.style.removeProperty('--glow');
      }
      document.documentElement.setAttribute(ASSEMBLY_ATTR, 'leaving');
      layerRef.current?.setAttribute('data-leaving', '');
      if (view?.grid) {
        view.grid.style.transition = `opacity ${LEAVE_MS}ms`;
        view.grid.style.opacity = '0';
      }
      leaveTimer = setTimeout(() => setPlaying(false), LEAVE_MS);
    };

    /**
     * Обробник клавіш: Esc і клавіші прокрутки пропускають збірку, але Пробіл/Enter на кнопках панелі лишаються для самих кнопок.
     * @param event - подія keydown
     */
    const onKey = (event: KeyboardEvent) => {
      if (!SKIP_KEYS.includes(event.key)) return;
      // Подія з панелі керування: крім Esc, це дія кнопки
      const inBar = event.target instanceof Element && event.target.closest('[data-testid="assembly-bar"]');
      if (inBar && event.key !== 'Escape') return;
      skip();
    };

    /**
     * Клік будь-де, крім панелі, пропускає збірку.
     * @param event - подія pointerdown
     */
    const onPointer = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest('[data-testid="assembly-bar"]')) return;
      skip();
    };

    /** Зміна розміру вікна: межі рамок і кадри камери перераховуються, час не скидається. */
    const onResize = () => {
      dirtyRef.current = true;
    };

    /** Зупиняє rAF і знімає слухачі. */
    function stopLoop() {
      cancelAnimationFrame(raf);
      if (!listening) return;
      listening = false;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchmove', skip);
      window.removeEventListener('resize', onResize);
    }

    /** Старт: міряє сторінку, малює кадр 0 і запускає цикл; без розмітки шару збірку тихо пропускає. */
    const begin = () => {
      // Камера починає зверху: вимірювання йде від нульової прокрутки
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      view = layerRef.current ? readLayer(layerRef.current) : null;
      measured = view ? measure() : null;
      if (!view || !measured) {
        setPlaying(false);
        return;
      }
      layerRef.current?.removeAttribute('data-leaving');
      document.documentElement.setAttribute(ASSEMBLY_ATTR, 'run');
      draw();
      listening = true;
      window.addEventListener('keydown', onKey);
      window.addEventListener('pointerdown', onPointer);
      window.addEventListener('wheel', skip, { passive: true });
      window.addEventListener('touchmove', skip, { passive: true });
      window.addEventListener('resize', onResize);
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    /** Старт після шрифтів (або після таймауту); повторний виклик після старту лише перемірює сторінку. */
    const onFonts = () => {
      if (cancelled) return;
      if (started) {
        dirtyRef.current = true;
        return;
      }
      started = true;
      clearTimeout(fontTimer);
      begin();
    };

    skipRef.current = skip;
    // Шрифти: у браузерах без FontFaceSet (і в jsdom) стартуємо одразу
    const fonts = document.fonts;
    if (fonts?.ready) {
      fontTimer = setTimeout(onFonts, FONT_WAIT_MS);
      fonts.ready.then(onFonts, onFonts);
    } else {
      Promise.resolve().then(onFonts);
    }

    return () => {
      cancelled = true;
      clearTimeout(fontTimer);
      clearTimeout(leaveTimer);
      stopLoop();
      if (measured) resetPieces(measured.elements);
      skipRef.current = () => {};
    };
  }, [playing, runId]);

  /** Пропускає збірку (кнопка «Пропустити»). */
  const skip = useCallback(() => skipRef.current(), []);

  /** Ставить збірку на паузу або знімає її; на паузі стоїть годинник, кадр завмирає. */
  const togglePause = useCallback(() => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  }, []);

  /** Повторює збірку з нуля: прокручує нагору, ігнорує ключ сесії; якщо вона вже йде, перезапускає. */
  const replay = useCallback(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    pausedRef.current = false;
    setPaused(false);
    setRunId((id) => id + 1);
    setPlaying(true);
  }, []);

  return { playing, paused, layerRef, skip, togglePause, replay };
}
