/* 噗啾夜市 Online — 電腦玩家
   只在「主持端」執行（單機、房主或伺服器），輸出的是跟真人一樣的按鍵。 */
(function (G) {
'use strict';
const PJ = G.PJ = G.PJ || {};
const { T, COLS, ROWS, W, H, IN, IT, TH } = PJ;
const abs = Math.abs, flo = Math.floor, dw = PJ.dw, wx = PJ.wx, wc = PJ.wc;      /* 地圖左右相連，距離都取近的那邊 */
const mdx = (b, x) => b.k === 23 ? x - b.x : dw(x - b.x), dist = (a, b) => abs(dw(a.x - b.x)) + abs(a.y - b.y);
const AIR = { wall: 1, cloud: 1, double: 1, flap: 1 };
const SK = [
  { react: .12, plan: 36, fire: .05, mash: 17, hold: .0, dodge: .35, idle: .30, item: .012 },
  { react: .5, plan: 22, fire: .16, mash: 10, hold: .5, dodge: .75, idle: .07, item: .03 },
  { react: .9, plan: 12, fire: .5, mash: 6, hold: .93, dodge: .98, idle: 0, item: .07 }
];

/* 導航圖：每個可站立的格子是一個點，邊有走路、跳、掉落、彈簧、蒸氣、電梯 */
const graphs = {};
function graph(mid, ch) {
  const c = PJ.CHARS[ch], cls = c.trait === 'high' ? 1 : c.trait === 'double' || c.trait === 'flap' ? 2 : 0, key = mid + ':' + cls + ':' + c.spd;
  if (graphs[key]) return graphs[key];
  const m = PJ.getMap(mid), N = [], at = {}, g = m.grid, spd = PJ.SPD[c.spd];
  const add = (cc, r, k) => { const id = r * COLS + cc; if (at[id] === undefined) { at[id] = N.length; N.push({ c: cc, r, x: cc * T + 15, y: r * T, k, e: [] }); } };
  m.floor.forEach(f => add(f.c, f.r, g[f.r * COLS + f.c]));
  for (let r = 3; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) if (g[r * COLS + cc] === 6 && !g[(r - 1) * COLS + cc]) add(cc, r, 6);
  const rise = cls === 1 ? 132 : cls === 2 ? 150 : 96, below = (cc, r0) => { for (let r = r0; r < ROWS; r++) if (at[r * COLS + cc] !== undefined) return at[r * COLS + cc]; if (m.wrapY) for (let r = 3; r < r0; r++) if (at[r * COLS + cc] !== undefined) return -2 - at[r * COLS + cc]; return -1; };
  N.forEach((n, i) => {
    const link = (j, w, t, q) => { if (j >= 0 && j !== i) n.e.push({ j, w, t, q }); };
    for (const d of [-1, 1]) {
      const cc = wc(n.c + d), j = at[n.r * COLS + cc];
      if (j !== undefined) link(j, N[j].k === 3 ? 4 : 1, 'w');
      else if (!PJ.solid(g[(n.r - 1) * COLS + cc])) { const b = below(cc, n.r + 1); if (b >= 0) link(b, 2 + (N[b].r - n.r) * .35, 'f', d); else if (b < -1) link(-2 - b, 11, 'f', d); }
    }
    if (n.k !== 1 && n.k !== 6 && (n.r + 1 >= ROWS || !PJ.solid(g[(n.r + 1) * COLS + n.c]))) { const b = below(n.c, n.r + 1); if (b >= 0) link(b, 1.6 + (N[b].r - n.r) * .35, 'd'); else if (b < -1) link(-2 - b, 10, 'd'); }
    if (n.k === 3) { N.forEach((t, j) => { const up = (n.r - t.r) * T, dx = abs(dw(t.x - n.x)); if (up > 60 && up <= 195 && dx <= 170) link(j, 3 + dx / 60, 's'); }); return; }
    if (n.k === 6) { const v = m.vents.find(q => n.x > q.x0 && n.x < q.x1); N.forEach((t, j) => { const up = (n.r - t.r) * T, dx = abs(dw(t.x - n.x)); if (up > 60 && up <= v.h + 10 && dx <= 165 && t.k !== 6) link(j, 4.5 + dx / 60, 'v'); }); }
    N.forEach((t, j) => {
      if (j === i) return; const up = (n.r - t.r) * T; if (up > rise || up < -190) return; const sx = dw(t.x - n.x), dx = abs(sx); if (dx < 20 && up < 30) return; if (t.r === n.r && dx <= 32) return; if (t.r > n.r && at[n.r * COLS + t.c] !== undefined) return;
      const v0 = cls === 1 ? 11 : 9.4, disc = v0 * v0 - .84 * up; if (disc < 0 && cls !== 2) return;
      const tm = cls === 2 ? 58 - up * .12 : (v0 + Math.sqrt(disc)) / .42; if (dx - 15 > tm * spd * .8 - 6) return;
      if (t.r === n.r) { let gap = false; const s = sx > 0 ? 1 : -1; for (let q = wc(n.c + s), k = 0; q !== t.c && k < COLS; q = wc(q + s), k++) if (at[n.r * COLS + q] === undefined) gap = true; if (!gap) return; }
      link(j, 2.2 + dx / 45 + (up > 0 ? up / 60 : 0), 'j');
    });
  });
  m.mp.forEach((mp, mi) => { if (mp.loop || mp.x0 !== mp.x1) return; const nearX = N.map((n, j) => ({ n, j })).filter(o => abs(o.n.x - mp.x0) < mp.w / 2 + 62); nearX.forEach(a => nearX.forEach(b => { if (a.n.r - b.n.r >= 3) a.n.e.push({ j: b.j, w: 9 + (a.n.r - b.n.r) * .5, t: 'l', q: mi }); })); });
  /* 繞圈的平台（纜車）：在下面等它經過，跳上去，再跳到上一層 */
  const seen = {}; m.mp.forEach((mp, mi) => { if (!mp.loop || seen[mp.y0]) return; seen[mp.y0] = 1; const lo = [], hi = []; N.forEach((n, j) => { const d = n.y - mp.y0; if (d > 20 && d <= 96) lo.push(j); else if (d < -20 && d >= -96) hi.push(j); }); for (const a of lo) for (const b of hi) N[a].e.push({ j: b, w: 13 + abs(dw(N[b].x - N[a].x)) / 45, t: 'o', q: mi }); });
  return graphs[key] = { N, at, m };
}
/* Dijkstra（節點不到兩百個，直接線性找最小） */
function route(gr, s, goal) {
  const n = gr.N.length, D = new Float64Array(n).fill(1e9), P = new Int32Array(n).fill(-1), Q = new Array(n), done = new Uint8Array(n); D[s] = 0;
  const open = [s];
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (D[open[i]] < D[open[bi]]) bi = i;
    const u = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (done[u]) continue; done[u] = 1; if (u === goal) break;
    for (const e of gr.N[u].e) { const nd = D[u] + e.w; if (nd < D[e.j]) { D[e.j] = nd; P[e.j] = u; Q[e.j] = e; open.push(e.j); } }
  }
  if (goal === undefined) return D;
  if (D[goal] >= 1e9) return null;
  const path = []; let c = goal; while (c !== s) { path.push(Object.assign({ i: P[c] }, Q[c])); c = P[c]; } path.reverse(); return path;
}
function nodeAt(gr, x, y) {
  const c = flo(x / T), r = Math.round(y / T); let j = gr.at[r * COLS + c]; if (j !== undefined) return j;
  for (const d of [-1, 1]) { j = gr.at[r * COLS + wc(c + d)]; if (j !== undefined) return j; } return -1;
}
function nodeUnder(gr, x, y, reach) {
  let b = -1, bd = 1e9; gr.N.forEach((n, j) => { const up = n.y - y; if (up < -30) return; const d = abs(dw(n.x - x)) * 1.2 + (up > reach ? (up - reach) * 4 : up * .35); if (d < bd) { bd = d; b = j; } }); return b;
}

PJ.Bot = class {
  constructor(id, skill, seed) { this.id = id; this.k = SK[skill] || SK[1]; this.skill = skill; this.s = (seed || 1) * 7919 + id * 104729; this.reset(); }
  reset() { this.path = null; this.pt = 0; this.goal = -1; this.gd = 0; this.idle = 0; this.stuck = 0; this.lx = 0; this.ly = 0; this.last = 0; this.dec = {}; this.jh = 0; this.tgt = -1; this.wait = 0; this.map = ''; this.mode = ''; this.sk = 0; this.pj = -1; this.pn = 0; }
  r() { this.s = (this.s * 1103515245 + 12345) & 0x7fffffff; return this.s / 0x7fffffff; }
  once(key, p) { if (this.dec[key] === undefined) { this.dec[key] = this.r() < p; const k = Object.keys(this.dec); if (k.length > 60) delete this.dec[k[0]]; } return this.dec[key]; }

  /* 外帶：看情況用，越強的電腦越會挑時機 */
  snack(S, p) {
    if (!p.hb.length || p.hcd > 0 || --this.sk > 0) return 0; this.sk = 24 + (this.r() * 30 | 0);
    const has = k => { for (let i = 0; i < p.hb.length; i++) if (p.hb[i] === k && !(p.hu >> i & 1)) return PJ.HB(i); return 0; }, lazy = this.skill === 0 ? .25 : this.skill === 1 ? .55 : .9;
    if (this.r() > lazy) return 0;
    if (p.st === 1) return p.tt > 40 && p.tx < 190 ? has(1) : 0;
    let near = 1e9, cnt = 0; for (const q of PJ.isPve(S) ? S.M : S.P) if (q !== p && q.st === 0 && (q.team === undefined || q.team !== p.team)) { const d = dist(q, p); if (d < near) near = d; if (d < 80) cnt++; }
    if (p.lives <= 1 && S.cfg.rule !== 'score') { const b = has(2) || !p.sh && has(3); if (b) return b; }
    if (p.pearl === 0) { const b = has(6); if (b) return b; }
    if (cnt > 0 && near < 74) { const b = has(9); if (b) return b; }
    if (S.ph === 2 && S.H.some(h => h.k === TH.WARN && h.a === TH.TRUCK && abs(h.y - p.y) < 40)) { const b = has(7); if (b) return b; }
    if (near < 260 && this.r() < .3) return has(4) || has(5) || (this.skill > 1 ? has(10) : 0);
    if (S.H.some(h => (h.k === TH.STINK || h.k === TH.FLAME) && h.tm !== p.team && abs(dw(h.x - p.x)) < 160)) return has(8);
    return 0;
  }

  think(S) {
    const p = S.P[this.id], K = this.k, t = S.tick; let o = 0;
    if (this.map !== S.map) { this.reset(); this.map = S.map; }
    if (S.ph === 0 || S.ph === 4) return 0;
    if (S.ph === 3 || S.ph === 5) { return this.last = (t % 40 < 6 && p.st === 0) ? IN.J : 0; }
    if (p.st < 2 && p.hb && p.hb.length) { const b = this.snack(S, p); if (b) return b | (p.st === 1 ? 0 : this.last & 3); }
    if (p.st === 1) return this.last = this.mash(S, p);
    if (p.st === 3) return this.last = this.ghost(S, p);
    if (p.st === 2 || p.st === 4) { this.path = null; return this.last = 0; }
    const m = PJ.getMap(S.map), gr = graph(S.map, p.ch), pve = PJ.isPve(S);

    /* 先處理眼前的危險 */
    const dg = this.danger(S, m, gr, p, pve);
    if (dg !== null) { this.last = dg; return dg; }

    if (S.dark > 0 && S.dkb >= 0 && S.dkb !== p.team && this.r() < .5 - this.skill * .12) return this.last & 3;
    if (this.idle > 0) { this.idle--; }
    else if (this.pt-- <= 0) { this.pt = K.plan + (this.r() * 8 | 0); this.plan(S, m, gr, p, pve); if (K.idle && this.r() < K.idle * .25) this.idle = 14 + this.r() * 40 | 0; }
    if (this.idle <= 0) o = this.follow(S, m, gr, p);
    o = this.attack(S, m, p, pve, o);
    /* 卡住就亂跳一下 */
    if (abs(p.x - this.lx) < 1.2 && abs(p.y - this.ly) < 1.2 && this.path && this.path.length) { if (++this.stuck > (this.path[0].t === 'o' ? 460 : 70)) { this.stuck = 0; this.path = null; this.pt = 0; o |= IN.J | (this.r() < .5 ? IN.L : IN.R); } } else { this.stuck = 0; this.lx = p.x; this.ly = p.y; }
    /* 同一步走太久（例如一直在圓釘上彈）：往旁邊走一段再重想 */
    const j = this.path && this.path[0] ? this.path[0].j : -1; if (j >= 0 && j === this.pj) { if (++this.pn > (this.path[0].t === 'o' ? 520 : 260)) { this.pn = 0; this.path = null; this.pt = 0; this.gd = 34; this.gdir = this.r() < .5 ? IN.L : IN.R; } } else { this.pj = j; this.pn = 0; }
    return this.last = o;
  }

  mash(S, p) {
    const K = this.k, c = S.tick + this.id * 5; if (c % K.mash >= K.mash / 2) return 0;
    let e = null, bd = 1e9; for (const q of S.P) if (q.team !== p.team && q.st === 0) { const d = dist(q, p); if (d < bd) { bd = d; e = q; } }
    const away = e ? (dw(e.x - p.x) > 0 ? IN.L : IN.R) : IN.L; return (c / K.mash | 0) % 2 ? away : IN.J;
  }
  ghost(S, p) {
    let g = null, bd = 1e9, mate = false; for (const q of S.P) if (q.st === 1) { const d = dist(q, p) - (q.team === p.team ? 300 : 0); if (d < bd) { bd = d; g = q; mate = q.team === p.team; } }
    const tx = g ? g.x : 480 + 300 * (((S.tick / 240 | 0) + this.id) % 3 - 1), ty = g ? g.y + 10 : 200 + ((S.tick / 300 | 0) % 2) * 120; let o = 0;
    const gx = dw(wx(tx) - p.x); if (gx > 14) o |= IN.R; else if (gx < -14) o |= IN.L; if (ty > p.y + 14) o |= IN.D; else if (ty < p.y - 14) o |= IN.J;
    if (g && abs(dw(g.x - p.x)) < 90 && abs(g.y - p.y) < 80 && this.r() < .06) o |= IN.B; return o;
  }

  danger(S, m, gr, p, pve) {
    const K = this.k, on = p.on;
    if (this.gd > 0) { this.gd--; return this.gdir; }
    for (const b of S.B) {
      if (b.n <= 0 || b.tm === p.team || b.f) continue; const d = dw(p.x - b.x) * b.s;
      if (d < -4 || d > 120 || abs(b.y - (p.y - 17)) > 27) continue;
      if (p.inv > 8) continue;
      if (p.face === -b.s && this.once('b' + b.id + ':' + b.d, K.react)) {
        const r = this.once('c' + b.id, .3); if (r && p.cd === 0 && d > 45) return IN.B | (b.s > 0 ? IN.L : IN.R);
        this.gd = 9; this.gdir = b.s > 0 ? IN.R : IN.L; return this.gdir;
      }
    }
    let row = -1;
    for (const h of S.H) {
      if (h.tm === p.team) continue;
      if (h.k === TH.PEARL || h.k === TH.FLAME || h.k === TH.WAVE) {
        if (h.k !== TH.WAVE && !h.vx) continue; const d = dw(p.x - h.x) * (h.vx > 0 ? 1 : -1), near = h.k === TH.WAVE ? 52 : 66;
        if (d > -6 && d < near && abs(h.y - p.y) < 30 && on && p.inv < 10 && this.once('h' + h.id + ':' + (h.vx > 0), K.dodge)) { this.gd = 14; this.gdir = IN.J | (d < 24 ? (h.vx > 0 ? IN.L : IN.R) : 0); return this.gdir; }
      } else if (h.k === TH.TRUCK || (h.k === TH.WARN && (h.a === TH.TRUCK || h.n === 1))) { if (h.y > p.y - 24 && h.y < p.y + 84 && this.once('t' + h.id, K.dodge)) row = Math.round(h.y / T); }
      else if (h.k === TH.INK || h.k === TH.BAG) { const k = 18, fx = dw(wx(h.x) - p.x) + h.vx * k, fy = h.y + h.vy * k + .11 * k * k; if (abs(fx) < 26 && fy > p.y - 60 && fy < p.y + 24 && p.inv < 10 && this.once('i' + h.id, K.dodge)) { this.gd = 10; this.gdir = fx > 0 ? IN.L : IN.R; return this.gdir; } }
      else if (h.k === TH.SHARD) { const d = dw(p.x - h.x) * (h.vx > 0 ? 1 : -1); if (d > 0 && d < 70 && abs(h.y - (p.y - 17)) < 26 && on && this.once('s' + h.id, K.dodge)) { this.gd = 14; this.gdir = IN.J; return IN.J; } }
      else if (h.k === TH.TENT || (h.k === TH.WARN && h.a === TH.TENT)) { if (abs(dw(h.x - p.x)) < 40 && p.y > 370) { return dw(h.x - p.x) > 0 ? IN.L : IN.R; } }
      else if (h.k === TH.STEAM || (h.k === TH.WARN && h.a === TH.STEAM)) { const L = h.k === TH.STEAM ? h.a : h.n; if (abs(dw(p.x - h.x - (h.vx > 0 ? L : -L) / 2)) < L / 2 + 14 && p.y > h.y - 14 && p.y - 34 < h.y + 14 && on && this.once('v' + h.id, K.dodge)) { row = Math.round(p.y / T); } }
      else if (h.k === TH.CLAW && h.a === 1 && abs(dw(h.x - p.x)) < 34 && this.once('cl' + h.t, K.dodge * .5)) return dw(h.x - p.x) > 0 ? IN.L : IN.R;
    }
    if (m.train && S.trT < 96 && p.y > 440 && this.once('tr' + S.round + (S.tick / 300 | 0), K.dodge)) row = 16;
    if (row > 0) {
      if (this.mode !== 'evade' || !this.path || this.pt <= 0) {
        const s = nodeAt(gr, p.x, p.y); if (s >= 0) { const D = route(gr, s); let b = -1, bd = 1e9; gr.N.forEach((n, j) => { if ((n.r <= row - 3 || n.r > row + 2) && D[j] < bd) { bd = D[j]; b = j; } }); if (b >= 0) { this.path = route(gr, s, b); this.goal = b; this.pt = 22; this.mode = 'evade'; } }
        else if (on) return IN.J | this.last & 3;
      } else this.pt--;
      if (this.path && this.path.length) return this.follow(S, m, gr, p);
    } else if (this.mode === 'evade') this.mode = '';
    if (pve) for (const b of S.M) {
      if (b.k >= 20 && b.st === 0 && p.inv < 20) {            /* 魔王：先算牠會落在哪，離遠一點 */
        let bx = b.x, safe = PJ.MOBS[b.k].hw + 62, act = abs(b.y - p.y) < 130;
        if (b.k === 20 && (b.a === 4 || b.a === 1)) { bx = b.a === 4 ? b.x + b.vx * Math.max(0, 28 + b.vy * 2) : p.x; safe = b.a === 4 ? 96 : 150; act = b.a === 4 ? p.y > 300 : abs(mdx(b, p.x)) < 150; if (b.a === 1) bx = b.x; }
        else if (b.k === 22) { act = b.a === 4 || (b.a === 1 && abs(mdx(b, p.x)) < 110) || (b.y > 330 && p.y > 330); safe = 100; }
        else if (b.k === 23) { act = b.a === 2 ? b.y > p.y - 30 && b.y < p.y + 90 && (p.x - b.x) * b.face > -90 : act; safe = b.a === 2 ? 260 : 118; }
        else if (b.k === 24) { if (b.a === 3 && b.t > 6 && abs(mdx(b, p.x)) < 420 && this.once('S' + b.id + ':' + (S.tick / 60 | 0), this.k.dodge)) { this.gd = 6; this.gdir = mdx(b, p.x) > 0 ? IN.R : IN.L; return this.gdir; } safe = 96; }
        const bdx = b.k === 23 ? bx - p.x : dw(bx - p.x);
        if (act && abs(bdx) < safe && this.once('B' + b.id + ':' + (S.tick / 40 | 0), this.k.dodge)) {
          const away = bdx > 0 ? IN.L : IN.R;
          const jump = b.k === 23 && b.a === 2 && abs(b.x - p.x) < 170 && on; this.gd = jump ? 16 : 5; this.gdir = jump ? IN.J | (b.face > 0 ? IN.L : IN.R) : away; return this.gdir;
        }
      }
      if (b.st !== 0 || b.inv > 60) continue; const d = PJ.MOBS[b.k], dx = -mdx(b, p.x), reach = d.hw + (d.boss ? 58 : 34); if (abs(dx) > reach || p.inv > 12) continue;
      if (b.y - d.h > p.y + 6 || b.y < p.y - 60) continue; if (!this.once('m' + b.id + ':' + (S.tick / 50 | 0), K.dodge)) continue;
      const away = dx > 0 ? IN.L : IN.R;
      if (p.cd === 0 && !d.boss && (dx > 0 ? p.face > 0 : p.face < 0) && abs(dx) > 22) return IN.B | away;
      this.gd = 7; this.gdir = on && this.r() < .4 ? IN.J | away : away; return this.gdir;
    }
    return null;
  }

  plan(S, m, gr, p, pve) {
    const s = nodeAt(gr, p.x, p.y); if (s < 0) return; if (!p.on && p.ride < 0 && this.path && this.path.length) return;
    const D = route(gr, s), rng = PJ.RNG[PJ.CHARS[p.ch].rng] * (1 + .25 * p.rg); let best = -1, bu = -1e9, mode = '';
    const cand = (x, y, reach, val, md) => { const j = nodeUnder(gr, x, y, reach); if (j < 0 || D[j] > 900) return; const u = val - D[j] * 6 - (j === this.goal ? -12 : 0); if (u > bu) { bu = u; best = j; mode = md; } };
    for (const q of S.P) if (q !== p && q.st === 1) { const left = (240 - q.tx) / 2.3, same = q.team === p.team, far = dist(q, p) / 3; if (far < left + 30) cand(q.x, q.y, 88, same ? 210 : 230, 'pop'); }
    for (const it of S.I) { const v = it.k === IT.COIN ? 34 : it.k === IT.FOOD ? 60 : it.k === IT.STAMP ? 165 : it.k === IT.HAW ? 170 : it.k === IT.CHOP && !p.sh ? 120 : it.k >= 7 && it.k !== IT.POKE ? (p.item ? 20 : 105) : it.k === IT.PEARL && p.pearl >= PJ.PRL.max ? 10 : 90; cand(it.x, it.y, 20, v, 'item'); }
    if (pve) {
      for (const b of S.M) {
        const d = PJ.MOBS[b.k];
        if (b.st === 1) cand(b.x, b.y - (d.boss ? 0 : 0), d.boss ? 40 : 84, d.boss ? 330 : 190, 'pop');
        else if (b.st === 0) { const off = d.boss ? Math.max(120, rng * .9) : rng * .72, sd = mdx(b, p.x) < 0 ? -1 : 1, fly = b.k === 22 || b.k === 4 || b.k === 6 || b.k === 11; for (const e of [sd, -sd]) { let x = b.x + e * off; if (b.k === 23) { if (x < 20 || x > W - 20) continue; } else x = wx(x); const j = nodeUnder(gr, x, fly ? b.y + 6 : b.y - 6, fly ? 70 : 8); if (j >= 0) { const u = 120 - D[j] * 6 - (e === sd ? 0 : 22) - (abs(gr.N[j].y - b.y) > 70 ? 40 : 0) - (this.tgt === b.id ? -14 : 0); if (u > bu) { bu = u; best = j; mode = 'hunt'; this.tgt = b.id; } } } }
      }
    } else for (const q of S.P) if (q.team !== p.team && q.st === 0) {
      /* 站到對手「面向」的那一側才包得到，因為背後有鍋蓋 */
      const fr = this.skill > 0 ? q.face : (dw(q.x - p.x) > 0 ? -1 : 1), val = 110 - (q.inv > 60 ? 40 : 0) + (S.P[q.id].lives <= 1 ? 8 : 0);
      for (const e of [fr, -fr]) { const x = wx(q.x + e * rng * .62), j = nodeUnder(gr, x, q.y - 6, 8); if (j < 0) continue; const u = val - D[j] * 6 - (e === fr ? 0 : 26) - (gr.N[j].r !== Math.round(q.y / T) ? 34 : 0) - (this.tgt === q.id ? -10 : 0); if (u > bu) { bu = u; best = j; mode = 'hunt'; this.tgt = q.id; } }
    }
    if (best < 0) best = this.r() * gr.N.length | 0;
    this.mode = mode; this.goal = best; this.path = best === s ? [] : route(gr, s, best);
  }

  follow(S, m, gr, p) {
    if (!this.path || !this.path.length) { const n = gr.N[this.goal]; if (n && this.mode === 'pop') { /* 目標在頭上就跳起來撞 */ let q = null; for (const a of S.P) if (a !== p && a.st === 1 && abs(dw(a.x - p.x)) < 44 && p.y - a.y > 14 && p.y - a.y < 150) q = a; for (const a of S.M) if (a.st === 1 && abs(mdx(a, p.x)) < 60 && p.y - a.y > 10 && p.y - a.y < 150) q = a; if (q) { const dx = dw(q.x - p.x); return (p.on || p.vy < 0 ? IN.J : (S.tick % 8 < 4 ? IN.J : 0)) | (dx > 5 ? IN.R : dx < -5 ? IN.L : 0); } } if (n) { const u = dw(n.x - p.x); if (abs(u) > 8) return u > 0 ? IN.R : IN.L; } return 0; }
    const e = this.path[0], n = gr.N[e.j], dx = dw(n.x - p.x); let o = 0;
    const cur = p.on ? nodeAt(gr, p.x, p.y) : -1;
    if (cur === e.j && (abs(dx) < 12 || this.path.length > 1 && this.path[1].t === 'w')) { this.path.shift(); this.jh = 0; return this.path.length ? this.follow(S, m, gr, p) : 0; }
    if (cur >= 0 && cur !== e.i && cur !== e.j && e.t !== 'l' && e.t !== 'o' && p.ride < 0) { this.path = null; this.pt = 0; return 0; }   /* 偏離路線，重新規劃 */
    if (!p.on && p.vy < -5 && this.path.length > 1 && this.path[1].t === 's' && abs(dx) < 46) { this.path.shift(); return this.follow(S, m, gr, p); }      /* 已經被彈簧彈起來了，直接看下一步 */
    const dir = dx > 0 ? IN.R : IN.L;
    if (e.t === 'l') { const mp = m.mp[e.q], a = PJ.platPos(mp, S.tick); if (p.ride === e.q) { if (p.y <= n.y + 20) return dir | IN.J; const c = dw(a.x - p.x); return abs(c) > 14 ? (c > 0 ? IN.R : IN.L) : 0; } if (!p.on && p.y < n.y + 26) return dir | (p.vy < 0 ? IN.J : 0); const c = dw(a.x - p.x); if (p.on) { if (abs(a.y - p.y) < 24 || (a.y < p.y && a.y > p.y - 80 && abs(c) < 70)) return (c > 0 ? IN.R : IN.L) | (a.y < p.y - 6 ? IN.J : 0); const w = mp.w / 2 + 30; return abs(c) > w ? (c > 0 ? IN.R : IN.L) : 0; } return (abs(c) > 6 ? (c > 0 ? IN.R : IN.L) : 0) | (p.vy < 0 ? IN.J : 0); }
    if (e.t === 'o') {
      const y0 = m.mp[e.q].y0, rd = p.ride >= 0 ? m.mp[p.ride] : null;
      if (rd && rd.loop && rd.y0 === y0) { if (abs(dx) < 66) return IN.J | (abs(dx) > 8 ? dir : 0); const c = dw(PJ.platPos(rd, S.tick).x - p.x); return abs(c) > 16 ? (c > 0 ? IN.R : IN.L) : 0; }
      let bc = 1e9; for (const mp of m.mp) if (mp.loop && mp.y0 === y0) { const c = dw(PJ.platPos(mp, S.tick + (p.on ? 16 : 6)).x - p.x); if (abs(c) < abs(bc)) bc = c; }
      if (p.on) return abs(bc) < 46 ? IN.J | (abs(bc) > 10 ? (bc > 0 ? IN.R : IN.L) : 0) : 0;
      return (abs(bc) > 6 && abs(bc) < 200 ? (bc > 0 ? IN.R : IN.L) : 0) | (p.vy < 0 ? IN.J : 0);
    }
    if (p.on) {
      if (e.t === 'w') return dir;
      if (e.t === 'f') return e.q > 0 ? IN.R : IN.L;
      if (e.t === 'd') return S.tick % 6 < 2 ? IN.D : 0;
      if (e.t === 'j') { this.jh = 1; return (this.last & IN.J ? 0 : IN.J) | (abs(dx) > 8 ? dir : 0); }
      if (e.t === 's' || e.t === 'v') return p.vx ? 0 : (S.tick % 30 < 3 ? IN.J : 0);
    } else {
      const up = n.y < p.y - 4;
      if (abs(dx) > 6) o |= dir; if (p.vy < 0 && (this.last & IN.J || !AIR[PJ.CHARS[p.ch].trait])) o |= IN.J;      /* 有空中特技的，沒按住就不要多按 */
      const tr = PJ.CHARS[p.ch].trait; if (p.vy > 1 && up && (tr === 'double' && p.air < 1 || tr === 'flap' && p.air < 3) && !(this.last & IN.J)) o |= IN.J; if ((tr === 'glide' || tr === 'pierce') && p.vy > 0 && abs(dx) > 40) o |= IN.J;
      return o;
    }
    return o;
  }

  attack(S, m, p, pve, o) {
    const K = this.k, rng = PJ.RNG[PJ.CHARS[p.ch].rng] * (1 + .25 * p.rg); let near = 1e9, foe = null, shot = false;
    const L = pve ? S.M : S.P;
    for (const q of L) {
      if (q === p || q.team === p.team && !pve || q.st !== 0) continue; const h = pve ? PJ.MOBS[q.k].h : 34, hw = pve ? PJ.MOBS[q.k].hw : 12, dx = pve ? -mdx(q, p.x) : dw(q.x - p.x), dy = Math.max(0, abs((q.y - h / 2) - (p.y - 19)) - h / 2), ad = abs(dx); if (pve && q.inv > 0) continue;
      if (ad + dy * 2 < near) { near = ad + dy * 2; foe = q; }
      if (p.on && ad < rng * .9 + hw && ad > 14) { const up = (p.y - 19) - (q.y - h / 2); if (up > h / 2 + 6 && up < 118 && (pve || !q.on) && this.r() < K.fire * .22) { o |= IN.J; if (dx * p.face < 0) o = o & ~3 | (dx > 0 ? IN.R : IN.L); } }
      if (dy < 12 && ad < rng + hw && ad > 6 && !(q.inv > 14)) {
        const dir = dx > 0 ? 1 : -1; if (!pve && q.face === dir && !q.frz && !q.burn && this.once('f' + q.id + ':' + (S.tick / 40 | 0), K.hold)) continue;
        if (p.face === dir) shot = true; else if (this.r() < K.fire * .8) { o = o & ~3 | (dir > 0 ? IN.R : IN.L); }
      }
    }
    if (shot && p.cd === 0 && this.r() < K.fire * 1.6) o |= IN.B;
    if (!foe) return o;
    const dx = pve ? -mdx(foe, p.x) : dw(foe.x - p.x), dy = foe.y - p.y, ahead = dx * p.face > 0, ad = abs(dx);
    if (p.pearl > 0 && ahead && ad < 330 && dy > -30 && dy < 200 && this.r() < K.item * (dy < 20 ? 1 : .5) * (pve ? .7 : 1)) o |= IN.P;
    if (p.item) {
      let u = false; const k = p.item;
      if (k === IT.SAUCE) u = ahead && ad < 260 && dy > -20 && dy < 60; else if (k === IT.STINK || k === IT.ICE) u = ahead && ad < 190 && ad > 40 && abs(dy) < 50;
      else if (k === IT.ROCKET) u = ahead && ad < 420 && ad > 60 && abs(dy) < 110; else if (k === IT.MOCHI) u = ad < 160 && p.on; else if (k === IT.MIC) u = ad < 170 && abs(dy) < 120;
      if (u && this.r() < K.item * 1.6 && !(this.last & IN.I)) o |= IN.I;
    }
    /* 特技：空中飛撲、從上面踩 */
    const tr = PJ.CHARS[p.ch].trait; if (!p.on && !(this.last & IN.J) && (tr === 'cloud' && p.air < 2 || tr === 'wall' && p.air < 1) && ahead && ad > 40 && ad < 150 && abs(dy) < 34 && this.r() < K.item * (tr === 'cloud' ? 3 : 1)) o |= IN.J | (dx > 0 ? IN.R : IN.L);
    if (tr === 'stomp' && !p.on && p.vy > 0 && dy > 24 && dy < 150 && ad < 90 && this.r() < .3 + this.skill * .3) o = o & ~3 | (ad > 5 ? (dx > 0 ? IN.R : IN.L) : 0);
    if (this.last & IN.P) o &= ~IN.P; return o;
  }
};
PJ._graph = graph; PJ._route = route;
if (typeof module !== 'undefined' && module.exports) module.exports = PJ;
})(typeof window !== 'undefined' ? window : globalThis);
