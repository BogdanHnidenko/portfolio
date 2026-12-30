import { useEffect, useLayoutEffect, type RefObject } from 'react';

/** Активний пункт меню: NavLink ставить йому aria-current. */
const ACTIVE_SELECTOR = 'a[aria-current="page"]';

/**
 * Ставить краплю під активний пункт меню через `left` / `right`. Поки краплі чи пункту не видно
 * (меню приховане на ≤ 900 px, активного пункту немає), крапля ховається (без `data-on`).
 * @param nav - меню, відносно якого рахуються краї
 * @param drop - крапля
 * @param animate - true лише при переході між сторінками; інакше крапля стає на місце без руху
 */
function placeDroplet(nav: HTMLElement, drop: HTMLElement, animate: boolean): void {
  // Пункт, під яким має стояти крапля
  const link = nav.querySelector<HTMLElement>(ACTIVE_SELECTOR);
  if (!link || !link.offsetWidth) {
    delete drop.dataset.on;
    return;
  }
  // Відступи краплі від країв меню
  const left = `${link.offsetLeft}px`;
  const right = `${nav.clientWidth - link.offsetLeft - link.offsetWidth}px`; // від правого краю
  // Чи крапля вже десь стоїть (є звідки їхати)
  const shown = drop.dataset.on !== undefined;
  // Те саме місце: не чіпаємо, щоб не обірвати поточний рух
  if (shown && drop.style.left === left && drop.style.right === right) return;
  if (animate && shown) {
    // Напрямок вирішує, який край біжить першим
    drop.dataset.dir = link.offsetLeft > parseFloat(drop.style.left) ? 'r' : 'l';
    drop.dataset.go = '';
  } else {
    delete drop.dataset.go;
  }
  drop.style.left = left;
  drop.style.right = right;
  drop.dataset.on = '';
}

/**
 * Керує «краплею» десктопного меню: переїжджає з анімацією при зміні сторінки, без анімації — на першому кадрі,
 * при зміні мови, розміру меню та після завантаження шрифтів.
 * @param navRef - десктопне меню
 * @param dropRef - елемент краплі всередині меню
 * @param pathname - поточний шлях
 * @param lang - активна мова (змінює ширину пунктів)
 */
export function useNavDroplet(
  navRef: RefObject<HTMLElement | null>,
  dropRef: RefObject<HTMLElement | null>,
  pathname: string,
  lang: string,
): void {
  useLayoutEffect(() => {
    if (navRef.current && dropRef.current) placeDroplet(navRef.current, dropRef.current, true);
  }, [navRef, dropRef, pathname]);

  useLayoutEffect(() => {
    if (navRef.current && dropRef.current) placeDroplet(navRef.current, dropRef.current, false);
  }, [navRef, dropRef, lang]);

  useEffect(() => {
    // Меню і крапля; у тестовому середовищі чи після демонтажу їх може не бути
    const nav = navRef.current;
    const drop = dropRef.current; // сама крапля
    if (!nav || !drop) return;
    // Чи хук уже прибраний: проміс шрифтів не можна скасувати
    let disposed = false;

    /** Перераховує положення краплі без руху. */
    const snap = () => {
      if (!disposed) placeDroplet(nav, drop, false);
    };

    // Спостерігач за розміром меню (ширина вікна, брейкпоінти); у jsdom його немає
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(snap);
    observer?.observe(nav);
    // Набір шрифтів документа; у jsdom відсутній
    const fonts = document.fonts as FontFaceSet | undefined;
    void fonts?.ready.then(snap);
    fonts?.addEventListener?.('loadingdone', snap);
    return () => {
      disposed = true;
      observer?.disconnect();
      fonts?.removeEventListener?.('loadingdone', snap);
    };
  }, [navRef, dropRef]);
}
