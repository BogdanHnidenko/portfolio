import { describe, expect, it } from 'vitest';
import {
  ASSEMBLY_AGENTS,
  ASSEMBLY_LENGTH,
  BEATS,
  cameraAt,
  clockSeconds,
  DASH_AT,
  DASH_SEC,
  DASH_STEP,
  HOVER_AMPLITUDE,
  IGNITE_STEP,
  ignitePoint,
  INTRO_HOLD,
  pieceProgress,
  pieceStyleAt,
  stateAt,
  TRAIL_MAX,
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
  viewportH: 900,
};

describe('таймлайн збірки', () => {
  it('має 22 такти й завершується не пізніше 22 с', () => {
    expect(BEATS).toHaveLength(22);
    for (const beat of BEATS) expect(beat.start + beat.dur).toBeLessThanOrEqual(ASSEMBLY_LENGTH);
    expect(ASSEMBLY_LENGTH).toBe(22);
  });

  it('такти одного агента не перетинаються', () => {
    for (const id of ASSEMBLY_AGENTS) {
      // Такти цього агента за часом старту
      const mine = BEATS.filter((b) => b.agent === id).sort((a, b) => a.start - b.start);
      for (let i = 1; i < mine.length; i++) expect(mine[i]!.start).toBeGreaterThanOrEqual(mine[i - 1]!.start + mine[i - 1]!.dur);
    }
  });

  // Вікна, де за таблицею дизайну справді двоє: у дизайні вони записані ширше (2,7–7,8; 8,4–13,5; 14,8–16,9; 17,4–19,7),
  // але між тактами є короткі провали з одним агентом — таблицю не змінюємо, про розбіжність сказано у звіті
  it.each([
    [2.7, 7.2],
    [8.45, 12.4],
    [12.65, 13.5],
    [13.65, 14.6],
    [14.85, 16.5],
    [17.45, 19.0],
    [19.15, 19.7],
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
    expect(s.veil).toBe(1);
    expect(s.blueprint).toBe(0);
    expect(s.pieces[0]![0]!.opacity).toBe('0');
    expect(s.camera).toBe(0);
  });

  // За таблицею дизайну (з поправкою на 2 с інтро) три рамки одночасно є на 5,0 с
  it('на t=5,0 видно щонайменше 3 рамки й агентів, у «Фото» ярлик усередині', () => {
    // Стан у момент, де за таблицею справді три рамки
    const s = stateAt(5.0, LAYOUT);
    expect(s.frames.filter((f) => f.visible).length).toBeGreaterThanOrEqual(3);
    expect(s.agents.filter((a) => a.visible).length).toBeGreaterThanOrEqual(3);
    expect(s.frames[2]!.tagInside).toBe(true);
    expect(s.legend.filter((x) => x === 'on').length).toBeGreaterThanOrEqual(2);
  });

  it('рамка тягнеться: на початку такту обрізана майже повністю, після 0,45 с відкрита', () => {
    const early = stateAt(2.31, LAYOUT).frames[0]!; // кадр одразу після старту
    const full = stateAt(2.3 + 0.5, LAYOUT).frames[0]!; // кадр після розтягування
    expect(early.clipPath).not.toBe(full.clipPath);
    expect(full.opacity).toBe(1);
    expect(full.beat).toBe(0);
  });

  it('наприкінці такту рамка гасне', () => {
    // Останні 0,45 с такту 01 (2,3 + 1,5 = 3,8 с)
    const fading = stateAt(3.7, LAYOUT).frames[0]!;
    expect(fading.opacity).toBeLessThan(1);
    expect(fading.hotOpacity).toBeLessThan(fading.opacity + 1e-9);
  });

  it('каретка є лише в рамці «Текст» поки блок набирається', () => {
    // Такт 02 «Текст»: старт 2,7, набір з 3,15 с
    const typing = stateAt(3.5, LAYOUT).frames[1]!;
    expect(typing.caret).not.toBeNull();
    expect(typing.caret!.h).toBeGreaterThan(0);
    expect(stateAt(3.5, LAYOUT).frames[0]!.caret).toBeNull();
  });

  it('після 22 с панель прибрана, а блоки без інлайн-стилів', () => {
    // Кінцевий стан
    const s = stateAt(ASSEMBLY_LENGTH, LAYOUT);
    expect(s.bar.hidden).toBe(true);
    expect(s.blueprint).toBe(0);
    for (const beat of s.pieces) for (const piece of beat) expect(piece).toEqual({ opacity: '', clipPath: '', transform: '' });
    expect(s.frames.every((f) => !f.visible)).toBe(true);
  });

  it('після 20,8 с панель показує «зібрано», прогрес росте до 1', () => {
    expect(stateAt(20.7, LAYOUT).bar.finished).toBe(false);
    expect(stateAt(20.9, LAYOUT).bar.finished).toBe(true);
    expect(stateAt(11, LAYOUT).bar.progress).toBeCloseTo(0.5, 5);
  });

  it('ключове слово світиться 5,9–7,3 с і не світиться до появи', () => {
    expect(stateAt(5.5, LAYOUT).glow[4]).toBe(0);
    expect(stateAt(6.6, LAYOUT).glow[4]).toBeGreaterThan(0.9);
    expect(stateAt(7.4, LAYOUT).glow[4]).toBe(0);
  });

  it('агент біля правого краю вікна перевертає плашку', () => {
    // Макет, де перша ділянка стоїть біля правого краю
    const edge: AssemblyLayout = { ...LAYOUT, beats: LAYOUT.beats.map((b) => ({ ...b, rect: { ...b.rect, x: 1300 } })) };
    expect(stateAt(3.0, edge).agents[0]!.flip).toBe(true);
    expect(stateAt(3.0, LAYOUT).agents[0]!.flip).toBe(false);
  });

  it('той самий t дає той самий кадр', () => {
    expect(stateAt(7.77, LAYOUT)).toEqual(stateAt(7.77, LAYOUT));
  });
});

