import { describe, expect, it, vi } from 'vitest';
import { createAvatar } from './createAvatar';

vi.mock('./createAvatar', () => ({ createAvatar: vi.fn() }));

describe('стенд перегляду персонажа', () => {
  it('на сторінці без зображення нічого не створює й не падає', async () => {
    await expect(import('./preview')).resolves.toBeDefined();
    expect(createAvatar).not.toHaveBeenCalled();
  });
});
