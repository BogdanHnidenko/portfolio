import { useEffect, useRef } from 'react';
import { useT } from '../i18n';
import { INTRO_ATTR, introClock } from './introClock';
import { INTRO_DURATION, INTRO_SKIP_SPEED, introDotPoint, introFrame, introRingStart, type FadeMove, type Point } from './motion/intro';
import s from './WowIntro.module.scss';

/** Скільки чекаємо, поки вау-головна завантажиться, мс; потім інтро пропускається без анімації. */
const READY_TIMEOUT_MS = 1500;

/** Скільки максимум живе оверлей, мс: чекання рушія, інтро й запас; потім він закривається будь-що. */
const SAFETY_MS = 8000;

/** Довжина кометного хвоста крапки, кадрів. */
const TRAIL_LENGTH = 46;

/** Елементи, які інтро проявляє поза власним оверлеєм: селектор → як рахувати їхні значення. */
const BRAND_SELECTOR = '[data-testid="logo-link"]';
// Селектор кнопки гіда, яка з'являється останньою
const GUIDE_SELECTOR = '[data-testid="avatar-toggle"]';

/** Пропси інтро. */
export interface WowIntroProps {
  /** Викликається, коли оверлей треба прибрати з DOM */
  onDone: () => void;
}

/**
 * Застосовує зсув і прозорість до елемента.
 * @param el - елемент або null
 * @param v - прозорість і вертикальний зсув
 */
function fadeMove(el: HTMLElement | null | undefined, v: FadeMove): void {
  if (!el) return;
  el.style.opacity = v.opacity.toFixed(3);
  el.style.transform = `translateY(${v.ty.toFixed(1)}px)`;
}

/**
 * Прибирає інлайн-стилі інтро з елементів.
 * @param els - елементи
 */
function clearStyles(els: (HTMLElement | null | undefined)[]): void {
  for (const el of els) {
    if (!el) continue;
    el.style.opacity = '';
    el.style.transform = '';
    el.style.filter = '';
  }
}

/**
 * Інтро ≈2,2 с (docs/design/wow-motion.md §4): логотип BH, оранжева крапка летить і малює мідну дугу, потім «запалюється» герой,
 * зʼявляються хедер і (останньою) кнопка гіда. Герой і дугу малює рушій вау-головної за тим самим годинником (`introClock`),
 * а цей компонент малює логотип і політ крапки та проявляє хедер і гід. Пропуск: клік, Esc або будь-яка клавіша (прискорення ×7).
 * @param props - обробник завершення
 */
