import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useScrub, type ScrubModule } from '../../fx/useScrub';
import { cx } from '../../utils/cx';
import { ArrowUpRightIcon } from '../icons/Icons';
import { RouteLink } from '../RouteLink/RouteLink';
import s from './CinematicHome.module.scss';

/** Пропси картки треку робіт. */
export interface WorkCardProps {
  /** Адреса посилання */
  to: string;
  testId: 'home-work-tile' | 'home-ai-tile';
  /** Мітка з номером «01 · …» */
  index: string;
  title: string;
  text: string;
  /** Чи це картка AI (синя) */
  ai?: boolean;
  /** Модуль прокрутки для появи картки в стовпчику (null — у закріпленому треку) */
  scrub: ScrubModule | null;
  /** Низ картки: метрика чи скриншоти */
  children: ReactNode;
}

/**
 * Картка роботи кіно-режиму. У стовпчику (вузький екран) виїжджає з нахилом за прокруткою.
 * @param props - адреса, тексти й вміст
 * @returns картка-посилання
 */
export function WorkCard({ to, testId, index, title, text, ai = false, scrub, children }: WorkCardProps) {
  // Картка; її ж положення запускає появу в стовпчику
  const ref = useRef<HTMLSpanElement>(null);

  /**
   * Картка-посилання навколо мітки-якоря.
   * @returns елемент картки або null
   */
  const card = () => ref.current?.parentElement ?? null;

  useScrub(scrub, ref, { start: 'top 95%', end: 'top 60%' }, (progress) => {
    // Картка, яку нахиляємо
    const element = card();
    if (element) element.style.transform = `perspective(1200px) rotateX(${18 * (1 - progress)}deg) translateY(${60 * (1 - progress)}px)`;
  });

  // Без власної прокрутки стиль картки задає трек
  useLayoutEffect(() => {
    // Картка на момент монтування
    const element = ref.current?.parentElement;
    return () => element?.removeAttribute('style');
  }, [scrub]);

  return (
    <RouteLink className={cx(s.workCard, ai && s.workAi)} to={to} data-card="" data-fx-cursor="open" data-testid={testId}>
      <span ref={ref} className={s.idx}>
        {index}
      </span>
      <span className={s.arr} aria-hidden="true" data-fx-magnet-el="">
        <ArrowUpRightIcon />
      </span>
      <h2 className={s.cardH}>{title}</h2>
      <p className={s.cardP}>{text}</p>
      {children}
    </RouteLink>
  );
}