describe('допоміжні функції', () => {
  it('годинник рахує секунди до кінця з округленням угору', () => {
    expect(clockSeconds(0)).toBe(22);
    expect(clockSeconds(5.2)).toBe(17);
    expect(clockSeconds(21.9)).toBe(1);
    expect(clockSeconds(25)).toBe(0);
  });

  it('камера їде між кадрами й не повертається вгору', () => {
    expect(cameraAt(0, LAYOUT.shots)).toBe(0);
    expect(cameraAt(4.5, LAYOUT.shots)).toBeGreaterThan(0);
    expect(cameraAt(4.5, LAYOUT.shots)).toBeLessThan(400);
    expect(cameraAt(5, LAYOUT.shots)).toBe(400);
    expect(cameraAt(22, LAYOUT.shots)).toBe(900);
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

describe('інтро: темрява й спалахи агентів', () => {
  it('перші 1,0 с нічого не видно: ні курсорів, ні спалахів, ні панелі, ні креслення, завіса повна', () => {
    for (let t = 0; t < INTRO_HOLD; t += 0.05) {
      // Кадр у темряві
      const s = stateAt(t, LAYOUT);
      expect(s.agents.every((a) => !a.visible), `t=${t.toFixed(2)}`).toBe(true);
      expect(s.sparks.every((sp) => !sp.visible), `t=${t.toFixed(2)}`).toBe(true);
      expect(s.frames.every((f) => !f.visible)).toBe(true);
      expect(s.bar.opacity).toBe(0);
      expect(s.bar.inert).toBe(true);
      expect(s.blueprint).toBe(0);
      expect(s.veil).toBe(1);
    }
  });

  it('точки запалювання — дуга в центрі вікна, збігаються з розрахунком дизайну для 1440 × 900', () => {
    // Очікувані точки з таблиці дизайну
    const expected = [
      [512, 470],
      [616, 440],
      [720, 430],
      [824, 440],
      [928, 470],
    ];
    expected.forEach(([x, y], i) => {
      // Точка агента i
      const p = ignitePoint(i, LAYOUT);
      expect(p.x).toBeCloseTo(x!, 5);
      expect(p.y).toBeCloseTo(y!, 0);
    });
  });

  it('у вузькому вікні крок дуги стискається', () => {
    // Вікно 600 px: крок 0,12 × 600 = 72
    const narrow = { ...LAYOUT, viewportW: 600 };
    expect(ignitePoint(3, narrow).x - ignitePoint(2, narrow).x).toBeCloseTo(72, 5);
  });

  it('агенти спалахують по черзі з кроком 0,16 с, кожен у своїй точці', () => {
    for (let i = 0; i < ASSEMBLY_AGENTS.length; i++) {
      // Момент спалаху агента i
      const ign = INTRO_HOLD + IGNITE_STEP * i;
      expect(stateAt(ign - 0.01, LAYOUT).sparks[i]!.visible).toBe(false);
      // Кадр одразу після спалаху
      const s = stateAt(ign + 0.05, LAYOUT);
      expect(s.sparks[i]!.visible).toBe(true);
      expect(s.sparks[i]!.core.opacity).toBe(1);
      expect(s.sparks[i]!.x).toBeCloseTo(ignitePoint(i, LAYOUT).x, 5);
    }
    // На 1,2 с горять лише двоє перших
    expect(stateAt(1.2, LAYOUT).sparks.map((sp) => sp.visible)).toEqual([true, true, false, false, false]);
  });

  it('на t=1,8 горять усі п’ять спалахів зліва направо, біля кожного видно курсор і ореол тліє на 45 %', () => {
    // Кадр, де всі агенти вже спалахнули, але ще не летять
    const s = stateAt(1.8, LAYOUT);
    expect(s.sparks.every((sp) => sp.visible)).toBe(true);
    expect(s.agents.every((a) => a.visible && a.opacity > 0 && a.on)).toBe(true);
    // Позиції спалахів за порядком агентів
    const xs = s.sparks.map((sp) => sp.x);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    expect(s.sparks[0]!.halo.opacity).toBeCloseTo(0.45, 2);
  });

  it('ядро спалаху росте до 1,8 і спадає до 1, хвиля розходиться й гасне', () => {
    // Момент піку ядра першого агента
    expect(stateAt(INTRO_HOLD + 0.14, LAYOUT).sparks[0]!.core.scale).toBeCloseTo(1.8, 2);
    expect(stateAt(INTRO_HOLD + 0.5, LAYOUT).sparks[0]!.core.scale).toBeCloseTo(1, 2);
    // Хвиля на початку й наприкінці
    expect(stateAt(INTRO_HOLD + 0.01, LAYOUT).sparks[0]!.wave.opacity).toBeGreaterThan(0.8);
    expect(stateAt(INTRO_HOLD + 0.6, LAYOUT).sparks[0]!.wave.opacity).toBe(0);
    expect(stateAt(INTRO_HOLD + 0.55, LAYOUT).sparks[0]!.wave.scale).toBeCloseTo(5.5, 1);
  });

  it('у ривку слід має довжину до 240 px, а після прибуття стягується до нуля', () => {
    // Середина ривка першого агента
    const mid = stateAt(DASH_AT + DASH_SEC / 2, LAYOUT).sparks[0]!;
    expect(mid.trail.len).toBeGreaterThan(0);
    expect(mid.trail.opacity).toBeCloseTo(0.9, 5);
    for (let t = 0; t < 3; t += 0.02) {
      for (const sp of stateAt(t, LAYOUT).sparks) expect(sp.trail.len).toBeLessThanOrEqual(TRAIL_MAX + 1e-9);
    }
    // Текст прилітає о 2,41 с, слід стягується за 0,3 с
    expect(stateAt(DASH_AT + DASH_STEP + DASH_SEC + 0.4, LAYOUT).sparks[1]!.trail.len).toBe(0);
  });

  it('Форма прилітає до кута першої рамки рівно на старті такту 01, Текст і Фото чекають на місці', () => {
    // Агент «Форма» на старті першого такту
    const shape = stateAt(2.3, LAYOUT).agents[0]!;
    expect(shape.x).toBeCloseTo(LAYOUT.beats[0]!.rect.x, 3);
    expect(shape.y).toBeCloseTo(LAYOUT.beats[0]!.rect.y, 3);
    // «Текст» долетів о 2,41 с і висить біля кута своєї ділянки
    const text = stateAt(2.55, LAYOUT).agents[1]!;
    expect(text.visible).toBe(true);
    expect(Math.abs(text.x - LAYOUT.beats[1]!.rect.x)).toBeLessThan(1);
    expect(Math.abs(text.y - LAYOUT.beats[1]!.rect.y)).toBeLessThanOrEqual(HOVER_AMPLITUDE);
    // «Фото» теж
    expect(stateAt(2.9, LAYOUT).agents[2]!.visible).toBe(true);
  });

  it('погойдування обмежене амплітудою, а перехід до першого такту не стрибає', () => {
    // Агент «Текст» перед стартом такту і одразу після нього
    const before = stateAt(2.6999, LAYOUT).agents[1]!;
    // Кадр точно на старті такту
    const after = stateAt(2.7, LAYOUT).agents[1]!;
    expect(Math.abs(before.y - after.y)).toBeLessThan(0.1);
    expect(Math.abs(before.x - after.x)).toBeLessThan(0.1);
    // Тління першого агента до ривка
    for (let t = 1.2; t < DASH_AT; t += 0.02) {
      expect(Math.abs(stateAt(t, LAYOUT).agents[0]!.y - ignitePoint(0, LAYOUT).y)).toBeLessThanOrEqual(HOVER_AMPLITUDE + 1e-9);
    }
  });

  it('Проєкти й Контакти розчиняються наприкінці ривка і зникають до його кінця', () => {
    for (const i of [3, 4]) {
      // Кінець ривка агента i
      const end = DASH_AT + DASH_STEP * i + DASH_SEC;
      // Кадр у кінці ривка, коли агент уже розчиняється
      const mid = stateAt(end - DASH_SEC * 0.2, LAYOUT).agents[i]!;
      expect(mid.opacity).toBeLessThan(1);
      expect(stateAt(end + 0.01, LAYOUT).agents[i]!.visible).toBe(false);
      expect(stateAt(end + 0.01, LAYOUT).sparks[i]!.visible).toBe(false);
    }
    // Далі «Контакти» з'являються за правилом збірки: за 0,45 с до такту (5,6 с)
    expect(stateAt(5.5, LAYOUT).agents[4]!.visible).toBe(true);
  });

  it('панель недоступна до 2,0 с, потім за 0,4 с з’являється зі зсувом 12 → 0 px', () => {
    expect(stateAt(1.99, LAYOUT).bar.inert).toBe(true);
    expect(stateAt(1.99, LAYOUT).bar.show).toBe(false);
    // Початок появи
    const start = stateAt(2.0, LAYOUT).bar;
    expect(start.inert).toBe(false);
    expect(start.show).toBe(true);
    expect(start.shift).toBeCloseTo(12, 5);
    // Кінець появи
    const end = stateAt(2.4, LAYOUT).bar;
    expect(end.opacity).toBeCloseTo(1, 5);
    expect(end.shift).toBeCloseTo(0, 5);
  });

  it('креслення й зерно (завіса) з’являються за 2,0–2,6 с лінійно', () => {
    expect(stateAt(1.99, LAYOUT).blueprint).toBe(0);
    expect(stateAt(2.3, LAYOUT).blueprint).toBeCloseTo(0.5, 5);
    expect(stateAt(2.3, LAYOUT).veil).toBeCloseTo(0.5, 5);
    expect(stateAt(2.6, LAYOUT).veil).toBe(0);
    expect(stateAt(2.6, LAYOUT).blueprint).toBe(1);
  });

  it('при переліті між тактами агент лишає слід до 160 px із прозорістю 0,5', () => {
    // Форма летить від такту 01 (кінець 3,8 с) до такту 04 (старт 4,2 с)
    const fly = stateAt(4.0, LAYOUT).sparks[0]!;
    expect(fly.visible).toBe(true);
    expect(fly.trail.opacity).toBe(0.5);
    expect(fly.trail.len).toBeGreaterThan(0);
    expect(fly.trail.len).toBeLessThanOrEqual(160);
    expect(fly.core.opacity).toBe(0);
  });

  it('після збірки спалахів немає', () => {
    expect(stateAt(ASSEMBLY_LENGTH, LAYOUT).sparks.every((sp) => !sp.visible)).toBe(true);
  });
});
