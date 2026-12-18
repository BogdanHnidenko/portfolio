/* ============================================================
   Світлова дуга у русі — рушій макета (без залежностей)
   Розділи: утиліти · пружини · полотно (дуга/орбіти/горизонт/пил) · сцени ·
   телефони · сфера · хедер · аватар · курсор · вступ · лабораторія
   Усе, що рухається у вау-режимі, керується прогресом прокручування g
   (g = scrollY / висота вікна), тож переходи природно йдуть назад.
   ============================================================ */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeIn = t => t * t * t;
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const w = (g, a, b) => clamp((g - a) / (b - a));
const TAU = Math.PI * 2;
const root = document.documentElement, body = document.body;
const qs = new URLSearchParams(location.search);

/* ---------- стан ---------- */
const mqReduced = matchMedia('(prefers-reduced-motion: reduce)');
const S = {
  mode: 'wow', theme: qs.get('theme') === 'light' ? 'light' : 'dark', lang: qs.get('lang') === 'en' ? 'en' : 'uk',
  rm: mqReduced.matches, embed: qs.get('embed') === 'mobile',
  fine: matchMedia('(hover:hover) and (pointer:fine)').matches,
  W: innerWidth, H: innerHeight, dpr: 1, mobile: false,
  sy: scrollY, g: 0, now: 0, dt: 0.016,
  introT: 99, introOn: false,
  cometT0: 0
};
if (S.embed) { root.classList.add('embed'); S.fine = false; }
root.dataset.theme = S.theme; body.dataset.lang = S.lang; root.lang = S.lang;

/* ---------- пружина як linear()-крива і як фізика ---------- */
function springCurve(k, c) {
  let x = 0, v = 0, t = 0, settled = 1; const dt = 1 / 240, pts = [];
  for (let i = 0; i < 960; i++) {
    v += (-k * (x - 1) - c * v) * dt; x += v * dt; t += dt;
    if (i % 5 === 0) pts.push(+x.toFixed(4));
    if (Math.abs(x - 1) < .0006 && Math.abs(v) < .006) { settled = t; break; }
  }
  pts.push(1);
  return { css: 'linear(0,' + pts.join(',') + ')', ms: Math.round(settled * 1000) };
}
const SPR = springCurve(190, 15);
const SPR_OK = !!(window.CSS && CSS.supports('transition-timing-function', SPR.css));
if (SPR_OK) root.style.setProperty('--spring', SPR.css);
const SPRING_EASE = SPR_OK ? SPR.css : 'cubic-bezier(.25,1.25,.35,1)';
class Spring {
  constructor(k, c, x = 0) { this.k = k; this.c = c; this.x = x; this.v = 0; this.t = x; }
  step(dt) { const n = Math.ceil(dt / .008), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.t) - this.c * this.v) * h; this.x += this.v * h; } return this.x; }
}
const anim = (el, kf, o) => el.animate(kf, Object.assign({ fill: 'both' }, o));

/* ---------- DOM ---------- */
const cv = $('#arc'), ctx = cv.getContext('2d');
const scenes = $$('.scene'), pins = scenes.map(s => $('.pin', s));
pins.forEach((p, i) => p.style.setProperty('--zz', 2 + i));
const ST = [0, 1.3, 3.3, 5.3, 8.7, 10.7], LEN = [1.3, 2, 2, 3.4, 2, 1];
const REST = { s1: 0, s2: 2.98, s3: 4.5, s4: 8.25, s5: 10.15, s6: 11.7 };
const phonesEl = $('#phones'), techsEl = $('#techs'), peek = $('#peek'), rowsEl = $('#rows');
const hero = { wrap: $('#portrait-wrap'), portrait: $('#portrait'), glow: $('#stage-glow'), copy: $('#hero-copy'),
  status: $('#hero-status'), first: $('#nm-first'), last: $('#nm-last'), lastT: $('.sn-t'), dot: $('#name-dot'),
  role: $('#hero-headline'), tech: $('.tech', $('#hero-copy')), actions: $('.actions', $('#hero-copy')), foot: $('#hero-foot'), anchor: $('#anchor') };
const header = $('#site-header'), talk = $('#avatar-toggle');
const anchorPh = document.createElement('div'), anchorSp = document.createElement('div');
anchorPh.style.cssText = 'position:fixed;left:var(--stx);top:var(--sty);width:var(--pw);height:2px;visibility:hidden;pointer-events:none';
anchorSp.style.cssText = 'position:fixed;left:var(--stx);top:var(--sty);width:var(--SR);height:2px;visibility:hidden;pointer-events:none';
body.append(anchorPh, anchorSp);

/* ---------- розбиття тексту ---------- */
$$('[data-split]').forEach(el => {
  const t = el.textContent; el.textContent = ''; el.setAttribute('aria-label', t);
  [...t].forEach(ch => { const a = document.createElement('span'); a.className = 'ch'; a.setAttribute('aria-hidden', 'true'); const b = document.createElement('span'); b.className = 'ci'; b.textContent = ch; a.append(b); el.append(a); });
});
function splitWords(el, out) {
  [...el.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(p => { if (!p) return; if (/^\s+$/.test(p)) frag.append(p); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = p; out.push(s); frag.append(s); } });
      n.replaceWith(frag);
    } else if (n.nodeType === 1) splitWords(n, out);
  });
}
const litWords = { uk: [], en: [] };
$$('[data-words]').forEach(el => splitWords(el, litWords[el.lang]));
/* лічильники-одометри */
const odos = $$('.odo').map(el => {
  const txt = el.dataset.odo, digs = [];
  el.setAttribute('aria-label', txt); el.textContent = '';
  [...txt].forEach(ch => {
    if (/\d/.test(ch)) { const d = document.createElement('span'); d.className = 'dg'; d.setAttribute('aria-hidden', 'true'); const st = document.createElement('span'); st.className = 'strip'; for (let r = 0; r < 3; r++) for (let n = 0; n < 10; n++) { const b = document.createElement('b'); b.textContent = n; st.append(b); } d.append(st); el.append(d); digs.push({ st, v: +ch }); }
    else { const s = document.createElement('span'); s.className = 'sy'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch; el.append(s); }
  });
  return { el, digs, done: false };
});
/* на другому мовному наборі «1 000+» і «1,000+» — одометр має обидві мови: перебудуємо при зміні мови */
const odoText = { uk: ['3,5+', '1 000+', '~7'], en: ['3.5+', '1,000+', '~7'] };
function buildOdo(lang) { odos.forEach((o, i) => { const txt = odoText[lang][i]; o.el.dataset.odo = txt; o.el.textContent = ''; o.digs = []; [...txt].forEach(ch => { if (/\d/.test(ch)) { const d = document.createElement('span'); d.className = 'dg'; const st = document.createElement('span'); st.className = 'strip'; for (let r = 0; r < 3; r++) for (let n = 0; n < 10; n++) { const b = document.createElement('b'); b.textContent = n; st.append(b); } d.append(st); o.el.append(d); o.digs.push({ st, v: +ch }); } else { const s = document.createElement('span'); s.className = 'sy'; s.textContent = ch; o.el.append(s); } }); o.el.setAttribute('aria-label', txt); }); }
buildOdo(S.lang);

/* ---------- рядки налаштувань (панель + мобільне меню) ---------- */
const tpl = $('#tpl-rows');
$$('.pop-rows').forEach(host => {
  const pre = host.dataset.prefix;
  const html = tpl.innerHTML.replace(/id="__lang-ua"/, `id="${pre}lang-ua"`).replace(/id="__lang-en"/, `id="${pre}lang-en"`)
    .replace(/id="__theme-toggle"/, `id="${pre}theme-toggle"`).replace(/id="__effects-toggle"/, `id="${pre}effects-toggle"`)
    .replace(/__mm/g, pre + 'mm');
  host.innerHTML = html;
  $$('.rowline', host).forEach((r, i) => r.style.setProperty('--n', i + 1));
  host.style.display = 'contents';
});
$$('.mm-nav a').forEach((a, i) => a.style.setProperty('--n', i));

/* ---------- toast ---------- */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800); }

/* ============================================================
   ВИМІРИ
   ============================================================ */
const M = { cx0: 0, cy0: 0, R0: 100, stx: 0, sty: 0, pw: 200, SR: 200, rowY: [], rowH: 120, rowsTop: 0, rowsBot: 0, arrow: { x: 0, y: 0 }, LY: 0 };
function measure() {
  S.W = innerWidth; S.H = innerHeight; S.mobile = S.W <= 680;
  S.dpr = Math.min(devicePixelRatio || 1, S.mobile ? 1.5 : 2);
  cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr);
  const a = hero.anchor; // кільце героя: єдине джерело істини — CSS
  const pinH = pins[0];
  M.R0 = a.offsetWidth / 2; M.cx0 = a.offsetLeft + M.R0; M.cy0 = a.offsetTop + M.R0;
  const pr = anchorPh.getBoundingClientRect(); M.stx = pr.left; M.sty = pr.top; M.pw = pr.width;
  M.SR = anchorSp.getBoundingClientRect().width;
  phonesEl.style.setProperty('--pwp', M.pw + 'px');
  M.LY = S.H * (S.mobile ? .24 : .30);
  measureRows();
}
function measureRows() {
  const rows = $$('.row', rowsEl);
  M.rowY = rows.map(r => rowsEl.offsetTop + r.offsetTop);
  M.rowH = rows[0] ? rows[0].offsetHeight : 120;
  M.rowsTop = M.rowY[0]; M.rowsBot = rowsEl.offsetTop + rowsEl.offsetHeight;
  if (rows[1]) { const ar = rows[1].querySelector('.arr'); M.arrow = { x: rowsEl.offsetLeft + ar.offsetLeft + 26, y: M.rowY[1] + rows[1].offsetHeight / 2 }; }
}

/* ============================================================
   ПАЛІТРИ ТА ПОЛОТНО
   ============================================================ */
