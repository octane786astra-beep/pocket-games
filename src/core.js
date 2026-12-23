/* Rules of the three games. No screen, no timers: everything here can be run by the tests as it is. */
const CORE = (() => {
  const IDS = ['quint', 'quilt', 'thread'];
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

  /* ---- levels, packed 6 bits a letter ---- */
  const LETTERS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
  const bitsOf = (s) => { let i = 0; return (n) => { let v = 0; while (n--) { const c = LETTERS.indexOf(s[(i / 6) | 0]); v = v * 2 + ((c >> (5 - (i % 6))) & 1); i++; } return v; }; };
  const kindOf = (w, h) => (w === h ? 'square' : w > h ? 'wide' : 'tall');
  const edge = (a, b) => (a < b ? a * 64 + b : b * 64 + a);
  const turner = (n, sym) => (c) => { let x = c % n, y = (c / n) | 0; if (sym & 4) [x, y] = [y, x]; if (sym & 1) x = n - 1 - x; if (sym & 2) y = n - 1 - y; return y * n + x; };
  function readThread(s, n, sym) {
    const b = bitsOf(s), N = n * n, T = turner(n, sym), p = [b(6)], D = [1, n, -1, -n], nums = {}, walls = new Set();
    for (let i = 1; i < N; i++) p.push(p[i - 1] + D[b(2)]);
    const sol = p.map(T); let max = 0;
    sol.forEach((c) => { if (b(1)) nums[c] = ++max; });
    for (let c = 0; c < N; c++) { if (c % n < n - 1 && b(1)) walls.add(edge(T(c), T(c + 1))); if (c + n < N && b(1)) walls.add(edge(T(c), T(c + n))); }
    return { n, sol, nums, max, walls };
  }
  function readQuilt(s, n, sym) {
    const b = bitsOf(s), full = Array(n * n).fill(false), T = turner(n, sym), clues = [];
    for (let c = 0; c < n * n; c++) {
      if (full[c]) continue;
      const w = b(3) + 1, h = b(3) + 1, at = b(4), any = b(1);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) full[c + j * n + i] = true;
      const p = T(c), q = T(c + (h - 1) * n + w - 1), x = Math.min(p % n, q % n), y = Math.min((p / n) | 0, (q / n) | 0), W = Math.abs((p % n) - (q % n)) + 1, H = Math.abs(((p / n) | 0) - ((q / n) | 0)) + 1;
      clues.push({ c: T(c + ((at / w) | 0) * n + (at % w)), area: w * h, kind: any ? 'any' : kindOf(W, H), r: [x, y, W, H] });
    }
    /* colors: neighbours in the finished quilt never share one */
    const touch = (a, b) => a[0] <= b[0] + b[2] && b[0] <= a[0] + a[2] && a[1] <= b[1] + b[3] && b[1] <= a[1] + a[3];
    clues.forEach((k, i) => { const used = clues.slice(0, i).filter((o) => touch(o.r, k.r)).map((o) => o.color); let c = (i * 3) % 7, t = 0; while (used.includes(c) && t++ < 7) c = (c + 1) % 7; k.color = c; });
    return { n, clues };
  }
  const packs = {};
  let DATA = null;
  function setData(d) { DATA = d; for (const g of ['thread', 'quilt']) for (const n of [4, 5, 6, 7]) { const s = d[g[0] + n], len = Math.ceil((6 + 2 * (n * n - 1) + n * n + 2 * n * (n - 1)) / 6); packs[g + n] = g === 'quilt' ? s.split('.') : s.match(new RegExp('.{' + len + '}', 'g')); } CORE.words = new Set(d.w.match(/.{5}/g)); CORE.answers = d.quint.match(/.{5}/g); }
  const boards = new Map();
  function board(id, g) { const k = id + g.s + g.sym; let b = boards.get(k); if (!b) { if (boards.size > 12) boards.clear(); b = (id === 'quilt' ? readQuilt : readThread)(g.s, g.n, g.sym); b.key = k; boards.set(k, b); } return b; }

  /* ---- which level comes next: sizes step up, and inside a size the packs run from easy to hard ---- */
  const STEPS = [[1, 4, 3], [4, 5, 9], [13, 6, 18], [31, 7, 60]];
  function sizeAt(lv) { let s = STEPS[0]; for (const t of STEPS) if (lv >= t[0]) s = t; return { n: s[1], at: clamp((lv - s[0]) / s[2], 0, 1) }; }
  function fresh(id, level, old) {
    if (id === 'quint') {
      const all = CORE.answers, used = ((old && old.used) || []).slice(-400), room = Math.min(all.length, 90 + level * 14);
      let pool = all.slice(0, room).filter((w) => !used.includes(w) && (level > 5 || new Set(w).size === 5));
      if (pool.length < 5) pool = all.filter((w) => !used.includes(w));
      const ans = pick(pool);
      return { level, ans, used: used.concat(ans), rows: [], cur: '', hints: [], t: 0, end: 0 };
    }
    const { n, at } = sizeAt(level), list = packs[id + n], last = ((old && old.last) || []).slice(-30), far = Math.max(2, Math.round(list.length * 0.07)), mid = Math.round(at * (list.length - 1));
    let near = []; for (let i = Math.max(0, mid - far); i <= Math.min(list.length - 1, mid + far); i++) if (!last.includes(n * 1000 + i)) near.push(i);
    if (near.length < 8) near = list.map((_, i) => i).filter((i) => i > mid - far * 3 && !last.includes(n * 1000 + i));
    const i = pick(near), g = { level, n, s: list[i], sym: rnd(8), hist: [], redo: [], t: 0, end: 0, last: last.concat(n * 1000 + i) };
    if (id === 'quilt') g.put = []; else g.path = [readThread(g.s, n, g.sym).sol[0]];
    return g;
  }

  /* ---- Thread ---- */
  const near = (n, a, b) => b >= 0 && b < n * n && (Math.abs(a - b) === n || (Math.abs(a - b) === 1 && ((a / n) | 0) === ((b / n) | 0)));
  const reached = (L, path) => { let t = 0; for (const c of path) if (L.nums[c] > t) t = L.nums[c]; return t; };
  function canSew(L, path, b) {
    const a = path[path.length - 1];
    if (!near(L.n, a, b) || L.walls.has(edge(a, b)) || path.includes(b)) return false;
    const v = L.nums[b];
    return !v || (v === reached(L, path) + 1 && (v !== L.max || path.length === L.n * L.n - 1));
  }
  /* The shortest legal way from the thread's end to a square, or null. */
  function route(L, path, to, most) {
    const n = L.n, h = path[path.length - 1], gap = Math.abs((to % n) - (h % n)) + Math.abs(((to / n) | 0) - ((h / n) | 0));
    if (!gap || gap > most) return null;
    const go = (p, left) => {
      const a = p[p.length - 1]; if (!left) return a === to ? p : null;
      const dx = (to % n) - (a % n), dy = ((to / n) | 0) - ((a / n) | 0), o = [];
      if (dx) o.push(a + Math.sign(dx)); if (dy) o.push(a + Math.sign(dy) * n); if (Math.abs(dy) > Math.abs(dx)) o.reverse();
      for (const b of o) if (canSew(L, p, b)) { const r = go(p.concat(b), left - 1); if (r) return r; }
      return null;
    };
    return go(path, gap);
  }
  function whyNot(L, path, c) {
    const h = path[path.length - 1], v = L.nums[c], next = reached(L, path) + 1;
    if (!near(L.n, h, c) || path.includes(c)) return '';
    if (L.walls.has(edge(h, c))) return 'There’s a wall in the way';
    if (v && v !== next) return 'Go to ' + next + ' first';
    if (v) return 'Fill every square before ' + v;
    return '';
  }

  /* ---- Quilt: a patch is [x, y, w, h, clue] ---- */
  const holds = (r, c, n) => { const x = c % n, y = (c / n) | 0; return x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3]; };
  const cross = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  const rectOf = (n, a, b) => [Math.min(a % n, b % n), Math.min((a / n) | 0, (b / n) | 0), Math.abs((a % n) - (b % n)) + 1, Math.abs(((a / n) | 0) - ((b / n) | 0)) + 1];
  function judge(L, r) {
    let k = -1, many = 0; L.clues.forEach((c, i) => { if (holds(r, c.c, L.n)) { k = i; many++; } });
    if (many !== 1) return { ok: false, k: -1, why: many ? 'A patch can hold only one number' : 'A patch needs a number inside it' };
    const c = L.clues[k], a = r[2] * r[3];
    if (a !== c.area) return { ok: false, k, why: 'That’s ' + a + (a === 1 ? ' square' : ' squares') + ', and it needs ' + c.area };
    if (c.kind !== 'any' && c.kind !== kindOf(r[2], r[3])) return { ok: false, k, why: c.kind === 'square' ? 'This one has to be a square' : 'This one has to be ' + (c.kind === 'wide' ? 'wider than it is tall' : 'taller than it is wide') };
    return { ok: true, k };
  }
  const putDown = (put, r, k) => put.filter((p) => p[4] !== k && !cross(p, r)).concat([[r[0], r[1], r[2], r[3], k]]);
  const covered = (put) => put.reduce((s, p) => s + p[2] * p[3], 0);

  /* ---- Quint. 2: right spot. 1: elsewhere, only as often as the word still has that letter. 0: not there. ---- */
  function mark(ans, g) {
    const out = [0, 0, 0, 0, 0], left = {};
    for (let i = 0; i < 5; i++) if (g[i] === ans[i]) out[i] = 2; else left[ans[i]] = (left[ans[i]] || 0) + 1;
    for (let i = 0; i < 5; i++) if (!out[i] && left[g[i]]) { out[i] = 1; left[g[i]]--; }
    return out;
  }

  /* ---- is a saved game one that play could have led to? Anything else is thrown away. ---- */
  const threadOk = (L, p) => Array.isArray(p) && p.length >= 1 && p.length <= L.n * L.n && p[0] === L.sol[0] && p.every((c, i) => isInt(c, 0, L.n * L.n - 1) && (!i || canSew(L, p.slice(0, i), c)));
  const quiltOk = (L, put) => Array.isArray(put) && put.every((p, i) => Array.isArray(p) && p.length === 5 && p.every((v) => isInt(v, 0, 64)) && p[2] > 0 && p[3] > 0 && p[0] + p[2] <= L.n && p[1] + p[3] <= L.n && (() => { const j = judge(L, p); return j.ok && j.k === p[4]; })() && put.slice(0, i).every((o) => !cross(o, p) && o[4] !== p[4]));
  function sound(id, g) {
    try {
      if (!g || !isInt(g.level, 1, 1e6) || !isInt(g.t, 0, 1e8) || !isInt(g.end, 0, 2)) return false;
      if (id === 'quint') {
        if (!CORE.answers.includes(g.ans) || !Array.isArray(g.rows) || g.rows.length > 6 || !g.rows.every((w) => CORE.words.has(w)) || !/^[a-z]{0,5}$/.test(g.cur) || !Array.isArray(g.hints) || !g.hints.every((i) => isInt(i, 0, 4)) || !Array.isArray(g.used) || !g.used.every((w) => typeof w === 'string' && w.length === 5)) return false;
        const won = g.rows.indexOf(g.ans); if (won >= 0 && won !== g.rows.length - 1) return false;
        return g.end === (won >= 0 ? 1 : g.rows.length === 6 ? 2 : 0);
      }
      if (!isInt(g.n, 4, 7) || !isInt(g.sym, 0, 7) || !packs[id + g.n].includes(g.s) || !Array.isArray(g.last) || !g.last.every((i) => isInt(i, 0, 9999)) || !Array.isArray(g.hist) || !Array.isArray(g.redo) || g.hist.length > 99 || g.redo.length > 99) return false;
      const L = board(id, g), ok = id === 'quilt' ? quiltOk : threadOk, now = id === 'quilt' ? g.put : g.path;
      if (!ok(L, now) || !g.hist.every((h) => ok(L, h)) || !g.redo.every((h) => ok(L, h))) return false;
      return g.end === ((id === 'quilt' ? covered(now) : now.length) === L.n * L.n ? 1 : 0);
    } catch (e) { return false; }
  }

  /* ---- the save: text with a checksum in front. Each part is checked alone, so one bad game never costs the others. ---- */
  const sum = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); };
  const pack = (state) => { const s = JSON.stringify(state); return 'PG1 ' + sum(s) + '\n' + s; };
  const stats0 = () => ({ solved: 0, best: {}, tries: [0, 0, 0, 0, 0, 0], lost: 0 });
  function newState() { const g = {}, stats = {}; for (const id of IDS) { g[id] = fresh(id, 1); stats[id] = stats0(); } return { v: 1, cur: 'thread', seen: {}, set: { look: 'auto', haptic: true, timer: true }, g, stats }; }
  function unpack(text) {
    if (typeof text !== 'string' || !/^PG1 [0-9a-f]{8}\n/.test(text)) return null;
    const s = text.slice(13); if (sum(s) !== text.slice(4, 12)) return null;
    try { const o = JSON.parse(s); return o && typeof o === 'object' && o.g ? o : null; } catch (e) { return null; }
  }
  function restore(texts) {
    let o = null, from = -1; for (let i = 0; i < texts.length && !o; i++) { o = unpack(texts[i]); if (o) from = i; }
    const d = newState(); if (!o) return { state: d, from };
    if (IDS.includes(o.cur)) d.cur = o.cur;
    for (const id of IDS) {
      const g = o.g[id], lv = g && isInt(g.level, 1, 1e6) ? g.level : 1, st = o.stats && o.stats[id];
      d.g[id] = sound(id, g) ? g : fresh(id, lv);
      if (st && isInt(st.solved, 0, 1e7)) { d.stats[id].solved = st.solved; if (isInt(st.lost, 0, 1e7)) d.stats[id].lost = st.lost; for (const k in st.best || {}) if (/^[4-7]$/.test(k) && isInt(st.best[k], 0, 1e8)) d.stats[id].best[k] = st.best[k]; if (Array.isArray(st.tries) && st.tries.length === 6 && st.tries.every((v) => isInt(v, 0, 1e7))) d.stats[id].tries = st.tries; }
      if (o.seen && o.seen[id] === true) d.seen[id] = true;
    }
    if (o.set) { if (['auto', 'light', 'dark'].includes(o.set.look)) d.set.look = o.set.look; for (const k of ['haptic', 'timer']) if (typeof o.set[k] === 'boolean') d.set[k] = o.set[k]; }
    return { state: d, from };
  }
  return { IDS, rnd, pick, clamp, readThread, readQuilt, setData, board, sizeAt, fresh, near, canSew, reached, route, whyNot, holds, cross, rectOf, judge, putDown, covered, mark, sound, pack, unpack, restore, newState, edge, kindOf, packs };
})();
if (typeof module !== 'undefined') module.exports = CORE;
