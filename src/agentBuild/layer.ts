/**
 * Шар збірки: рамки, галочки, курсори агентів і капсула з кнопкою «Пропустити». Уся картина є функцією часу
 * `render(t)`; React сюди не заглядає, тому кадри не викликають перемальовування компонентів.
 */
import type { BuildText, PageId } from '../i18n/types';
import { collectBlocks, type Block } from './blocks';
import { FLY_MS, LEAD_MS, clamp, easeInOut, easeOut, mix, stepMs, totalMs } from './timeline';
import s from './Build.module.scss';

/** Ширина, з якої вважаємо екран телефоном (як брейкпоінт `phone`). */
const PHONE_MAX_WIDTH = 720;

/** Агенти конвеєра; на телефоні QA немає. */
type Agent = 'design' | 'frontend' | 'qa';

/** Підписи агентів (не перекладаються). */
const AGENT_NAMES: Readonly<Record<Agent, string>> = { design: 'Design', frontend: 'Frontend', qa: 'QA' };

/** Точка на екрані. */
interface Point {
  x: number;
  y: number;
}

/** Прямокутник уже намальованого підпису. */
interface TagBox extends Point {
  w: number;
}

/** Готова збірка сторінки. */
export interface Build {
  /** Тривалість, мс */
  total: number;
  /** Малює кадр для моменту t (мс від старту) */
  render: (t: number) => void;
  /** Прибирає шар і inline-стилі; `fadeMs > 0` — з проявленням */
  finish: (fadeMs: number) => void;
}

/** Галочка QA. */
const CHECK_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

/** Стрілка курсора. */
const CURSOR_SVG =
  '<svg viewBox="0 0 20 20"><path d="M1 1l6.2 17 2.6-7.2L17 8.2z" fill="var(--c)" stroke="var(--ln)" stroke-width="1.2" stroke-linejoin="round"/></svg>';

/**
 * Створює елемент шару. Розмітка тут лише стала (SVG, порожні вузли), даних користувача в ній немає.
 * @param className - клас
 * @param markup - стала внутрішня розмітка
 * @param decorative - чи приховати від скрінрідера
 * @returns новий div
 */
function node(className: string | undefined, markup = '', decorative = true): HTMLDivElement {
  // Новий вузол
  const el = document.createElement('div');
  el.className = className ?? '';
  el.innerHTML = markup;
  if (decorative) el.setAttribute('aria-hidden', 'true');
  return el;
}

/**
 * Знімає inline-стилі, які ставила збірка, не чіпаючи стилів React.
 * @param el - елемент сторінки
 */
function release(el: HTMLElement): void {
  for (const property of ['opacity', 'translate', 'rotate', 'pointer-events']) el.style.removeProperty(property);
  el.removeAttribute('data-building');
}

/**
 * Готує збірку: знаходить видимі блоки, міряє їх і додає шар у корінь застосунку.
 * @param root - корінь застосунку
 * @param page - сторінка
 * @param text - тексти збірки активною мовою
 * @returns збірка або null, якщо збирати нічого
 */
