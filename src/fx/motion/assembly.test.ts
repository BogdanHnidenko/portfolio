import { describe, expect, it } from 'vitest';
import {
  ASSEMBLY_AGENTS,
  ASSEMBLY_LENGTH,
  BEATS,
  cameraAt,
  clockSeconds,
  pieceProgress,
  pieceStyleAt,
  stateAt,
  type AssemblyLayout,
} from './assembly';

/** Синтетична сторінка: кожен такт має ділянку, два блоки і по два рядки в кожному; камера з трьох кадрів. */
const LAYOUT: AssemblyLayout = {
  beats: BEATS.map((_, i) => ({
    rect: { x: 100, y: 100 + i * 120, w: 400, h: 100 },
    radius: 14,
    pieces: [
      { x: 110, y: 110 + i * 120, w: 380, h: 40 },
      { x: 110, y: 150 + i * 120, w: 380, h: 40 },
    ],
    lines: [2, 1],
  })),
  shots: [
    [0, 0],
    [5, 400],
    [10, 900],
  ],
  viewportW: 1440,
};

describe('таймлайн збірки', () => {
  it('має 22 такти й завершується не пізніше 20 с', () => {
    expect(BEATS).toHaveLength(22);
    for (const beat of BEATS) expect(beat.start + beat.dur).toBeLessThanOrEqual(ASSEMBLY_LENGTH);
    expect(ASSEMBLY_LENGTH).toBe(20);
  });

  it('такти одного агента не перетинаються', () => {
    for (const id of ASSEMBLY_AGENTS) {
      // Такти цього агента за часом старту
      const mine = BEATS.filter((b) => b.agent === id).sort((a, b) => a.start - b.start);
      for (let i = 1; i < mine.length; i++) expect(mine[i]!.start).toBeGreaterThanOrEqual(mine[i - 1]!.start + mine[i - 1]!.dur);
    }
  });

  // Вікна, де за таблицею дизайну справді двоє: у дизайні вони записані ширше (0,7–5,8; 6,4–11,5; 12,8–14,9; 15,4–17,7),
  // але між тактами є короткі провали з одним агентом — таблицю не змінюємо, про розбіжність сказано у звіті
  it.each([
    [0.7, 5.2],
    [6.45, 10.4],
    [10.65, 11.5],
    [11.65, 12.6],
    [12.85, 14.5],
    [15.45, 17.0],
    [17.15, 17.7],
  ])('у вікні %s–%s с щонайменше двоє агентів працюють одночасно', (from, to) => {
    for (let t = from; t <= to; t += 0.05) {
      // Агенти, у яких такт іде зараз
      const busy = new Set(BEATS.filter((b) => t >= b.start && t < b.start + b.dur).map((b) => b.agent));
      expect(busy.size, `t=${t.toFixed(2)}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('кожен із п’яти агентів має хоча б один такт', () => {
    for (const id of ASSEMBLY_AGENTS) expect(BEATS.some((b) => b.agent === id)).toBe(true);
  });
});

describe('stateAt', () => {
  it('на t=0 рамок немає, панель прихована, блоки ще не з’явились', () => {
    // Стан першого кадру
    const s = stateAt(0, LAYOUT);
    expect(s.frames.every((f) => !f.visible)).toBe(true);
    expect(s.bar.opacity).toBe(0);
    expect(s.pieces[0]![0]!.opacity).toBe('0');
    expect(s.camera).toBe(0);
  });

  // V-1 каже «t = 3,4 с», але за таблицею дизайну на 3,4 с рамок лише дві (Фото закінчується о 3,3 с); три є на 3,0 с
  it('на t=3,0 видно щонайменше 3 рамки й агентів, у «Фото» ярлик усередині', () => {
    // Стан у момент, де за таблицею справді три рамки
    const s = stateAt(3.0, LAYOUT);
    expect(s.frames.filter((f) => f.visible).length).toBeGreaterThanOrEqual(3);
    expect(s.agents.filter((a) => a.visible).length).toBeGreaterThanOrEqual(3);
    expect(s.frames[2]!.tagInside).toBe(true);
    expect(s.legend.filter((x) => x === 'on').length).toBeGreaterThanOrEqual(2);
  });

  it('рамка тягнеться: на початку такту обрізана майже повністю, після 0,45 с відкрита', () => {
    const early = stateAt(0.31, LAYOUT).frames[0]!; // кадр одразу після старту
    const full = stateAt(0.3 + 0.5, LAYOUT).frames[0]!; // кадр після розтягування
    expect(early.clipPath).not.toBe(full.clipPath);
    expect(full.opacity).toBe(1);
    expect(full.beat).toBe(0);
  });

  it('наприкінці такту рамка гасне', () => {
    // Останні 0,45 с такту 01 (0,3 + 1,5 = 1,8 с)
    const fading = stateAt(1.7, LAYOUT).frames[0]!;
    expect(fading.opacity).toBeLessThan(1);
    expect(fading.hotOpacity).toBeLessThan(fading.opacity + 1e-9);
  });

  it('каретка є лише в рамці «Текст» поки блок набирається', () => {
    // Такт 02 «Текст»: старт 0,7, набір з 1,15 с
    const typing = stateAt(1.5, LAYOUT).frames[1]!;
    expect(typing.caret).not.toBeNull();
    expect(typing.caret!.h).toBeGreaterThan(0);
    expect(stateAt(1.5, LAYOUT).frames[0]!.caret).toBeNull();
  });

  it('після 20 с панель прибрана, а блоки без інлайн-стилів', () => {
    // Кінцевий стан
    const s = stateAt(ASSEMBLY_LENGTH, LAYOUT);
    expect(s.bar.hidden).toBe(true);
    expect(s.blueprint).toBe(0);
    for (const beat of s.pieces) for (const piece of beat) expect(piece).toEqual({ opacity: '', clipPath: '', transform: '' });
    expect(s.frames.every((f) => !f.visible)).toBe(true);
  });

  it('після 18,8 с панель показує «зібрано», прогрес росте до 1', () => {
    expect(stateAt(18.7, LAYOUT).bar.finished).toBe(false);
    expect(stateAt(18.9, LAYOUT).bar.finished).toBe(true);
    expect(stateAt(10, LAYOUT).bar.progress).toBeCloseTo(0.5, 5);
  });

  it('ключове слово світиться 3,9–5,3 с і не світиться до появи', () => {
    expect(stateAt(3.5, LAYOUT).glow[4]).toBe(0);
    expect(stateAt(4.6, LAYOUT).glow[4]).toBeGreaterThan(0.9);
    expect(stateAt(5.4, LAYOUT).glow[4]).toBe(0);
  });

  it('агент біля правого краю вікна перевертає плашку', () => {
    // Макет, де перша ділянка стоїть біля правого краю
    const edge: AssemblyLayout = { ...LAYOUT, beats: LAYOUT.beats.map((b) => ({ ...b, rect: { ...b.rect, x: 1300 } })) };
    expect(stateAt(1.0, edge).agents[0]!.flip).toBe(true);
    expect(stateAt(1.0, LAYOUT).agents[0]!.flip).toBe(false);
  });

  it('той самий t дає той самий кадр', () => {
    expect(stateAt(7.77, LAYOUT)).toEqual(stateAt(7.77, LAYOUT));
  });
});

describe('допоміжні функції', () => {
  it('годинник рахує секунди до кінця з округленням угору', () => {
    expect(clockSeconds(0)).toBe(20);
    expect(clockSeconds(5.2)).toBe(15);
    expect(clockSeconds(19.9)).toBe(1);
    expect(clockSeconds(25)).toBe(0);
  });

  it('камера їде між кадрами й не повертається вгору', () => {
    expect(cameraAt(0, LAYOUT.shots)).toBe(0);
    expect(cameraAt(4.5, LAYOUT.shots)).toBeGreaterThan(0);
    expect(cameraAt(4.5, LAYOUT.shots)).toBeLessThan(400);
    expect(cameraAt(5, LAYOUT.shots)).toBe(400);
    expect(cameraAt(20, LAYOUT.shots)).toBe(900);
    expect(cameraAt(3, [])).toBe(0);
  });

  it('прогрес блоків одного такту зсунутий за індексом', () => {
    // Такт «Форма»
    const beat = BEATS[0]!;
    expect(pieceProgress(beat, 1, 1)).toBeLessThan(pieceProgress(beat, 0, 1));
  });

  it('стиль блоку: до появи невидимий, після — порожній, посередині за варіантом агента', () => {
    expect(pieceStyleAt('shape', 0, 1, false).opacity).toBe('0');
    expect(pieceStyleAt('shape', 1, 1, false)).toEqual({ opacity: '', clipPath: '', transform: '' });
    expect(pieceStyleAt('shape', 0.5, 1, false).clipPath).toContain('inset(');
    expect(pieceStyleAt('photo', 0.5, 1, false).clipPath).toContain('circle(');
    expect(pieceStyleAt('photo', 0.5, 1, true).transform).toBe('');
    expect(pieceStyleAt('projects', 0.5, 1, false).transform).toContain('translateY');
    expect(pieceStyleAt('contacts', 0.5, 1, false).transform).toContain('scale');
    expect(pieceStyleAt('text', 0.5, 2, false).clipPath).toContain('polygon(');
    expect(pieceStyleAt('text', 0.5, 0, false).clipPath).toContain('130%');
  });
});