const PAL = {
  dark: { comp: 'lighter', rim: ['#ffe0b8', '#ff8a3a', '#b4551f', '#ff7a45'], disc: ['#091018', '#291e1b', '#8d421d'], film: '255,164,112', dust: '255,216,176', line: '255,176,120', hor: ['255,222,176', '255,128,70', '234,83,13'], core: '255,247,202' },
  light: { comp: 'source-over', rim: ['#ffc896', '#f2803a', '#c2551f', '#f2683a'], disc: ['#fff6eb', '#ffd2ac', '#ffb37c'], film: '185,82,37', dust: '185,82,37', line: '185,82,37', hor: ['255,230,196', '255,150,92', '240,104,50'], core: '255,255,255' }
};
/* пил: спрайти різної різкості */
const sprites = {};
function sprite(rgb, soft) {
  const k = rgb + soft; if (sprites[k]) return sprites[k];
  const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d');
  const g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(soft, `rgba(${rgb},.55)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 48, 48); return sprites[k] = c;
}
const dust = [];
function initDust() {
  dust.length = 0; const n = S.mobile ? 26 : 62;
  for (let i = 0; i < n; i++) dust.push({ x: Math.random(), y: Math.random(), z: Math.random(), vx: (Math.random() - .5) * .006, vy: -.002 - Math.random() * .005, ph: Math.random() * TAU, sz: 1 + Math.random() * 2.4 });
}
/* параметри паралаксу й курсора */
const par = { x: new Spring(70, 10), y: new Spring(70, 10) };
const ptr = { x: S.W * .6, y: S.H * .5, nx: 0, ny: 0, vx: 0, vy: 0, has: false, down: false };
const curAng = new Spring(40, 9, 0);

/* розрахунок стану дуги за g */
function arcState(g) {
  const A = { ring: { alpha: 0 }, orb: { alpha: 0 }, hor: { alpha: 0 }, dust: 1, lights: [] };
  const W = S.W, H = S.H, LY = M.LY;
  /* ---- 01 → 02: кільце росте, виходить за екран і стає лінією ---- */
  const e1 = w(g, .22, 1.3);
  if (g < 5.0) {
    const R0 = M.R0, big = Math.max(W, H) * 42;
    const qr = Math.pow(e1, 1.45), qt = smooth(w(e1, .0, 1));
    const R = e1 <= 0 ? R0 : R0 * Math.pow(big / R0, qr);
    const top = lerp(M.cy0 - R0, LY, qt), cx = lerp(M.cx0, W * .5, qt);
    A.ring = { cx, cy: top + R, R, alpha: 1, sx: 1, thick: lerp(1, .5, w(e1, .35, 1)), glow: lerp(1, .55, w(e1, .35, 1)), disc: 1 - w(e1, 0, .5), flare: 1 - w(e1, .4, .8), curs: 1 - w(e1, 0, .3), a0: -2.5 };
    A.lineE = -1;
    if (g > 1.3) { A.ring.energy = w(g, 1.55, 2.45); }
    /* ---- 02 → 03: лінія опускається і відкриває роботи ---- */
    if (g > 3.0) {
      const yFirst = M.rowsTop, yEnd = M.rowsBot;
      const y = g < 3.4 ? lerp(LY, yFirst, smooth(w(g, 3.0, 3.4))) : lerp(yFirst, yEnd, easeIO(w(g, 3.45, 4.5)));
      A.ring.cy = y + R; A.lineY = y;
      A.ring.energy = -1;
      A.ring.alpha = 1 - w(g, 4.55, 4.85);
    }
    if (g > 4.95) A.ring.alpha = 0;
  }
  /* ---- 04: дуга повертається за центральним телефоном ---- */
  const sx0 = M.stx, sy0 = M.sty, ph = M.pw * 2.175;
  const Rs = M.SR * 1.15;
  if (g > 6.3 && g < 9.4) {
    const al = w(g, 6.3, 7.1) * (1 - w(g, 9.0, 9.35));
    const al2 = Math.cos(smooth(w(g, 8.7, 9.25)) * 1.5);  // перевертання ребром
    A.ring = { cx: sx0, cy: sy0, R: Rs * lerp(1, .87, easeIO(w(g, 8.7, 9.25))), alpha: al, sx: Math.max(.004, g > 8.7 ? Math.abs(Math.cos(easeIO(w(g, 8.7, 9.25)) * Math.PI * .489)) : 1), thick: 1, glow: 1, disc: 0, flare: 1, curs: .6, a0: -2.5 };
  }
  /* ---- 05: орбіти / сфера ---- */
  if (g > 8.8 && g < 11.2) {
    const spread = easeIO(w(g, 9.1, 10.0));
    const appr = easeIn(w(g, 10.3, 11.0));
    A.orb = { alpha: w(g, 8.85, 9.2) * (1 - w(g, 10.5, 11.0)), spread, k: appr, cx: sx0, cy: sy0, R: M.SR };
  }
  /* ---- 06: тепле світло горизонту ---- */
  if (g > 10.4) A.hor = { alpha: smooth(w(g, 10.55, 11.2)) };
  A.dust = 1;
  return A;
}

/* ---- малювання кільця (і великої дуги як лінії) ---- */
function drawRing(r, t) {
  if (!r || r.alpha < .004 || !r.R) return;
  const P = PAL[S.theme], W = S.W, H = S.H;
  const X = r.cx - par.x.x * 11, Y = r.cy - par.y.x * 7, R = r.R, sx = r.sx ?? 1;
  const huge = R > Math.max(W, H) * 2.2;
  const reveal = r.reveal ?? 1, a0 = r.a0 ?? -2.5, TOP = -Math.PI / 2;
  let from = a0, to = a0 + TAU * reveal;
  if (huge) { const d = Math.max(Math.abs(-60 - X), Math.abs(W + 60 - X)) / R + .01; from = TOP - d; to = TOP + d; }
  const th = r.thick ?? 1, gl = r.glow ?? 1;
  ctx.save(); ctx.translate(X, Y);
  /* темний диск (лише поки ріст не вивів його за екран) */
  if (!huge && (r.disc ?? 1) > .01) {
    ctx.save(); ctx.globalAlpha = r.alpha * r.disc; ctx.scale(sx, 1);
    const g = ctx.createRadialGradient(R * .08, R * .02, 0, 0, 0, R);
    g.addColorStop(0, P.disc[0]); g.addColorStop(.62, P.disc[0]); g.addColorStop(.9, P.disc[1]); g.addColorStop(.985, P.disc[2]); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.globalCompositeOperation = P.comp;
  let grad;
  if (huge) {
    grad = ctx.createLinearGradient(-X, 0, W - X, 0);
    const c = S.theme === 'dark' ? '255,176,120' : '185,82,37';
    grad.addColorStop(0, `rgba(${c},0)`); grad.addColorStop(.18, `rgba(${c},.8)`); grad.addColorStop(.5, `rgba(${c},1)`); grad.addColorStop(.82, `rgba(${c},.8)`); grad.addColorStop(1, `rgba(${c},0)`);
  } else {
    grad = ctx.createLinearGradient(-R * sx, -R, R * sx, R);
    grad.addColorStop(0, P.rim[0]); grad.addColorStop(.35, P.rim[1]); grad.addColorStop(.7, P.rim[2]); grad.addColorStop(1, P.rim[3]);
  }
  const pulse = 1 + .07 * Math.sin(t * .8) + .03 * Math.sin(t * 1.9);   // ледь помітна зміна інтенсивності
  const light = S.theme === 'light';
  const pass = light ? [[18, .05], [8, .10], [3.2, .5], [1.8, 1]] : [[26, .045], [12, .09], [5, .2], [2.2, .95]];
  for (const [wd, al] of pass) {
    ctx.lineWidth = Math.max(.6, wd * th * (wd > 3 ? gl : 1)); ctx.globalAlpha = r.alpha * al * pulse * (wd > 3 ? gl : 1);
    ctx.strokeStyle = grad; ctx.beginPath(); ctx.ellipse(0, 0, R * sx, R, 0, from, to); ctx.stroke();
  }
  /* прогрес-світло вздовж лінії (слова «загораються») */
  if (huge && r.energy >= 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(-X - 10, -R - 40, W * r.energy + 10, 80); ctx.clip();
    for (const [wd, al] of [[10, .12], [3, .6], [1.6, 1]]) { ctx.lineWidth = wd; ctx.globalAlpha = r.alpha * al; ctx.strokeStyle = S.theme === 'dark' ? '#ffd6a8' : '#d4622b'; ctx.beginPath(); ctx.ellipse(0, 0, R, R, 0, from, to); ctx.stroke(); }
    ctx.restore();
  }
  if (!huge) {
    /* тонкі концентричні лінії з різною швидкістю */
    const lines = [[1.07, .2, 6, 31], [1.17, .13, 14, -23], [1.34, .08, 3, 17]];
    lines.forEach(([k, al, dash, sp], i) => {
      ctx.globalAlpha = r.alpha * al * (r.thick ?? 1) * (1 + .15 * Math.sin(t * .6 + i)); ctx.lineWidth = 1; ctx.strokeStyle = `rgba(${P.line},1)`;
      ctx.setLineDash(i === 0 ? [] : [dash, dash * 1.6]); ctx.lineDashOffset = -t * sp;
      ctx.beginPath(); ctx.ellipse(0, 0, R * k * sx, R * k, 0, from, to); ctx.stroke();
    });
    ctx.setLineDash([]);
  }
  /* комета: повний оберт ≈ 25 с */
  let ha;
  const sweep = (t * 90) % (W * 1.3) - W * .15;
  if (r.headOverride != null) ha = r.headOverride;
  else if (huge) ha = TOP + (sweep - X) / R;
  else ha = a0 + (t - S.cometT0) * TAU / 25;
  const tail = huge ? .0004 * W / (R / 1e4 + 1) * 6 : 1.15;
  const cometStrip = (ang, len, wd, al, dir) => {
    const n = 30;
    for (let i = 0; i < n; i++) { const f = i / n; ctx.globalAlpha = r.alpha * al * Math.pow(1 - f, 1.7); ctx.lineWidth = wd * (1 - f * .55); ctx.strokeStyle = S.theme === 'dark' ? '#ffd9a8' : '#e8793a'; const a1 = ang - dir * f * len, a2 = ang - dir * (f + 1.2 / n) * len; ctx.beginPath(); ctx.ellipse(0, 0, R * sx, R, 0, Math.min(a1, a2), Math.max(a1, a2)); ctx.stroke(); }
  };
  if (reveal >= .999 || r.headOverride != null) {
    cometStrip(ha, huge ? W * .2 / R : tail, 3, .9, 1);
    if (!huge) { cometStrip(ha + Math.PI * .9, .9, 1.6, .32, -1); }
  }
  /* реакція підсвітки на курсор */
  if ((r.curs ?? 0) > .02 && !huge && S.fine && ptr.has) {
    const ang = curAng.x, ca = r.curs * r.alpha * (S.theme === 'dark' ? 1 : .6);
    for (const [span, al, wd] of [[.95, .06, 7], [.6, .12, 3.2], [.28, .22, 1.8]]) { ctx.globalAlpha = ca * al; ctx.lineWidth = wd; ctx.strokeStyle = '#ffe0bd'; ctx.beginPath(); ctx.ellipse(0, 0, R * sx, R, 0, ang - span / 2, ang + span / 2); ctx.stroke(); }
  }
  /* оптичний відблиск камери */
  if ((r.flare ?? 0) > .02 && !huge) {
    const hx = Math.cos(ha) * R * sx, hy = Math.sin(ha) * R;
    ctx.save(); ctx.translate(hx, hy); ctx.globalAlpha = r.alpha * r.flare * pulse;
    const g1 = ctx.createRadialGradient(0, 0, 0, 0, 0, 46); g1.addColorStop(0, `rgba(${P.core},1)`); g1.addColorStop(.12, 'rgba(255,214,150,.95)'); g1.addColorStop(.35, 'rgba(255,115,5,.4)'); g1.addColorStop(1, 'rgba(255,105,41,0)');
    ctx.fillStyle = g1; ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU); ctx.fill();
    ctx.rotate(-.14); const L = W * .11, g2 = ctx.createLinearGradient(-L, 0, L, 0);
    g2.addColorStop(0, 'rgba(255,216,146,0)'); g2.addColorStop(.42, 'rgba(255,216,146,.35)'); g2.addColorStop(.5, 'rgba(255,247,206,1)'); g2.addColorStop(.58, 'rgba(255,199,139,.3)'); g2.addColorStop(1, 'rgba(255,199,139,0)');
    ctx.fillStyle = g2; ctx.fillRect(-L, -.9, L * 2, 1.8);
    ctx.restore();
  }
  ctx.restore();
}

/* ---- 3D-сфера з орбіт ---- */
const NORB = 21;
const orbits = Array.from({ length: NORB }, (_, i) => ({ i, beta: Math.sin(i * 2.1) * .5, spin: (.09 + (i % 5) * .03) * (i % 2 ? 1 : -1), w: i === 0 ? 1.4 : 1 }));
const sph = { base: 0, yaw: 0, pitch: .3, speed: 1, hold: -1, cy: new Spring(30, 9), cp: new Spring(30, 9), ty: new Spring(60, 12), tp: new Spring(60, 12), pulses: [], autoT: 2 };
const TECH = [
  { n: 'React', o: 0, a: 0 }, { n: 'Next.js', o: 4, a: 1.1 }, { n: 'TypeScript', o: 8, a: 2.4 }, { n: 'Vue.js 3', o: 11, a: 3.7 },
  { n: 'React Native', o: 14, a: 4.8 }, { n: 'Node.js', o: 17, a: 5.6 }, { n: 'PostgreSQL', o: 19, a: .8 }, { n: 'Claude Code', o: 2, a: 2.0 }
];
const LINKS = [[0, 1], [1, 2], [0, 4], [2, 5], [5, 6], [3, 2], [7, 2]];
TECH.forEach((t, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tg'; b.textContent = t.n; b.dataset.cursor = 'link'; t.el = b; t.i = i;
  b.addEventListener('pointerenter', () => { sph.hover = i; linkPulse(i); }); b.addEventListener('pointerleave', () => { if (sph.hover === i) sph.hover = -1; });
  b.addEventListener('click', () => { sph.hold = sph.hold === i ? -1 : i; });
  techsEl.append(b);
});
function orbitPt(o, th, R, yaw, pitch) {
  const al = o.alpha, cb = Math.cos(o.beta * o.spreadK), sb = Math.sin(o.beta * o.spreadK);
  let x = Math.cos(th) * R, y = Math.sin(th) * R, z = 0;
  const x1 = x * Math.cos(al), z1 = -x * Math.sin(al);
  const y2 = y * cb - z1 * sb, z2 = y * sb + z1 * cb;
  const x3 = x1 * Math.cos(yaw) + z2 * Math.sin(yaw), z3 = -x1 * Math.sin(yaw) + z2 * Math.cos(yaw);
  const y4 = y2 * Math.cos(pitch) - z3 * Math.sin(pitch), z4 = y2 * Math.sin(pitch) + z3 * Math.cos(pitch);
  return [x3, y4, z4, x1, y2, z2];
}
const projection = { pts: [] };
function drawOrbits(o, t) {
  if (!o || o.alpha < .004) return;
  const P = PAL[S.theme], R = o.R, FL = R * (3.2 - 2.0 * o.k), mag = 1 + o.k * 2.2;
  const cx = o.cx - par.x.x * 6, cy = o.cy - par.y.x * 4;
  ctx.save(); ctx.globalCompositeOperation = P.comp; ctx.lineCap = 'round';
  const yaw = sph.yaw, pitch = sph.pitch;
  orbits.forEach(ob => {
    ob.alpha = lerp(Math.PI / 2, (ob.i / NORB - .5) * Math.PI + Math.PI / 2, o.spread); ob.spreadK = o.spread;
    const N = 64; let prev = null, segs = [[], []];
    for (let k = 0; k <= N; k++) {
      const th = k / N * TAU, p = orbitPt(ob, th, R, yaw, pitch);
      const s = FL / Math.max(FL - p[2], R * .12) * mag, X = cx + p[0] * s, Y = cy + p[1] * s, near = p[2] > 0 ? 1 : 0;
      segs[near].push(X, Y, k);
    }
    /* дальня половина слабша, ближня чіткіша */
    for (const near of [0, 1]) {
      ctx.strokeStyle = `rgba(${P.film},1)`; ctx.lineWidth = near ? 1.15 : .8; ctx.globalAlpha = o.alpha * (near ? .58 : .17) * ob.w * (S.theme === 'dark' ? 1 : .8);
      ctx.beginPath(); const a = segs[near]; let last = -9;
      for (let j = 0; j < a.length; j += 3) { if (a[j + 2] - last !== 1) ctx.moveTo(a[j], a[j + 1]); else ctx.lineTo(a[j], a[j + 1]); last = a[j + 2]; }
      ctx.stroke();
    }
  });
  /* зв'язки між технологіями та імпульси */
  projection.cx = cx; projection.cy = cy; projection.FL = FL; projection.R = R; projection.mag = mag; projection.alpha = o.alpha;
  ctx.restore();
}
function techFrame(g, dt, t) {
  const on = g > 9.35 && g < 10.6;
  techsEl.classList.toggle('on', on && S.mode === 'wow');
  const o = projection; if (!on || !o.R) { o.fade = 0; return; }
  const fade = w(g, 9.7, 10.05) * (1 - w(g, 10.2, 10.5));
  const arr = [];
  TECH.forEach(tc => {
    const ob = orbits[tc.o]; const th = tc.a + t * ob.spin * sph.speed;
    const p = orbitPt(ob, th, o.R, sph.yaw, sph.pitch);
    const s = o.FL / Math.max(o.FL - p[2], o.R * .12) * o.mag; const x = o.cx + p[0] * s, y = o.cy + p[1] * s, d = (p[2] / o.R + 1) / 2;
    tc.sx = x; tc.sy = y; tc.d = d; tc.q = p; tc.th = th;
    const sel = sph.hold === tc.i, dim = sph.hold >= 0 && !sel;
    const sc = (.78 + d * .42) * (sel ? 1.3 : 1);
    tc.el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${sc})`;
    tc.el.style.opacity = (fade * (.28 + d * .72) * (dim ? .45 : 1)).toFixed(3);
    tc.el.style.zIndex = Math.round(d * 100);
    tc.el.style.pointerEvents = fade > .5 ? 'auto' : 'none';
    tc.el.classList.toggle('sel', sel);
  });
  projection.fade = fade;
}
function linkPulse(i) { const base = performance.now(); let k = 0; LINKS.forEach(([a, b]) => { if (a === i || b === i) { sph.pulses.push({ a: a === i ? a : b, b: a === i ? b : a, t0: base + k * 520, dur: 800 }); k++; } }); }
function chainPulse() { const base = performance.now(); sph.pulses.push({ a: 0, b: 1, t0: base, dur: 800 }, { a: 1, b: 2, t0: base + 800, dur: 800 }, { a: 2, b: 5, t0: base + 1600, dur: 800 }); }
function drawPulses(now) {
  const o = projection; if (!o.fade || o.fade < .05) return;
  const P = PAL[S.theme]; ctx.save(); ctx.globalCompositeOperation = P.comp;
  LINKS.forEach(([a, b]) => { const A = TECH[a], B = TECH[b]; if (!A.sx) return; ctx.globalAlpha = o.fade * .09 * (sph.hold >= 0 ? .5 : 1); ctx.strokeStyle = `rgba(${P.film},1)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(A.sx, A.sy); ctx.quadraticCurveTo((A.sx + B.sx) / 2, (A.sy + B.sy) / 2 - 24, B.sx, B.sy); ctx.stroke(); });
  sph.pulses = sph.pulses.filter(p => now < p.t0 + p.dur + 200);
  sph.pulses.forEach(p => {
    const u = (now - p.t0) / p.dur; if (u < 0 || u > 1.2) return;
    const A = TECH[p.a], B = TECH[p.b]; const cx = (A.sx + B.sx) / 2, cy = (A.sy + B.sy) / 2 - 24;
    const pt = f => { const m = 1 - f; return [m * m * A.sx + 2 * m * f * cx + f * f * B.sx, m * m * A.sy + 2 * m * f * cy + f * f * B.sy]; };
    const uu = clamp(u);
    for (let k = 0; k < 14; k++) { const f = clamp(uu - k * .018); const [x, y] = pt(f); ctx.globalAlpha = o.fade * (1 - k / 14) * .9; const r = 5 * (1 - k / 18) + 1; ctx.fillStyle = k ? '#ffb070' : '#fff1d0'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    A.el.classList.toggle('pulse', u < .15 && u > 0); B.el.classList.toggle('pulse', u > .9 && u < 1.2);
  });
  ctx.restore();
}

/* ---- теплий горизонт ---- */
function drawHorizon(h, t) {
  if (!h || h.alpha < .004) return;
  const P = PAL[S.theme], W = S.W, H = S.H, a = h.alpha, y = H * (S.mobile ? .9 : .88), Rh = W * 1.7;
  const cx = W * .5 - par.x.x * 8, cyc = y + Rh;
  ctx.save();
  const pulse = 1 + .04 * Math.sin(t * .6);
  /* розсіяне світло над лімбом */
  let g = ctx.createRadialGradient(W * .6, y + H * .12, 0, W * .6, y + H * .12, Math.max(W * .7, H));
  g.addColorStop(0, `rgba(${P.hor[0]},${S.theme === 'dark' ? .9 : .85})`); g.addColorStop(.22, `rgba(${P.hor[1]},${S.theme === 'dark' ? .55 : .5})`); g.addColorStop(.5, `rgba(${P.hor[2]},.16)`); g.addColorStop(1, `rgba(${P.hor[2]},0)`);
  ctx.globalAlpha = a * pulse; ctx.fillStyle = g; ctx.save(); ctx.scale(1, .62); ctx.translate(0, y * (1 / .62 - 1) - H * .1); ctx.fillRect(0, 0, W, H / .62); ctx.restore();
  /* планета (затемнення під лімбом) */
  ctx.globalAlpha = a; ctx.fillStyle = S.theme === 'dark' ? '#07080b' : '#f3ede6'; ctx.beginPath(); ctx.arc(cx, cyc, Rh, 0, TAU); ctx.fill();
  /* лімб і концентричні орбіти, що розійшлися */
  ctx.globalCompositeOperation = P.comp;
  const d = Math.min(1.2, W * .8 / Rh);
  const lg = ctx.createLinearGradient(0, 0, W, 0); const c = S.theme === 'dark' ? '255,200,140' : '210,98,43';
  lg.addColorStop(0, `rgba(${c},0)`); lg.addColorStop(.3, `rgba(${c},.8)`); lg.addColorStop(.62, `rgba(${c},1)`); lg.addColorStop(1, `rgba(${c},0)`);
  [[0, 1, 2.4], [-10, .35, 8], [-26, .22, 1.2], [-54, .15, 1], [-95, .1, 1], [-150, .06, 1]].forEach(([off, al, wd]) => {
    ctx.globalAlpha = a * al; ctx.lineWidth = wd; ctx.strokeStyle = lg; ctx.beginPath(); ctx.arc(cx, cyc, Rh - off * 1, -Math.PI / 2 - d, -Math.PI / 2 + d); ctx.stroke();
  });
  /* сонце на лімбі */
  const sx = W * .62, sy = y - ((sx - cx) ** 2) / (2 * Rh);
  ctx.globalAlpha = a * pulse; let g2 = ctx.createRadialGradient(sx, sy, 0, sx, sy, 120); g2.addColorStop(0, `rgba(${P.core},1)`); g2.addColorStop(.1, 'rgba(255,214,150,.9)'); g2.addColorStop(.4, 'rgba(255,120,40,.3)'); g2.addColorStop(1, 'rgba(255,100,40,0)');
  ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(sx, sy, 120, 0, TAU); ctx.fill();
  const sg = ctx.createLinearGradient(sx - W * .25, 0, sx + W * .25, 0); sg.addColorStop(0, 'rgba(255,220,160,0)'); sg.addColorStop(.5, 'rgba(255,246,214,1)'); sg.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = sg; ctx.fillRect(sx - W * .25, sy - .8, W * .5, 1.6);
  ctx.restore();
  A_hor = { cx, cy: cyc, R: Rh };
}
let A_hor = null;

/* ---- пил у променях ---- */
function lightAt(x, y, A) {
  let l = 0; const r = A.ring;
  const f = (c, R, a, wdt) => { if (!R || a < .01) return; const d = Math.abs(Math.hypot(x - c.cx, y - c.cy) - R); l = Math.max(l, a * Math.exp(-Math.pow(d / wdt, 2))); };
  if (r.alpha > .01) f({ cx: r.cx, cy: r.cy }, r.R, r.alpha, Math.min(r.R * .24, 150));
  if (A.orb.alpha > .01) f({ cx: A.orb.cx, cy: A.orb.cy }, A.orb.R * (1 + A.orb.k * 1.2), A.orb.alpha * .7, A.orb.R * .3);
  if (A.hor.alpha > .01 && A_hor) f({ cx: A_hor.cx, cy: A_hor.cy }, A_hor.R, A.hor.alpha, S.H * .22);
  if (ptr.has && S.fine) l = Math.max(l, .45 * Math.exp(-Math.pow(Math.hypot(x - ptr.x, y - ptr.y) / 140, 2)));
  return l;
}
function drawDust(A, dt, t) {
  const P = PAL[S.theme], W = S.W, H = S.H; ctx.save(); ctx.globalCompositeOperation = P.comp;
  const speedK = 1 + Math.min(Math.hypot(ptr.vx, ptr.vy) / 40, 2) * .0;
  for (const d of dust) {
    d.x += d.vx * dt * (.4 + d.z); d.y += d.vy * dt * (.4 + d.z); d.ph += dt * .6;
    if (d.x < -.05) d.x = 1.05; if (d.x > 1.05) d.x = -.05; if (d.y < -.05) d.y = 1.05;
    let x = d.x * W - par.x.x * (4 + d.z * 22), y = d.y * H - par.y.x * (3 + d.z * 14) + Math.sin(d.ph) * 6 * d.z;
    if (ptr.has && S.fine) { const dx = x - ptr.x, dy = y - ptr.y, q = Math.hypot(dx, dy); if (q < 130) { const f = (1 - q / 130) * 18 * (.3 + d.z); x += dx / (q || 1) * f; y += dy / (q || 1) * f; } }
    const lit = lightAt(x, y, A); const out = d.z > .82 || d.z < .12;   // дальні й найближчі — поза фокусом
    const size = (out ? 5 + d.z * 9 : d.sz * (.7 + d.z * 1.2)) * (S.mobile ? .8 : 1);
    const a = (.05 + .95 * lit) * A.dust * (out ? .45 : .8) * (.7 + .3 * Math.sin(d.ph * 1.7)) * (S.theme === 'dark' ? 1 : .55);
    if (a < .01) continue;
    ctx.globalAlpha = Math.min(.9, a); const sp = sprite(P.dust, out ? .15 : .4);
    ctx.drawImage(sp, x - size, y - size, size * 2, size * 2);
  }
  ctx.restore();
}

/* ============================================================
   ТЕЛЕФОНИ
   ============================================================ */
const phs = {};
$$('.ph', phonesEl).forEach(el => {
  const k = el.dataset.ph, box = $('.ph-box', el), src = { left: 'screen-left', right: 'screen-right', center: 'screen-center' }[k];
  let h = ''; for (let z = -4; z <= 4; z += 1) h += `<i class="sl2" style="transform:translateZ(${z}px)"></i>`;
  h += '<i class="side l"></i><i class="side r"></i><div class="bk"></div>';
  h += `<div class="fr"><div class="scr" style="background-image:url(../../../public/app/${src}.webp)"></div><div class="dim"></div><div class="gl"></div><div class="isl"></div></div>`;
  box.innerHTML = h;
  const sh = $('.ph-sh', el); phonesEl.append(sh);
  phs[k] = { el, box, sh, fr: $('.fr', box) };
});
/* стан кожного телефона за g: у «pw» одиницях, центр — у (cx, cy) */
function phoneStates(g, final) {
  const st = { center: {}, left: {}, right: {} };
  const q1 = easeIO(w(g, 4.9, 5.3));                                  // Роботи → FieldQuote: прев'ю стає телефоном
  const fly = smooth(w(g, 4.85, 5.3));
  const rot = easeIO(w(g, 5.65, 6.6));                                // ребро → екран до глядача
  const fan = easeIO(w(g, 6.9, 7.7));
  const back = easeIO(w(g, 8.3, 8.7)), edge2 = easeIO(w(g, 8.7, 9.25));
  const c = st.center;
  c.fly = final ? 1 : fly; c.ry = final ? 0 : (g < 5.65 ? 86 * q1 + 2 * w(g, 5.3, 5.65) : lerp(88, 0, rot)) + edge2 * 88 * 1;
  if (!final && g >= 8.3) c.ry = 88 * edge2;
  c.rz = lerp(0, 4, w(g, 6.6, 7.4)) * (1 - back) ; if (final) c.rz = 4;
  c.z = (final ? 32 : lerp(0, 32, w(g, 6.7, 7.5)) * (1 - back));
  c.s = 1; c.o = final ? 1 : w(g, 4.85, 4.98) * (1 - w(g, 9.1, 9.35));
  c.lit = final ? 1 : (g < 5.3 ? 1 - w(g, 5.0, 5.3) * .96 : w(g, 6.2, 6.85) * .96 + .04);
  c.gl = final ? 0 : w(g, 5.3, 6.0);
  c.gx = final ? 130 : lerp(-130, 130, w(g, 6.75, 7.4));
  const L = st.left, Rr = st.right, f = final ? 1 : fan * (1 - back);
  L.dx = -.66 * f; L.dy = .11 * f; L.rz = -12 * f; L.ry = 21 * f; L.z = lerp(-110, 0, f); L.s = lerp(.94, 1, f); L.o = final ? 1 : w(g, 6.9, 7.12) * (1 - w(g, 8.6, 8.72));
  Rr.dx = .66 * f; Rr.dy = .02 * f; Rr.rz = 15 * f; Rr.ry = -21 * f; Rr.z = lerp(-110, 0, f); Rr.s = lerp(.94, 1, f); Rr.o = L.o;
  L.lit = Rr.lit = 1; L.gl = Rr.gl = 0; L.gx = Rr.gx = 130;
  return st;
}
function placePhones(st, box, par2) {
  const pw = box.pw, phh = pw * 2.175;
  const mx = par2 ? par.x.x : 0, my = par2 ? par.y.x : 0;
  for (const k of ['left', 'right', 'center']) {
    const s = st[k], p = phs[k]; let x, y;
    if (k === 'center') {
      const f = s.fly ?? 1;
      x = lerp(box.arrow ? box.arrow.x : box.cx, box.cx, f); y = lerp(box.arrow ? box.arrow.y : box.cy, box.cy, f);
      s.s = lerp(.15, 1, f);
    } else { x = box.cx + s.dx * pw; y = box.cy + s.dy * phh; }
    const ry = (s.ry || 0) + (par2 ? mx * 2.2 : 0), rx = par2 ? -my * 1.6 : 0;
    p.el.style.opacity = (s.o ?? 1).toFixed(3);
    p.el.style.transform = `translate3d(${x - pw / 2}px,${y - phh / 2}px,${s.z || 0}px) rotate(${s.rz || 0}deg) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s.s ?? 1})`;
    p.box.style.setProperty('--gl', (s.gl ?? 0).toFixed(3));
    p.fr.style.setProperty('--dim', (1 - (s.lit ?? 1)).toFixed(3));
    p.fr.style.setProperty('--gx2', (s.gx ?? 130) + '%');
    const cy = Math.cos(ry * Math.PI / 180);
    p.sh.style.opacity = ((s.o ?? 1) * .55 * (s.lit ?? 1) * (k === 'center' && (s.fly ?? 1) < 1 ? s.fly : 1)).toFixed(3);
    p.sh.style.width = (pw * (.55 + .5 * Math.abs(cy)) * (s.s ?? 1)) + 'px';
    p.sh.style.transform = `translate3d(${x - pw * (.55 + .5 * Math.abs(cy)) * (s.s ?? 1) / 2}px,${y + phh * .5 * (s.s ?? 1) + 8}px,0)`;
  }
}

/* ============================================================
   ПОДІЇ: ВВІД
   ============================================================ */
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  ptr.vx = e.clientX - ptr.x; ptr.vy = e.clientY - ptr.y; ptr.x = e.clientX; ptr.y = e.clientY; ptr.has = true;
  ptr.nx = (e.clientX / S.W - .5) * 2; ptr.ny = (e.clientY / S.H - .5) * 2;
}, { passive: true });
document.addEventListener('pointerleave', () => { ptr.has = false; ptr.nx = ptr.ny = 0; });
addEventListener('pointerdown', () => { ptr.down = true; }); addEventListener('pointerup', () => { ptr.down = false; });
/* на дотик — легкий паралакс від прокручування */

/* ============================================================
   СЦЕНИ: оновлення DOM за g
   ============================================================ */
const el = id => document.getElementById(id);
const chapters = $$('.chapter');
let lastIdx = -1, hotRow = -1;
function setOpacity(e, o) { e.style.opacity = o <= 0 ? 0 : o >= 1 ? '' : o.toFixed(3); }
function maskIn(wi, p, y = 110) { wi.style.setProperty('--wy', ((1 - p) * y).toFixed(2) + '%'); }
function sceneIndex(g) { return g < 1.15 ? 0 : g < 3.15 ? 1 : g < 5.15 ? 2 : g < 8.5 ? 3 : g < 10.45 ? 4 : 5; }

function updateScenes(g, dt) {
  const W = S.W, H = S.H;
  /* видимість пінів: поточна сцена ± перекриття 0.3 */
  pins.forEach((p, i) => p.classList.toggle('on', g > ST[i] - .32 && g < ST[i] + LEN[i] + .32 || i === 5 && g > ST[5] - .32));
  phonesEl.classList.toggle('on', g > 4.8 && g < 9.4);
  const idx = sceneIndex(g);
  if (idx !== lastIdx) { lastIdx = idx; $$('#rail i').forEach((i, k) => i.classList.toggle('on', k === idx)); $('#rail .rn b').textContent = '0' + (idx + 1); setNavActive(idx); }
  /* ---- 01 Портрет ---- */
  const e = w(g, .22, 1.3), ee = easeIO(e);
  if (!S.introOn) {
    hero.wrap.style.transform = e ? `translate3d(0,0,${(ee * 320).toFixed(1)}px)` : '';
    hero.wrap.style.opacity = e ? (1 - w(e, .55, .95)).toFixed(3) : '';
    hero.wrap.style.filter = e ? `blur(${(w(e, .3, 1) * 7).toFixed(1)}px)` : '';
    hero.glow.style.opacity = (1 - w(e, .2, .9)).toFixed(3);
    hero.glow.style.transform = `translate3d(${(-par.x.x * 3).toFixed(1)}px,${(-par.y.x * 2).toFixed(1)}px,0)`;
    const dz = (n, k) => { n.style.transform = e ? `translate3d(${(-ee * k.x).toFixed(1)}vw,${(-ee * k.y).toFixed(1)}vh,${(ee * k.z).toFixed(0)}px)` : ''; };
    dz(hero.first, { x: 9, y: 7, z: 560 }); dz(hero.last, { x: 5, y: 3.5, z: 330 });
    setOpacity(hero.first, 1 - w(e, .25, .62)); setOpacity(hero.last, 1 - w(e, .32, .72));
    hero.first.style.filter = e ? `blur(${(w(e, .2, .6) * 9).toFixed(1)}px)` : '';
    [hero.status, hero.role, hero.tech, hero.actions].forEach((n, i) => { const o = 1 - w(e, 0 + i * .03, .26 + i * .03); n.style.opacity = o >= 1 ? '' : o.toFixed(3); n.style.transform = e ? `translateY(${(-(1 - o) * 26).toFixed(1)}px)` : ''; });
    setOpacity(hero.foot, 1 - w(e, 0, .15));
  }
  /* ---- 02 Досвід ---- */
  const p2 = pins[1], in2 = w(g, 1.0, 1.32), out2 = w(g, 3.1, 3.32);
  setOpacity(p2, in2 * (1 - out2)); p2.style.transform = out2 ? `translateY(${-out2 * 36}px)` : '';
  const ch = (i, a, b) => { const c = chapters[i]; const p = w(g, a, b); c.style.opacity = p >= 1 ? '' : p.toFixed(3); c.style.transform = `translateX(${(-(1 - p) * 20).toFixed(1)}px)`; };
  ch(0, 1.25, 1.55); ch(1, 3.35, 3.6); ch(2, 5.5, 5.9); ch(3, 9.0, 9.3); ch(4, 10.75, 11.0);
  const L2 = w(g, 1.55, 2.45), words = litWords[S.lang];
  words.forEach((wd, i) => { const n = words.length, v = clamp(L2 * (n + 1.4) - i - .2, 0, 1); wd.style.setProperty('--lt', (v).toFixed(3)); });
  const lead = $('.lead', p2); const lp = w(g, 2.0, 2.3); lead.style.opacity = lp.toFixed(3); lead.style.transform = `translateY(${((1 - lp) * 14).toFixed(1)}px)`;
  const ms = $$('.m');
  ms.forEach((m, i) => {
    const a = 2.1 + i * .1, rv = w(g, a, a + .3), c = w(g, a + .05, a + .75);
    maskIn($('.mk strong', m), rv); m.style.setProperty('--mo', rv.toFixed(3)); const mt = $('.mt', m); mt.style.setProperty('--mty', ((1 - rv) * 14).toFixed(1) + 'px');
    const o = odos[i], ec = easeOut(c);
    o.digs.forEach((d, k) => { const lag = clamp(ec * (1 + k * .0) - (o.digs.length - 1 - k) * .0, 0, 1); const rolls = 1 + (o.digs.length - 1 - k) * .6; const pos = lerp(0, d.v + 10, easeOut(clamp(c * (1 + .22 * k)))); d.st.style.setProperty('--p', pos.toFixed(3)); });
    if (c >= 1 && !o.done) { o.done = true; o.el.classList.remove('flash'); void o.el.offsetWidth; o.el.classList.add('flash'); }
    if (c < .6) o.done = false;
  });
  /* ---- 03 Роботи ---- */
  const p3 = pins[2], in3 = w(g, 3.0, 3.32), out3 = w(g, 5.0, 5.35);
  setOpacity(p3, in3 * (1 - out3));
  $('#works-h').style.opacity = w(g, 3.3, 3.55).toFixed(3); $('#works-h').style.transform = `translateY(${((1 - w(g, 3.3, 3.55)) * 18).toFixed(1)}px)`;
  const lineY = A.lineY ?? M.rowsTop;
  $$('.row', rowsEl).forEach((r, i) => {
    const top = M.rowY[i], rv = g < 3.3 ? 0 : easeOut(clamp((lineY - top + 4) / (M.rowH * .6))), dv = g < 3.3 ? 0 : clamp((lineY - top + 30) / 70);
    r.style.setProperty('--rv', rv.toFixed(3)); r.style.setProperty('--dv', dv.toFixed(3));
    const fq = i === 1, exo = fq ? 1 - w(g, 5.08, 5.3) : 1 - w(g, 4.95, 5.2);
    r.style.setProperty('--exo', exo.toFixed(3)); r.style.setProperty('--exs', (1 - (1 - exo) * .06).toFixed(3)); r.style.setProperty('--exb', ((1 - exo) * 6).toFixed(1) + 'px');
  });
  rowsEl.style.setProperty('--dvb', (g < 3.3 ? 0 : clamp((lineY - M.rowsBot + 40) / 70)).toFixed(3));
  const hintO = w(g, 4.3, 4.5) * (1 - w(g, 4.9, 5.0)); $('#works-hint').style.opacity = hintO.toFixed(3);
  if (g > 4.9 || g < 3.4) { if (hotRow >= 0) setHot(-1); }
  /* ---- 04 FieldQuote ---- */
  const p4 = pins[3]; setOpacity(p4, w(g, 5.0, 5.3) * (1 - w(g, 8.55, 8.8)));
  const wls = $$('.wl .wi', p4);
  wls.forEach((wi, i) => maskIn(wi, easeOut(w(g, 7.45 + i * .24, 7.95 + i * .24))));
  const cap = $('#ph-cap'); cap.style.setProperty('--co', (w(g, 7.9, 8.3) * (1 - w(g, 8.35, 8.6))).toFixed(3));
  /* ---- 05 Стек ---- */
  const p5 = pins[4]; setOpacity(p5, w(g, 8.9, 9.15) * (1 - w(g, 10.3, 10.65)));
  $$('.sl .wi', p5).forEach((wi, i) => maskIn(wi, easeOut(w(g, 9.3 + i * .22, 9.8 + i * .22))));
  const sp = $('#stack-p'); const spp = w(g, 9.6, 9.9); sp.style.opacity = spp.toFixed(3); sp.style.transform = `translateY(${((1 - spp) * 16).toFixed(1)}px)`;
  const core = $('#core'); core.style.setProperty('--co', (w(g, 9.5, 9.9) * (1 - w(g, 10.2, 10.55))).toFixed(3)); core.style.opacity = core.style.getPropertyValue('--co');
  core.style.transform = `translate(-50%,-50%) scale(${(.85 + .15 * w(g, 9.5, 10.0)).toFixed(3)})`;
  const hs = $('#sphere-hint'); hs.style.opacity = (w(g, 9.9, 10.2) * (1 - w(g, 10.2, 10.45))).toFixed(3);
  /* ---- 06 Контакти ---- */
  const p6 = pins[5]; setOpacity(p6, w(g, 10.45, 10.8));
  $$('#fin-h .wi', p6).forEach((wi, i) => maskIn(wi, easeOut(w(g, 10.85 + i * .12, 11.3 + i * .12))));
  const fp = $('#fin-p'); const fpp = w(g, 11.15, 11.4); fp.style.opacity = fpp.toFixed(3); fp.style.transform = `translateY(${((1 - fpp) * 14).toFixed(1)}px)`;
  $$('#fin-links > *').forEach((b, i) => { const p = w(g, 11.25 + i * .07, 11.5 + i * .07); b.style.opacity = p.toFixed(3); b.style.setProperty('--ty', ((1 - p) * 16).toFixed(1)); });
}
/* кнопка email: transform уже зайнятий reveal, тому магніт іде через translate — див. CSS */

/* ---- ховер-галерея робіт ---- */
const pk = { x: new Spring(90, 14), y: new Spring(90, 14), on: false };
function setHot(i) {
  hotRow = i; $$('.row', rowsEl).forEach((r, k) => r.classList.toggle('is-hot', k === i));
  rowsEl.classList.toggle('has-hot', i >= 0);
  $$('.pk', peek).forEach((p, k) => p.classList.toggle('on', k === i));
  peek.classList.toggle('on', i >= 0 && S.fine && S.mode === 'wow');
}
$$('.row', rowsEl).forEach((r, i) => { r.addEventListener('pointerenter', e => { if (e.pointerType === 'touch') return; if (!pk.on) { pk.on = true; pk.x.x = pk.x.t = e.clientX; pk.y.x = pk.y.t = e.clientY; } setHot(i); }); });
rowsEl.addEventListener('pointerleave', () => { pk.on = false; setHot(-1); });
function peekFrame(dt) {
  if (!peek.classList.contains('on') && !pk.on) return;
  pk.x.t = ptr.x + 34; pk.y.t = ptr.y - peek.offsetHeight * .5;
  const x = pk.x.step(dt), y = pk.y.step(dt);
  const ry = clamp(pk.x.v * .018, -16, 16), rx = clamp(-pk.y.v * .018, -12, 12), rz = clamp(pk.x.v * .004, -4, 4);
  const mx = clamp(x, 8, S.W - peek.offsetWidth - 8), my = clamp(y, 8, S.H - peek.offsetHeight - 8);
  peek.style.transform = `translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
}

