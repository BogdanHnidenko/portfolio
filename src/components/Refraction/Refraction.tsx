import { useEffect, useId, useState, type RefObject } from 'react';
import { refractionMap, type RefractionSize } from './refractionMap';
import s from './Refraction.module.scss';

/** Ширина екрана, з якої вмикається заломлення. */
const WIDE_QUERY = '(min-width: 901px)';

/** Наскільки сильно край скла зсуває фон (значення scale з макета). */
const DISPLACEMENT_SCALE = -46;

/** Властивість, яку читає ::before скляної капсули (міксин `chrome`). */
const BLUR_PROPERTY = '--glass-blur';

/** Пропси фільтра заломлення. */
export interface RefractionProps {
  /** Скляна капсула, під розмір якої будується фільтр */
  targetRef: RefObject<HTMLElement | null>;
}

/**
 * SVG-фільтр «лінзи» по краю скляної капсули; підставляє його в `--glass-blur` елемента.
 * Лише Chromium (інші приймають синтаксис, але не малюють ефект, тому @supports не годиться) і лише > 900 px;
 * в інших випадках нічого не рендерить і лишається звичайне розмиття.
 * @param props - ref капсули
 */
export function Refraction({ targetRef }: RefractionProps) {
  // Унікальний id фільтра без двокрапок useId, які ламають url(#…)
  const filterId = `refract-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  // Розміри капсули; null — заломлення вимкнене
  const [size, setSize] = useState<RefractionSize | null>(null);

  useEffect(() => {
    // Капсула, за розміром якої стежимо
    const target = targetRef.current;
    if (!target || !('userAgentData' in navigator) || typeof window.matchMedia !== 'function') return;

    /** Перечитує розміри капсули; на вузькому екрані чи для прихованої капсули вимикає заломлення. */
    const measure = () => {
      // Розмір капсули разом з межею
      const width = target.offsetWidth;
      const height = target.offsetHeight; // висота капсули
      if (!window.matchMedia(WIDE_QUERY).matches || width === 0 || height === 0) {
        setSize(null);
        return;
      }
      // Радіус кутів з обчислених стилів
      const radius = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0;
      setSize((prev) => (prev && prev.width === width && prev.height === height && prev.radius === radius ? prev : { width, height, radius }));
    };

    measure();
    // Спостерігач за розміром капсули (мова, шрифти); у старому середовищі його може не бути
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(target);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [targetRef]);

  // Підключаємо фільтр лише коли він уже в DOM, інакше розмиття на мить зникає
  useEffect(() => {
    // Капсула, якій змінюємо розмиття
    const target = targetRef.current;
    if (!target || !size) return;
    target.style.setProperty(BLUR_PROPERTY, `blur(5px) url(#${filterId}) blur(4px) saturate(180%) brightness(0.72)`);
    return () => {
      target.style.removeProperty(BLUR_PROPERTY);
    };
  }, [targetRef, size, filterId]);

  if (!size) return null;

  return (
    <svg className={s.defs} width="0" height="0" aria-hidden="true">
      <filter
        id={filterId}
        x="0"
        y="0"
        width={size.width}
        height={size.height}
        filterUnits="userSpaceOnUse"
        primitiveUnits="userSpaceOnUse"
        colorInterpolationFilters="sRGB"
      >
        <feImage href={refractionMap(size)} x="0" y="0" width={size.width} height={size.height} result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale={DISPLACEMENT_SCALE} xChannelSelector="R" yChannelSelector="B" />
      </filter>
    </svg>
  );
}
