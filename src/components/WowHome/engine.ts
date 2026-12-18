// Рушій вау-головної: клей між чистими модулями руху (src/fx/motion) і розміткою сцен.
// Щокадру читає прокрутку й курсор, рахує стан (arcState, sceneFrame, phoneStates), малює полотно й пише стилі в елементи.
import { introClock, introTime } from '../../fx/introClock';
import { arcState, RING_START, type ArcState } from '../../fx/motion/arc';
import { createDust, drawDust, drawHorizon, drawOrbits, drawPulses, drawRing, type DrawEnv, type DustMote, type HorizonGeom, type WowTheme } from '../../fx/motion/canvas';
import { clamp } from '../../fx/motion/ease';
import { introFrame, type IntroFrame } from '../../fx/motion/intro';
import { defaultGeometry, MOBILE_MAX_WIDTH, type Geometry } from '../../fx/motion/geometry';
import { createOrbits, createSphere, linkPulse, placeTech, projectOrbit, stepSphere, techVisibility, updateOrbitSpread, type Pt } from '../../fx/motion/orbits';
import { phoneStates, placePhones, PHONE_ORDER } from '../../fx/motion/phones';
import { maskValue, sceneFrame, type StyleFrame } from '../../fx/motion/sceneFrame';
import { Spring } from '../../fx/motion/spring';
import { followScroll, restScrollTop, type SceneId } from '../../fx/motion/story';
import { collectDom, type WowDom } from './dom';

/** Режим рушія: повна анімація або статична композиція (reduced-motion). */
export type WowMode = 'wow' | 'classic';

/** Параметри рушія. */
export interface WowEngineOptions {
  mode: WowMode;
  /** Початкова тема */
  theme: WowTheme;
  /** Викликається, коли активна сцена змінилась (для шкали праворуч) */
  onScene: (index: number) => void;
}

/** Керування рушієм ззовні. */
export interface WowEngine {
  /** Перезбирає елементи після зміни тексту (мови) */
  refresh: () => void;
  /** Повідомляє про зміну теми */
  setTheme: (theme: WowTheme) => void;
  /** Прокручує до точки спокою сцени */
  goTo: (id: SceneId) => void;
  /** Зупиняє рушій і знімає всі слухачі */
  dispose: () => void;
}

/** Запит на точний вказівник (миша, тачпад). */
const FINE_QUERY = '(hover: hover) and (pointer: fine)';

/** Кількість частинок пилу на десктопі й на вузькому екрані. */
const DUST_COUNT = 62;
const DUST_COUNT_MOBILE = 26; // вузький екран

/** Виміри layout, зняті за кадр у фазі читання (перед усіма записами стилів). */
interface FrameReads {
  /** Прямокутники магнітів у порядку dom.magnets (null — прихований) */
  magnets: (DOMRect | null)[];
  /** Виміри типографіки героя або null, якщо ефект не потрібен чи ім'я поза екраном */
  typo: { letters: DOMRect[]; last: DOMRect; dot: DOMRect } | null;
}

/**
 * Записує інлайн-стиль елемента.
 * @param el - елемент
 * @param st - значення (порожній рядок прибирає властивість)
 */
function put(el: HTMLElement | null, st: Partial<StyleFrame>): void {
  if (!el) return;
  if (st.opacity !== undefined) el.style.opacity = st.opacity;
  if (st.transform !== undefined) el.style.transform = st.transform;
  if (st.filter !== undefined) el.style.filter = st.filter;
}

/**
 * Створює й запускає рушій.
 * @param root - корінь вау-головної
 * @param opts - режим, тема й обробник зміни сцени
 * @returns керування рушієм
 */
