import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PHOTO_MASK_SRC } from '../../data/contacts';
import { HeroScene } from './HeroScene';

/** Підроблене зображення: тест сам вирішує, чим закінчиться завантаження маски. */
class FakeImage {
  static last: FakeImage | null = null; // останній створений екземпляр
  onload: (() => void) | null = null; // успіх
  onerror: (() => void) | null = null; // невдача
  src = ''; // адреса
  /** Запамʼятовує себе для тесту. */
  constructor() {
    FakeImage.last = this;
  }
}

/**
 * Монтує перший екран із підробленим Image.
 * @returns рамка фото з атрибутом стану маски та функція демонтажу
 */
function setup() {
  vi.stubGlobal('Image', FakeImage);
  // Змонтована сцена
  const view = render(
    <MemoryRouter>
      <HeroScene />
    </MemoryRouter>,
  );
  // Рамка з маскою — батько фото
  const mask = screen.getByTestId('home-photo').firstElementChild as HTMLElement;
  return { mask, unmount: view.unmount };
}

afterEach(() => vi.unstubAllGlobals());

describe('маска вирізу фото', () => {
  it.each([
    ['ready', 'onload'],
    ['error', 'onerror'],
  ] as const)('стан %s після події %s', (status, event) => {
    // Оточення
    const { mask } = setup();
    expect(mask).toHaveAttribute('data-cutout', 'loading');
    expect(FakeImage.last?.src).toBe(PHOTO_MASK_SRC);
    act(() => FakeImage.last?.[event]?.());
    expect(mask).toHaveAttribute('data-cutout', status);
  });

  it('після демонтажу знімає обробники', () => {
    // Оточення
    const { unmount } = setup();
    unmount();
    expect(FakeImage.last?.onload).toBeNull();
    expect(FakeImage.last?.onerror).toBeNull();
  });
});
