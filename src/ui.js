/* The screens. Rules live in core.js. */
const $ = (id) => document.getElementById(id);
const C = CORE, { clamp } = C;
const NAME = { quint: 'Quint', quilt: 'Quilt', thread: 'Thread' };
const CLOTH = ['#ff8a5c', '#ffc83d', '#45c4a0', '#5aa9ff', '#ff86b3', '#a5d65a', '#a98bff'];
const FACE = "Inter, Roboto, system-ui, sans-serif";
const PAL = {
  light: { cell: '#e3e3ea', live: '#ffffff', ink: '#000000', back: '#ffffff', soft: '#5f5f66', gone: '#8a8a92', goneInk: '#ffffff', line: '#c7c7cc', a: [0, 150, 128], b: [40, 112, 240], shade: 'rgba(0,0,0,.10)' },
  dark: { cell: '#1f1f23', live: '#2c2c2e', ink: '#ffffff', back: '#000000', soft: '#a1a1a8', gone: '#48484a', goneInk: '#d6d6db', line: '#48484a', a: [26, 190, 160], b: [72, 140, 255], shade: 'rgba(255,255,255,.14)' },
  mini: { cell: 'rgba(255,255,255,.2)', live: 'rgba(255,255,255,.2)', ink: '#ffffff', back: '#000000', soft: '#ffffff', gone: 'rgba(255,255,255,.42)', goneInk: '#ffffff', line: 'rgba(255,255,255,.4)', a: [255, 255, 255], b: [255, 255, 255], shade: 'rgba(255,255,255,.2)', mini: true }
};
const clock = (t) => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
const cap = (w) => w[0].toUpperCase() + w.slice(1);
const Phone = window.Phone || { load: (i) => { try { return localStorage.getItem('pg' + i) || ''; } catch (e) { return ''; } }, save: (t) => { try { const o = localStorage.getItem('pg0'); if (o) localStorage.setItem('pg1', o); localStorage.setItem('pg0', t); } catch (e) {} }, buzz() {}, back() {}, bars() {} };

/* ---------- drawing ---------- */
const Draw = {
  round(x, X, Y, W, H, r) { r = Math.max(0, Math.min(r, W / 2, H / 2)); x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); },
  text(x, s, X, Y, px, color, w = 650) { x.fillStyle = color; x.font = w + ' ' + px.toFixed(2) + 'px ' + FACE; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y + px * 0.364); },
  cells(x, n, q, P) { x.fillStyle = P.cell; const g = Math.max(1, q * 0.03); for (let c = 0; c < n * n; c++) { Draw.round(x, (c % n) * q + g, ((c / n) | 0) * q + g, q - 2 * g, q - 2 * g, q * 0.16); x.fill(); } },
  mix(P, t) { return 'rgb(' + P.a.map((v, i) => Math.round(v + (P.b[i] - v) * t)).join() + ')'; },
  /* the thread up to a length in squares, which need not be whole */
  thread(x, L, t, len, q, P, o) {
    const n = L.n, N = n * n, mid = (c) => [((c % n) + 0.5) * q, (((c / n) | 0) + 0.5) * q], w = q * 0.56, i = clamp(Math.floor(len), 0, t.length - 1), f = len - i, a = mid(t[i]), b = t[i + 1] === undefined ? a : mid(t[i + 1]), hx = a[0] + (b[0] - a[0]) * f, hy = a[1] + (b[1] - a[1]) * f;
    x.lineCap = x.lineJoin = 'round'; x.lineWidth = w;
    const seg = (p, r, k) => { x.strokeStyle = Draw.mix(P, k / N); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(r[0] + 0.01, r[1]); x.stroke(); };
    seg(mid(t[0]), mid(t[0]), 0); for (let k = 1; k <= i; k++) seg(mid(t[k - 1]), mid(t[k]), k); if (f > 0) seg(a, [hx, hy], i + 1);
    if (o && o.wave >= 0) { const at = o.wave * (t.length + 5); x.lineWidth = w * 0.42; for (let k = 1; k < t.length; k++) { const d = Math.abs(at - k); if (d < 3.4) { x.strokeStyle = 'rgba(255,255,255,' + (0.85 * (1 - d / 3.4)).toFixed(2) + ')'; const p = mid(t[k - 1]), r = mid(t[k]); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(r[0], r[1]); x.stroke(); } } }
    if (L.walls.size) { x.strokeStyle = P.ink; x.lineWidth = Math.max(2.5, q * 0.085); x.beginPath(); for (const v of L.walls) { const u = (v / 64) | 0, c = v % 64, X = (c % n) * q, Y = ((c / n) | 0) * q; if (c === u + 1) { x.moveTo(X, Y + q * 0.12); x.lineTo(X, Y + q * 0.88); } else { x.moveTo(X + q * 0.12, Y); x.lineTo(X + q * 0.88, Y); } } x.stroke(); }
    for (const c in L.nums) { const m = mid(+c), k = t.indexOf(+c), on = k >= 0 && k <= len + 0.35, r = q * (on && !P.mini ? 0.215 : 0.31) * (1 + 0.22 * (o && o.swell ? o.swell(+c) : 0)); x.beginPath(); x.arc(m[0], m[1], r, 0, 7); x.fillStyle = P.mini ? (on ? '#00806c' : '#ffffff') : on ? '#ffffff' : P.ink; x.fill(); Draw.text(x, L.nums[c], m[0], m[1], r * (on && !P.mini ? 1.3 : 1.12), P.mini ? (on ? '#ffffff' : '#00594b') : on ? '#0b3b52' : P.back, 700); }
    if (o && o.grip) { x.fillStyle = 'rgba(255,255,255,.95)'; if (!L.nums[t[Math.round(len)]]) { x.beginPath(); x.arc(hx, hy, q * o.grip, 0, 7); x.fill(); } }
  },
  patch(x, X, Y, W, H, q, color) { const g = Math.max(1, q * 0.03); x.fillStyle = color; Draw.round(x, X + g, Y + g, W - 2 * g, H - 2 * g, q * 0.2); x.fill(); },
  clue(x, c, n, q, P, on, z = 1) {
    const X = ((c.c % n) + 0.5) * q, Y = (((c.c / n) | 0) + 0.5) * q, u = q * z, [w, h] = { square: [0.56, 0.56], wide: [0.76, 0.44], tall: [0.44, 0.76], any: [0.62, 0.62] }[c.kind], any = c.kind === 'any';
    Draw.round(x, X - (w * u) / 2, Y - (h * u) / 2, w * u, h * u, any ? u : u * 0.11);
    if (on) { x.fillStyle = 'rgba(255,255,255,.94)'; x.fill(); } else { x.fillStyle = P.mini ? '#ffffff' : P.live; x.fill(); if (!P.mini) { x.lineWidth = Math.max(1.6, q * 0.042); x.strokeStyle = P.ink; if (any) x.setLineDash([q * 0.075, q * 0.06]); x.stroke(); x.setLineDash([]); } }
    Draw.text(x, c.area, X, Y, u * 0.32, P.mini ? '#8a1035' : on ? '#111114' : P.ink, 700);
  },
  tile(x, X, Y, q, ch, m, P, o = {}) {
    x.save(); x.translate(X + q / 2, Y + q / 2 + (o.hop || 0)); x.scale(o.z || 1, (o.z || 1) * Math.max(0.03, o.sy === undefined ? 1 : o.sy));
    const face = [[P.gone, P.goneInk], ['#f7a823', '#231500'], [P.mini ? '#ffffff' : '#4a54e1', P.mini ? '#333bb0' : '#ffffff']][m];
    if (face) { if (m === 1) { x.beginPath(); x.arc(0, 0, q / 2, 0, 7); } else Draw.round(x, -q / 2, -q / 2, q, q, q * 0.2); x.fillStyle = face[0]; x.fill(); if (ch) Draw.text(x, ch.toUpperCase(), 0, 0, q * 0.5, face[1], 700); }
    else { Draw.round(x, -q / 2, -q / 2, q, q, q * 0.2); x.fillStyle = o.live ? P.live : P.cell; x.fill(); if (o.live && !P.mini) { x.lineWidth = Math.max(1.5, q * 0.035); x.strokeStyle = o.at ? P.ink : P.line; const k = x.lineWidth / 2; Draw.round(x, -q / 2 + k, -q / 2 + k, q - 2 * k, q - 2 * k, q * 0.2 - k); x.stroke(); } if (ch) Draw.text(x, ch.toUpperCase(), 0, 0, q * 0.5, o.ghost ? P.line : P.ink, 700); }
    x.restore();
  }
};
/* A still picture of a game, for the home screen and the rules. */
function picture(cv, w, h, id, g, P) {
  const d = Math.min(window.devicePixelRatio || 1, 3), x = cv.getContext('2d'); cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px'; x.setTransform(d, 0, 0, d, 0, 0);
  if (id === 'quint') { const gap = w * 0.02, q = (w - gap * 4) / 5; for (let r = 0; r * (q + gap) + q <= h + 1; r++) { const row = g.rows[r], m = row && C.mark(g.ans, row), cur = r === g.rows.length && !g.end; for (let i = 0; i < 5; i++) Draw.tile(x, i * (q + gap), r * (q + gap), q, row ? row[i] : cur ? g.cur[i] : '', m ? m[i] : -1, P); } return; }
  const L = C.board(id, g), q = w / L.n; Draw.cells(x, L.n, q, P);
  if (id === 'thread') return Draw.thread(x, L, g.path, g.path.length - 1, q, P);
  for (const p of g.put) Draw.patch(x, p[0] * q, p[1] * q, p[2] * q, p[3] * q, q, CLOTH[L.clues[p[4]].color]);
  L.clues.forEach((c, i) => Draw.clue(x, c, L.n, q, P, !P.mini && g.put.some((p) => p[4] === i)));
}