export function createWowEngine(root: HTMLElement, opts: WowEngineOptions): WowEngine {
  let dom: WowDom = collectDom(root); // елементи сцен
  let theme: WowTheme = opts.theme; // поточна тема
  const classic = opts.mode === 'classic'; // статична композиція без руху
  const fine = typeof window.matchMedia === 'function' && window.matchMedia(FINE_QUERY).matches && !classic; // миша: паралакс і курсорні ефекти
  let M: Geometry = defaultGeometry(window.innerWidth, window.innerHeight); // виміри сцени
  let dpr = 1; // щільність пікселів полотна
  let sy = window.scrollY; // згладжений scrollY
  let g = 0; // прогрес скролу
  let lastIndex = -1; // остання повідомлена сцена
  const par = { x: new Spring(70, 10), y: new Spring(70, 10) }; // паралакс курсора з інерцією
  const ptr = { x: M.W * 0.6, y: M.H * 0.5, nx: 0, ny: 0, has: false }; // курсор
  const curAng = new Spring(40, 9, 0); // кут підсвітки дуги під курсором
  const orbits = createOrbits(); // орбіти сфери
  const sph = createSphere(); // стан сфери
  let dust: DustMote[] = []; // пил
  let A: ArcState = arcState(0, M); // стан полотна
  let hor: HorizonGeom | null = null; // геометрія горизонту
  let cometT0 = performance.now() / 1000; // від цього моменту комета рахує оберт
  let hotRow = -1; // рядок галереї під курсором
  const pk = { x: new Spring(90, 14), y: new Spring(90, 14), on: false }; // превʼю, що слідує за курсором
  const light = new Spring(60, 12, 0.3); // інерція блику на прізвищі
  const dotS = { dx: new Spring(150, 14), dy: new Spring(150, 14), s: new Spring(180, 13, 1), near: false }; // магнітна крапка
  let odoDone: boolean[] = []; // чи одометр уже «спалахнув»
  const cleanups: (() => void)[] = []; // глобальні слухачі, які треба зняти
  let elCleanups: (() => void)[] = []; // слухачі елементів сцен (перезбираються при зміні мови)
  let tech: (Pt | null)[] = []; // екранні позиції міток технологій
  let raf = 0; // id кадру
  let last = performance.now(); // час попереднього кадру
  let visible = !document.hidden; // чи вкладка видима
  let disposed = false; // чи рушій зупинено
  let rzTimer = 0; // таймер відкладеного перерахунку при зміні розміру
  let wasIntro = false; // чи минулого кадру йшло інтро

  /**
   * Підписує слухач і запам'ятовує, як його зняти.
   * @param target - джерело подій
   * @param type - тип події
   * @param fn - обробник
   * @param opt - параметри слухача
   */
  const on = (target: EventTarget, type: string, fn: EventListener, opt?: AddEventListenerOptions) => {
    target.addEventListener(type, fn, opt);
    cleanups.push(() => target.removeEventListener(type, fn, opt));
  };

  /**
   * Те саме, але для елементів сцен: ці слухачі знімаються при перезборі розмітки.
   * @param target - елемент
   * @param type - тип події
   * @param fn - обробник
   */
  const onEl = (target: EventTarget, type: string, fn: EventListener) => {
    target.addEventListener(type, fn);
    elCleanups.push(() => target.removeEventListener(type, fn));
  };

  // ---------- виміри ----------
  /** Міряє вікно, кільце героя, центр спільної сцени, радіус сфери й рядки робіт (єдине джерело істини — CSS). */
  const measure = () => {
    const W = window.innerWidth; // ширина вікна
    const H = window.innerHeight; // висота вікна
    const mobile = W <= MOBILE_MAX_WIDTH; // вузький екран
    dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    if (dom.canvas) {
      dom.canvas.width = Math.round(W * dpr);
      dom.canvas.height = Math.round(H * dpr);
    }
    const next = defaultGeometry(W, H); // виміри за замовчуванням, які нижче уточнюються з розмітки
    const a = dom.anchor; // кільце героя
    if (a) {
      next.R0 = a.offsetWidth / 2;
      next.cx0 = a.offsetLeft + next.R0;
      next.cy0 = a.offsetTop + next.R0;
    }
    if (dom.anchorPh) {
      const pr = dom.anchorPh.getBoundingClientRect(); // прямокутник центру сцени
      next.stx = pr.left;
      next.sty = pr.top;
      next.pw = pr.width;
    }
    if (dom.anchorSp) next.SR = dom.anchorSp.getBoundingClientRect().width;
    dom.phones?.style.setProperty('--pwp', next.pw + 'px');
    M = next;
    // Інтро летить крапкою до початку цієї дуги
    if (introClock.active) introClock.ring = { cx: next.cx0, cy: next.cy0, R: next.R0 };
    measureRows();
    if (dust.length === 0) dust = createDust(mobile ? DUST_COUNT_MOBILE : DUST_COUNT);
  };

  /** Міряє позиції рядків галереї робіт і точку, звідки вилітає телефон. */
  const measureRows = () => {
    const rowsEl = dom.rowsEl; // список робіт
    if (!rowsEl || dom.rows.length === 0) return;
    M.rowY = dom.rows.map((r) => rowsEl.offsetTop + r.offsetTop);
    M.rowH = dom.rows[0]?.offsetHeight ?? 120;
    M.rowsTop = M.rowY[0] ?? 0;
    M.rowsBot = rowsEl.offsetTop + rowsEl.offsetHeight;
    const fq = dom.rows[1]; // рядок FieldQuote
    const ar = fq?.querySelector<HTMLElement>('[data-wow-arr]'); // його стрілка
    if (fq && ar) M.arrow = { x: rowsEl.offsetLeft + ar.offsetLeft + 26, y: (M.rowY[1] ?? 0) + fq.offsetHeight / 2 };
  };

  // ---------- застосування кадру сцен ----------
  /**
   * Записує прогрес маски появи слова/рядка.
   * @param el - елемент `.wi`
   * @param p - прогрес 0..1
   */
  const maskIn = (el: HTMLElement | undefined, p: number) => el?.style.setProperty('--wy', maskValue(p));

  /**
   * Підсвічує рядок галереї (інші приглушуються) і показує відповідне превʼю.
   * @param i - індекс рядка або −1
   */
  const setHot = (i: number) => {
    hotRow = i;
    dom.rows.forEach((r, k) => r.toggleAttribute('data-hot', k === i));
    dom.rowsEl?.toggleAttribute('data-has-hot', i >= 0);
    dom.pk.forEach((p, k) => p.toggleAttribute('data-on', k === i));
    dom.peek?.toggleAttribute('data-on', i >= 0 && fine);
  };

  /**
   * Застосовує значення сцен до розмітки.
   * @param f - кадр сцен
   */
  const applyScenes = (f: ReturnType<typeof sceneFrame>) => {
    dom.pins.forEach((p, i) => p.toggleAttribute('data-on', !!f.pins[i]));
    dom.phones?.toggleAttribute('data-on', f.phonesOn);
    if (f.index !== lastIndex) {
      lastIndex = f.index;
      opts.onScene(f.index);
    }
    // 01 Портрет
    const h = f.hero; // значення героя
    put(dom.hero.wrap, h.wrap);
    if (dom.hero.glow) {
      dom.hero.glow.style.opacity = h.glowOpacity;
      dom.hero.glow.style.transform = `translate3d(${(-par.x.x * 3).toFixed(1)}px,${(-par.y.x * 2).toFixed(1)}px,0)`;
    }
    put(dom.hero.first, h.first);
    put(dom.hero.last, h.last);
    [dom.hero.status, dom.hero.role, dom.hero.tech, dom.hero.actions].forEach((n, i) => put(n, h.copy[i] ?? {}));
    if (dom.hero.foot) dom.hero.foot.style.opacity = h.footOpacity;
    // Підписи розділів
    dom.chapters.forEach((c, i) => put(c, { opacity: f.chapters[i]?.opacity ?? '', transform: f.chapters[i]?.transform ?? '' }));
    // 02 Досвід
    put(dom.pins[1] ?? null, f.manifest.pin);
    dom.words.forEach((w, i) => w.style.setProperty('--lt', f.manifest.words[i] ?? '1'));
    if (dom.lead2) {
      dom.lead2.style.opacity = f.manifest.lead.opacity;
      dom.lead2.style.transform = f.manifest.lead.transform;
    }
    dom.metrics.forEach((m, i) => {
      const mf = f.manifest.metrics[i]; // кадр показника
      if (!mf) return;
      m.mk.style.setProperty('--wy', maskValue(mf.rv));
      m.el.style.setProperty('--mo', mf.rv.toFixed(3));
      m.mt.style.setProperty('--mty', mf.mty);
      m.strips.forEach((s, k) => s.style.setProperty('--p', (mf.strips[k] ?? 0).toFixed(3)));
      if (mf.count >= 1 && !odoDone[i]) {
        odoDone[i] = true;
        m.odo.removeAttribute('data-flash');
        void m.odo.offsetWidth; // перезапуск CSS-анімації спалаху
        m.odo.setAttribute('data-flash', '');
      }
      if (mf.count < 0.6) odoDone[i] = false;
    });
    // 03 Роботи
    put(dom.pins[2] ?? null, f.works.pin);
    if (dom.worksHeading) {
      dom.worksHeading.style.opacity = f.works.heading.opacity;
      dom.worksHeading.style.transform = f.works.heading.transform;
    }
    dom.rows.forEach((r, i) => {
      const rf = f.works.rows[i]; // кадр рядка
      if (!rf) return;
      r.style.setProperty('--rv', rf.rv);
      r.style.setProperty('--dv', rf.dv);
      r.style.setProperty('--exo', rf.exo);
      r.style.setProperty('--exs', rf.exs);
      r.style.setProperty('--exb', rf.exb);
    });
    dom.rowsEl?.style.setProperty('--dvb', f.works.dvb);
    if (dom.worksHint) dom.worksHint.style.opacity = f.works.hintOpacity;
    if (f.works.resetHot && hotRow >= 0) setHot(-1);
    // 04 FieldQuote
    if (dom.pins[3]) dom.pins[3].style.opacity = f.phone.pinOpacity;
    dom.phoneWords.forEach((w, i) => maskIn(w, f.phone.words[i] ?? 0));
    dom.phoneCap?.style.setProperty('--co', f.phone.caption);
    // 05 Стек
    if (dom.pins[4]) dom.pins[4].style.opacity = f.stack.pinOpacity;
    dom.stackWords.forEach((w, i) => maskIn(w, f.stack.words[i] ?? 0));
    if (dom.stackLead) {
      dom.stackLead.style.opacity = f.stack.lead.opacity;
      dom.stackLead.style.transform = f.stack.lead.transform;
    }
    if (dom.core) {
      dom.core.style.setProperty('--co', f.stack.core.co);
      dom.core.style.opacity = f.stack.core.co;
      dom.core.style.transform = `translate(-50%,-50%) scale(${f.stack.core.scale})`;
    }
    if (dom.sphereHint) dom.sphereHint.style.opacity = f.stack.hintOpacity;
    // 06 Контакти
    if (dom.pins[5]) dom.pins[5].style.opacity = f.contact.pinOpacity;
    dom.finalWords.forEach((w, i) => maskIn(w, f.contact.words[i] ?? 0));
    if (dom.finalLead) {
      dom.finalLead.style.opacity = f.contact.lead.opacity;
      dom.finalLead.style.transform = f.contact.lead.transform;
    }
    dom.finalLinks.forEach((b, i) => {
      b.style.opacity = f.contact.links[i]?.opacity ?? '1';
      b.style.setProperty('--ty', f.contact.links[i]?.ty ?? '0');
    });
  };

  // ---------- телефони ----------
  /**
   * Ставить телефони за станом і вимірами (у звичайному режимі — фінальна нерухома композиція).
   * @param st - стани телефонів
   * @param box - ширина й центр сцени
   * @param parallax - паралакс курсора або null
   */
  const placeAllPhones = (st: ReturnType<typeof phoneStates>, box: Parameters<typeof placePhones>[1], parallax: { x: number; y: number } | null) => {
    const placed = placePhones(st, box, parallax); // готові значення
    for (const k of PHONE_ORDER) {
      const p = dom.phone[k]; // елементи телефона
      const v = placed[k]; // значення для нього
      if (!p) continue;
      p.el.style.opacity = v.opacity;
      p.el.style.transform = v.transform;
      p.box.style.setProperty('--gl', v.gl);
      p.fr.style.setProperty('--dim', v.dim);
      p.fr.style.setProperty('--gx2', v.gx2);
      p.sh.style.opacity = v.shadow.opacity;
      p.sh.style.width = v.shadow.width;
      p.sh.style.transform = v.shadow.transform;
    }
  };

  /** Звичайний режим: телефони стоять віялом у сцені 04, без анімації. */
  const layoutClassic = () => {
    const pin = dom.pins[3]; // панель сцени FieldQuote
    if (!pin) return;
    const r = pin.getBoundingClientRect(); // її розмір
    const pw = Math.min(r.width * 0.17, r.height * 0.255); // ширина телефона
    dom.phones?.style.setProperty('--pwp', pw + 'px');
    const mob = window.innerWidth <= MOBILE_MAX_WIDTH; // вузький екран
    placeAllPhones(phoneStates(0, true), { pw, cx: r.width * (mob ? 0.5 : 0.72), cy: r.height * (mob ? 0.66 : 0.5) }, null);
  };

  // ---------- взаємодії ----------
  /** Підписує рядки галереї й мітки технологій; викликається після кожного збору елементів. */
  const bindElements = () => {
    elCleanups.forEach((fn) => fn());
    elCleanups = [];
    dom.rows.forEach((r, i) =>
      onEl(r, 'pointerenter', ((e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        if (!pk.on) {
          pk.on = true;
          pk.x.x = pk.x.t = e.clientX;
          pk.y.x = pk.y.t = e.clientY;
        }
        setHot(i);
      }) as EventListener),
    );
    if (dom.rowsEl) {
      onEl(dom.rowsEl, 'pointerleave', () => {
        pk.on = false;
        setHot(-1);
      });
    }
    dom.techBtns.forEach((b, i) => {
      onEl(b, 'pointerenter', () => {
        sph.hover = i;
        linkPulse(sph, i, performance.now());
      });
      onEl(b, 'pointerleave', () => {
        if (sph.hover === i) sph.hover = -1;
      });
      onEl(b, 'click', () => {
        sph.hold = sph.hold === i ? -1 : i;
      });
    });
  };

  /**
   * Превʼю роботи слідує за курсором із інерцією й легким нахилом від швидкості.
   * @param dt - час кадру, с
   */
  const peekFrame = (dt: number) => {
    const peek = dom.peek; // елемент превʼю
    if (!peek || (!peek.hasAttribute('data-on') && !pk.on)) return;
    pk.x.t = ptr.x + 34;
    pk.y.t = ptr.y - peek.offsetHeight * 0.5;
    const x = pk.x.step(dt); // положення з інерцією
    const y = pk.y.step(dt); // те саме по Y
    const ry = clamp(pk.x.v * 0.018, -16, 16); // нахил від швидкості
    const rx = clamp(-pk.y.v * 0.018, -12, 12); // нахил від вертикальної швидкості
    const rz = clamp(pk.x.v * 0.004, -4, 4); // легкий розворот у площині
    const mx = clamp(x, 8, M.W - peek.offsetWidth - 8); // положення в межах вікна
    const my = clamp(y, 8, M.H - peek.offsetHeight - 8); // те саме по Y
    peek.style.transform = `translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
  };

  /**
   * Фаза читання: усі виміри layout за кадр знімаються разом ДО будь-якого запису стилів,
   * щоб браузер перераховував layout один раз, а не після кожного запису.
   * @returns прямокутники кнопок-магнітів і елементів типографіки героя (null, якщо ефект не потрібен)
   */
  const readLayout = (): FrameReads => {
    // Прямокутники магнітів (порожні, якщо ефект вимкнено або елемент прихований)
    const magnets: (DOMRect | null)[] = fine ? dom.magnets.map((m) => (m.offsetWidth ? m.getBoundingClientRect() : null)) : [];
    const h = dom.hero; // елементи героя
    let typo: FrameReads['typo'] = null; // виміри типографіки
    if (fine && h.first && h.last && h.dot && h.lastT) {
      const fr = h.first.getBoundingClientRect(); // прямокутник імені
      if (!(fr.bottom < 0 || fr.top > M.H)) {
        typo = { letters: h.letters.map((c) => c.getBoundingClientRect()), last: h.last.getBoundingClientRect(), dot: h.dot.getBoundingClientRect() };
      }
    }
    return { magnets, typo };
  };

  /**
   * Типографіка героя: металевий блік імені за курсором, інерція підсвітки прізвища, магнітна крапка. Лише пише стилі.
   * @param dt - час кадру, с
   * @param rd - виміри, зняті у фазі читання
   */
  const typoFrame = (dt: number, rd: FrameReads['typo']) => {
    if (!rd || !dom.hero.dot || !dom.hero.lastT) return;
    dom.hero.letters.forEach((c, i) => {
      const r = rd.letters[i]; // прямокутник літери
      if (!r) return;
      c.style.setProperty('--gx', ptr.x - r.left + 'px');
      c.style.setProperty('--gy', ptr.y - r.top + 'px');
    });
    const lr = rd.last; // прямокутник прізвища
    light.t = clamp((ptr.x - lr.left) / lr.width, 0, 1);
    dom.hero.lastT.style.setProperty('--sx', (light.step(dt) * 100).toFixed(1) + '%');
    const dr = rd.dot; // прямокутник крапки
    const dcx = dr.left + dr.width / 2; // центр крапки
    const dcy = dr.top + dr.height / 2; // те саме по Y
    const dd = Math.hypot(ptr.x - dcx, ptr.y - dcy); // відстань до курсора
    const near = ptr.has && dd < 150; // чи курсор поруч
    dotS.dx.t = near ? clamp((ptr.x - dcx) * 0.22, -14, 14) : 0;
    dotS.dy.t = near ? clamp((ptr.y - dcy) * 0.22, -14, 14) : 0;
    dotS.s.t = near ? 1 + 0.5 * (1 - dd / 150) : 1;
    if (near && !dotS.near && typeof dom.hero.dot.animate === 'function') {
      dom.hero.dot.animate([{ boxShadow: '0 0 .12em #ff7a4590' }, { boxShadow: '0 0 .5em .12em #ffa05acc' }, { boxShadow: '0 0 .12em #ff7a4590' }], { duration: 520, easing: 'ease-out' });
    }
    dotS.near = near;
    dom.hero.dot.style.setProperty('--dx', dotS.dx.step(dt).toFixed(2) + 'px');
    dom.hero.dot.style.setProperty('--dy', dotS.dy.step(dt).toFixed(2) + 'px');
    dom.hero.dot.style.setProperty('--ds', dotS.s.step(dt).toFixed(3));
  };

  /**
   * Магніт: кнопки з `data-magnet` злегка тягнуться до курсора, коли той поруч. Лише пише стилі.
   * @param rects - прямокутники з фази читання (в порядку dom.magnets)
   */
  const magnetFrame = (rects: (DOMRect | null)[]) => {
    if (!fine) return;
    dom.magnets.forEach((m, i) => {
      const r = rects[i]; // прямокутник кнопки
      if (!r) return;
      const s = Number(m.dataset.magnet); // сила магніту
      const dx = ptr.x - (r.left + r.width / 2); // вектор від центру кнопки
      const dy = ptr.y - (r.top + r.height / 2); // те саме по Y
      const near = ptr.has && Math.abs(dx) < r.width / 2 + 36 && Math.abs(dy) < r.height / 2 + 36; // курсор поруч
      if (near) {
        m.style.setProperty('--mx', clamp(dx * 0.22, -s, s).toFixed(1) + 'px');
        m.style.setProperty('--my', clamp(dy * 0.28, -s * 0.8, s * 0.8).toFixed(1) + 'px');
        m.dataset.magnetOn = '1';
      } else if (m.dataset.magnetOn) {
        m.style.setProperty('--mx', '0px');
        m.style.setProperty('--my', '0px');
        delete m.dataset.magnetOn;
      }
    });
  };

  // ---------- інтро ----------
  /** Елементи тексту героя з поетапною появою: статус, роль, технології й кожна з кнопок. */
  const introCopy = (): HTMLElement[] => [dom.hero.status, dom.hero.role, dom.hero.tech, ...Array.from(dom.hero.actions?.children ?? [])].filter((n): n is HTMLElement => n instanceof HTMLElement);

  /**
   * Записує стан інтро в героя: портрет «запалюється» крізь темряву, ім'я піднімається по літерах, підпис дописується, текст з'являється.
   * @param I - значення інтро на цей момент
   */
  const applyIntro = (I: IntroFrame) => {
    const h = dom.hero; // елементи героя
    if (h.wrap) {
      h.wrap.style.opacity = I.portrait.opacity.toFixed(3);
      h.wrap.style.filter = `brightness(${I.portrait.brightness.toFixed(3)}) saturate(${I.portrait.saturate.toFixed(2)})`;
      h.wrap.style.transform = `scale(${I.portrait.scale.toFixed(4)})`;
      h.wrap.style.transformOrigin = `${M.cx0}px ${M.cy0}px`;
    }
    if (h.glow) h.glow.style.opacity = I.portrait.glow.toFixed(3);
    h.letters.forEach((c, i) => c.style.setProperty('--ly', ((1 - I.letter(i)) * 110).toFixed(1) + '%'));
    h.lastT?.style.setProperty('--dr', I.lastDraw.toFixed(1) + '%');
    if (h.dot) {
      h.dot.style.opacity = I.nameDot.opacity.toFixed(3);
      h.dot.style.scale = I.nameDot.scale.toFixed(3);
    }
    introCopy().forEach((n, i) => {
      const c = I.copy[i]; // значення елемента
      if (!c) return;
      n.style.opacity = c.opacity.toFixed(3);
      n.style.transform = `translateY(${c.ty.toFixed(1)}px)`;
    });
    if (h.foot) h.foot.style.opacity = I.foot.toFixed(3);
  };

  /** Після інтро знімає з героя все, що писало applyIntro, щоб далі вів скрол. */
  const clearIntro = () => {
    const h = dom.hero; // елементи героя
    if (h.wrap) h.wrap.style.transformOrigin = '';
    h.letters.forEach((c) => c.style.removeProperty('--ly'));
    h.lastT?.style.removeProperty('--dr');
    if (h.dot) {
      h.dot.style.opacity = '';
      h.dot.style.scale = '';
    }
    introCopy().forEach((n) => {
      n.style.opacity = '';
      n.style.transform = '';
    });
  };

  // ---------- головний цикл ----------
  /**
   * Один кадр: паралакс, скрол → g, стан дуги, сцени, сфера, полотно, телефони, курсорні ефекти.
   * @param now - час кадру rAF, мс
   */
  const frame = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    if (!visible) return;
    // Фаза читання layout: усі виміри до першого запису стилів у цьому кадрі
    const rd = readLayout(); // виміри кадру
    const dt = Math.min((now - last) / 1000, 1 / 24); // час кадру, обмежений зверху
    last = now;
    const t = now / 1000; // час, с
    par.x.t = fine ? ptr.nx : 0;
    par.y.t = fine ? ptr.ny : 0;
    par.x.step(dt);
    par.y.step(dt);
    dom.hero.portrait?.style.setProperty('--px', (par.x.x * 6.5).toFixed(2) + 'px');
    dom.hero.portrait?.style.setProperty('--py', (par.y.x * 4.2).toFixed(2) + 'px');
    magnetFrame(rd.magnets);
    if (fine) {
      // Найкоротша дуга до курсора
      curAng.t = Math.atan2(ptr.y - (A.ring.cy ?? 0), ptr.x - (A.ring.cx ?? 0));
      const d = Math.atan2(Math.sin(curAng.t - curAng.x), Math.cos(curAng.t - curAng.x)); // найкоротша різниця кутів
      curAng.t = curAng.x + d;
      curAng.step(dt);
    }
    sy = followScroll(sy, window.scrollY, dt);
    // Інтро (якщо воно йде) тримає сцену на початку, а дугу й героя малює за своїм таймлайном
    const it = introTime(); // час інтро, с, або null
    const I = it === null ? null : introFrame(it); // значення інтро
    if (wasIntro && !I) clearIntro();
    wasIntro = !!I;
    g = I ? 0 : sy / M.H;
    A = arcState(g, M);
    if (I) {
      A.ring = { cx: M.cx0, cy: M.cy0, R: M.R0, alpha: I.ring.alpha, sx: 1, thick: 1, glow: I.ring.glow, disc: I.ring.disc, flare: I.ring.flare, curs: 0, a0: RING_START, reveal: I.ring.reveal, headOverride: I.ring.headOverride };
      A.dust = I.dust;
      // Коли коло домальоване, комета стартує з його початку й веде далі
      if (I.flight.rv >= 1) cometT0 = t;
    }
    const digits = dom.metrics.map((m) => m.digits); // цифри показників
    const f = sceneFrame({ g, geom: M, lineY: A.lineY, wordCount: dom.words.length, digits, linkCount: dom.finalLinks.length }); // кадр сцен
    applyScenes(f);
    if (I) applyIntro(I);
    // Сфера
    const o = A.orb; // стан орбіт
    const overSphere = o.alpha > 0.5 && ptr.has && Math.hypot(ptr.x - (o.cx ?? 0), ptr.y - (o.cy ?? 0)) < (o.R ?? 0) * 1.05; // курсор над сферою
    updateOrbitSpread(orbits, o);
    stepSphere(sph, orbits, { dt, fine, nx: ptr.nx, ny: ptr.ny, overSphere, orbAlpha: o.alpha, nowMs: performance.now() });
    drawFrame(t, dt);
    // Телефони
    if (dom.phones?.hasAttribute('data-on')) placeAllPhones(phoneStates(g, false), { pw: M.pw, cx: M.stx, cy: M.sty, arrow: M.arrow }, fine ? { x: par.x.x, y: par.y.x } : null);
    peekFrame(dt);
    typoFrame(dt, rd.typo);
  };

  /**
   * Малює полотно й розкладає мітки технологій.
   * @param t - час, с
   * @param dt - час кадру, с
   */
  const drawFrame = (t: number, dt: number) => {
    const ctx = dom.canvas?.getContext('2d'); // контекст полотна
    if (!ctx) return;
    const fx: DrawEnv = { ctx, W: M.W, H: M.H, theme, mobile: M.mobile, fine, parX: par.x.x, parY: par.y.x, ptr, curAng: curAng.x, cometT0 }; // оточення малювання
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, M.W, M.H);
    drawDust(fx, dust, A, hor, dt, () => document.createElement('canvas'));
    hor = drawHorizon(fx, A.hor.alpha, t);
    drawRing(fx, A.ring, t);
    const proj = projectOrbit(A.orb, par.x.x, par.y.x); // проєкція сфери
    if (proj) drawOrbits(fx, A.orb, proj, orbits, sph);
    // Мітки технологій
    const vis = techVisibility(g); // видимість міток
    dom.techs?.toggleAttribute('data-on', vis.on);
    const pulsing = new Set<number>(); // технології, що зараз пульсують
    if (vis.on && proj) {
      tech = dom.techBtns.map((b, i) => {
        const pl = placeTech(sph, orbits, proj, i, vis.fade); // розкладка мітки
        b.style.transform = pl.transform;
        b.style.opacity = String(pl.opacity);
        b.style.zIndex = String(pl.zIndex);
        b.style.pointerEvents = pl.interactive ? 'auto' : 'none';
        b.toggleAttribute('data-sel', pl.selected);
        return { x: pl.x, y: pl.y };
      });
      drawPulses(fx, tech, sph, vis.fade, performance.now(), (i, active) => active && pulsing.add(i));
    } else {
      tech = [];
    }
    dom.techBtns.forEach((b, i) => b.toggleAttribute('data-pulse', pulsing.has(i)));
  };

  // ---------- керування ----------
  /**
   * Прокручує до точки спокою сцени (миттєво при reduced-motion).
   * @param id - сцена
   */
  const goTo = (id: SceneId) => {
    if (classic) {
      document.getElementById(`wow-${id}`)?.scrollIntoView({ behavior: 'auto' });
      return;
    }
    window.scrollTo({ top: restScrollTop(id, M.H), behavior: 'smooth' });
  };

  /** Перерахунок після зміни розміру вікна. */
  const onResize = () => {
    window.clearTimeout(rzTimer);
    rzTimer = window.setTimeout(() => {
      dust = [];
      measure();
      if (classic) layoutClassic();
    }, 80);
  };

  /** Глобальні слухачі живої версії: курсор, Escape (скинути вибір на сфері), видимість вкладки, розмір вікна. */
  const bindGlobal = () => {
    on(
      window,
      'pointermove',
      ((e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        ptr.x = e.clientX;
        ptr.y = e.clientY;
        ptr.has = true;
        ptr.nx = (e.clientX / M.W - 0.5) * 2;
        ptr.ny = (e.clientY / M.H - 0.5) * 2;
      }) as EventListener,
      { passive: true },
    );
    // pointerleave не спливає і на document не приходить — слухаємо кореневий елемент, як FxCursor
    on(document.documentElement, 'pointerleave', () => {
      ptr.has = false;
      ptr.nx = ptr.ny = 0;
    });
    on(window, 'keydown', ((e: KeyboardEvent) => {
      if (e.key === 'Escape' && sph.hold >= 0) sph.hold = -1;
    }) as EventListener);
    on(document, 'visibilitychange', () => {
      visible = !document.hidden;
      last = performance.now();
    });
    on(window, 'resize', onResize);
  };

  // ---------- запуск ----------
  measure();
  bindElements();
  if (classic) {
    layoutClassic();
    // Шрифти й зображення можуть змінити розміри
    const late = window.setTimeout(() => {
      measure();
      layoutClassic();
    }, 400);
    on(window, 'resize', onResize);
    return {
      refresh: () => {
        dom = collectDom(root);
        bindElements();
        layoutClassic();
      },
      setTheme: (next) => {
        theme = next;
      },
      goTo,
      dispose: () => {
        disposed = true;
        window.clearTimeout(late);
        window.clearTimeout(rzTimer);
        cleanups.forEach((fn) => fn());
        elCleanups.forEach((fn) => fn());
      },
    };
  }
  bindGlobal();
  // Інтро чекає на рушій: повідомляємо, що кільце виміряне
  if (introClock.active) introClock.ready = true;
  sy = window.scrollY;
  cometT0 = performance.now() / 1000;
  // Шрифти й зображення можуть змінити розміри
  const late = window.setTimeout(measure, 400);
  const fonts = document.fonts?.ready; // готовність шрифтів
  void fonts?.then(() => {
    if (!disposed) measure();
  });
  raf = requestAnimationFrame(frame);

  return {
    refresh: () => {
      dom = collectDom(root);
      odoDone = [];
      bindElements();
      measure();
    },
    setTheme: (next) => {
      theme = next;
    },
    goTo,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(late);
      window.clearTimeout(rzTimer);
      cleanups.forEach((fn) => fn());
      elCleanups.forEach((fn) => fn());
    },
  };
}