/* ---- активний пункт навігації ---- */
const navLinks = $$('.nav-link');
let navActive = 0;
function setNavActive(idx) {
  const map = { 0: 'home', 1: 'about', 2: 'work', 3: 'work', 4: 'work', 5: 'contact' };
  navLinks.forEach(a => a.classList.toggle('cur', a.id === 'nav-link-' + map[idx]));
  navActive = navLinks.findIndex(a => a.classList.contains('cur'));
  $$('.mm-nav a').forEach(a => a.classList.toggle('cur', a.id === 'mmenu-link-' + map[idx]));
}

/* ============================================================
   ХЕДЕР: рідке скло навігації
   ============================================================ */
const nav = $('#nav-desktop'), glass = $('.glass', nav);
const gl = { l: new Spring(380, 26), r: new Spring(170, 19), a: 0, target: -1, hov: -1, inited: false };
function navTargets() { return navLinks.map(a => [a.offsetLeft, a.offsetLeft + a.offsetWidth]); }
navLinks.forEach((a, i) => { a.addEventListener('pointerenter', () => { gl.hov = i; }); a.addEventListener('pointerleave', () => { gl.hov = -1; }); a.addEventListener('focus', () => { gl.hov = i; }); a.addEventListener('blur', () => { gl.hov = -1; }); });
function glassFrame(dt) {
  if (!nav.offsetWidth) return;
  const idx = gl.hov >= 0 ? gl.hov : navActive; if (idx < 0) { glass.style.opacity = 0; return; }
  const T = navTargets()[idx]; if (!T) return;
  if (!gl.inited) { gl.l.x = gl.l.t = T[0]; gl.r.x = gl.r.t = T[1]; gl.inited = true; }
  const dir = Math.sign((T[0] + T[1]) / 2 - (gl.l.x + gl.r.x) / 2);
  const classic = S.mode !== 'wow';
  /* головний край (за напрямком руху) жорсткіший, хвіст відстає — рідке розтягування */
  const lead = classic ? [520, 46] : [400, 26], trail = classic ? [520, 46] : [150, 17];
  if (dir >= 0) { gl.r.k = lead[0]; gl.r.c = lead[1]; gl.l.k = trail[0]; gl.l.c = trail[1]; } else { gl.l.k = lead[0]; gl.l.c = lead[1]; gl.r.k = trail[0]; gl.r.c = trail[1]; }
  gl.l.t = T[0]; gl.r.t = T[1];
  const l = gl.l.step(dt), r = gl.r.step(dt), wd = r - l, tw = T[1] - T[0];
  const stretch = clamp((wd - tw) / 120, -.1, .25), sy = 1 - stretch * .18 + clamp(Math.abs(gl.l.v + gl.r.v) / 20000, 0, .05);
  glass.style.width = Math.max(10, wd) + 'px'; glass.style.opacity = 1;
  glass.style.transform = `translateX(${l}px) scale(1,${sy.toFixed(3)})`;
  glass.style.setProperty('--sp', (50 + clamp((gl.l.v + gl.r.v) / 40, -45, 45)).toFixed(1) + '%');
  glass.style.setProperty('--gh', gl.hov >= 0 ? 1 : .6);
}

