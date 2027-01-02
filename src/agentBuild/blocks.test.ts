import { afterEach, describe, expect, it, vi } from 'vitest';
import { collectBlocks } from './blocks';

/**
 * Створює прямокутник елемента: jsdom не рахує розкладку.
 * @param left - лівий край
 * @param width - ширина
 * @returns прямокутник висотою 400 px
 */
const rect = (left: number, width: number): DOMRect =>
  ({ left, width, right: left + width, top: 100, bottom: 500, height: 400, x: left, y: 100 }) as DOMRect;

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('collectBlocks: блок застосунків на Work', () => {
  it.each([
    ['комп’ютер', false],
    ['телефон', true],
  ])('%s: рамка обводить лише apps-frame, а ставиться весь apps-card разом із телефонами', (_, phone) => {
    document.body.innerHTML =
      '<main><article data-testid="apps-card"><div data-testid="apps-frame"></div><div data-testid="apps-stage"></div></article></main>';
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return this.getAttribute('data-testid') === 'apps-frame' ? rect(40, 500) : rect(40, 1100);
    });
    const { blocks } = collectBlocks(document.querySelector('main') as HTMLElement, 'work', phone); // кроки збірки
    const card = document.querySelector('[data-testid="apps-card"]'); // увесь блок
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ noun: 'card', x: 40, y: 100, w: 500, h: 400 });
    expect(blocks[0]?.els).toEqual([card]);
    expect(card).toHaveAttribute('data-b');
  });
});