export function createBuild(root: HTMLElement, page: PageId, text: BuildText): Build | null {
  const main = root.querySelector<HTMLElement>('main'); // сторінка
  if (!main) return null;
  const width = window.innerWidth; // розмір екрана
  // Висота вікна в пікселях
  const height = window.innerHeight;
  const phone = width <= PHONE_MAX_WIDTH; // спрощений вигляд
  // Власна поява всієї сторінки не має зіграти вдруге
  main.firstElementChild?.setAttribute('data-b', '');
  const { blocks, tail } = collectBlocks(main, page, phone); // кроки і краєчки
  const count = blocks.length; // кількість кроків
  if (!count) return null;

  const footer = root.querySelector<HTMLElement>('[data-testid="site-footer"]'); // футер проявляється наприкінці
  const agents: Agent[] = phone ? ['design', 'frontend'] : ['design', 'frontend', 'qa']; // учасники
  const total = totalMs(count); // тривалість
  const step = stepMs(count, agents.length); // крок
  const limit = height - (phone ? 92 : 96); // нижня межа для курсорів

  // Пункт «AI» у меню: звідти агенти вилітають і туди повертаються
  const link = Array.from(root.querySelectorAll<HTMLElement>('[data-testid="nav-link-ai"],[data-testid="mnav-link-ai"]'))
    .map((el) => el.getBoundingClientRect())
    .find((rect) => rect.width > 0) ?? { left: width / 2, top: 0, width: 60, height: 40 };
  const home: Point = { x: clamp(link.left + link.width / 2, 30, width - 30), y: link.top + link.height / 2 }; // точка виходу

  const layer = node(s.layer, '', false); // шар
  layer.dataset.testid = 'agent-build';
  layer.style.top = `${window.scrollY}px`;
  layer.style.height = `${height}px`;
  if (phone) layer.dataset.phone = '';
  const veil = node(s.veil); // затемнення під капсулою на телефоні
  if (phone) layer.append(veil);

  // Рамка, підпис розміру й галочка кожного блоку
  const parts = blocks.map((block) => {
    const frame = node(s.frame, '<i></i><i></i><i></i><i></i>'); // рамка з ручками
    frame.style.borderRadius = `${block.radius}px`;
    // Підпис розміру рамки, наприклад «646 × 600»
    const size = node(s.size);
    frame.append(size);
    return { block, frame, size, check: node(s.check, CHECK_SVG) };
  });
  layer.append(...parts.map((p) => p.frame), ...parts.map((p) => p.check));

  const ring = node(s.ring); // кільце на «AI»
  Object.assign(ring.style, { left: `${link.left}px`, top: `${link.top}px`, width: `${link.width}px`, height: `${link.height}px` });
  layer.append(ring);

  // Курсори: Design доданий останнім, тож лежить зверху
  const cursors = [...agents].reverse().map((agent) => {
    const el = node(s.cursor, `${CURSOR_SVG}<div class="${s.tag}"><b></b><span></span></div>`); // курсор з підписом
    el.dataset.agent = agent;
    el.dataset.testid = `agent-build-cursor-${agent}`;
    const tag = el.lastElementChild as HTMLDivElement; // капсула
    (tag.firstElementChild as HTMLElement).textContent = AGENT_NAMES[agent];
    layer.append(el);
    return { agent, order: agents.indexOf(agent), el, tag, status: tag.lastElementChild as HTMLElement };
  });

  const dock = node(s.dock, '', false); // капсула знизу
  dock.dataset.testid = 'agent-build-dock';
  const label = document.createElement('span'); // назва процесу
  label.textContent = phone ? text.dockShort : text.dock;
  // Лічильник кроків у форматі «3/7»
  const counter = document.createElement('span');
  counter.className = s.count ?? '';
  const button = document.createElement('button'); // «Пропустити»
  button.type = 'button';
  button.className = s.skip ?? '';
  button.dataset.testid = 'agent-build-skip';
  button.textContent = text.skip;
  dock.append(label, counter, button);
  layer.append(dock);
  root.append(layer);
  const dockWidth = dock.getBoundingClientRect().width; // для обходу капсули підписами
  for (const el of blocks.flatMap((block) => block.els)) el.setAttribute('data-building', '');

  /**
   * Правий нижній кут блоку.
   * @param block - блок
   * @returns точка
   */
  const corner = (block: Block): Point => ({ x: block.x + block.w, y: block.y + block.h });
  /**
   * Проміжна точка.
   * @param a - звідки
   * @param b - куди
   * @param k - частка шляху
   * @returns точка
   */
  const between = (a: Point, b: Point, k: number): Point => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });
  /**
   * Звідки прилітає блок.
   * @param index - номер блоку
   * @returns зсув
   */
  const offset = (index: number): Point => ({ x: phone ? 0 : index % 2 ? 72 : -72, y: phone ? 48 : 40 });
  /**
   * Тримає курсор на екрані; на телефоні внизу відводить у праве поле.
   * @param p - бажана точка
   * @returns видима точка
   */
  const onScreen = (p: Point): Point => ({
    x: phone ? mix(clamp(p.x, 4, width - 18), width - 16, clamp((p.y - limit + 60) / 60)) : clamp(p.x, 4, width - 22),
    y: clamp(p.y, 4, limit),
  });
  /**
   * Місце, де агент завершив блок.
   * @param agent - агент
   * @param index - номер блоку; від'ємний — пункт «AI»
   * @returns точка
   */
  const rest = (agent: Agent, index: number): Point => {
    const block = blocks[index]; // блок за номером
    if (!block) return home;
    if (agent !== 'qa') return corner(block);
    return { x: block.x + block.w - (block.radius ? 6 : 0), y: block.y + (block.radius ? 20 : 8) };
  };

  /**
   * Малює блоки, рамки й галочки.
   * @param t - час, мс
   */
  const renderBlocks = (t: number) => {
    parts.forEach(({ block, frame, size, check }, i) => {
      const designStart = LEAD_MS + i * step; // старт рамки
      const placeStart = designStart + step; // старт постановки
      const draw = easeInOut(clamp((t - designStart - 0.35 * step) / (0.6 * step))); // розтяг рамки
      const carry = clamp((t - placeStart - 0.3 * step) / (0.6 * step)); // політ блоку
      const eased = easeOut(carry); // політ із гальмуванням
      const fade = 1 - clamp((t - placeStart - 0.95 * step) / 260); // згасання рамки
      frame.style.width = `${Math.max(1, block.w * draw)}px`;
      frame.style.height = `${Math.max(1, block.h * draw)}px`;
      frame.style.transform = `translate(${block.x}px,${block.y}px)`;
      frame.style.opacity = String(draw > 0 ? fade : 0);
      frame.toggleAttribute('data-hot', carry > 0.55);
      size.textContent = `${Math.round(block.w * draw)} × ${Math.round(block.h * draw)}`;
      size.style.opacity = String(block.w * draw > 110 && block.h * draw > 30 ? 1 - clamp(carry * 4) : 0);

      const from = offset(i); // зсув прильоту
      for (const el of block.els) {
        if (carry >= 1) {
          release(el);
          continue;
        }
        el.style.opacity = String(clamp(carry / 0.35));
        el.style.translate = `${from.x * (1 - eased)}px ${from.y * (1 - eased)}px`;
        if (!phone) el.style.rotate = `${(i % 2 ? 1.5 : -1.5) * (1 - eased)}deg`;
        el.style.pointerEvents = 'none';
      }

      if (phone) return;
      const checkStart = placeStart + step; // старт перевірки
      const pop = clamp((t - checkStart - 0.55 * step) / 200); // поява галочки
      const gone = clamp((t - checkStart - step - 140) / 220); // зникнення галочки
      const inset = block.radius ? 14 : 0; // у карток галочка всередині кута
      check.style.opacity = String(clamp(pop * 2) * (1 - gone));
      check.style.transform = `translate(${clamp(block.x + block.w - inset, 16, width - 16)}px,${block.y + inset}px) scale(${0.5 + 0.5 * easeOut(pop) + 0.12 * Math.sin(pop * Math.PI)})`;
    });
  };

  /**
   * Малює курсори з підписами.
   * @param t - час, мс
   */
  const renderCursors = (t: number) => {
    const tags: TagBox[] = []; // уже поставлені підписи кадру
    for (const { agent, order, el, tag, status } of cursors) {
      const start = LEAD_MS + order * step; // вихід агента
      const end = start + count * step; // кінець його роботи
      const raw = Math.floor((t - start) / step); // номер кроку
      const index = clamp(raw, 0, count - 1); // номер блоку
      const k = clamp((t - start - index * step) / step); // частка кроку
      const block = blocks[index] as Block; // поточний блок
      const from = onScreen(rest(agent, index - 1)); // звідки йде
      let point: Point; // позиція вістря
      if (agent === 'design') {
        point = k < 0.35 ? between(from, onScreen(block), easeInOut(k / 0.35)) : onScreen(between(block, corner(block), easeInOut(clamp((k - 0.35) / 0.6))));
      } else if (agent === 'frontend') {
        const shift = offset(index); // зсув прильоту
        const grab = { x: corner(block).x + shift.x, y: corner(block).y + shift.y }; // де бере блок
        point = k < 0.3 ? between(from, onScreen(grab), easeInOut(k / 0.3)) : onScreen(between(grab, corner(block), easeOut(clamp((k - 0.3) / 0.6))));
      } else {
        point = between(from, onScreen(rest(agent, index)), easeInOut(clamp(k / 0.55)));
      }

      let opacity = 1; // прозорість курсора
      let scale = 1; // масштаб курсора
      let tagOpacity = 1; // прозорість підпису
      if (t < start) opacity = 0;
      else if (index === 0 && raw <= 0) {
        opacity = clamp(k / 0.15);
        scale = mix(0.4, 1, easeOut(clamp(k / 0.35)));
      }
      if (t >= end) {
        const f = clamp((t - end) / FLY_MS); // політ додому
        const last = onScreen(rest(agent, count - 1)); // звідки повертається
        // Телефон: спершу до правого поля, потім угору, щоб не йти по тексту
        point = phone
          ? {
              x: f < 0.6 ? mix(last.x, width - 16, easeInOut(f / 0.6)) : mix(width - 16, home.x, easeInOut((f - 0.6) / 0.4)),
              y: mix(last.y, home.y, easeInOut(clamp(f / 0.85))),
            }
          : between(last, home, easeInOut(f));
        tagOpacity = clamp(1 - f / 0.3);
        scale = 1 - 0.65 * easeInOut(f);
        opacity = 1 - clamp((f - 0.75) / 0.25);
      }

      el.style.opacity = String(opacity);
      el.style.transform = `translate(${point.x}px,${point.y}px) scale(${scale})`;
      status.textContent = t >= end ? text.done : `${text.verbs[agent]} ${text.blocks[block.noun]}`;

      const tagWidth = tag.offsetWidth; // ширина підпису
      const overflow = Math.max(0, point.x + 14 + tagWidth - (width - 8)); // вихід за правий край
      tag.style.left = `${14 - overflow}px`;
      // На телефоні підпис під капсулою не малюємо: він ліг би на текст блоку
      tag.style.opacity = String(phone && point.y > limit - 50 ? 0 : tagOpacity);
      const x = point.x + 14 - overflow; // лівий край підпису
      const overDock = !phone && point.y + 52 > height - 80 && x < width / 2 + dockWidth / 2 + 8 && x + tagWidth > width / 2 - dockWidth / 2 - 8; // чи ляже на капсулу
      let top = overDock ? -34 : 20; // зсув підпису від вістря
      const box = { x, y: point.y + top, w: tagWidth }; // місце підпису
      if (!opacity || tagOpacity <= 0.1) {
        tag.style.top = `${top}px`;
        continue;
      }
      for (const other of tags) {
        if (Math.abs(other.y - box.y) < 32 && box.x < other.x + other.w && other.x < box.x + box.w) {
          const shift = other.y + (top < 0 ? -34 : 34) - box.y; // відсунути від сусіда
          top += shift;
          box.y += shift;
        }
      }
      tags.push(box);
      tag.style.top = `${top}px`;
    }
  };

  /**
   * Малює кадр.
   * @param t - час від старту, мс
   */
  const render = (t: number) => {
    renderBlocks(t);
    renderCursors(t);
    // Кільце на пункті «AI», коли агент повернувся
    let pulse = 0; // прогрес кільця
    agents.forEach((_, order) => {
      const x = (t - (LEAD_MS + order * step + count * step + FLY_MS - 90)) / 320; // час кільця агента
      if (x > 0 && x < 1) pulse = x;
    });
    ring.style.opacity = String(pulse && link.left >= 0 && link.left + link.width <= width ? (1 - pulse) * 0.9 : 0);
    ring.style.transform = `scale(${1 + 0.18 * pulse},${1 + 0.35 * pulse})`;

    const last = LEAD_MS + (count + agents.length - 1) * step; // кінець останнього кроку
    const placed = blocks.filter((_, i) => t >= LEAD_MS + (i + 1) * step + 0.9 * step).length; // поставлені блоки
    counter.textContent = `${placed}/${count}`;
    const appear = easeOut(clamp(t / 250)); // поява капсули
    const leave = clamp((t - last) / 250); // її зникнення
    dock.style.opacity = String(appear * (1 - leave));
    dock.style.marginBottom = `${-12 * (1 - appear)}px`;
    veil.style.opacity = String(1 - leave);
    for (const el of footer ? [footer, ...tail] : tail) el.style.opacity = String(clamp((t - last) / 300));
  };

  /**
   * Прибирає шар; повторний виклик з нулем прибирає і той, що ще згасає.
   * @param fadeMs - тривалість проявлення, мс
   */
  const finish = (fadeMs: number) => {
    const targets = [...blocks.flatMap((block) => block.els), ...tail, ...(footer ? [footer] : [])]; // усе сховане
    for (const el of targets) {
      const from = fadeMs ? window.getComputedStyle(el).opacity : ''; // з якої прозорості проявляти
      release(el);
      if (fadeMs && from !== '1') el.animate?.([{ opacity: from }, { opacity: 1 }], { duration: fadeMs });
    }
    layer.style.pointerEvents = 'none';
    button.style.pointerEvents = 'none';
    const fading = fadeMs ? layer.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: fadeMs, fill: 'forwards' }) : undefined; // згасання шару
    if (fading) fading.onfinish = () => layer.remove();
    else layer.remove();
  };

  return { total, render, finish };
}