/* ---- логотип BH: орбіта крапки ---- */
const brand = $('#logo-link'), bd = $('.bd', brand), bdD = $('.d', bd), bdTr = $$('.tr', bd);
let orbitBusy = false;
function logoOrbit() {
  if (orbitBusy || S.rm) return; orbitBusy = true;
  const Rr = 15, N = 40, dur = 700, ease = 'cubic-bezier(.45,.05,.4,1)';
  const path = op => Array.from({ length: N + 1 }, (_, i) => { const f = i / N, a = f * TAU; return Object.assign({ transform: `translate(${(Rr * Math.sin(a)).toFixed(2)}px,${(Rr * (Math.cos(a) - 1)).toFixed(2)}px)`, offset: f }, op ? { opacity: op(f) } : {}); });
  /* крапка відділяється, описує коло зі світловим слідом і пружно повертається */
  const out = anim(bdD, path(), { duration: dur, easing: ease });
  bdTr.forEach((t, i) => anim(t, path(f => Math.sin(Math.PI * f) * (.6 - i * .09)), { duration: dur, delay: 26 * (i + 1), easing: ease }));
  out.onfinish = () => { anim(bdD, [{ transform: 'translate(0,-3px) scale(1.7)' }, { transform: 'translate(0,0) scale(1)' }], { duration: SPR.ms, easing: SPRING_EASE }); orbitBusy = false; };
}
brand.addEventListener('pointerenter', logoOrbit);