/* ---------- the board in play: one canvas, drawn once a refresh and only while something moves ---------- */
class Stage {
  constructor(app, cv) {
    this.app = app; this.cv = cv; this.x = cv.getContext('2d'); this.w = this.h = 0; this.running = false; this.held = false; this.frame = this.frame.bind(this); this.reset();
    const on = { pointerdown: 'down', pointermove: 'move', pointerup: 'up', pointercancel: 'lost', lostpointercapture: 'lost' };
    for (const k in on) cv.addEventListener(k, (e) => this[on[k]](e));
  }
  reset() { this.base = null; this.enter = 0; this.vis = 0; this.trail = null; this.pulses = []; this.shake = null; this.cloth = new Map(); this.rect = null; this.drag = null; this.ghost = null; this.won = 0; this.reveal = null; this.typed = null; this.fp = null; this.held = false; this.cursor = null; }
  size(w, h) { const d = Math.min(window.devicePixelRatio || 1, 3); if (w === this.w && h === this.h && d === this.d) return; this.w = w; this.h = h; this.d = d; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.base = null; this.now(); }
  kick() { if (!this.running) { this.running = true; this.last = 0; requestAnimationFrame(this.frame); } }
  now() { if (this.w) { this.paint(0, performance.now()); this.kick(); } }
  frame(t) { const dt = this.last ? Math.min(0.034, Math.max(0, (t - this.last) / 1000)) : 1 / 60; this.last = t; if (this.w && this.paint(dt, performance.now())) requestAnimationFrame(this.frame); else this.running = false; }