export function WowIntro({ onDone }: WowIntroProps) {
  // Тексти активної мови: підпис пропуску
  const t = useT();
  // Корінь оверлею, логотип і крапка-жар, полотно сліду, кнопка пропуску
  const logoRef = useRef<HTMLDivElement>(null);
  // Крапка-жар біля логотипа
  const emberRef = useRef<HTMLElement>(null);
  // Полотно сліду крапки
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Кнопка пропуску
  const skipRef = useRef<HTMLButtonElement>(null);
  // Швидкість годинника: 1, а після пропуску — INTRO_SKIP_SPEED (у ref, бо її читає цикл кадрів і кнопка)
  const speedRef = useRef(1);
  // Колбек завершення в ref: ефект запускається один раз і не перезапускається від зміни колбека
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    // Елементи оверлею
    const logo = logoRef.current;
    // Крапка-жар після монтування
    const ember = emberRef.current;
    // Полотно після монтування
    const canvas = canvasRef.current;
    // Кнопка пропуску після монтування
    const skipBtn = skipRef.current;
    const ctx = canvas?.getContext('2d') ?? null; // може бути недоступним (jsdom)
    if (!logo || !ember || !canvas || !skipBtn) return;
    // Корінь документа з атрибутом стану інтро
    const html = document.documentElement;
    let raf = 0; // id кадру
    let waited = 0; // скільки вже чекаємо рушій, мс
    let last = performance.now(); // час попереднього кадру
    let trail: Point[] = []; // слід крапки
    let skipTimer = 0; // таймер появи кнопки «пропустити»
    let started = false; // чи пішов відлік
    let finished = false; // чи інтро вже завершено
    // Виміри, що знімаються на старті
    let lw = 0; // ширина логотипа
    let lh = 0; // висота логотипа
    let hb: DOMRect | null = null; // прямокутник логотипа в хедері
    let from: Point = { x: 0, y: 0 }; // старт польоту крапки
    let to: Point = { x: 0, y: 0 }; // кінець польоту крапки
    let dpr = 1; // щільність пікселів полотна
    // Елементи хедера й гіда, які проявляються за таймлайном
    let brand: HTMLElement | null = null;
    // Текст «BH» у хедері
    let brandBh: HTMLElement | null = null;
    // Крапка логотипа в хедері
    let brandDot: HTMLElement | null = null;
    // Навігація
    let nav: HTMLElement | null = null;
    // Праві елементи хедера
    let right: HTMLElement[] = [];
    // Кнопка гіда
    let guide: HTMLElement | null = null;

    /** Збирає елементи хедера й гіда та знімає виміри для польоту. */
    const begin = () => {
      brand = document.querySelector<HTMLElement>(BRAND_SELECTOR);
      brandBh = brand?.querySelector<HTMLElement>('[data-intro="bh"]') ?? null;
      brandDot = brand?.querySelector<HTMLElement>('[data-intro="dot"]') ?? null;
      nav = document.querySelector<HTMLElement>('[data-intro="nav"]');
      right = Array.from(document.querySelectorAll<HTMLElement>('[data-intro="right"] > *'));
      guide = document.querySelector<HTMLElement>(GUIDE_SELECTOR);
      window.scrollTo(0, 0); // інтро стартує з початку сторінки
      const W = window.innerWidth; // ширина вікна
      const H = window.innerHeight; // висота вікна
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const lr = logo.getBoundingClientRect(); // розмір логотипа по центру
      lw = lr.width;
      lh = lr.height;
      logo.style.transform = `translate(${-lw / 2}px,${-lh / 2}px)`;
      const er = ember.getBoundingClientRect(); // положення жару
      from = { x: er.left + er.width / 2, y: er.top + er.height / 2 };
      // Куди логотип летить: його місце в хедері (до появи хедер має розмір, але невидимий)
      hb = (brandBh ?? brand)?.getBoundingClientRect() ?? new DOMRect(W / 2 - lw / 2, 24, lw, lh);
      const r = introClock.ring; // кільце героя
      to = r ? introRingStart(r.cx, r.cy, r.R) : { x: W * 0.72, y: H * 0.3 };
      introClock.t = 0;
      introClock.started = true;
      html.setAttribute(INTRO_ATTR, 'run');
      started = true;
      skipTimer = window.setTimeout(() => skipBtn.setAttribute('data-show', ''), 300);
    };

    /**
     * Малює слід і голову крапки, що летить до початку дуги.
     * @param pos - положення голови або null, коли політ скінчився
     */
    const drawDot = (pos: Point | null) => {
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (!pos) {
        trail = [];
        return;
      }
      trail.push(pos);
      if (trail.length > TRAIL_LENGTH) trail.shift();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 1; i < trail.length; i++) {
        const a = i / trail.length; // частка довжини хвоста: далі від голови — тонше й прозоріше
        ctx.globalAlpha = a * 0.8;
        ctx.lineWidth = 1 + a * 2.4;
        ctx.strokeStyle = '#ffb27a';
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, 36); // світіння голови
      glow.addColorStop(0, 'rgba(255,247,202,1)');
      glow.addColorStop(0.18, 'rgba(255,170,90,.9)');
      glow.addColorStop(1, 'rgba(255,105,41,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    /** Знімає все, що інтро писало в чужі елементи, і закриває оверлей. */
    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      clearStyles([brandBh, brandDot, nav, guide, ...right]);
      html.removeAttribute(INTRO_ATTR);
      introClock.active = false;
      introClock.started = false;
      doneRef.current();
    };

    /**
     * Один кадр: відлік, оверлей, хедер, гід.
     * @param now - час кадру rAF, мс
     */
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 1 / 24); // крок часу, обмежений зверху
      const dtMs = now - last; // реальний крок, мс
      last = now;
      if (!started) {
        // Чекаємо, поки вау-головна змонтується; якщо вона не зʼявилась — без інтро
        waited += dtMs;
        if (introClock.ready) begin();
        else if (waited > READY_TIMEOUT_MS) finish();
        if (!started) return;
      }
      introClock.t = Math.min(introClock.t + dt * speedRef.current, INTRO_DURATION);
      const T = introClock.t; // поточний час інтро
      const f = introFrame(T); // значення на цей момент
      // Логотип по центру → у хедер
      if (hb) {
        const W = window.innerWidth; // ширина вікна
        const H = window.innerHeight; // висота вікна
        const fx = -lw / 2 + (hb.left - W / 2 + lw / 2) * f.logo.fly; // зсув X
        const fy = -lh / 2 + (hb.top - H / 2 + lh / 2) * f.logo.fly; // зсув Y
        const fs = 1 + (hb.width / lw - 1) * f.logo.fly; // масштаб
        logo.style.transform = `translate(${fx}px,${fy}px) scale(${fs})`;
        logo.style.opacity = String(f.logo.opacity);
        logo.style.filter = `blur(${f.logo.blur.toFixed(1)}px)`;
      }
      ember.style.opacity = String(f.ember);
      // Крапка летить до початку дуги
      drawDot(f.flight.fl < 1 && T > 0.3 ? introDotPoint(from, to, f.flight.fl) : null);
      // Хедер
      if (brandBh) brandBh.style.opacity = String(f.brand.opacity);
      if (brandDot) brandDot.style.opacity = f.brand.dot.toFixed(3);
      fadeMove(nav, f.nav);
      right.forEach((el, i) => fadeMove(el, f.right(i)));
      // Гід — останнім
      if (guide) {
        guide.style.opacity = f.guide.opacity.toFixed(3);
        guide.style.transform = `translateY(${f.guide.ty.toFixed(1)}px) scale(${f.guide.scale.toFixed(3)})`;
      }
      skipBtn.style.opacity = String(f.skipOpacity);
      if (T >= INTRO_DURATION) finish();
    };

    /** Пропуск (клік, Esc чи будь-яка клавіша): годинник біжить у ×7 швидше; саму клавішу не перехоплюємо, щоб Tab працював. */
    const skip = () => {
      speedRef.current = INTRO_SKIP_SPEED;
    };

    // Страховка: якщо щось пішло не так, хедер і гід не лишаться схованими довше за інтро з запасом
    const safety = window.setTimeout(finish, SAFETY_MS);
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);
    raf = requestAnimationFrame(frame);
    return () => {
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      window.clearTimeout(safety);
      window.clearTimeout(skipTimer);
      cancelAnimationFrame(raf);
      if (!finished) {
        finished = true;
        clearStyles([brandBh, brandDot, nav, guide, ...right]);
        html.removeAttribute(INTRO_ATTR);
        introClock.started = false;
      }
    };
  }, []);

  return (
    <div className={s.intro} data-testid="wow-intro">
      <canvas ref={canvasRef} className={s.trail} aria-hidden="true" />
      <div ref={logoRef} className={s.logo} aria-hidden="true">
        <span className={s.bh}>BH</span>
        <i ref={emberRef} className={s.ember} />
      </div>
      <button ref={skipRef} type="button" className={s.skip} onClick={() => (speedRef.current = INTRO_SKIP_SPEED)} data-testid="wow-intro-skip">
        {t.fxSkip}
      </button>
    </div>
  );
}