/* ---- налаштування: розширення кнопки в панель ---- */
const setBtn = $('#header-settings-toggle'), pop = $('#header-settings-menu');
let popT;
function openSettings(open) {
  const isOpen = pop.classList.contains('open'); if (open === isOpen) return;
  clearTimeout(popT);
  if (open) { pop.hidden = false; pop.classList.remove('closing'); void pop.offsetWidth; pop.classList.add('open'); }
  else { pop.classList.add('closing'); pop.classList.remove('open'); popT = setTimeout(() => { pop.hidden = true; pop.classList.remove('closing'); }, 460); }
  setBtn.setAttribute('aria-expanded', open); syncSegs();
}
setBtn.addEventListener('click', () => openSettings(!pop.classList.contains('open')));
document.addEventListener('pointerdown', e => { if (pop.classList.contains('open') && !e.target.closest('#settings')) openSettings(false); });

/* ---- мобільне меню ---- */
const burger = $('#menu-toggle'), mm = $('#mobile-menu'), scrim = $('#mm-scrim');
let mmT;
function openMenu(open, ev) {
  const isOpen = mm.classList.contains('open'); if (open === isOpen) return; clearTimeout(mmT);
  if (open) {
    mm.hidden = false; mm.classList.remove('closing'); const r = mm.getBoundingClientRect(), b = burger.getBoundingClientRect();
    const bx = b.left + b.width / 2, by = b.top + b.height / 2;
    mm.style.setProperty('--ox', ((bx - r.left) / r.width * 100).toFixed(1) + '%'); mm.style.setProperty('--oy', ((by - r.top) / r.height * 100).toFixed(1) + '%');
    void mm.offsetWidth; mm.classList.add('open'); scrim.classList.add('open'); body.classList.add('menu-open');
  } else { mm.classList.add('closing'); mm.classList.remove('open'); scrim.classList.remove('open'); body.classList.remove('menu-open'); mmT = setTimeout(() => { mm.hidden = true; mm.classList.remove('closing'); }, 420); }
  burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню'); if (open) syncSegs();
}
burger.addEventListener('click', e => openMenu(!mm.classList.contains('open'), e));
scrim.addEventListener('click', () => openMenu(false));
addEventListener('keydown', e => { if (e.key === 'Escape') { openMenu(false); openSettings(false); if (sph.hold >= 0) sph.hold = -1; } });