  get L() { return this.app.L; }
  spot(e) { const b = this.box, n = this.L.n; return [clamp(((e.clientX - b.left) / b.width) * n, 0.001, n - 0.001), clamp(((e.clientY - b.top) / b.height) * n, 0.001, n - 0.001)]; }
  down(e) {
    const A = this.app; if (this.held || !A.L || A.g.end || A.layers.length || A.where !== 'game' || (e.button && e.pointerType === 'mouse')) return;
    this.box = this.cv.getBoundingClientRect(); this.pid = e.pointerId; this.held = true; this.cursor = null; try { this.cv.setPointerCapture(e.pointerId); } catch (x) {}
    const [x, y] = this.spot(e), c = (y | 0) * A.L.n + (x | 0); this.fp = [x, y]; this.bad = -1;
    if (A.id === 'thread') A.sewDown(c); else { this.moved = false; this.drag = { a: c, b: c }; this.rect = [x | 0, y | 0, (x | 0) + 1, (y | 0) + 1]; this.ghost = null; }
    this.kick();
  }
  move(e) { if (!this.held || e.pointerId !== this.pid) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const v of l.length ? l : [e]) if (this.held) this.walk(this.spot(v)); this.kick(); }
  walk([x, y]) {
    const n = this.L.n, [px, py] = this.fp, A = this.app;
    if (A.id === 'quilt') { this.fp = [x, y]; const b = (y | 0) * n + (x | 0); if (b !== this.drag.b) { this.drag.b = b; this.moved = true; Phone.buzz(0); } return; }
    const k = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 0.3));
    for (let i = 1; i <= k && !A.g.end; i++) A.sewTo(((py + ((y - py) * i) / k) | 0) * n + ((px + ((x - px) * i) / k) | 0));
    if (this.held) this.fp = [x, y];
  }
  up(e) { if (!this.held || e.pointerId !== this.pid) return; this.release(false); }
  lost(e) { if (!this.held || e.pointerId !== this.pid) return; this.release(true); }
  release(lost) { if (!this.held) return; this.held = false; this.fp = null; const g = this.drag; this.drag = null; if (this.app.id === 'quilt') { if (g && !lost) this.app.cut(g.a, g.b, this.moved); else this.rect = null; } else this.app.sewUp(); this.kick(); }
  pulse(c, late = 0) { this.pulses.push({ c, at: performance.now() + late }); }
  nudge(x = 1, y = 0) { this.shake = { at: performance.now(), x, y }; Phone.buzz(3); this.kick(); }
  swell(c, now) { let s = 0; for (const p of this.pulses) if (p.c === c) { const u = (now - p.at) / 260; if (u > 0 && u < 1) s = Math.max(s, Math.sin(u * Math.PI)); } return s; }

  paint(dt, now) {
    const { x, w, h, d, app } = this, still = app.env.still, P = this.P = PAL[app.dark ? 'dark' : 'light'];
    x.setTransform(d, 0, 0, d, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, w, h); if (!app.g) return false;
    let live = false;
    if (this.enter < 1) { this.enter = still ? 1 : Math.min(1, this.enter + dt / 0.26); live = this.enter < 1; const e = 1 - Math.pow(1 - this.enter, 3), z = 0.94 + 0.06 * e; x.globalAlpha = e; x.translate((w * (1 - z)) / 2, (h * (1 - z)) / 2); x.scale(z, z); }
    if (this.shake) { const u = (now - this.shake.at) / 300; if (u >= 1 || still) this.shake = null; else { live = true; const a = Math.sin(u * Math.PI * 6) * (1 - u) * 6; x.translate(a * this.shake.x, a * this.shake.y); } }
    if (this.pulses.length) { this.pulses = this.pulses.filter((p) => now - p.at < 260); live = live || this.pulses.length > 0; }
    return this[app.id](x, dt, now, still, P) || live;
  }
  ground(key, draw) { if (!this.base || this.base.key !== key) { const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height; const y = c.getContext('2d'); y.setTransform(this.d, 0, 0, this.d, 0, 0); draw(y); this.base = { key, c }; } this.x.drawImage(this.base.c, 0, 0, this.w, this.h); }

  thread(x, dt, now, still, P) {
    const L = this.L, g = this.app.g, n = L.n, q = this.w / n; this.ground(n + P.cell, (y) => Draw.cells(y, n, q, P));
    const p = g.path, h = p[p.length - 1]; let part = 0, goal = p;
    /* the thread's end follows the finger inside a square too: half a square where it may go, a little where it may not */
    if (this.held && this.fp && !g.end) {
      const dx = this.fp[0] - ((h % n) + 0.5), dy = this.fp[1] - (((h / n) | 0) + 0.5), ax = Math.abs(dx) >= Math.abs(dy), far = ax ? Math.abs(dx) : Math.abs(dy), len = Math.min(0.5, far), side = ax ? h + Math.sign(dx) : h + Math.sign(dy) * n;
      if (len > 0.02) { if (side === p[p.length - 2]) part = -len; else if (C.canSew(L, p, side)) { part = len; goal = p.concat(side); } else if (far < 1.5 && C.near(n, h, side) && !p.includes(side)) { part = Math.min(0.1, len * 0.25); goal = p.concat(side); } }
    }
    if (!this.trail) { this.trail = p.slice(); this.vis = p.length - 1; }
    let same = 0; while (same < goal.length && same < this.trail.length && goal[same] === this.trail[same]) same++;
    let to = p.length - 1 + part, split = same < this.trail.length && same < goal.length;
    if (split) { if (this.vis <= same - 0.999) { this.trail = goal.slice(); split = false; } else to = same - 1; } else if (goal.length > this.trail.length) this.trail = goal.slice();
    const gap = to - this.vis, step = still ? Math.abs(gap) : dt * Math.max(14, Math.abs(gap) * 26); this.vis = Math.abs(gap) <= step ? to : this.vis + Math.sign(gap) * step;
    let live = split || Math.abs(to - this.vis) > 0.001; if (!live && !part && this.trail.length > p.length) this.trail = p.slice();
    let wave = -1; if (this.won && !still) { const u = (now - this.won) / 900; if (u < 1) { live = true; wave = u; } }
    Draw.thread(x, L, this.trail, clamp(this.vis, 0, this.trail.length - 1), q, P, { wave, swell: (c) => this.swell(c, now), grip: g.end ? 0 : this.held ? 0.13 : 0.09 });
    return live;
  }

  quilt(x, dt, now, still, P) {
    const L = this.L, g = this.app.g, n = L.n, q = this.w / n; let live = false; this.ground(n + P.cell, (y) => Draw.cells(y, n, q, P));
    const have = new Set(); for (const p of g.put) { const k = p.join(); have.add(k); const m = this.cloth.get(k); if (!m) this.cloth.set(k, { p, z: still || this.enter < 1 ? 1 : 0.84, v: 0, a: 1 }); else m.a = 1; }
    for (const [k, m] of this.cloth) {
      if (!have.has(k)) { m.a -= still ? 1 : dt / 0.13; if (m.a <= 0) { this.cloth.delete(k); continue; } live = true; }
      if (m.z !== 1 || m.v) { m.v += ((1 - m.z) * 520 - m.v * 28) * dt; m.z += m.v * dt; if (Math.abs(1 - m.z) < 0.002 && Math.abs(m.v) < 0.05) { m.z = 1; m.v = 0; } else live = true; }
      const [X, Y, w, h, i] = m.p, late = this.won ? clamp((now - this.won - (X + Y) * 45) / 340, 0, 1) : 0, z = m.z * (still ? 1 : 1 - 0.07 * Math.sin(late * Math.PI));
      x.save(); x.globalAlpha *= clamp(m.a, 0, 1); x.translate((X + w / 2) * q, (Y + h / 2) * q); x.scale(z, z); Draw.patch(x, (-w * q) / 2, (-h * q) / 2, w * q, h * q, q, CLOTH[L.clues[i].color]); x.restore();
    }
    if (this.won && now - this.won < 1100 && !still) live = true;
    let area = 0; const D = this.drag;
    if (D && this.rect) {
      const t = C.rectOf(n, D.a, D.b), r = this.rect, e = still ? 1 : 1 - Math.exp(-dt / 0.028), T = [t[0], t[1], t[0] + t[2], t[1] + t[3]]; let off = 0; T.forEach((v, i) => { r[i] += (v - r[i]) * e; off += Math.abs(v - r[i]); }); area = t[2] * t[3]; if (off > 0.004) live = true;
      const j = C.judge(L, t); this.sketch(x, r, q, j.ok ? CLOTH[L.clues[j.k].color] : null, P, 1);
    }
    for (const c of L.clues) Draw.clue(x, c, n, q, P, g.put.some((p) => p[4] === L.clues.indexOf(c)), 1 + 0.16 * this.swell(c.c, now));
    if (area > 1) { const r = this.rect, X = clamp(((r[0] + r[2]) / 2) * q, 24, this.w - 24), up = r[1] * q > 40, Y = up ? r[1] * q - 20 : r[3] * q + 20 < this.h - 16 ? r[3] * q + 20 : r[1] * q + 24; Draw.round(x, X - 22, Y - 16, 44, 32, 16); x.fillStyle = '#d92b5a'; x.fill(); Draw.text(x, area, X, Y, 17, '#ffffff'); }
    if (this.ghost) { const u = (now - this.ghost.at) / 260; if (u >= 1 || still) this.ghost = null; else { live = true; x.save(); x.translate(Math.sin(u * Math.PI * 5) * (1 - u) * 7, 0); this.sketch(x, this.ghost.r, q, null, P, 1 - u); x.restore(); } }
    return live;
  }
  sketch(x, r, q, color, P, a) { const g = Math.max(1, q * 0.03), k = Math.max(3, q * 0.06); x.save(); x.globalAlpha *= a; Draw.round(x, r[0] * q + g, r[1] * q + g, (r[2] - r[0]) * q - 2 * g, (r[3] - r[1]) * q - 2 * g, q * 0.2); x.fillStyle = color || P.shade; x.fill(); x.lineWidth = k; x.strokeStyle = P.ink; Draw.round(x, r[0] * q + g + k / 2, r[1] * q + g + k / 2, (r[2] - r[0]) * q - 2 * g - k, (r[3] - r[1]) * q - 2 * g - k, q * 0.2 - k / 2); x.stroke(); x.restore(); }

  quint(x, dt, now, still, P) {
    const g = this.app.g, gap = this.w * 0.02, q = (this.w - gap * 4) / 5; let live = false;
    for (let r = 0; r < 6; r++) {
      const w = g.rows[r], cur = r === g.rows.length && !g.end, m = w ? C.mark(g.ans, w) : null, rev = this.reveal && this.reveal.r === r ? this.reveal : null;
      for (let i = 0; i < 5; i++) {
        let ch = w ? w[i] : cur ? g.cur[i] : '', face = m ? m[i] : -1, sy = 1, z = 1, hop = 0, ghost = false;
        if (rev && !still) { const u = (now - rev.at - i * 90) / 300; if (u < 1) { live = true; if (u < 0.5) face = -1; if (u > 0) sy = Math.abs(Math.cos(u * Math.PI)); } }
        if (this.won && w && r === g.rows.length - 1 && !still) { const u = (now - this.won - i * 75) / 360; if (u < 1) live = true; if (u > 0 && u < 1) hop = Math.sin(u * Math.PI) * q * -0.2; }
        if (this.typed && cur && this.typed.i === i && ch && !still) { const u = (now - this.typed.at) / 120; if (u < 1) { live = true; z = 1 + 0.08 * Math.sin(clamp(u, 0, 1) * Math.PI); } }
        if (!ch && cur && g.hints.includes(i)) { ch = g.ans[i]; ghost = true; }
        Draw.tile(x, i * (q + gap), r * (q + gap), q, ch, face, P, { live: cur || (w && face < 0), at: cur && i === Math.min(4, g.cur.length), ghost, sy, z, hop });
      }
    }
    return live;
  }
}

