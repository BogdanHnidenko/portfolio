import { describe, expect, it } from 'vitest';
import { pageIdOf, transitionKind } from './pageTransitionKind';

describe('pageIdOf', () => {
  it.each([
    ['/', 'home'],
    ['/work/', 'work'],
    ['/About', 'about'],
    ['/courses', 'ai'],
    ['/nope', null],
  ])('%s → %s', (path, id) => {
    expect(pageIdOf(path)).toBe(id);
  });
});

describe('transitionKind', () => {
  it.each([
    ['/work', '/contact', 'slide-forward'],
    ['/contact', '/ai', 'slide-back'],
    ['/ai', '/about', 'slide-forward'],
    ['/about', '/ai', 'slide-back'],
    ['/', '/about', 'depth-in'],
    ['/ai', '/', 'depth-out'],
    ['/ai', '/courses', null],
    ['/work', '/work', null],
    ['/nope', '/', null],
    ['/work', '/nope', null],
  ])('%s → %s: %s', (from, to, kind) => {
    expect(transitionKind(from, to)).toBe(kind);
  });
});
