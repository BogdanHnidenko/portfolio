import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigationType, type Location, type NavigationType } from 'react-router-dom';
import type { PageId } from '../i18n/types';
import { onReducedMotion, prefersReducedMotion } from '../utils/motionPrefs';
import { pageIdOf, transitionKind, type TransitionKind } from '../utils/pageTransitionKind';
import { clearTilt } from '../utils/pointerFx';

/** Адреса сторінки на екрані й тип навігації, що на неї привела. */
export interface ShownRoute {
  location: Location;
  navigationType: NavigationType;
}

/** Перехід, який ще триває, і сторінка, на яку він веде. */
interface LiveTransition {
  transition: ViewTransition;
  page: PageId | null;
}

/** Атрибут тимчасового `<style>` зі зсувом старої сторінки. */
const OFFSETS_ATTR = 'data-vt-offsets';

/** Прибирає `<style>` зі зсувом, якщо він є. */
function removeOffsets(): void {
  document.head.querySelector(`style[${OFFSETS_ATTR}]`)?.remove();
}

/**
 * Записує правила для псевдоелементів переходу з готовими числами, замінюючи попередні. Саме числами, а не
 * через `var()` у keyframes: значення, записані під час callback, до анімації старого знімка не доходили (AC-17).
 * @param rules - CSS-правила
 */
function writeOffsets(rules: string[]): void {
  removeOffsets();
  // Новий елемент стилів
  const style = document.createElement('style');
  style.setAttribute(OFFSETS_ATTR, '');
  style.textContent = rules.join('\n');
  document.head.append(style);
}

/**
 * Міняє сторінку всередині переходу й записує, наскільки стара стояла від нової: без цього прокручена
 * стара сторінка стрибала б на початок (анімацію груп вимкнено). Зсув задає властивість `translate`, яка
 * складається з `transform` у keyframes і не перекривається ними.
 * Нова сторінка вимірюється не одразу після `swap`, а в наступній задачі: у Chromium на той момент її та
 * прокрутки ще не було, і зсув виходив нульовим (AC-17). Браузер чекає на проміс до знімка нової сторінки.
 * @param main - елемент `<main>`
 * @param swap - оновлює сторінку
 * @returns проміс, що завершується, коли зсув записаний
 */
async function swapAndMeasure(main: HTMLElement | null, swap: () => void): Promise<void> {
  // Положення старої сторінки та її заголовка
  const oldMain = main?.getBoundingClientRect();
  const oldTitle = main?.querySelector('h1')?.getBoundingClientRect(); // заголовок
  swap();
  // Макрозадача настає після мікрозадач, якими React доводить оновлення; rAF тут не підходить — малювання зупинене
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  // Поки чекали, перехід могли прибрати (reduced motion, демонтаж): правила вже нікому не потрібні
  if (!document.documentElement.hasAttribute('data-vt')) return;
  // Положення нової сторінки та її заголовка
  const newMain = main?.getBoundingClientRect();
  const newTitle = main?.querySelector('h1')?.getBoundingClientRect(); // заголовок
  // Правила для цього переходу
  const rules: string[] = [];
  if (oldMain && newMain) {
    // Центр вікна — точка, навколо якої йде 3D
    const middle = window.innerHeight / 2;
    // transform-origin рахується в координатах кожної зі сторінок
    rules.push(
      `::view-transition-old(page) { translate: 0px ${oldMain.top - newMain.top}px; transform-origin: 50% ${middle - oldMain.top}px; }`,
      `::view-transition-new(page) { transform-origin: 50% ${middle - newMain.top}px; }`,
    );
  }
  if (oldTitle && newTitle) {
    rules.push(`::view-transition-old(page-title) { translate: ${oldTitle.left - newTitle.left}px ${oldTitle.top - newTitle.top}px; }`);
  }
  writeOffsets(rules);
}

/** Прибирає з документа атрибути переходу та стилі зсуву. */
function clearTransitionAttributes(): void {
  document.documentElement.removeAttribute('data-transition');
  document.documentElement.removeAttribute('data-vt');
  removeOffsets();
}

/**
 * 3D / паралакс-переходи між вкладками через View Transitions API. Тримає «показану» адресу: між двома
 * різними відомими сторінками вона змінюється всередині `document.startViewTransition`, тож працюють і кліки,
 * і «Назад» / «Вперед». В усіх інших випадках (якір, та сама вкладка, невідома адреса, перше відкриття,
 * reduced motion, браузер без API) показана адреса дорівнює адресі роутера в тому самому рендері.
 * На `<html>` ставить `data-transition` (лишається до наступного переходу) і `data-vt` (лише на час переходу).
 * @param mainRef - посилання на елемент `<main>`
 * @returns адреса й тип навігації сторінки, яку треба малювати
 */
export function useViewTransition(mainRef: RefObject<HTMLElement | null>): ShownRoute {
  // Адреса роутера
  const location = useLocation();
  // Тип останньої навігації
  const navigationType = useNavigationType();
  // Адреса сторінки, яка зараз намальована
  const [shown, setShown] = useState<ShownRoute>({ location, navigationType });
  // Вид переходу від намальованої сторінки до нової
  const kind: TransitionKind | null = shown.location === location ? null : transitionKind(shown.location.pathname, location.pathname);
  // Чи відкладати зміну сторінки до кадру переходу
  const animate = kind !== null && typeof document.startViewTransition === 'function' && !prefersReducedMotion();
  // Найсвіжіша адреса: callback пропущеного переходу теж викликається і не має повернути застарілу
  const latest = useRef<ShownRoute>({ location, navigationType });
  // Перехід, що ще триває
  const live = useRef<LiveTransition | null>(null);

  if (!animate && shown.location !== location) setShown({ location, navigationType });

  useLayoutEffect(() => {
    latest.current = { location, navigationType };
    // Сторінка, на яку веде нова адреса
    const page = pageIdOf(location.pathname);
    if (!animate) {
      // Користувач повернувся, не дочекавшись переходу: той анімував би вже не ту сторінку
      if (live.current && live.current.page !== page) live.current.transition.skipTransition();
      return;
    }
    // Корінь документа з атрибутами переходу
    const html = document.documentElement;
    for (const card of document.querySelectorAll<HTMLElement>('[data-tilting]')) clearTilt(card);
    // Атрибути ставляться до знімка старої сторінки: за ними CSS роздає імена шарам
    html.setAttribute('data-transition', kind);
    html.setAttribute('data-vt', '');
    // Браузер сам обриває попередній перехід, якщо він ще триває
    const transition = document.startViewTransition(() =>
      swapAndMeasure(mainRef.current, () => flushSync(() => setShown(latest.current))),
    );
    // Запис про цей перехід
    const current: LiveTransition = { transition, page };
    live.current = current;

    /** Знімає `data-vt` і стилі зсуву, якщо не почався новіший перехід. */
    const finish = () => {
      if (live.current !== current) return;
      live.current = null;
      html.removeAttribute('data-vt');
      removeOffsets();
    };
    // Обірваний швидким кліком перехід відхиляє проміси — це штатна ситуація, не помилка
    transition.ready.catch(() => undefined);
    transition.updateCallbackDone.catch(() => undefined);
    transition.finished.then(finish, finish);
  }, [location, navigationType, animate, kind, mainRef]);

  // Зменшення руху, увімкнене на льоту, прибирає атрибути; демонтаж теж
  useEffect(() => {
    // Відписка від зміни налаштування
    const off = onReducedMotion(clearTransitionAttributes);
    return () => {
      off();
      clearTransitionAttributes();
    };
  }, []);

  return animate ? shown : { location, navigationType };
}