/* ---------- the app ---------- */
const RULES = {
  quint: ['How to play Quint', 'Find the five-letter word in six tries. After each try, every letter shows how close it is.'],
  quilt: ['How to play Quilt', 'Drag across squares to lay a patch. Cover the whole board, with one number in every patch.', 'The number is how many squares its patch has. The outline gives the shape: square, wide or tall. A dashed circle can be any shape. Tap a patch to lift it off.'],
  thread: ['How to play Thread', 'Drag from 1 and pass the numbers in order, ending on the last one. Your thread has to fill every square and can’t cross itself.', 'Go back along the thread to undo it. The bars between squares are walls.']
};
class App {
  constructor() {
    this.env = { dark: false, font: 1, t: 0, r: 0, b: 0, l: 0, still: false, ...(window.ENV || {}) }; try { if (Phone.env) Object.assign(this.env, JSON.parse(Phone.env())); } catch (e) {}
    const got = C.restore([Phone.load(0), Phone.load(1)]); this.d = got.state; this.where = 'home'; this.layers = []; this.id = this.d.cur; this.shown = null;
    this.stage = new Stage(this, $('board')); this.open(false); this.paintKeys(); this.wire(); this.look(); this.home(); this.keysUp();
    if (got.from !== 0) this.store();
    setInterval(() => { const g = this.g; if (this.where !== 'game' || g.end || document.hidden || this.layers.length || !this.begun(g)) return; g.t++; if (g.t % 5 === 0) this.save(); this.time(); }, 1000);
    if (document.fonts) Promise.all(['650', '700'].map((w) => document.fonts.load(w + ' 20px Inter'))).then(() => { this.stage.base = null; this.stage.now(); this.home(); }).catch(() => {});
  }
  get g() { return this.d.g[this.id]; }
  get dark() { const l = this.d.set.look; return l === 'auto' ? !!this.env.dark : l === 'dark'; }
  begun(g) { return g.rows ? g.rows.length + g.cur.length > 0 : g.hist.length > 0 || (g.path ? g.path.length > 1 : g.put.length > 0); }

  /* saving: at most every 250 ms while something changes, and at once when the app is left */
  save() { if (!this.late) this.late = setTimeout(() => this.store(), 250); }
  store() { clearTimeout(this.late); this.late = 0; Phone.save(C.pack(this.d)); }
  leave() { this.stage.release(true); this.pop(null); this.store(); }

  /* ---- what the phone tells the app ---- */
  setEnv(e) { Object.assign(this.env, e); this.look(); this.layout(); }
  look() { const b = document.body; b.classList.toggle('dark', this.dark); b.classList.toggle('still', !!this.env.still); document.documentElement.style.setProperty('--fs', clamp(this.env.font || 1, 0.85, 1.4)); Phone.bars(this.dark); this.layout(); }

  /* ---- layout: every part gets its own rectangle, so nothing can push anything else ---- */
  layout() {
    const W = window.innerWidth, H = window.innerHeight, E = this.env, fs = clamp(E.font || 1, 0.85, 1.4); if (!W || !H) return;
    const L = Math.max(E.l, 0), R = Math.max(E.r, 0), iw = W - L - R, top = E.t, foot = Math.max(E.b + 12, 20), wide = iw > (H - top - foot) * 1.05, put = (el, x, y, w, h) => { el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; el.style.width = Math.round(w) + 'px'; el.style.height = Math.round(h) + 'px'; };
    this.box = { W, H, L, R, iw, top, foot, wide, fs };
    const quint = this.id === 'quint', bh = H - top - foot;
    const fit = (w, h) => { if (!quint) { const s = Math.floor(Math.max(120, Math.min(w, h, 620))); return [s, s]; } const u = Math.max(18, Math.min(w / 5.08, h / 6.12, 74)); return [Math.floor(u * 5.08), Math.floor(u * 6.12)]; };
    /* the result panel needs its room before there is a result, so that the board never moves when a level ends */
    const panelFor = (w, tight) => { const p = $('won'), a = $('wonT').textContent, b = $('wonS').textContent; p.classList.toggle('tight', tight); p.style.width = Math.round(w) + 'px'; $('wonT').textContent = quint ? 'The word was MONTH' : 'Solved in 100:00'; $('wonS').textContent = quint ? 'You stay on level 1000 with a new word.' : 'Your fastest 7 by 7 is 1000:00.'; const h = p.offsetHeight; $('wonT').textContent = a; $('wonS').textContent = b; p.style.width = ''; return h; };
    let big, sz;
    if (!wide) {
      const cw = Math.min(iw - 32, 620), x = L + (iw - cw) / 2, key = quint ? clamp(H * 0.066, 40, 58) : 0, loose = panelFor(cw, false), full = Math.max(loose, key * 3), panel = bh - 68 - full < Math.min(cw * (quint ? 1.2 : 1), 420) * 0.92 ? Math.max(panelFor(cw, true), key * 3) : full, dh = panel, head = 40 * Math.min(fs, 1.2) + 14;
      big = bh - 48 - dh - head >= Math.min(cw, quint ? 290 : cw) * (quint ? 1.2 : 1) + 24;
      const y0 = top + 48 + (big ? head : 2), y1 = H - foot - dh; sz = fit(cw, y1 - y0 - 18);
      put($('nav'), x, top, cw, 48); put($('head'), x + 2, top + 50, cw - 4, head - 8); put($('board'), x + (cw - sz[0]) / 2, y0 + (y1 - y0 - sz[1]) * (quint ? 0.42 : 0.5), sz[0], sz[1]); put($('dock'), x, H - foot - dh, cw, dh); this.keyH = Math.min(key, dh / 3);
    } else {
      const rw = clamp(iw * 0.44, 230, 460), lw = iw - rw - 48, rx = L + iw - rw - 16, full = panelFor(rw, false), low = bh - 52 < Math.max(full, quint ? 150 : 0), panel = low ? panelFor(rw, true) : full, dh = quint ? Math.max(panel, Math.min(bh - 52, 3 * 54)) : panel; sz = fit(lw, bh - 8); big = !quint && bh - 48 - dh > 56;
      put($('board'), L + 16 + (lw - sz[0]) / 2, top + 6 + (bh - sz[1]) / 2, sz[0], sz[1]); put($('nav'), rx, top + 4, rw, 48); put($('head'), rx + 2, top + 56, rw - 4, 44); put($('dock'), rx, H - foot - dh, rw, dh); this.keyH = dh / 3;
    }
    $('nav').classList.toggle('slim', parseFloat($('nav').style.width) < 300);
    $('head').classList.toggle('off', !big); $('nav').querySelector('.mid').classList.toggle('off', big && !quint ? true : big);
    $('tools').style.top = wide ? 'auto' : '0'; $('tools').style.bottom = wide ? '0' : 'auto';
    $('toast').style.top = top + 52 + 'px'; this.stage.size(sz[0], sz[1]);
    const kw = parseFloat($('dock').style.width) / 10, kf = Math.min(24, this.keyH * 0.46, (kw - 5) * 0.86), kg = clamp(iw * 0.0075, 2.5, 4), vg = Math.min(6, this.keyH * 0.1);
    document.querySelectorAll('.key').forEach((k) => { k.style.height = this.keyH + 'px'; const i = k.firstChild.style; i.left = i.right = kg + 'px'; i.top = i.bottom = vg + 'px'; i.fontSize = kf + 'px'; if (k.dataset.k === 'enter') i.setProperty('font-size', Math.min(15, kw * 0.44) + 'px', 'important'); });
    this.home(); this.sheetFit();
  }
  home() {
    const B = this.box; if (!B || !$('tiles')) return; const { L, iw, H, top, foot, wide, fs } = B, cw = Math.min(iw - 40, wide ? 900 : 620), x = L + (iw - cw) / 2, hh = 44 * fs + 4, y = top + (wide ? 10 : 22), hd = $('homehead').style;
    hd.position = 'absolute'; hd.left = x + 'px'; hd.width = cw + 'px'; hd.top = y + 'px'; hd.height = hh + 'px';
    const y0 = y + hh + (wide ? 12 : 18), room = H - y0 - foot, gap = 12, ids = [this.d.cur, ...C.IDS.filter((i) => i !== this.d.cur)]; let rects;
    if (!wide) { const small = clamp(room * 0.36, 158 + 46 * fs, 260), big = clamp(room - small - gap, 280, cw * 1.18), half = (cw - gap) / 2; rects = [[0, 0, cw, big], [0, big + gap, half, small], [half + gap, big + gap, half, small]]; }
    else { const h = Math.max(200 + 40 * (fs - 1), room), a = (cw - gap * 2) * 0.46, b = (cw - gap * 2) * 0.27; rects = [[0, 0, a, h], [a + gap, 0, b, h], [a + b + gap * 2, 0, b, h]]; }
    $('tiles').style.height = Math.max(...rects.map((r) => r[1] + r[3])) + y0 + foot + 'px';
    ids.forEach((id, i) => {
      const el = document.querySelector('.tile[data-g=' + id + ']'), g = this.d.g[id], [X, Y, w, h] = rects[i], big = !i, pad = big ? 22 : 16, capH = (big ? 58 : 46) * fs, st = el.style, ch = h - capH - pad * 2 - (big ? 16 : 10), cwid = w - pad * 2, cv = el.querySelector('canvas'), c = el.querySelector('.cap'), go = el.querySelector('.go');
      el.classList.toggle('big', big); st.left = x + X + 'px'; st.top = y0 + Y + 'px'; st.width = w + 'px'; st.height = h + 'px'; st.position = 'absolute';
      let s = Math.floor(Math.min(cwid, ch)), sh = s; if (id === 'quint') { const u = Math.min(cwid / 5.08, ch / 6.12, 74); s = Math.floor(u * 5.08); sh = Math.floor(u * 6.12); }
      cv.style.left = (big ? (w - s) / 2 : pad) + 'px'; cv.style.top = pad + (ch - sh) / 2 + 'px'; picture(cv, s, sh, id, g, PAL.mini);
      c.style.left = pad + 'px'; c.style.right = pad + 'px'; c.style.bottom = pad - 3 + 'px'; c.querySelector('b').textContent = NAME[id]; const word = 'Level ' + g.level; c.querySelector('span').textContent = word;
      go.style.right = pad + 'px'; go.style.bottom = pad + 'px'; const slim = w < 250, room = w - pad * 2 - (big && !slim ? 124 : 0); go.classList.toggle('off', !big || slim); c.querySelector('b').style.fontSize = Math.min((big ? 28 : 20) * fs, room / 3.5) + 'px'; c.querySelector('span').style.fontSize = Math.min(15 * fs, room / 4.6) + 'px'; go.textContent = this.begun(g) && !g.end ? 'Continue' : 'Play'; el.setAttribute('aria-label', NAME[id] + ', ' + word + (this.begun(g) && !g.end ? ', started' : ''));
    });
    $('tiles').append(...ids.map((id) => document.querySelector('.tile[data-g=' + id + ']')).filter((e, i, a) => $('tiles').children[i] !== e ? true : false));
  }

