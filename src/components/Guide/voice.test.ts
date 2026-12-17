import { describe, expect, it } from 'vitest';
import { bubbleShare, findClip, mouthLevel, type VoiceManifest } from './voice';

// Маніфест із двома записами
const manifest: VoiceManifest = {
  en: {
    'greeting-2': { file: 'voice/en/greeting-2.a.mp3', duration: 2, text: 'What now?' },
    'ai-0': { file: 'voice/en/ai-0.b.mp3', duration: 3, text: 'My agents' },
  },
  ua: {},
};

describe('findClip', () => {
  it('знаходить запис репліки, а для повторного відкриття — останню репліку привітання', () => {
    expect(findClip(manifest, 'en', 'ai', 0, 3, ['My', 'agents'])?.duration).toBe(3);
    expect(findClip(manifest, 'en', 'again', 0, 3, ['What now?'])?.file).toBe('voice/en/greeting-2.a.mp3');
  });

  it('не віддає відсутній чи застарілий звук', () => {
    expect(findClip(manifest, 'ua', 'ai', 0, 3, ['My', 'agents'])).toBeNull();
    expect(findClip(manifest, 'en', 'ai', 0, 3, ['New text'])).toBeNull();
  });
});

describe('bubbleShare і mouthLevel', () => {
  it('ділить тривалість за довжиною бульбашок', () => {
    expect(bubbleShare(['abc', 'a'], 0, 4)).toBe(3000);
    expect(bubbleShare([''], 0, 4)).toBe(0);
  });

  it('тиша закриває рот, гучний звук відкриває не більше ніж на 1', () => {
    expect(mouthLevel(new Uint8Array(8).fill(128))).toBe(0);
    expect(mouthLevel(new Uint8Array(8).fill(148))).toBeGreaterThan(0.5);
    expect(mouthLevel(new Uint8Array(8).fill(255))).toBe(1);
  });
});
