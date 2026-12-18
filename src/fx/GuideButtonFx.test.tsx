import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GuideButtonFx } from './GuideButtonFx';
import { nextReactDelay, REACT_MIN_MS, REACT_SPREAD_MS } from './guideReact';

describe('nextReactDelay', () => {
  it('завжди між 15 і 20 секундами', () => {
    expect(nextReactDelay(0)).toBe(REACT_MIN_MS);
    expect(nextReactDelay(1)).toBe(REACT_MIN_MS + REACT_SPREAD_MS);
    expect(nextReactDelay(0.5)).toBeGreaterThanOrEqual(15000);
    expect(nextReactDelay(0.5)).toBeLessThanOrEqual(20000);
  });
});

describe('GuideButtonFx', () => {
  /** Кнопка-двійник кнопки гіда в документі. */
  let button: HTMLButtonElement;

  beforeEach(() => {
    vi.useFakeTimers();
    // Мінімальний інтервал 15 с, щоб тест точно знав момент реакції
    vi.spyOn(Math, 'random').mockReturnValue(0);
    button = document.createElement('button');
    button.setAttribute('data-testid', 'avatar-toggle');
    button.setAttribute('aria-expanded', 'false');
    document.body.append(button);
  });

  afterEach(() => {
    button.remove();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('через 15–20 с вмикає реакцію з позою й знімає її через 1,5 с, не чіпаючи aria', () => {
    render(<GuideButtonFx />);
    expect(button.hasAttribute('data-react')).toBe(false);
    act(() => {
      vi.advanceTimersByTime(15001);
    });
    expect(button).toHaveAttribute('data-react');
    expect(button).toHaveAttribute('data-pose', 'smile');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(button.hasAttribute('data-react')).toBe(false);
    expect(button.hasAttribute('data-pose')).toBe(false);
  });

  it('пози змінюються по колу: smile → wave → approve', () => {
    render(<GuideButtonFx />);
    // Поза після кожної з трьох реакцій
    const seen: (string | null)[] = [];
    for (let i = 0; i < 3; i++) {
      act(() => {
        // Від попередньої реакції минуло 1,6 с (крім першої), тож решту інтервалу 15 с дочікуємо точно
        vi.advanceTimersByTime(i === 0 ? 15001 : 13401);
      });
      seen.push(button.getAttribute('data-pose'));
      act(() => {
        vi.advanceTimersByTime(1600);
      });
    }
    expect(seen).toEqual(['smile', 'wave', 'approve']);
  });

  it('поки панель гіда відкрита, реакції пропускаються', () => {
    button.setAttribute('aria-expanded', 'true');
    render(<GuideButtonFx />);
    act(() => {
      vi.advanceTimersByTime(15001);
    });
    expect(button.hasAttribute('data-react')).toBe(false);
  });

  it('при розмонтуванні прибирає свої атрибути', () => {
    // Змонтований декоратор
    const { unmount } = render(<GuideButtonFx />);
    act(() => {
      vi.advanceTimersByTime(15001);
    });
    unmount();
    expect(button.hasAttribute('data-react')).toBe(false);
    expect(button.hasAttribute('data-pose')).toBe(false);
  });
});
