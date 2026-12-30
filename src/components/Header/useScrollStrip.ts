import { useLayoutEffect, type RefObject } from 'react';

/** Допуск (px) для дробових значень прокрутки на HiDPI-екранах. */
const EDGE_TOLERANCE_PX = 1;

/**
 * Позначає атрибутами `data-fade-start` / `data-fade-end`, з якого боку стрічки ще є прихований вміст.
 * @param strip - горизонтально прокручуваний елемент
 */
function markEdges(strip: HTMLElement): void {
  strip.toggleAttribute('data-fade-start', strip.scrollLeft > EDGE_TOLERANCE_PX);
  strip.toggleAttribute('data-fade-end', strip.scrollLeft + strip.clientWidth < strip.scrollWidth - EDGE_TOLERANCE_PX);
}

/**
 * Прокручує стрічку лише по горизонталі так, щоб активний пункт став посередині (сторінка не рухається).
 * @param strip - горизонтально прокручуваний елемент
 */
function centerActive(strip: HTMLElement): void {
  // Пункт поточної сторінки
  const link = strip.querySelector<HTMLElement>('a[aria-current="page"]');
  if (!link) return;
  // Межі стрічки й пункту у вікні
  const box = strip.getBoundingClientRect();
  const item = link.getBoundingClientRect(); // пункт
  // Зсув на різницю центрів; вихід за межі прокрутки браузер обрізає сам
  strip.scrollLeft += item.left - box.left - (box.width - item.width) / 2;
}

/**
 * Веде горизонтальну стрічку вкладок: тримає активний пункт у видимій зоні (після переходу, перезавантаження,
 * зміни ширини, мови чи шрифтів) і оновлює позначки затухання країв.
 * @param stripRef - прокручуваний елемент
 * @param listRef - список пунктів усередині: його розмір змінюється разом із мовою, шрифтом і масштабом тексту
 * @param pathname - поточний шлях
 */
export function useScrollStrip(
  stripRef: RefObject<HTMLElement | null>,
  listRef: RefObject<HTMLElement | null>,
  pathname: string,
): void {
  useLayoutEffect(() => {
    // Стрічка і список пунктів
    const strip = stripRef.current;
    const list = listRef.current; // список
    if (!strip || !list) return;

    /** Повертає активний пункт у видиму зону й оновлює позначки країв. */
    const align = () => {
      centerActive(strip);
      markEdges(strip);
    };
    /** Оновлює позначки країв під час прокрутки стрічки. */
    const onScroll = () => markEdges(strip);

    align();
    strip.addEventListener('scroll', onScroll, { passive: true });
    // Спостерігач за розмірами; у jsdom його немає
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(align);
    observer?.observe(strip);
    observer?.observe(list);
    return () => {
      strip.removeEventListener('scroll', onScroll);
      observer?.disconnect();
    };
  }, [stripRef, listRef, pathname]);
}