  /* ---- moving between the screens ---- */
  go(id) {
    if (this.where === 'game' || this.layers.length) return; this.where = 'game'; this.id = this.d.cur = id; this.open(true); this.slide(1); this.save(); Phone.back(true);
    if (!this.d.seen[id]) setTimeout(() => { if (this.where === 'game' && this.id === id && !this.d.seen[id] && !this.layers.length) this.rules(); }, 380);
  }
  slide(on) { const g = $('game'), h = $('home'), s = $('shade'); g.classList.remove('off'); h.classList.remove('off'); for (const e of [g, h, s]) e.classList.add('move'); g.getBoundingClientRect(); g.style.transform = on ? 'none' : 'translateX(104%)'; h.style.transform = on ? 'translateX(-26%)' : 'none'; s.style.opacity = on ? 0.16 : 0; clearTimeout(this.slideT); this.slideT = setTimeout(() => { (this.where === 'game' ? h : g).classList.add('off'); }, this.env.still ? 20 : 480); }
  /* back closes the top thing. Returns false when there is nothing left to close. */
  back() {
    if (this.layers.length) { this.close(); return true; }
    if (this.where !== 'game') return false;
    this.stage.release(true); this.pop(null); this.where = 'home'; this.hush(); this.home(); this.slide(0); this.store(); Phone.back(false); return true;
  }
  /* the back gesture under way: the game follows the finger */
  peek(p) { if (this.layers.length || this.where !== 'game') return; const g = $('game'), h = $('home'); if (!this.peeking) { this.peeking = true; this.stage.release(true); this.home(); } clearTimeout(this.slideT); h.classList.remove('off'); for (const e of [g, h, $('shade')]) e.classList.remove('move'); const u = clamp(p, 0, 1) * 0.36; g.style.transform = 'translateX(' + u * 100 + '%)'; h.style.transform = 'translateX(' + -26 * (1 - u) + '%)'; $('shade').style.opacity = 0.16 * (1 - u); }
  peekEnd(go) { this.peeking = false; if (go) this.back(); else if (this.where === 'game' && !this.layers.length) this.slide(1); }