/* ---- перемикач мови: скляний індикатор між UA/EN ---- */
const segs = $$('.seg');
const segSpr = new WeakMap();
function syncSegs(instant) {
  segs.forEach(sg => {
    const on = $('button.on', sg), i = $('.seg-i', sg); if (!on || !sg.offsetWidth) return;
    let sp = segSpr.get(sg); const T = [on.offsetLeft, on.offsetWidth];
    if (!sp) { sp = { x: new Spring(320, 22, T[0]), wd: new Spring(260, 24, T[1]) }; segSpr.set(sg, sp); sp.x.t = T[0]; sp.wd.t = T[1]; apply(); }
    sp.x.t = T[0]; sp.wd.t = T[1]; if (instant) { sp.x.x = T[0]; sp.wd.x = T[1]; }
    function apply() { i.style.width = sp.wd.x + 'px'; i.style.transform = `translateX(${sp.x.x}px)`; }
    sp.apply = apply;
  });
}
function segFrame(dt) { segs.forEach(sg => { const sp = segSpr.get(sg); if (!sp || !sg.offsetWidth) return; if (Math.abs(sp.x.x - sp.x.t) < .05 && Math.abs(sp.x.v) < .05 && Math.abs(sp.wd.x - sp.wd.t) < .05) return; sp.x.step(dt); sp.wd.step(dt); sp.apply(); }); }
function setLang(l) {
  if (l === S.lang) return; root.classList.add('lang-swap');
  setTimeout(() => {
    S.lang = l; body.dataset.lang = l; root.lang = l; buildOdo(l); segs.forEach(sg => $$('button', sg).forEach(b => b.classList.toggle('on', b.dataset.lang === l)));
    syncSegs(); buildLetters(); measureRows(); root.classList.remove('lang-swap'); setNavActive(lastIdx);
  }, 150);
}
$$('.seg button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
$$('.seg').forEach(sg => $$('button', sg).forEach(b => b.classList.toggle('on', b.dataset.lang === S.lang)));

/* ---- перемикач теми: кругова хвиля ---- */
function applyTheme(t) {
  S.theme = t; root.dataset.theme = t; $$('[data-action=theme]').forEach(b => b.setAttribute('aria-checked', t === 'light'));
}
function setTheme(t, origin) {
  if (t === S.theme) return;
  const r = (origin || $('#header-settings-toggle')).getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const rad = Math.hypot(Math.max(x, S.W - x), Math.max(y, S.H - y)), DUR = 720, EASE = 'cubic-bezier(.65,.02,.2,1)';
  if (S.rm) { applyTheme(t); return; }
  /* мідне кільце хвилі */
  const ring = document.createElement('div');
  ring.style.cssText = `position:fixed;z-index:95;left:${x - rad}px;top:${y - rad}px;width:${rad * 2}px;height:${rad * 2}px;border-radius:50%;pointer-events:none;border:2px solid #ffb27a;box-shadow:0 0 40px 6px #ff8a4a88,inset 0 0 40px 6px #ff8a4a44;opacity:.0`;
  document.body.append(ring);
  anim(ring, [{ transform: 'scale(0)', opacity: .9 }, { transform: 'scale(1)', opacity: 0 }], { duration: DUR, easing: EASE }).onfinish = () => ring.remove();
  if (document.startViewTransition) {
    const vt = document.startViewTransition(() => { applyTheme(t); });
    vt.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] }, { duration: DUR, easing: EASE, pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  } else {
    const ov = document.createElement('div'); ov.style.cssText = `position:fixed;inset:0;z-index:94;pointer-events:none;background:${t === 'light' ? '#f6f6f4' : '#08090d'};clip-path:circle(0px at ${x}px ${y}px)`;
    document.body.append(ov); const a = anim(ov, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${rad}px at ${x}px ${y}px)` }], { duration: DUR, easing: EASE });
    setTimeout(() => applyTheme(t), DUR * .45); a.onfinish = () => { applyTheme(t); ov.remove(); };
  }
}

/* ---- режим ефектів: вау ↔ звичайний ---- */
const classicHost = { phones: pins[3], techs: null };
function setMode(m, origin, silent) {
  if (m === S.mode) return;
  if (!silent && !S.rm) { const r = (origin || $('#header-settings-toggle')).getBoundingClientRect(); const b = $('#bloom'); b.style.setProperty('--bx', r.left + r.width / 2 + 'px'); b.style.setProperty('--by', r.top + r.height / 2 + 'px'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
  const row = $$('[data-action=fx]'); row.forEach(x => { x.classList.remove('pulse'); void x.offsetWidth; x.classList.add('pulse'); });
  const idxNow = S.mode === 'wow' ? sceneIndex(S.g) : Math.max(0, scenes.findIndex(s => s.getBoundingClientRect().bottom > S.H * .4));
  const apply = () => {
    S.mode = m; body.dataset.mode = m; row.forEach(x => x.setAttribute('aria-checked', m === 'wow'));
    if (m === 'classic') { clearInlineFx(); classicHost.phones.append(phonesEl); }
    else { document.body.append(phonesEl); }
    measure(); layoutClassic();
    const ids = ['s1', 's2', 's3', 's4', 's5', 's6']; if (m === 'wow') { S.sy = REST[ids[idxNow]] * S.H; scrollTo(0, S.sy); } else { scrollTo(0, 0); document.getElementById(ids[idxNow]).scrollIntoView(); }
  };
  setTimeout(apply, silent || S.rm ? 0 : 260);
}
function clearInlineFx() {
  [hero.wrap, hero.glow, hero.first, hero.last, hero.status, hero.role, hero.tech, hero.actions, hero.foot, ...pins].forEach(n => { n.style.transform = ''; n.style.opacity = ''; n.style.filter = ''; });
  $$('.chapter,.lead,.words3 .wi,.sl .wi,.fl .wi,.m,.mk strong,.mt,.wk-h,.row,#core,.ph-caption,.hint-sphere,#fin-links>*,.w').forEach(n => { n.style.opacity = ''; n.style.transform = ''; n.style.filter = ''; ['--wy', '--mo', '--mty', '--rv', '--dv', '--exo', '--exs', '--exb', '--lt', '--co', '--ty'].forEach(p => n.style.removeProperty(p)); });
  rowsEl.style.removeProperty('--dvb'); odos.forEach(o => o.digs.forEach(d => d.st.style.setProperty('--p', d.v)));
  $$('.ci').forEach(c => c.style.removeProperty('--ly')); hero.lastT.style.removeProperty('--dr');
  techsEl.classList.remove('on'); hero.portrait.style.removeProperty('--wl');
}
function layoutClassic() {
  if (S.mode !== 'classic') return;
  const r = pins[3].getBoundingClientRect(); const pw = Math.min(r.width * .17, r.height * .255);
  phonesEl.style.setProperty('--pwp', pw + 'px');
  const mob = S.mobile; const box = { pw, cx: r.width * (mob ? .5 : .72), cy: r.height * (mob ? .66 : .5) };
  const st = phoneStates(0, true); placePhones(st, box, false);
}

/* ---- делегування кліків по рядках налаштувань ---- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-action]'); if (!b) return;
  if (b.dataset.action === 'theme') setTheme(S.theme === 'light' ? 'dark' : 'light', b);
  if (b.dataset.action === 'fx') { if (S.rm) { toast(S.lang === 'en' ? 'Reduced motion is on in your system' : 'У системі ввімкнено зменшений рух'); return; } setMode(S.mode === 'wow' ? 'classic' : 'wow', b); }
});

/* ---- CV: магніт, стиск і підтвердження ---- */
$$('.cv').forEach(b => b.addEventListener('click', () => {
  if (b.classList.contains('is-done')) return;
  b.classList.add('is-done'); anim(b, [{ transform: 'scale(.9)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
  setTimeout(() => b.classList.remove('is-done'), 1700);
}));

/* ---- магніти ---- */
const magnets = $$('[data-magnet]');
function magnetFrame() {
  if (!S.fine || S.mode !== 'wow' && false) return;
  magnets.forEach(m => {
    if (!m.offsetWidth) return; const r = m.getBoundingClientRect(), s = +m.dataset.magnet, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = ptr.x - cx, dy = ptr.y - cy, near = ptr.has && Math.abs(dx) < r.width / 2 + 36 && Math.abs(dy) < r.height / 2 + 36;
    if (near) { m.style.setProperty('--mx', clamp(dx * .22, -s, s).toFixed(1) + 'px'); m.style.setProperty('--my', clamp(dy * .28, -s * .8, s * .8).toFixed(1) + 'px'); m._m = 1; }
    else if (m._m) { m.style.setProperty('--mx', '0px'); m.style.setProperty('--my', '0px'); m._m = 0; }
  });
}

/* ---- типографіка: металевий відблиск, інерція підсвітки, магнітна крапка ---- */
let letters = [];
function buildLetters() { letters = $$('.ci', hero.first).filter(c => c.offsetParent !== null); }
const light = { x: new Spring(60, 12, .3), y: new Spring(60, 12, .5) }, dotS = { dx: new Spring(150, 14), dy: new Spring(150, 14), s: new Spring(180, 13, 1), near: false };
function typoFrame(dt) {
  if (S.mode !== 'wow' || !S.fine) return;
  const fr = hero.first.getBoundingClientRect();
  if (fr.bottom < 0 || fr.top > S.H) return;
  letters.forEach(c => { const r = c.getBoundingClientRect(); c.style.setProperty('--gx', (ptr.x - r.left) + 'px'); c.style.setProperty('--gy', (ptr.y - r.top) + 'px'); });
  const lr = hero.last.getBoundingClientRect(); light.x.t = clamp((ptr.x - lr.left) / lr.width, 0, 1); light.y.t = .5;
  hero.lastT.style.setProperty('--sx', (light.x.step(dt) * 100).toFixed(1) + '%');
  const dr = hero.dot.getBoundingClientRect(), dcx = dr.left + dr.width / 2, dcy = dr.top + dr.height / 2, dd = Math.hypot(ptr.x - dcx, ptr.y - dcy);
  const near = ptr.has && dd < 150;
  dotS.dx.t = near ? clamp((ptr.x - dcx) * .22, -14, 14) : 0; dotS.dy.t = near ? clamp((ptr.y - dcy) * .22, -14, 14) : 0; dotS.s.t = near ? 1 + .5 * (1 - dd / 150) : 1;
  if (near && !dotS.near) pulseDot(); dotS.near = near;
  hero.dot.style.setProperty('--dx', dotS.dx.step(dt).toFixed(2) + 'px'); hero.dot.style.setProperty('--dy', dotS.dy.step(dt).toFixed(2) + 'px'); hero.dot.style.setProperty('--ds', dotS.s.step(dt).toFixed(3));
}
function pulseDot() { anim(hero.dot, [{ boxShadow: '0 0 .12em #ff7a4590' }, { boxShadow: '0 0 .5em .12em #ffa05acc' }, { boxShadow: '0 0 .12em #ff7a4590' }], { duration: 520, easing: 'ease-out' }); }

/* ============================================================
   АВАТАР: ідл-реакція, натискання, перехід до чинного гіда
   ============================================================ */
const face = $('.face', talk), f1 = $('.face-fig.f1', talk), ripple = $('.ripple', talk), noteEl = $('#guide-note');
const POSES = ['smile', 'wave', 'approve'];
let idleT = 9, pi = 0;
function avatarReact() {
  if (S.rm) return;
  const pose = POSES[pi++ % POSES.length]; f1.style.setProperty('--img', `url(../avatar-guide/poses/${pose}.png)`);
  f1.classList.add('on'); anim(face, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-4px) scale(1.07)' }, { transform: 'translateY(0) scale(1)' }], { duration: 900, easing: SPRING_EASE });
  const bars = $$('.wave i', talk); bars.forEach((b, i) => anim(b, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(1.25)' }, { transform: 'scaleY(1)' }], { duration: 700, delay: i * 40, easing: 'ease-in-out' }));
  setTimeout(() => f1.classList.remove('on'), 1500);
}
talk.addEventListener('pointerdown', e => {
  const r = talk.getBoundingClientRect(); talk.style.setProperty('--rx', e.clientX - r.left + 'px'); talk.style.setProperty('--ry', e.clientY - r.top + 'px');
  ripple.classList.remove('go'); void ripple.offsetWidth; ripple.classList.add('go');
});
talk.addEventListener('click', () => {
  talk.classList.add('press'); setTimeout(() => talk.classList.remove('press'), 130);
  setTimeout(() => { body.classList.add('guide-open'); talk.classList.add('fadeout'); noteEl.classList.add('show'); }, 220);
  setTimeout(() => { body.classList.remove('guide-open'); talk.classList.remove('fadeout'); noteEl.classList.remove('show'); }, 2300);
});
/* підсвітка контуру кнопки реагує на кут курсора */
function talkFrame() { if (!S.fine || !ptr.has) return; const r = talk.getBoundingClientRect(); const a = Math.atan2(ptr.y - (r.top + r.height / 2), ptr.x - (r.left + r.width / 2)) * 180 / Math.PI; talk.style.setProperty('--tang', (a + 130).toFixed(0) + 'deg'); }

/* ============================================================
   КУРСОР
   ============================================================ */
const cur = $('#cursor'), cd = $('.cd', cur), cr = $('.cr', cur);
const cs = { rx: 0, ry: 0, vx: 0, vy: 0, mode: '' };
function cursorFrame(dt) {
  const on = S.fine && S.mode === 'wow' && ptr.has;
  body.classList.toggle('has-cursor', S.fine && S.mode === 'wow');
  if (!on) { cur.style.opacity = 0; return; } cur.style.opacity = 1;
  const t = document.elementFromPoint(ptr.x, ptr.y); let mode = '';
  if (t) { const c = t.closest('[data-cursor]'); mode = c ? c.dataset.cursor : (t.closest('h1,h2,p,.lead,.mt') ? 'text' : ''); }
  if (ptr.down) mode += ' down';
  if (mode !== cs.mode) { cs.mode = mode; cur.className = 'mcur ' + mode.split(' ').filter(Boolean).map(m => 'is-' + m).join(' '); }
  let tx = ptr.x, ty = ptr.y; const mg = t && t.closest('[data-magnet]');
  if (mg) { const r = mg.getBoundingClientRect(); tx = lerp(tx, r.left + r.width / 2, .3); ty = lerp(ty, r.top + r.height / 2, .3); }
  const k = 1 - Math.exp(-dt * 16), px = cs.rx, py = cs.ry; cs.rx += (tx - cs.rx) * k; cs.ry += (ty - cs.ry) * k;
  cs.vx = cs.rx - px; cs.vy = cs.ry - py; const sp = Math.hypot(cs.vx, cs.vy), ang = Math.atan2(cs.vy, cs.vx) * 180 / Math.PI, st = 1 + clamp(sp / 28, 0, .4);
  cd.style.transform = `translate3d(${ptr.x}px,${ptr.y}px,0)`;
  cr.style.transform = `translate3d(${cs.rx}px,${cs.ry}px,0) rotate(${ang}deg) scale(${st.toFixed(3)},${(1 / Math.sqrt(st)).toFixed(3)})`;
  cur.style.setProperty('--rx', cs.rx + 'px'); cur.style.setProperty('--ry', cs.ry + 'px');
}
$('.cl', cur).style.cssText = 'left:var(--rx);top:var(--ry)';

/* ============================================================
   ВСТУП
   ============================================================ */
const intro = { dur: 2.2, speed: 1, ds: null, path: null };
const introEls = () => ({
  logo: $('#intro-logo'), dot: $('#intro-dot'), skip: $('#intro-skip'), brand: $('.brand .bh'), nav: $('#nav-desktop'), hr: $$('.hright > *'),
  copy: [hero.status, hero.role, hero.tech, hero.actions.children[0], hero.actions.children[1]]
});
let IE;
function introStart(opts = {}) {
  IE = introEls(); measure(); buildLetters();
  S.introOn = true; S.introT = 0; intro.speed = 1; intro.trail = []; body.classList.add('intro-on'); window.scrollTo(0, 0); S.sy = 0;
  const lr = IE.logo.getBoundingClientRect(); intro.lw = lr.width; intro.lh = lr.height;
  IE.logo.style.transform = `translate(${-lr.width / 2}px,${-lr.height / 2}px)`;
  const dr = IE.dot.getBoundingClientRect(); intro.dot0 = { x: dr.left + dr.width / 2, y: dr.top + dr.height / 2 };
  const hb = $('.brand .bh').getBoundingClientRect(); intro.hb = hb;
  intro.S = { x: M.cx0 + Math.cos(-2.5) * M.R0, y: M.cy0 + Math.sin(-2.5) * M.R0 };
  IE.skip.classList.remove('show'); setTimeout(() => IE.skip.classList.add('show'), 300);
  body.classList.remove('booting');
}
function introSeg(t, a, b, f = easeOut) { return f(clamp((t - a) / (b - a))); }
function introFrame(t, A) {
  const e = IE, W = S.W, H = S.H;
  /* логотип: поява, потім політ у хедер */
  const lo = introSeg(t, 0, .3); const fly = introSeg(t, .9, 1.45, easeIO);
  const fx = lerp(-intro.lw / 2, intro.hb.left - W / 2, fly), fy = lerp(-intro.lh / 2, intro.hb.top - H / 2, fly), fs = lerp(1, intro.hb.width / intro.lw, fly);
  e.logo.style.transform = `translate(${fx}px,${fy}px) scale(${fs})`; e.logo.style.opacity = t > 1.47 ? 0 : lo; e.logo.style.filter = `blur(${((1 - lo) * 8).toFixed(1)}px)`;
  const ember = introSeg(t, .12, .38) * (1 - introSeg(t, .3, .42));
  e.dot.style.opacity = t < .3 ? ember : Math.max(0, 1 - introSeg(t, .3, .38));
  /* крапка летить по траєкторії і малює дугу */
  const fl = introSeg(t, .3, .78, easeIO), rv = introSeg(t, .78, 1.5, easeIO);
  const P0 = intro.dot0, P1 = intro.S, C = { x: lerp(P0.x, P1.x, .45), y: Math.min(P0.y, P1.y) - Math.abs(P1.x - P0.x) * .28 };
  const bz = u => { const m = 1 - u; return { x: m * m * P0.x + 2 * m * u * C.x + u * u * P1.x, y: m * m * P0.y + 2 * m * u * C.y + u * u * P1.y }; };
  A.intro = { fl, rv, t };
  /* кільце проявляється разом з польотом голови */
  A.ring = { cx: M.cx0, cy: M.cy0, R: M.R0, alpha: introSeg(t, .7, .95), sx: 1, thick: 1, glow: lerp(.3, 1, introSeg(t, 1.2, 1.9)), disc: introSeg(t, 1.1, 1.8), flare: introSeg(t, 1.3, 1.9), curs: 0, a0: -2.5, reveal: Math.max(.001, rv) };
  A.ring.headOverride = -2.5 + TAU * rv; if (rv >= 1) { A.ring.headOverride = null; S.cometT0 = S.now - 0; }
  A.introDot = { pos: fl < 1 ? bz(fl) : null, fl, t };
  A.dust = introSeg(t, 1.0, 2.0);
  /* портрет проявляється з темряви */
  const lit = introSeg(t, .55, 1.4, easeIO);
  hero.wrap.style.opacity = lit.toFixed(3); hero.wrap.style.filter = `brightness(${(.06 + .94 * lit).toFixed(3)}) saturate(${(.5 + .5 * lit).toFixed(2)})`;
  const cam = 1 - introSeg(t, 1.05, 1.9, easeIO); hero.wrap.style.transform = `scale(${(1 + cam * .06).toFixed(4)})`; hero.wrap.style.transformOrigin = `${M.cx0}px ${M.cy0}px`;
  hero.glow.style.opacity = introSeg(t, .9, 1.7).toFixed(3);
  /* ім'я: вертикальна маска + затримка між літерами */
  letters.forEach((c, i) => c.style.setProperty('--ly', ((1 - introSeg(t, 1.2 + i * .038, 1.55 + i * .038)) * 110).toFixed(1) + '%'));
  /* прізвище: підпис, що промальовується */
  hero.lastT.style.setProperty('--dr', (introSeg(t, 1.38, 1.9, easeIO) * 140).toFixed(1) + '%');
  const dotP = introSeg(t, 1.85, 2.1, p => p < 1 ? 1 - Math.pow(1 - p, 2) : 1); hero.dot.style.opacity = dotP; hero.dot.style.scale = (dotP * (1 + (1 - dotP) * -.3)).toFixed(3);
  /* решта тексту */
  e.copy.forEach((n, i) => { const p = introSeg(t, 1.55 + i * .06, 1.9 + i * .06); n.style.opacity = p.toFixed(3); n.style.transform = `translateY(${((1 - p) * 16).toFixed(1)}px)`; });
  hero.foot.style.opacity = introSeg(t, 1.8, 2.1).toFixed(3);
  /* хедер */
  const bP = t > 1.46 ? 1 : 0; e.brand.style.opacity = bP; bd.style.opacity = introSeg(t, 1.46, 1.7);
  header.style.visibility = 'visible';
  e.nav.style.opacity = introSeg(t, 1.5, 1.85).toFixed(3); e.nav.style.transform = `translateY(${((1 - introSeg(t, 1.5, 1.85)) * -10).toFixed(1)}px)`;
  e.hr.forEach((n, i) => { const p = introSeg(t, 1.58 + i * .06, 1.92 + i * .06); n.style.opacity = p.toFixed(3); n.style.transform = `translateY(${((1 - p) * -10).toFixed(1)}px)`; });
  /* кнопка гіда — останньою */
  const tp = introSeg(t, 1.9, 2.2, p => p); const k = 1 - Math.pow(1 - tp, 3);
  talk.style.opacity = tp.toFixed(3); talk.style.transform = `translateY(${((1 - k) * 18).toFixed(1)}px) scale(${(.92 + .08 * k).toFixed(3)})`;
  e.skip.style.opacity = t > 1.9 ? 0 : '';
}
function introEnd() {
  S.introOn = false; S.introT = 99; body.classList.remove('intro-on');
  [hero.wrap, hero.glow, ...IE.copy, IE.nav, ...IE.hr, IE.brand, bd, talk, hero.foot, hero.dot].forEach(n => { n.style.opacity = ''; n.style.transform = ''; n.style.filter = ''; n.style.scale = ''; });
  hero.wrap.style.transformOrigin = ''; $$('.ci').forEach(c => c.style.removeProperty('--ly')); hero.lastT.style.removeProperty('--dr');
  IE.logo.style.opacity = 0; IE.skip.classList.remove('show');
  try { sessionStorage.setItem('bh-wow-intro', '1'); } catch (e) {}
}
function introSkip() { if (S.introOn) intro.speed = 7; }
$('#intro-skip').addEventListener('click', introSkip);
addEventListener('keydown', e => { if (S.introOn && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); introSkip(); } });
addEventListener('pointerdown', () => { if (S.introOn) introSkip(); });
/* м'яке «проявлення» для повторних візитів і зміни режиму */
function quickSettle() { body.classList.remove('booting'); S.cometT0 = performance.now() / 1000; }

/* ============================================================
   ГОЛОВНИЙ ЦИКЛ
   ============================================================ */
let A = { ring: { alpha: 0 }, orb: { alpha: 0 }, hor: { alpha: 0 }, dust: 1 };
let last = performance.now(), visible = true;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; last = performance.now(); });
function frame(now) {
  requestAnimationFrame(frame);
  if (!visible) return;
  const dt = Math.min((now - last) / 1000, 1 / 24); last = now; S.dt = dt; S.now = now / 1000;
  /* паралакс: інерція курсора */
  par.x.t = S.fine ? ptr.nx : 0; par.y.t = S.fine ? ptr.ny : 0; par.x.step(dt); par.y.step(dt);
  const px = par.x.x, py = par.y.x;
  hero.portrait.style.setProperty('--px', (px * 6.5).toFixed(2) + 'px'); hero.portrait.style.setProperty('--py', (py * 4.2).toFixed(2) + 'px');
  glassFrame(dt); segFrame(dt); talkFrame(); magnetFrame();
  if (S.mode === 'wow') {
    if (S.fine) { const r = M; curAng.t = Math.atan2(ptr.y - ((A.ring.cy ?? 0)), ptr.x - ((A.ring.cx ?? 0))); /* найкоротша дуга */ let d = curAng.t - curAng.x; d = Math.atan2(Math.sin(d), Math.cos(d)); curAng.t = curAng.x + d; curAng.step(dt); }
    S.sy += (scrollY - S.sy) * (1 - Math.exp(-dt * 9)); if (Math.abs(scrollY - S.sy) < .3) S.sy = scrollY;
    S.g = S.sy / S.H; const g = S.g;
    if (S.introOn) {
      S.introT += dt * intro.speed; if (S.introT >= intro.dur) { introEnd(); }
    }
    A = arcState(S.introOn ? 0 : g);
    if (S.introOn) introFrame(Math.min(S.introT, intro.dur), A); else { A.introDot = null; }
    if (!S.introOn) { updateScenes(g, dt); header.style.visibility = ''; }
    else { updateScenes(0, dt); }
    /* сфера */
    const o = A.orb;
    const holdTarget = () => { const t = TECH[sph.hold]; const ob = orbits[t.o]; const th = t.a + S.now * ob.spin * sph.speed; const p = orbitPt(ob, th, 1, 0, 0); return { yaw: Math.atan2(-p[3], p[5]), pitch: Math.atan2(p[4], Math.hypot(p[3], p[5])) }; };
    const overSphere = o.alpha > .5 && ptr.has && Math.hypot(ptr.x - o.cx, ptr.y - o.cy) < o.R * 1.05;
    const wantSpeed = sph.hold >= 0 ? .1 : (sph.hover >= 0 || overSphere ? .22 : 1); sph.speed += (wantSpeed - sph.speed) * (1 - Math.exp(-dt * 4));
    sph.base += dt * .11 * sph.speed;
    sph.cy.t = S.fine ? ptr.nx * .55 : 0; sph.cp.t = S.fine ? -ptr.ny * .32 : 0; sph.cy.step(dt); sph.cp.step(dt);
    if (sph.hold >= 0) { const h = holdTarget(); sph.ty.t = sph.ty.x + Math.atan2(Math.sin(h.yaw - sph.ty.x), Math.cos(h.yaw - sph.ty.x)); sph.tp.t = h.pitch; sph.ty.step(dt); sph.tp.step(dt); sph.yaw = sph.ty.x; sph.pitch = sph.tp.x; sph.wasHold = true; }
    else { if (sph.wasHold) { sph.base = sph.ty.x - sph.cy.x; sph.wasHold = false; } sph.ty.x = sph.base + sph.cy.x; sph.ty.v = 0; sph.tp.x = .3 + sph.cp.x; sph.tp.v = 0; sph.yaw = sph.ty.x; sph.pitch = sph.tp.x; }
    sph.autoT -= dt; if (sph.autoT < 0 && o.alpha > .8 && sph.hold < 0) { sph.autoT = 8; chainPulse(); }
    /* малювання */
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); ctx.clearRect(0, 0, S.W, S.H);
    drawDust(A, dt, S.now);
    drawHorizon(A.hor, S.now);
    drawRing(A.ring, S.now);
    drawOrbits(o, S.now);
    techFrame(g, dt, S.now); drawPulses(performance.now());
    drawIntroDot();
    /* телефони */
    if (phonesEl.classList.contains('on')) {
      const st = phoneStates(S.introOn ? 0 : g, false);
      placePhones(st, { pw: M.pw, cx: M.stx, cy: M.sty, arrow: M.arrow }, S.fine);
    }
    peekFrame(dt); typoFrame(dt);
  }
  cursorFrame(dt);
  /* ідл-реакція аватара раз на 15–20 с */
  idleT -= dt; if (idleT < 0) { idleT = 15 + Math.random() * 5; if (!S.introOn && S.mode === 'wow' || S.mode === 'classic') avatarReact(); }
}
function drawIntroDot() {
  const d = A.introDot; if (!d || !d.pos && d.t > 1.5) return;
  const P = PAL[S.theme]; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (d.pos) {
    intro.trail = intro.trail || []; intro.trail.push(d.pos); if (intro.trail.length > 46) intro.trail.shift();
    for (let i = 1; i < intro.trail.length; i++) { const a = i / intro.trail.length; ctx.globalAlpha = a * .8; ctx.lineWidth = 1 + a * 2.4; ctx.strokeStyle = '#ffb27a'; ctx.beginPath(); ctx.moveTo(intro.trail[i - 1].x, intro.trail[i - 1].y); ctx.lineTo(intro.trail[i].x, intro.trail[i].y); ctx.stroke(); }
    const { x, y } = d.pos; const g = ctx.createRadialGradient(x, y, 0, x, y, 36); g.addColorStop(0, 'rgba(255,247,202,1)'); g.addColorStop(.18, 'rgba(255,170,90,.9)'); g.addColorStop(1, 'rgba(255,105,41,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 36, 0, TAU); ctx.fill();
  } else intro.trail = [];
  ctx.restore();
}

/* ============================================================
   НАВІГАЦІЯ, ЛАБОРАТОРІЯ, ІНІЦІАЛІЗАЦІЯ
   ============================================================ */
function goTo(id) {
  if (id === 'courses') { toast(S.lang === 'en' ? 'Courses page is not connected in this mockup' : 'Сторінка курсів не підключена в макеті'); return; }
  openMenu(false);
  if (S.mode === 'classic') { const t = document.getElementById(id); t && t.scrollIntoView({ behavior: S.rm ? 'auto' : 'smooth' }); return; }
  scrollTo({ top: REST[id] * S.H + .5, behavior: S.rm ? 'auto' : 'smooth' });
}
document.addEventListener('click', e => { const a = e.target.closest('[data-nav]'); if (!a) return; e.preventDefault(); goTo(a.dataset.nav); });
$('#home-email').addEventListener('click', () => toast(S.lang === 'en' ? 'Email link is not connected in this mockup' : 'Посилання на пошту не підключене в макеті'));
$$('.lnk').forEach(b => b.addEventListener('click', () => toast(S.lang === 'en' ? 'External links are not connected in this mockup' : 'Зовнішні посилання не підключені в макеті')));

/* Лабораторія */
const lab = $('#lab');
$('#lab-fab').addEventListener('click', () => { lab.hidden = !lab.hidden; $('#lab-fab').setAttribute('aria-expanded', !lab.hidden); });
const demo = (el, cls, ms) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
lab.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) { goTo(b.dataset.go); return; }
  switch (b.dataset.lab) {
    case 'intro': replayIntro(); break;
    case 'mode': setMode(S.mode === 'wow' ? 'classic' : 'wow'); break;
    case 'theme': setTheme(S.theme === 'light' ? 'dark' : 'light', b); break;
    case 'lang': setLang(S.lang === 'uk' ? 'en' : 'uk'); break;
    case 'mobile': openMobile(); break;
    case 'rm': root.classList.toggle('rm'); S.rm = root.classList.contains('rm'); if (S.rm) { setMode('classic', null, true); } toast(S.rm ? 'Reduced motion: ввімкнено' : 'Reduced motion: вимкнено'); break;
    case 's-orbit': brand.dispatchEvent(new Event('pointerenter')); break;
    case 's-cv': demo($('#cv-header'), 'demo', 1600); $('#cv-header').click(); break;
    case 's-settings': openSettings(true); setTimeout(() => openSettings(false), 2600); break;
    case 's-menu': if (S.W <= 900) { openMenu(true); setTimeout(() => openMenu(false), 3200); } else toast('Мобільне меню видно на ≤ 900 px — відкрийте «Мобільна концепція»'); break;
    case 's-avatar-hover': demo(talk, 'demo', 2600); break;
    case 's-avatar-press': { const r = talk.getBoundingClientRect(); talk.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + r.width * .3, clientY: r.top + r.height / 2, bubbles: true })); talk.click(); break; }
    case 's-avatar-idle': avatarReact(); break;
    case 's-pulse': scrollTo({ top: REST.s5 * S.H, behavior: 'smooth' }); setTimeout(chainPulse, 1200); break;
  }
});
function replayIntro() {
  if (S.mode !== 'wow') { setMode('wow', null, true); }
  setTimeout(() => { introStart(); }, 60);
}
function openMobile() {
  const v = $('#mviewer'), f = $('#mv-frame'); v.hidden = false;
  f.src = `index.html?embed=mobile&intro=0&theme=${S.theme}&lang=${S.lang}`;
}
$('#mv-close').addEventListener('click', () => { $('#mviewer').hidden = true; $('#mv-frame').src = 'about:blank'; });

/* ресайз / скрол */
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { measure(); initDust(); layoutClassic(); buildLetters(); syncSegs(true); if (S.W > 900) openMenu(false); }, 80); });
mqReduced.addEventListener?.('change', e => { S.rm = e.matches; root.classList.toggle('rm', S.rm); if (S.rm) setMode('classic', null, true); });

/* ---- ініціалізація ---- */
function init() {
  if (S.rm) { root.classList.add('rm'); S.mode = 'classic'; body.dataset.mode = 'classic'; }
  applyTheme(S.theme); $$('[data-action=fx]').forEach(b => b.setAttribute('aria-checked', S.mode === 'wow'));
  measure(); initDust(); buildLetters(); syncSegs(true);
  setNavActive(0);
  if (S.mode === 'classic') { classicHost.phones.append(phonesEl); layoutClassic(); }
  let seen = false; try { seen = !!sessionStorage.getItem('bh-wow-intro'); } catch (e) {}
  const wantIntro = qs.get('intro') === '1' || (!seen && qs.get('intro') !== '0' && !S.embed);
  if (S.mode === 'wow' && wantIntro) introStart();
  else { quickSettle(); S.introT = 99; if (S.mode === 'wow') { S.cometT0 = performance.now() / 1000; } }
  requestAnimationFrame(frame);
  setTimeout(() => { measure(); syncSegs(true); layoutClassic(); }, 400);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); buildLetters(); });
}
/* повернення до верху при перезавантаженні, щоб вступ починався з героя */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
init();
/* для автоматичних знімків і ручної перевірки */
window.__wow = { get A(){return A}, S, M, intro, goTo, replayIntro, setMode, setTheme, setLang, REST, introStart, introEnd, openSettings, openMenu };
})();
