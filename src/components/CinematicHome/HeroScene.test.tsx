/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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

describe('ширина контейнера портрета', () => {
  it('піднімає маску лише за ширини page понад 900 px', () => {
    // jsdom не обчислює container queries, тому перевіряємо умову в стилях
    const styles = readFileSync(resolve(process.cwd(), 'src/components/CinematicHome/CinematicHome.module.scss'), 'utf8');
    expect(styles).toMatch(/@container page \(width > 900px\)\s*\{\s*\.photoMask\s*\{\s*transform:\s*translateY\(-5svh\)/);
  });
});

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