  open(enter) {
    const id = this.id, g = this.g; this.L = id === 'quint' ? null : C.board(id, g); this.before = null; clearTimeout(this.wonT); clearTimeout(this.keyT); this.keyLate = -1;
    this.stage.reset(); if (!enter) this.stage.enter = 1; $('game').style.setProperty('--tint', 'var(--' + id + ')'); $('game').dataset.g = id; this.hush(); this.over = g.end > 0; this.layout(); this.refresh(); this.stage.kick();
  }
  time() { const s = this.d.set.timer && (this.begun(this.g) || this.g.end) ? clock(this.g.t) : ''; $('time').textContent = s; $('mid2').textContent = s; }
  refresh() {
    const g = this.g, id = this.id, q = id === 'quint'; $('title').textContent = $('mid1').textContent = 'Level ' + g.level; this.time();
    $('tools').classList.toggle('off', q || this.over); $('keys').classList.toggle('off', !q || this.over); $('hint').disabled = !!g.end;
    if (!q) { $('undo').disabled = !g.hist.length; $('redo').disabled = !g.redo.length; $('clear').disabled = q || (g.path ? g.path.length < 2 : !g.put.length); } else this.paintKeys();
    const w = $('won'); if (this.over) { if (w.classList.contains('off')) { this.result(); w.classList.remove('off'); w.classList.add('in'); } } else { w.classList.add('off'); w.classList.remove('in'); }
    this.stage.cv.setAttribute('aria-label', this.tell());
  }
  tell() {
    const g = this.g; if (this.id === 'quint') return 'Quint. ' + (g.rows.map((w) => w.toUpperCase() + ': ' + C.mark(g.ans, w).map((m, i) => w[i].toUpperCase() + ' ' + ['not in the word', 'elsewhere', 'right'][m]).join(', ')).join('. ') || 'No tries yet') + (g.cur ? '. Typed ' + g.cur.split('').join(' ') : '');
    return this.id === 'quilt' ? 'Quilt, ' + g.n + ' by ' + g.n + ', ' + g.put.length + ' of ' + this.L.clues.length + ' patches laid. Arrow keys move, Enter starts and ends a patch.' : 'Thread, ' + g.n + ' by ' + g.n + ', ' + g.path.length + ' of ' + g.n * g.n + ' squares filled. Arrow keys move the thread.';
  }
  say(t, ms = 1900) { const e = $('toast'); $('toasted').textContent = t; $('live').textContent = t; e.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => this.hush(), ms); }
  hush() { clearTimeout(this.toastT); $('toast').classList.remove('on'); }

  /* ---- ending a level ---- */
  finish(won, wait) {
    const g = this.g, st = this.d.stats[this.id], S = this.stage; if (g.end) return; g.end = won ? 1 : 2; S.held = false; S.fp = null; S.drag = null;
    if (won) { st.solved++; const k = g.n; if (k) { g.best = st.best[k] === undefined || g.t < st.best[k]; if (g.best) st.best[k] = g.t; } else st.tries[g.rows.length - 1]++; S.won = performance.now() + (this.id === 'quint' ? wait - 560 : 60); setTimeout(() => Phone.buzz(2), this.id === 'quint' ? wait - 560 : 0); } else st.lost++;
    this.store(); this.hush(); this.refresh(); S.kick(); const lv = g; this.wonT = setTimeout(() => { if (this.g === lv) { this.over = true; this.refresh(); $('live').textContent = $('won').innerText; } }, this.env.still ? 60 : wait);
  }
  result() {
    const g = this.g, st = this.d.stats[this.id], won = g.end === 1, n = g.rows ? g.rows.length : 0, timed = this.d.set.timer;
    $('wonT').textContent = this.id === 'quint' ? (won ? 'Solved in ' + n + (n === 1 ? ' try' : ' tries') : 'The word was ' + g.ans.toUpperCase()) : timed ? 'Solved in ' + clock(g.t) : 'Solved';
    $('wonS').textContent = this.id === 'quint' ? (won ? cap(g.ans) + ' is number ' + st.solved + ' for you.' : 'You stay on level ' + g.level + ' with a new word.') : !timed ? st.solved + (st.solved === 1 ? ' level' : ' levels') + ' solved so far.' : g.best && st.solved > 1 ? 'That’s your fastest ' + g.n + ' by ' + g.n + '.' : 'Your fastest ' + g.n + ' by ' + g.n + ' is ' + clock(st.best[g.n] === undefined ? g.t : st.best[g.n]) + '.';
    $('next').textContent = won ? 'Play level ' + (g.level + 1) : 'Try another word';
  }
  step(up) { const g = this.g; this.d.g[this.id] = C.fresh(this.id, g.level + (up ? 1 : 0), g); this.open(true); this.store(); }

  /* ---- Thread ---- */
  sewDown(c) { const g = this.g, at = g.path.indexOf(c), n = this.L.n, h = g.path[g.path.length - 1]; this.before = g.path; if (at >= 0) { if (at < g.path.length - 1) { g.path = g.path.slice(0, at + 1); Phone.buzz(0); this.save(); } return; } if (c % n === h % n || ((c / n) | 0) === ((h / n) | 0)) this.sewTo(c, 99); }
  sewTo(c, most = 3) {
    const g = this.g, p = g.path, h = p[p.length - 1], S = this.stage; if (c === h || g.end) return;
    if (c === p[p.length - 2]) { g.path = p.slice(0, -1); S.bad = -1; Phone.buzz(0); return this.save(); }
    if (p.includes(c)) return; const r = C.route(this.L, p, c, most);
    if (!r) { const why = S.bad === c ? '' : C.whyNot(this.L, p, c); if (why) { S.bad = c; const flat = Math.abs(h - c) === 1; S.nudge(flat ? 1 : 0, flat ? 0 : 1); this.say(why); } return; }
    let hit = false; for (let i = p.length; i < r.length; i++) if (this.L.nums[r[i]]) { S.pulse(r[i], (i - p.length) * 30); hit = true; }
    g.path = r; S.bad = -1; Phone.buzz(hit ? 1 : 0); this.save(); if (r.length === this.L.n * this.L.n) { this.note(this.before); this.before = null; this.finish(true, 950); }
  }
  sewUp() { const b = this.before; this.before = null; if (b && !this.g.end) { this.note(b); this.refresh(); this.save(); } }
  note(b) { const g = this.g, now = g.path || g.put; if (!b || JSON.stringify(b) === JSON.stringify(now)) return; g.hist.push(b); if (g.hist.length > 40) g.hist.shift(); g.redo = []; }

  /* ---- Quilt ---- */
  cut(a, b, moved) {
    const g = this.g, n = this.L.n, S = this.stage, r = C.rectOf(n, a, b); S.rect = null;
    if (a === b) { if (moved) return; const i = g.put.findIndex((p) => C.holds(p, a, n)); if (i >= 0) { const o = g.put; g.put = o.filter((_, j) => j !== i); this.note(o); Phone.buzz(0); this.save(); this.refresh(); } return; }
    const j = C.judge(this.L, r); if (!j.ok) { S.ghost = { at: performance.now(), r: [r[0], r[1], r[0] + r[2], r[1] + r[3]] }; Phone.buzz(3); return this.say(j.why); } this.lay(r, j.k);
  }
  lay(r, k) { const g = this.g, o = g.put; g.put = C.putDown(o, r, k); this.note(o); this.stage.pulse(this.L.clues[k].c); Phone.buzz(1); this.hush(); this.save(); this.stage.kick(); if (C.covered(g.put) === this.L.n * this.L.n) this.finish(true, 950); else this.refresh(); }

  /* ---- Quint ---- */
  key(k) {
    const g = this.g, S = this.stage; if (this.id !== 'quint' || this.where !== 'game' || g.end || this.layers.length) return;
    if (k === 'enter') return this.guess();
    if (k === 'back') { if (!g.cur) return; g.cur = g.cur.slice(0, -1); } else if (g.cur.length < 5) { g.cur += k; S.typed = { i: g.cur.length - 1, at: performance.now() }; } else return;
    Phone.buzz(4); this.save(); S.kick(); if (g.cur.length >= 4) this.keysUp();
  }
  keysUp() { document.querySelector('.key[data-k=enter]').classList.toggle('on', this.id === 'quint' && this.g.cur.length === 5); }
  guess() {
    const g = this.g, S = this.stage, w = g.cur, no = w.length < 5 ? 'Type five letters' : g.rows.includes(w) ? 'You’ve tried ' + w.toUpperCase() : !C.words.has(w) ? w.toUpperCase() + ' isn’t in the word list' : '';
    if (no) { S.nudge(); return this.say(no); }
    g.rows.push(w); g.cur = ''; S.typed = null; S.reveal = { r: g.rows.length - 1, at: performance.now() }; this.hush(); S.kick(); this.keyLate = g.rows.length - 1;
    if (w === g.ans) this.finish(true, 1500); else if (g.rows.length === 6) this.finish(false, 1000); else this.store();
    clearTimeout(this.keyT); this.keyT = setTimeout(() => { this.keyLate = -1; this.paintKeys(); $('live').textContent = C.mark(g.ans, w).map((m, i) => w[i].toUpperCase() + ' ' + ['not in the word', 'elsewhere', 'right'][m]).join(', '); }, this.env.still ? 0 : 680); this.refresh(); this.keysUp();
  }
  paintKeys() { const g = this.d.g.quint, best = {}; g.rows.forEach((w, r) => { if (r !== this.keyLate) C.mark(g.ans, w).forEach((m, i) => { best[w[i]] = Math.max(best[w[i]] === undefined ? -1 : best[w[i]], m); }); }); document.querySelectorAll('.key').forEach((k) => { const m = best[k.dataset.k]; if (m === undefined) delete k.dataset.m; else k.dataset.m = m; }); this.keysUp(); }
  pop(k) { const p = $('pop'); if (!k || k.classList.contains('wide')) { p.style.visibility = 'hidden'; return; } const r = k.firstChild.getBoundingClientRect(), w = Math.max(46, r.width * 1.45), h = Math.max(50, r.height * 1.15); p.textContent = k.textContent; Object.assign(p.style, { width: w + 'px', height: h + 'px', left: clamp(r.left + r.width / 2 - w / 2, 4, window.innerWidth - w - 4) + 'px', top: r.top - h - 6 + 'px', visibility: 'visible' }); }

  /* ---- hint, undo, redo, clear ---- */
  hint() {
    const g = this.g; if (g.end || this.layers.length) return; this.stage.release(true);
    if (this.id === 'quint') { const known = new Set(g.hints); g.rows.forEach((r) => C.mark(g.ans, r).forEach((m, i) => { if (m === 2) known.add(i); })); const left = [0, 1, 2, 3, 4].filter((i) => !known.has(i)); if (!left.length) return this.say('You have every letter already'); const i = C.pick(left); g.hints.push(i); this.store(); this.stage.now(); return this.say('Letter ' + (i + 1) + ' is ' + g.ans[i].toUpperCase()); }
    if (this.id === 'quilt') { const L = this.L, todo = L.clues.map((_, i) => i).filter((i) => !g.put.some((p) => p[4] === i && p.slice(0, 4).join() === L.clues[i].r.join())); if (todo.length) { const k = C.pick(todo); this.lay(L.clues[k].r, k); } return; }
    const L = this.L, o = g.path; let i = 0; while (i < o.length && o[i] === L.sol[i]) i++; const cut = o.length - i; g.path = L.sol.slice(0, i + 2); this.note(o); Phone.buzz(1); this.save();
    if (g.path.length === L.sol.length) return this.finish(true, 950); this.refresh(); this.stage.kick(); if (cut) this.say('The last ' + (cut === 1 ? 'square was' : cut + ' squares were') + ' wrong, so they’re gone');
  }
  undo(back) { const g = this.g, from = back ? g.hist : g.redo, to = back ? g.redo : g.hist; if (g.end || !from || !from.length || this.stage.held) return; const k = g.path ? 'path' : 'put'; to.push(g[k]); g[k] = from.pop(); this.after(); }
  clear() { const g = this.g; if (g.end || this.stage.held || g.rows) return; if (g.path) { if (g.path.length < 2) return; const o = g.path; g.path = [o[0]]; this.note(o); } else { if (!g.put.length) return; const o = g.put; g.put = []; this.note(o); } this.after(); }
  after() { Phone.buzz(0); this.hush(); this.save(); this.refresh(); this.stage.kick(); }

  /* ---- sheets, the menu, the question box: a stack, so back always closes the top one ---- */
  show(kind) { this.stage.release(true); this.pop(null); this.layers.push(kind); $(kind).classList.remove('off'); $(kind).getBoundingClientRect(); $(kind).classList.add('on'); if (kind === 'alert') $('veil2').classList.add('on'); else { $('veil').classList.toggle('clear', kind === 'menu'); $('veil').classList.add('on'); } if (kind === 'sheet') { $('sheet').style.transition = 'transform .46s var(--spring)'; $('sheet').style.transform = 'none'; } Phone.back(true); }
  close(all) { do { const k = this.layers.pop(); if (!k) break; $(k).classList.remove('on'); if (k === 'alert') $('veil2').classList.remove('on'); if (k === 'sheet') { $('sheet').style.transition = 'transform .36s var(--spring)'; $('sheet').style.transform = ''; if (this.shown === 'rules') { this.d.seen[this.id] = true; this.store(); } this.shown = null; } if (!this.layers.length) $('veil').classList.remove('on'); } while (all && this.layers.length); if (!this.layers.length) Phone.back(this.where === 'game'); }
  sheetFit() { const s = $('sheet'), B = this.box, w = Math.min(B.W - (B.wide ? 48 : 0), 640); s.style.width = w + 'px'; s.style.left = (B.W - w) / 2 + 'px'; s.style.maxHeight = B.H - B.top - 14 + 'px'; $('sheetBody').style.paddingBottom = B.foot + 8 + 'px'; $('sheetBody').style.paddingLeft = $('sheetBody').style.paddingRight = 20 + (B.wide ? 0 : Math.max(B.L, B.R)) + 'px'; const m = $('menu').style, r = $('more').getBoundingClientRect(); m.width = Math.min(250, B.iw - 24) + 'px'; m.right = Math.max(12 + B.R, B.W - r.right) + 'px'; m.top = r.bottom + 4 + 'px'; $('alert').style.maxHeight = B.H - B.top - B.foot + 'px'; }
  sheet(title, html, kind) { this.shown = kind; $('sheetT').textContent = title; $('sheetBody').innerHTML = html; $('sheetBody').scrollTop = 0; this.sheetFit(); this.show('sheet'); }
  rules() {
    if (this.layers.length) this.close(true); const id = this.id, R = RULES[id], P = this.dark ? { ...PAL.dark, cell: '#3a3a3e', live: '#1c1c1e' } : PAL.light;
    const body = id === 'quint' ? '<p>' + R[1] + '</p>' + [['Right letter, right place.', 'p', 2], ['In the word, but somewhere else.', 'l', 1], ['Not in the word.', 'u', 0]].map((r, i) => '<div class="key3"><canvas id="ex' + i + '"></canvas><p>' + r[0] + '</p></div>').join('') + '<p>A letter counts only as often as the word has it. Words that aren’t in the list don’t cost a try.</p>' : '<canvas id="ex"></canvas>' + R.slice(1).map((t) => '<p>' + t + '</p>').join('');
    this.sheet(R[0], '<div class="how">' + body + '<button class="cta" data-a="close" style="--tint:var(--' + id + ')">Start playing</button></div>', 'rules');
    if (id === 'quint') ['p', 'l', 'u'].forEach((ch, i) => { const cv = $('ex' + i), d = Math.min(window.devicePixelRatio || 1, 3); cv.width = cv.height = 52 * d; cv.style.width = cv.style.height = '52px'; const x = cv.getContext('2d'); x.scale(d, d); Draw.tile(x, 0, 0, 52, ch, 2 - i, P); });
    else { const g = { n: 4, s: C.packs[id + '4'][id === 'thread' ? 6 : 9], sym: 0 }, L = C.board(id, g), s = clamp(Math.min(this.box.H * 0.27, this.box.W - 80), 120, 230); if (id === 'thread') g.path = L.sol.slice(0, 10); else g.put = L.clues.slice(0, -2).map((c, i) => [...c.r, i]); picture($('ex'), s, s, id, g, P); }
  }
  settings() {
    if (this.layers.length) this.close(true); const s = this.d.set, st = this.d.stats, sw = (k, t) => '<button class="item" role="switch" data-a="set" data-k="' + k + '" aria-checked="' + s[k] + '">' + t + '<span class="switch"></span></button>', row = (a, b) => '<div class="item">' + a + '<em>' + b + '</em></div>', best = (id) => { const b = st[id].best, k = Object.keys(b); return k.length ? '<div class="list"><div class="item">' + NAME[id] + '<em>' + st[id].solved + ' solved</em></div>' + k.map((n) => row('Fastest ' + n + ' by ' + n, clock(b[n]))).join('') + '</div>' : '<div class="list">' + row(NAME[id], 'None solved yet') + '</div>'; }, q = st.quint, tr = q.tries.reduce((a, v, i) => a + v * (i + 1), 0);
    this.sheet('Settings', '<h4>Appearance</h4><div class="seg" role="radiogroup">' + [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']].map((o) => '<button role="radio" data-a="look" data-k="' + o[0] + '" aria-checked="' + (s.look === o[0]) + '">' + o[1] + '</button>').join('') + '</div><div class="list">' + sw('haptic', 'Vibrate on touch') + sw('timer', 'Show the timer') + '</div><h4>Your games</h4><div class="list">' + (q.solved + q.lost ? row('Quint', q.solved + ' solved') + (q.solved ? row('Average tries', (tr / q.solved).toFixed(1)) : '') + row('Missed', q.lost) : row('Quint', 'None solved yet')) + '</div>' + best('quilt') + best('thread') + '<div class="list"><button class="item red" data-a="reset">Erase all progress</button></div><p class="foot">Pocket Games 1.0. Everything stays on this phone, and the app has no internet access. Text is set in Inter, used under the SIL Open Font License 1.1.</p>', 'settings');
  }
  ask(t, p, yes, fn) { $('alertT').textContent = t; $('alertP').textContent = p; $('yes').textContent = yes; this.onYes = fn; this.show('alert'); }
  reset() { const s = this.d.set, seen = this.d.seen; this.d = C.newState(); this.d.set = s; this.d.seen = seen; this.d.cur = this.id; this.close(true); this.open(true); this.home(); this.store(); }

  act(a, el) {
    const top = this.layers[this.layers.length - 1];
    if (a === 'close') return top && this.close(); if (a === 'yes') { if (top !== 'alert') return; const f = this.onYes; this.close(); return f && f(); }
    if (a === 'set') { const k = el.dataset.k, s = this.d.set; s[k] = !s[k]; el.setAttribute('aria-checked', s[k]); if (k === 'haptic' && Phone.haptic) Phone.haptic(s[k]); Phone.buzz(1); this.time(); return this.store(); }
    if (a === 'look') { this.d.set.look = el.dataset.k; el.parentNode.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', b === el)); this.look(); this.stage.now(); return this.store(); }
    if (a === 'reset') return top === 'sheet' && this.ask('Erase all progress?', 'Your levels, times and boards in all three games go back to the start. This can’t be undone.', 'Erase', () => this.reset());
    if (a === 'rules') return this.rules(); if (a === 'settings') return this.settings(); if (a === 'skip') { this.close(true); if (this.g.end) return this.g.end === 1 ? this.step(true) : this.step(false); return this.step(false); }
    if (top) return; if (a === 'more') return this.show('menu'); if (a === 'back') return this.back(); if (this.where !== 'game') return;
    if (a === 'hint') return this.hint(); if (a === 'undo') return this.undo(true); if (a === 'redo') return this.undo(false); if (a === 'clear') return this.clear(); if (a === 'next') return this.over && this.step(this.g.end === 1);
  }
  wire() {
    document.addEventListener('click', (e) => { const t = e.target.closest('[data-g].tile'), b = e.target.closest('[data-a]'); if (t) return this.go(t.dataset.g); if (b && !b.disabled) this.act(b.dataset.a, b); });
    /* keys act as they are touched, each finger by itself, and the space between two keys belongs to the nearer one */
    const K = $('keys'), held = new Map(); let lastDown = { k: '', at: -1e9 };
    K.addEventListener('pointerdown', (e) => { const k = e.target.closest('.key'); if (!k || (e.button && e.pointerType === 'mouse')) return; e.preventDefault(); lastDown = { k: k.dataset.k, at: performance.now() }; held.set(e.pointerId, k); this.key(k.dataset.k); if (!this.over) this.pop(k); });
    const off = (e) => { if (held.delete(e.pointerId)) this.pop(held.size ? [...held.values()].pop() : null); }; for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, off);
    K.addEventListener('click', (e) => { const k = e.target.closest('.key'); if (k && !(k.dataset.k === lastDown.k && performance.now() - lastDown.at < 900)) this.key(k.dataset.k); });
    $('veil').addEventListener('click', () => { if (this.layers.length) this.close(); });
    /* a sheet follows the finger down, and a flick or half its height closes it */
    let s = null; const S = $('sheet'); for (const p of [S.querySelector('.grab'), S.querySelector('.bar')]) p.addEventListener('pointerdown', (e) => { if (s || e.target.closest('button') || this.layers[this.layers.length - 1] !== 'sheet') return; s = { id: e.pointerId, y: e.clientY, d: 0, v: 0, at: e.timeStamp, ly: e.clientY }; S.style.transition = 'none'; });
    window.addEventListener('pointermove', (e) => { if (!s || e.pointerId !== s.id) return; const dt = Math.max(1, e.timeStamp - s.at); s.v = s.v * 0.4 + ((e.clientY - s.ly) / dt) * 0.6; s.at = e.timeStamp; s.ly = e.clientY; s.d = e.clientY - s.y; S.style.transform = 'translateY(' + (s.d > 0 ? s.d : s.d / 12) + 'px)'; });
    const end = (e) => { if (!s || e.pointerId !== s.id) return; const go = s.d > 24 && (s.v > 0.5 || s.d > S.offsetHeight * 0.4) && e.type === 'pointerup'; s = null; if (go && this.layers[this.layers.length - 1] === 'sheet') this.close(); else if (this.layers.includes('sheet')) { S.style.transition = 'transform .4s var(--spring)'; S.style.transform = 'none'; } }; for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, end);
    window.addEventListener('keydown', (e) => this.onKey(e)); window.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
    window.addEventListener('resize', () => this.layout()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.leave(); else { this.stage.now(); } });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key; if (k === 'Tab') document.body.classList.add('keys'); if (k === 'Escape') { this.back(); return; }
    if (this.where !== 'game' || this.layers.length || this.g.end || this.stage.held) return; const onBtn = e.target.tagName === 'BUTTON' && e.target.id !== 'board' && document.body.classList.contains('keys'), g = this.g, S = this.stage;
    if (this.id === 'quint') { if (k === 'Enter') { if (onBtn) return; e.preventDefault(); this.key('enter'); } else if (k === 'Backspace') { e.preventDefault(); this.key('back'); } else if (/^[a-zA-Z]$/.test(k)) this.key(k.toLowerCase()); return; }
    const n = this.L.n, s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (k === 'Backspace') { e.preventDefault(); return this.undo(true); }
    if (this.id === 'thread') { if (!s) return; const h = g.path[g.path.length - 1], X = (h % n) + s[0], Y = ((h / n) | 0) + s[1]; e.preventDefault(); if (X < 0 || Y < 0 || X >= n || Y >= n) return; this.before = g.path; S.bad = -1; this.sewTo(Y * n + X, 1); this.sewUp(); S.kick(); return; }
    if (s) { e.preventDefault(); const o = S.drag || { a: 0, b: 0 }, X = clamp((o.b % n) + s[0], 0, n - 1), Y = clamp(((o.b / n) | 0) + s[1], 0, n - 1), b = Y * n + X; S.drag = S.cursor ? { a: o.a, b } : { a: b, b }; S.rect = S.rect || [X, Y, X + 1, Y + 1]; S.kick(); }
    else if ((k === 'Enter' || k === ' ') && !onBtn) { e.preventDefault(); if (S.cursor && S.drag) { const o = S.drag; S.cursor = null; S.drag = null; this.cut(o.a, o.b, false); } else { S.cursor = true; S.drag = S.drag || { a: 0, b: 0 }; S.rect = S.rect || [0, 0, 1, 1]; } S.kick(); }
  }
}
C.setData(JSON.parse($('data').textContent));
$('keys').innerHTML = ['qwertyuiop', 'asdfghjkl', '>zxcvbnm<'].map((r) => '<div class="row">' + (r.length === 9 && r[0] === 'a' ? '<span style="flex:.5"></span>' : '') + [...r].map((c) => { const k = c === '>' ? 'enter' : c === '<' ? 'back' : c; return '<button class="key' + (k.length > 1 ? ' wide' : '') + '" data-k="' + k + '" aria-label="' + (k === 'back' ? 'Delete' : k === 'enter' ? 'Enter' : c.toUpperCase()) + '"><i>' + (c === '>' ? 'enter' : c === '<' ? '<svg width="25" height="20" viewBox="0 0 25 20"><path d="M8 2h13a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8L2 10zM12 7l6 6M18 7l-6 6"/></svg>' : c.toUpperCase()) + '</i></button>'; }).join('') + (r[0] === 'a' ? '<span style="flex:.5"></span>' : '') + '</div>').join('');
const app = new App(); window.PG = { env: (e) => app.setEnv(e), back: () => app.back(), peek: (p) => app.peek(p), peekEnd: (g) => app.peekEnd(g), leave: () => app.leave() };
if (Phone.haptic) Phone.haptic(app.d.set.haptic); if (Phone.ready) Phone.ready();
