import { useEffect, useRef, useState } from 'react';
import { expoOut, formatCount, parseCounter } from './math';

/** Тривалість рахунку, мс. */
export const COUNT_MS = 1400;

/** Коли рахувати: щойно видно, чекати, чи вже. */
export type CounterMode = 'auto' | 'wait' | 'run';

/** Пропси лічильника. */
export interface FxCounterProps {
  /** Рядок зі словника; саме він стоїть в кінці */
  value: string;
  /** Коли запускати; типово — коли елемент наполовину видимий */
  mode?: CounterMode;
}

/**
 * Число, що рахує від нуля до значення зі словника. Останній кадр — точний рядок словника,
 * одиниця виміру набрана дрібніше в `<em>`.
 * @param props - рядок і режим запуску
 * @returns текст лічильника
 */
export function FxCounter({ value, mode = 'auto' }: FxCounterProps) {
  // Обгортка, за якою стежить спостерігач
  const ref = useRef<HTMLSpanElement>(null);
  // Чи увійшов елемент у вʼюпорт (режим auto)
  const [seen, setSeen] = useState(false);
  // Поточне число під час рахунку
  const [current, setCurrent] = useState(0);
  // Значення, для якого рахунок уже завершено
  const [finished, setFinished] = useState(false);
  // Частини рядка або null, якщо числа немає
  const parts = parseCounter(value);
  // Без IntersectionObserver у режимі auto показуємо фінал одразу
  const instant = !parts || (mode === 'auto' && typeof window.IntersectionObserver !== 'function');
  // Чи час рахувати
  const running = !instant && !finished && (mode === 'run' || (mode === 'auto' && seen));
  // Ціль рахунку
  const target = parts?.target ?? 0;

  useEffect(() => {
    // Елемент лічильника
    const element = ref.current;
    if (mode !== 'auto' || !element || typeof window.IntersectionObserver !== 'function') return;
    // Спостерігач за половиною елемента
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setSeen(true);
      },
      { threshold: 0.5 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [mode]);

  useEffect(() => {
    if (!running) return;
    // Запланований кадр
    let frame = 0;
    // Час першого кадру
    let start: number | null = null;
    /**
     * Крок рахунку.
     * @param now - час кадру, мс
     */
    const tick = (now: number) => {
      start ??= now;
      // Частка тривалості
      const t = (now - start) / COUNT_MS;
      if (t >= 1) {
        setFinished(true);
        return;
      }
      setCurrent(target * expoOut(t));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, target]);

  if (!parts) return <span ref={ref}>{value}</span>;
  // Чи показувати фінальний рядок
  const done = instant || finished;
  return (
    <span ref={ref} data-counting={running ? '' : undefined}>
      <span style={{ display: 'inline-block', minWidth: `${parts.number.length}ch` }}>
        {parts.prefix}
        {done ? parts.number : formatCount(parts, current)}
        {parts.suffix}
      </span>
      {parts.unit && <em>{`\u00a0${parts.unit}`}</em>}
    </span>
  );
}
