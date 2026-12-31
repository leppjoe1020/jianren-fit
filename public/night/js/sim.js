/* 噗啾夜市 Online — 遊戲核心
   決定性模擬：同樣的初始設定 + 同樣的輸入 = 每台裝置算出完全一樣的結果。
   所以連線時只要傳按鍵，不用傳整個畫面。
   規則：這個檔案裡不可以用 Math.random / Date / Math.sin 之類各瀏覽器可能不同的東西。 */
(function (G) {
'use strict';
const PJ = G.PJ = G.PJ || {};
const { T, COLS, ROWS, W, H, IN, IT, TH } = PJ;
const GRAV = 0.42, JUMP = -9.4, MAXF = 8.6, PW = 12, PH = 34;
const BR = 15, TR = 24;            /* 奶泡半徑、包住人的大泡半徑 */
const ESC = 240;                   /* 掙脫需要的進度 */
const abs = Math.abs, flo = Math.floor, min = Math.min, max = Math.max;
const sgn = v => v > 0 ? 1 : v < 0 ? -1 : 0;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function rnd(S) {
  let t = S.rng = (S.rng + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (S, n) => (rnd(S) * n) | 0;
const push = (ev, o) => { if (ev) ev.push(o); };
const solid = k => k === 1 || k === 6;
const isPve = S => S.cfg.mode === 'adv' || S.cfg.mode === 'surv';

/* 左右相連的世界：x 永遠在 0～W 之間，兩點之間取比較短的那一邊 */
const HW = W / 2;
const wx = x => { if (x < 0) x += W; return x >= W ? x - W : x; };
const wc = c => c < 0 ? c + COLS : c >= COLS ? c - COLS : c;
const dw = d => d > HW ? d - W : d < -HW ? d + W : d;
/* 收攤車會開出場外，牠的位置不繞圈 */
const mdx = (b, x) => b.k === 23 ? x - b.x : dw(x - b.x);
const trOf = p => PJ.CHARS[p.ch].trait;
const PRL = PJ.PRL, pbase = p => { const k = trOf(p); return k === 'pearl' ? PRL.pro : k === 'tri' ? PRL.tri : PRL.start; }, pevery = p => { const k = trOf(p); return k === 'pearl' ? PRL.proEvery : k === 'tri' ? PRL.triEvery : PRL.every; };
const GIFTS = [IT.SAUCE, IT.STINK, IT.ICE, IT.ROCKET, IT.MOCHI, IT.MIC];

/* 移動平台位置只跟時間有關，不用存在狀態裡 */
function platPos(mp, t) {
  if (mp.loop) { const u = (((t + mp.ph) % mp.T) + mp.T) % mp.T / mp.T; return { x: wx(((mp.x0 + mp.dir * W * u) % W + W) % W), y: mp.y0 }; }
  const u = (((t + mp.ph) % mp.T) + mp.T) % mp.T / mp.T, k = u < .5 ? u * 2 : 2 - u * 2, s = k * k * (3 - 2 * k);
  return { x: mp.x0 + (mp.x1 - mp.x0) * s, y: mp.y0 + (mp.y1 - mp.y0) * s };
}
const ventOn = (v, t) => (t + v.ph) % (v.on + v.off) < v.on;

/* 通用移動＋碰撞。回傳旗標：1 落地 2 撞左牆 4 撞右牆 8 撞頭；落地地磚代號放在 mvCode */
let mvCode = 0;
function move(S, m, o, hw, h, drop, belt) {
  let f = 0; mvCode = 0;
  const g = m.grid;
  if (o.ride >= 0) {
    const mp = m.mp[o.ride], a = platPos(mp, S.tick), b = platPos(mp, S.tick - 1);
    o.x = wx(o.x + dw(a.x - b.x)); o.y = a.y; o.ride = -1;
  }
  const dx = o.vx + (belt || 0);
  let nx = o.x + dx;
  if (dx !== 0) {
    const d = dx > 0 ? 1 : -1, c = flo((nx + d * hw) / T), cw = wc(c);
    let hit = false;
    for (let r = flo((o.y - h + 3) / T), r1 = flo((o.y - 3) / T); r <= r1 && !hit; r++) if (r >= 0 && r < ROWS && solid(g[r * COLS + cw])) hit = true;
    if (hit) { nx = d > 0 ? c * T - hw - .01 : (c + 1) * T + hw + .01; f |= d > 0 ? 4 : 2; }
  }
  o.x = wx(nx);
  const oy = o.y; let ny = oy + o.vy;
  const c0 = flo((o.x - hw + 2) / T), c1 = flo((o.x + hw - 2) / T);
  if (o.vy < 0) {
    const r = flo((ny - h) / T);
    if (r >= 0 && r < ROWS) for (let c = c0; c <= c1; c++) if (solid(g[r * COLS + wc(c)])) { ny = (r + 1) * T + h; f |= 8; break; }
  } else {
    const r = flo(ny / T), top = r * T;
    if (oy <= top + .02 && r >= 0 && r < ROWS) {
      const cm = flo(o.x / T);
      for (let c = c0; c <= c1; c++) { const k = g[r * COLS + wc(c)]; if (k && (solid(k) || !drop)) { ny = top; f |= 1; if (!mvCode || c === cm) mvCode = k; } }
    }
    if (!(f & 1) && !drop) for (let i = 0; i < m.mp.length; i++) {
      const mp = m.mp[i], a = platPos(mp, S.tick), b = platPos(mp, S.tick - 1);
      if (abs(dw(o.x - a.x)) < mp.w / 2 + hw - 5 && oy <= b.y + 1.6 && ny >= a.y - .6) { ny = a.y; f |= 1; if ('ride' in o) o.ride = i; mvCode = 2; break; }
    }
  }
  o.y = ny;
  return f;
}
const beltOf = k => k === 4 ? 1.35 : k === 5 ? -1.35 : 0;

/* 圓釘：碰到就彈開 */
function bump(m, o, cy, rad, pow) {
  for (const b of m.bump) {
    const dx = dw(o.x - b.x), dy = cy - b.y, d2 = dx * dx + dy * dy, rr = b.r + rad;
    if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1; o.vx = dx / d * pow; o.vy = dy / d * pow - 1.2; return b; }
  }
  return null;
}
function inVent(S, m, x, y) { for (const v of m.vents) if (x > v.x0 - 4 && x < v.x1 + 4 && y <= v.y + 2 && y > v.y - v.h && ventOn(v, S.tick)) return true; return false; }
function circRect(cx, cy, r, x, y, hw, h) { return circ0(dw(cx - x), cy, r, y, hw, h); }
function circ0(d, cy, r, y, hw, h) { const dx = max(abs(d) - hw, 0), dy = cy < y - h ? y - h - cy : cy > y ? cy - y : 0; return dx * dx + dy * dy < r * r; }
const hitP = (cx, cy, r, p) => circRect(cx, cy, r, p.x, p.y, PW, PH);
const hitM = (cx, cy, r, b) => { const d = PJ.MOBS[b.k]; return circ0(mdx(b, cx), cy, r, b.y, d.hw, d.h); };

/* ───────────── 建立 ───────────── */
function newPlayer(c, i, cfg) {
  const ch = PJ.CHARS[c.ch];
  return { id: i, ch: c.ch, team: c.team, x: 0, y: 0, vx: 0, vy: 0, face: 1, on: 0, st: 0, t: 0,
    lives: cfg.lives, inv: 0, cd: 0, pearl: 0, item: 0, rg: 0, rapid: 0, fast: 0, sh: 0,
    conf: 0, frz: 0, burn: 0, stick: 0, diz: 0,
    coy: 0, jb: 0, air: 0, drop: 0, ride: -1, wl: 0, wt: 0, belt: 0, jh: 0,
    pin: 0, prt: 0, skt: 0, ds: 0, dd: 1, tx: 0, tt: 0, by: -1, cn: 0, ct: 0, wig: 0,
    hb: cfg.hb ? (c.hb || []) : [], hu: 0, hcd: 0, coat: 0,
    sc: 0, coin: 0, pops: 0, lost: 0, grd: 0, save: 0, w: 0, rk: 0 };
}

PJ.newGame = function (cfg) {
  const S = { cfg, tick: 0, nid: 1, rng: cfg.seed | 0, ph: 0, t: 0, time: 0, round: 1, lv: cfg.lv || 0, wave: 0, map: '',
    P: [], B: [], H: [], I: [], M: [], win: -9, res: 0, sd: 0, sdt: 0, itT: 260, dark: 0, ang: 0, cmb: 0, cmt: 0, trT: 700, outn: 0, stamp: 0, bon: 0, dkb: -1 };
  S.P = cfg.P.map((c, i) => newPlayer(c, i, cfg));
  load(S, null);
  return S;
};

PJ.cloneState = function (S) {
  const c = Object.assign({}, S), cp = a => { const n = new Array(a.length); for (let i = 0; i < a.length; i++) n[i] = Object.assign({}, a[i]); return n; };
  c.P = cp(S.P); c.B = cp(S.B); c.H = cp(S.H); c.I = cp(S.I); c.M = cp(S.M);
  return c;
};

/* 快速雜湊，用來檢查兩台裝置有沒有算出不同結果 */
PJ.hashState = function (S) {
  let h = S.tick | 0; const mix = v => { h = Math.imul(h ^ ((v * 64) | 0), 0x01000193); };
  mix(S.rng); mix(S.ph); mix(S.time);
  for (const p of S.P) { mix(p.x); mix(p.y); mix(p.vx); mix(p.vy); mix(p.st); mix(p.lives); mix(p.sc); mix(p.hu); mix(p.item); mix(p.pearl); mix(p.prt); mix(p.skt); mix(p.ds); }
  for (const b of S.B) { mix(b.x); mix(b.y); } for (const b of S.H) { mix(b.x); mix(b.y); mix(b.k); } for (const b of S.M) { mix(b.x); mix(b.y); mix(b.st); } for (const b of S.I) { mix(b.x); mix(b.k); }
  return h >>> 0;
};

function load(S, ev) {
  const cfg = S.cfg;
  S.map = cfg.mode === 'adv' ? (S.bon === 2 ? 'b0' : 'a' + S.lv) : cfg.map;
  const m = PJ.getMap(S.map);
  S.B = []; S.H = []; S.I = []; S.M = []; S.ph = 0; S.t = isPve(S) ? 120 : 170; S.time = cfg.notime ? 0 : isPve(S) ? 0 : cfg.time * 60;
  S.sd = 0; S.sdt = 0; S.itT = 240; S.dark = 0; S.dkb = -1; S.ang = 0; S.win = -9; S.trT = 640; S.outn = 0; S.cmb = 0; S.cmt = 0;
  let sp = m.spawns.slice();
  if (cfg.mode === 'vs') { for (let i = sp.length - 1; i > 0; i--) { const j = ri(S, i + 1), t = sp[i]; sp[i] = sp[j]; sp[j] = t; } }
  const lr = [[], []];
  if (cfg.mode === 'team') { const s2 = sp.slice().sort((a, b) => a.x - b.x || a.y - b.y); s2.forEach((s, i) => lr[i < s2.length / 2 ? 0 : 1].push(s)); }
  const cnt = [0, 0];
  S.P.forEach((p, i) => {
    let s = sp[i % sp.length];
    if (cfg.mode === 'team') { const k = p.team & 1; s = lr[k][cnt[k]++ % lr[k].length]; }
    if (isPve(S)) { if (p.st === 3) { p.lives = 1; } p.pearl = max(p.pearl, pbase(p)); }
    else { p.lives = cfg.lives; p.pearl = pbase(p); p.item = 0; p.rg = 0; p.pops = 0; p.rk = 0; }
    p.x = s.x + (i >= sp.length ? 12 : 0); p.y = s.y; p.vx = p.vy = 0; p.face = s.x < W / 2 ? 1 : -1; p.st = 0; p.inv = 60; p.ride = -1; p.on = 1;
    p.rapid = p.fast = p.sh = p.conf = p.frz = p.burn = p.stick = p.diz = p.coat = 0; p.cn = p.ct = 0; p.tx = 0; p.by = -1; p.belt = 0; p.prt = p.skt = p.ds = 0; if (trOf(p) === 'shell') p.sh = 1;
  });
  if (cfg.mode === 'adv') {
    const n = S.P.length;
    m.mobs.forEach((q, i) => {
      addMob(S, q.k, q.x, q.y, 60 + i * 8);
      if (q.k < 20 && n > 2 && i % (n > 4 ? 1 : 2) === 0) addMob(S, q.k, clamp(q.x + (i % 4 < 2 ? 40 : -40), 40, W - 40), q.y, 90 + i * 8);
    });
  } else if (cfg.mode === 'surv') { S.wave = 1; wave(S, m); }
  if (m.claw && !isPve(S)) S.H.push({ id: S.nid++, k: TH.CLAW, o: -1, tm: -3, x: 480, y: 34, vx: 0, vy: 0, t: 260, a: 0, n: 0 });
  push(ev, { e: 'load', x: 0, y: 0 });
}

function addMob(S, k, x, y, wait) {
  const d = PJ.MOBS[k], b = { id: S.nid++, k, x, y, vx: 0, vy: 0, face: x < W / 2 ? 1 : -1, st: wait ? 3 : 0, t: wait || 0, a: 0, n: 0, tt: 0, ang: 0, stun: 0, by: -1, ride: -1, on: 0, belt: 0, x0: x, y0: y,
    hp: 1, hpM: 1, fo: 0, fn: 0, inv: 0, cr: 0 };
  if (k === 4) { b.vx = b.face * 1.35; b.vy = 1.1; }
  if (d.boss) { const n = S.P.length; b.hp = b.hpM = S.cfg.easy ? 3 : 4; b.fn = 10 + 6 * n; if (k === 24) { b.hp = ++b.hpM; } b.t = 90; b.st = 3; if (S.cfg.mode === 'surv') { b.hp = b.hpM = 1 + ((S.wave / 10) | 0); b.fn = 8 + 5 * n; } }
  S.M.push(b); return b;
}

/* 生存模式：每一波越來越多 */
function wave(S, m) {
  const n = S.wave, np = S.P.length;
  if (n % 5 === 0) { let f = m.floor[0], d = 1e9; for (const q of m.floor) { const k = abs(q.x - 480) + abs(q.y - 480) * 1.6; if (k < d) { d = k; f = q; } } addMob(S, 20 + ((n / 5 - 1) % 5), f.x, f.y, 90); }      /* 中間是洞的地圖，魔王要站在平台上 */
  let bud = n % 5 === 0 ? 1 + n * .15 : 2 + n * .65 + np * .75;
  const kinds = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11].slice(0, min(10, 1 + ((n + 1) >> 1) + 1)), cost = { 1: 1, 2: 1.2, 3: 1.4, 4: 1.3, 5: 1.6, 6: 1.7, 7: 1.5, 9: 1.4, 10: 1.8, 11: 1.6 };
  let i = 0;
  while (bud > 0 && i < 16) {
    const k = kinds[ri(S, kinds.length)]; bud -= cost[k];
    let f = m.floor[ri(S, m.floor.length)];
    for (let q = 0; q < 6; q++) { const o = near(S, f.x, f.y); if (!o || abs(dw(o.x - f.x)) + abs(o.y - f.y) > 230) break; f = m.floor[ri(S, m.floor.length)]; }
    const b = addMob(S, k, f.x, f.y, 70 + i * 14); if (n > 8 && ri(S, 20) < n - 8) b.ang = 1; i++;
  }
}

function addThing(S, k, o, tm, x, y, vx, vy, t, a) { const h = { id: S.nid++, k, o, tm, x, y, vx, vy, t, a: a || 0, n: 0 }; S.H.push(h); return h; }
function addItem(S, k, x, y, vx, vy) { const o = { id: S.nid++, k, x, y, vx: vx || 0, vy: vy || 0, t: 780, ride: -1, f: k === IT.FOOD ? ri(S, PJ.FOODS.length) : 0 }; S.I.push(o); return o; }
function near(S, x, y) { let b = null, bd = 1e9; for (const p of S.P) if (p.st < 2) { const u = dw(p.x - x), d = u * u + (p.y - y) * (p.y - y); if (d < bd) { bd = d; b = p; } } return b; }

/* ───────────── 狀態變化 ───────────── */
function calm(p) { p.conf = p.frz = p.burn = p.stick = p.diz = 0; }
function trap(S, p, by, ev) {
  if (p.st !== 0 || p.inv > 0) return false;
  if (p.sh) { p.sh = 0; p.inv = 40; push(ev, { e: 'shield', x: p.x, y: p.y - 17, p: p.id }); return false; }
  calm(p); p.st = 1; p.tx = 0; p.tt = 0; p.by = by; p.vx *= .3; p.vy = -2; p.ride = -1; p.on = 0; p.ds = 0;
  push(ev, { e: 'trap', x: p.x, y: p.y - 17, p: p.id, by }); return true;
}
function lose(S, p, by, ev) {
  if (p.st > 1 && p.st !== 4) return;
  if (S.ph === 0 || S.ph === 3 || S.ph === 5) { if (p.st === 1) { p.st = 0; p.inv = 30; } return; }
  p.lost++;
  if (by >= 0 && by !== p.id) { const q = S.P[by]; q.pops++; q.sc += 500; q.coin += 2; }
  if (S.cfg.rule !== 'score') p.lives--;
  const dir = by >= 0 && by !== p.id ? (sgn(dw(p.x - S.P[by].x)) || 1) : -p.face;
  p.st = 2; p.t = 74; p.vy = -9.2; p.vx = dir * 2.6; calm(p); p.fast = p.rapid = 0; p.sh = 0; p.rg = max(0, p.rg - 1); p.ride = -1; p.on = 0; p.ds = 0;
  push(ev, { e: 'pop', x: p.x, y: p.y - 17, p: p.id, by, last: p.lives <= 0 ? 1 : 0 });
  if (p.lives <= 0) { S.outn++; p.rk = S.outn; }
}
function hurt(S, p, ev, by) {
  if (p.st !== 0 || p.inv > 0) return false;
  if (p.sh) { p.sh = 0; p.inv = 70; push(ev, { e: 'shield', x: p.x, y: p.y - 17, p: p.id }); return false; }
  lose(S, p, by === undefined ? -1 : by, ev); return true;
}
function rescue(S, p, by, ev) {
  p.st = 0; p.inv = slip(p, 70); p.vy = -5; p.air = 0;
  if (by >= 0) { S.P[by].save++; S.P[by].sc += 300; }
  push(ev, { e: 'save', x: p.x, y: p.y - 17, p: p.id, by });
}
const slip = (p, n) => PJ.CHARS[p.ch].trait === 'slip' ? (n * 1.5) | 0 : n;
function safest(S, m, p, far) {
  let best = m.spawns[0], bd = -1e9;
  m.spawns.forEach((s, i) => {
    let d = 1e9;
    for (const q of S.P) if (q !== p && q.team !== p.team && q.st < 2) d = min(d, abs(dw(q.x - s.x)) + abs(q.y - s.y));
    for (const b of S.M) if (b.st !== 2) d = min(d, abs(mdx(b, s.x)) + abs(b.y - s.y));
    for (const h of S.H) if (h.k === TH.TRUCK || h.k === TH.WARN) if (abs(h.y - s.y) < 50) d = min(d, 40);
    if (far && abs(dw(p.x - s.x)) + abs(p.y - s.y) < 150) d -= 900;
    d += ((i * 7 + p.id * 3 + S.tick) % 11);
    if (d > bd) { bd = d; best = s; }
  });
  return best;
}
function respawn(S, m, p, ev) {
  const best = safest(S, m, p);
  p.x = best.x; p.y = best.y; p.vx = p.vy = 0; p.st = 0; p.inv = slip(p, 140); p.face = p.x < W / 2 ? 1 : -1; p.air = 0; p.cd = 10; p.pearl = max(p.pearl, PRL.revive); p.belt = 0; p.ds = 0;
  push(ev, { e: 'spawn', x: p.x, y: p.y, p: p.id });
}
function popTrapped(S, q, by, ev) {
  if (q.st !== 1) return;
  if (by === q.id) return;
  if (by >= 0 && S.P[by].team === q.team) rescue(S, q, by, ev); else lose(S, q, by >= 0 ? by : q.by, ev);
}

/* ───────────── 奶泡 ───────────── */
function blow(S, m, p, ev) {
  const ch = PJ.CHARS[p.ch], R = PJ.RNG[ch.rng] * (1 + .25 * p.rg), n = Math.round(2 * R / 9.6);
  const tw = ch.trait === 'sonar', pc = ch.trait === 'pierce' ? 1 : 0;
  let x = p.x + p.face * 15; const c = wc(flo((x + p.face * 10) / T)), at = y => { const r = flo(y / T); return r >= 0 && r < ROWS && solid(m.grid[r * COLS + c]); };
  if (at(p.y - 19)) x = p.x; x = wx(x);
  let own = 0, old = null; for (const b of S.B) if (b.o === p.id && b.n === 0 && !b.f) { own++; if (!old || b.life < old.life) old = b; }
  if (own >= (tw ? 14 : 9) && old) old.f = 1;
  const mk = y => S.B.push({ id: S.nid++, o: p.id, tm: p.team, x, y, vx: 0, vy: 0, s: p.face, n, n0: n, f: 0, by: -1, life: 400, d: 0, c: p.ch, pc, hm: tw ? 1 : 0 });
  if (tw) { mk(p.y - 15); if (!at(p.y - 44)) mk(p.y - 44); } else mk(p.y - 19);                 /* 白海豚：一口氣兩顆 */
  p.cd = PJ.CDS[ch.fire] + (tw ? 4 : 0); if (p.rapid) p.cd = (p.cd * .55) | 0;
  push(ev, { e: 'shoot', x, y: p.y - 19, p: p.id });
}
/* 白海豚的聲納：前方最近的對手在哪一層，奶泡就往那邊飄 */
function seek(S, b) {
  let ty = null, bd = 230; const see = (dx, y) => { if (dx * b.s > 8 && abs(dx) + abs(y - b.y) * .6 < bd && abs(y - b.y) < 120) { bd = abs(dx) + abs(y - b.y) * .6; ty = y; } };
  for (const q of S.P) if (q.team !== b.tm && q.st === 0 && !q.inv) see(dw(q.x - b.x), q.y - 17);
  for (const q of S.M) if (q.st === 0 && q.inv <= 0) see(-mdx(q, b.x), q.y - PJ.MOBS[q.k].h / 2);
  return ty === null ? 0 : clamp(ty - b.y, -2.5, 2.5);
}
/* 黃魚鴞拍翅：附近的奶泡搧回去，怪物丟的東西吹掉 */
function fanAway(S, p, ev) {
  for (const b of S.B) if (b.n > 0 && !b.f && b.tm !== p.team) { const dx = dw(b.x - p.x), dy = b.y - p.y + 17; if (dx * dx + dy * dy < 4900) { b.s = -b.s; b.o = p.id; b.tm = p.team; b.c = p.ch; b.n = b.n0 = max(22, (b.n0 * .8) | 0); b.d++; b.hm = b.pc = 0; p.grd++; push(ev, { e: 'guard', x: b.x, y: b.y, p: p.id }); } }
  for (const h of S.H) if (h.tm === -2 && (h.k === TH.INK || h.k === TH.SHARD || h.k === TH.BAG || h.k === TH.PEARL)) { const dx = dw(h.x - p.x), dy = h.y - p.y + 17; if (dx * dx + dy * dy < 4900) { h.t = 0; push(ev, { e: 'splat', x: h.x, y: h.y }); } }
}
function fuse(b, by, t) { if (!b.f) { b.f = t; b.by = by; } }

function stepBubbles(S, m, ev) {
  const B = S.B, n = B.length;
  for (let i = 0; i < n; i++) {
    const b = B[i];
    if (b.f > 0) {
      if (--b.f === 0) {
        b.f = -1;
        if (b.by >= 0) {
          const p = S.P[b.by]; p.cn++; p.ct = 40; p.sc += 10 * min(p.cn, 10);
          if (p.cn >= 5 && p.cn % 5 === 0) { p.coin++; push(ev, { e: 'chain', x: b.x, y: b.y, p: p.id, n: p.cn }); }
          for (let j = 0; j < n; j++) { const c = B[j]; if (c.f === 0 && c.n === 0) { const dx = dw(c.x - b.x), dy = c.y - b.y; if (dx * dx + dy * dy < 44 * 44) fuse(c, b.by, 4); } }
          for (const q of S.P) if (q.st === 1 && q.tt > 12 && q.id !== b.by) { const dx = dw(q.x - b.x), dy = q.y - 17 - b.y; if (dx * dx + dy * dy < 50 * 50) popTrapped(S, q, b.by, ev); }
          for (const q of S.M) if (q.st === 1) { const dx = mdx(q, b.x) * -1, dy = q.y - 14 - b.y; if (dx * dx + dy * dy < 50 * 50) popMob(S, q, b.by, ev, sgn(dx) || 1); }
        }
        push(ev, { e: 'bub', x: b.x, y: b.y, c: b.c, n: b.by >= 0 ? S.P[b.by].cn : 0 });
      }
      continue;
    }
    if (b.n > 0) {
      const v = 9.6 * b.n / b.n0; b.n--;
      b.x += b.s * v;
      if (b.hm) b.y += seek(S, b);
      const c = wc(flo((b.x + b.s * 11) / T)), r = flo(b.y / T);
      if (r >= 0 && r < ROWS && solid(m.grid[r * COLS + c])) { b.n = 0; b.x -= b.s * v; }
      b.x = wx(b.x);
      if (m.bump.length) { const o = { x: b.x, vx: 0, vy: 0 }; const q = bump(m, o, b.y, BR, 5); if (q) { b.s = o.vx >= 0 ? 1 : -1; b.vy = o.vy * .5; push(ev, { e: 'bump', x: q.x, y: q.y }); } }
      if (b.n === 0) b.vx = b.s * .5;
    } else {
      if (--b.life <= 0) { b.f = 1; b.by = -1; continue; }
      b.vy += (-.8 - b.vy) * .06; b.vx *= .96;
      if (inVent(S, m, b.x, b.y)) b.vy = max(b.vy - .5, -4);
      let ny = b.y + b.vy; const c = flo(b.x / T), r = flo((ny - 13) / T);
      if (ny < 40) { ny = 40; b.vy = 0; b.vx += (b.id & 1 ? .03 : -.03); }
      else if (r >= 0 && r < ROWS && solid(m.grid[r * COLS + c])) { ny = b.y; b.vy = 0; b.vx += (b.id & 1 ? .05 : -.05); }
      b.y = ny; b.x = wx(b.x + b.vx);
      if (m.bump.length) bump(m, b, b.y, BR, 3);
      for (let j = i + 1; j < n; j++) { const q = B[j]; if (q.n === 0 && q.f === 0) { const dx = dw(q.x - b.x), dy = q.y - b.y; if (dx < 27 && dx > -27 && dy < 27 && dy > -27) { const d2 = dx * dx + dy * dy; if (d2 < 729) { const d = Math.sqrt(d2) || 1, k = (27 - d) * .06; b.x = wx(b.x - dx / d * k); q.x = wx(q.x + (dx || (b.id & 1 ? 1 : -1)) / d * k); b.y -= dy / d * k; q.y += dy / d * k; } } } }
    }
  }
  /* 互相抵銷：不同隊、面對面的奶泡在空中撞破 */
  for (let i = 0; i < n; i++) { const a = B[i]; if (a.n > 0 && a.f === 0) for (let j = i + 1; j < n; j++) { const b = B[j]; if (b.n > 0 && b.f === 0 && a.tm !== b.tm && a.s !== b.s && abs(a.y - b.y) < 24 && abs(dw(a.x - b.x)) < 26) { a.f = 1; b.f = 1; a.by = b.by = -1; push(ev, { e: 'clash', x: wx(a.x + dw(b.x - a.x) / 2), y: (a.y + b.y) / 2 }); } } }
  let k = 0; for (let i = 0; i < n; i++) if (B[i].f !== -1) B[k++] = B[i]; B.length = k;
}

/* 奶泡碰到人 */
function bubbleHits(S, m, ev) {
  for (const b of S.B) {
    if (b.f !== 0) continue;
    if (b.n > 0) {
      for (const p of S.P) {
        if (p.id === b.o || p.team === b.tm) continue;
        if (p.st === 1) { if (hitP(b.x, b.y, BR + 6, p)) p.vx = clamp(p.vx + b.s * .35, -2.4, 2.4); continue; }
        if (p.st !== 0 || p.inv > 0 || !hitP(b.x, b.y, BR - 2, p)) continue;
        if (p.sh) { trap(S, p, b.o, ev); fuse(b, -1, 1); break; }
        if (p.face === b.s && !p.frz && !p.burn) {           /* 背後的鍋蓋：反彈，泡泡變成自己的 */
          b.s = -b.s; b.o = p.id; b.tm = p.team; b.c = p.ch; b.n = b.n0 = max(24, (b.n0 * .8) | 0); b.d++; b.pc = trOf(p) === 'pierce' ? 1 : 0; b.hm = 0; b.x = wx(p.x + b.s * 20); p.grd++; p.sc += 50; p.vx += -b.s * 1.6;
          push(ev, { e: 'guard', x: p.x + b.s * 14, y: b.y, p: p.id }); break;
        }
        if (trap(S, p, b.o, ev)) { S.P[b.o].sc += 100; if (b.pc > 0) { b.pc--; push(ev, { e: 'pierce', x: b.x, y: b.y }); continue; } b.f = -1; push(ev, { e: 'bubq', x: b.x, y: b.y }); }
        break;
      }
      if (b.f === 0) for (const q of S.M) {
        if (q.st !== 0) continue;
        const d = PJ.MOBS[q.k];
        if (!hitM(b.x, b.y, BR - 1, q)) continue;
        if (d.boss) { if (q.inv <= 0) { foam(S, q, 1, ev); b.f = -1; } }
        else { trapMob(S, q, b.o, ev); if (b.pc > 0) { b.pc--; push(ev, { e: 'pierce', x: b.x, y: b.y }); continue; } b.f = -1; }
        break;
      }
    } else {
      for (const p of S.P) {
        if (p.st !== 0 || !hitP(b.x, b.y, BR - 1, p)) continue;
        const bo = PJ.CHARS[p.ch].trait === 'bounce';
        if (p.vy > .5 && p.y < b.y + 7) {
          const j = p.pin & IN.J; p.vy = bo ? (j ? -11.6 : -8.2) : (j ? -9.9 : -6.4); p.air = 0; p.ride = -1; p.on = 0; p.jh = j ? 1 : 0;
          push(ev, { e: 'hop', x: b.x, y: b.y, p: p.id }); if (bo) b.life -= 50; else fuse(b, p.id, 1);
        } else fuse(b, p.id, 1);
        break;
      }
    }
  }
  let k = 0; const B = S.B; for (let i = 0; i < B.length; i++) if (B[i].f !== -1) B[k++] = B[i]; B.length = k;
}

/* ───────────── 玩家 ───────────── */
function stepPlayer(S, m, p, inp, ev) {
  const ch = PJ.CHARS[p.ch], press = inp & ~p.pin; p.pin = inp;
  if (p.cd > 0) p.cd--; if (p.rapid > 0) p.rapid--; if (p.fast > 0) p.fast--; if (p.inv > 0) p.inv--;
  if (p.ct > 0 && --p.ct === 0) p.cn = 0;
  if (p.hcd > 0) p.hcd--; if (p.coat > 0) p.coat--;
  const live = S.ph === 1 || S.ph === 2;
  /* 珍珠會自己補回來 */
  if (live && p.st < 2 && p.pearl < pbase(p)) { if (++p.prt >= pevery(p)) { p.prt = 0; p.pearl++; push(ev, { e: 'refill', x: p.x, y: p.y - 40, p: p.id }); } } else p.prt = 0;
  /* 綠蠵龜會長殼、帝雉會收到道具 */
  if (ch.trait === 'shell' && live && p.st < 2 && !p.sh) { if (++p.skt >= 840) { p.skt = 0; p.sh = 1; push(ev, { e: 'shell', x: p.x, y: p.y - 17, p: p.id }); } }
  else if (ch.trait === 'rich' && live && p.st < 2 && !p.item) { if (++p.skt >= 480) { p.skt = 0; p.item = GIFTS[ri(S, 6)]; push(ev, { e: 'gift', x: p.x, y: p.y - 17, p: p.id, k: p.item }); } } else p.skt = 0;
  if (press >> 7 && p.hcd === 0 && p.st < 2 && (S.ph === 1 || S.ph === 2)) snack(S, m, p, press >> 7, ev);

  if (p.st === 4) return;                                   /* 被爪子夾住 */
  if (p.st === 3) {                                         /* 小燈籠：自由飛行、吹風 */
    const sp = 3.2; let ax = 0, ay = 0; if (inp & IN.L) ax--; if (inp & IN.R) ax++; if (inp & IN.D) ay++; if (inp & IN.J) ay--;
    p.vx += (ax * sp - p.vx) * .12; p.vy += (ay * sp - p.vy) * .12; if (ax) p.face = ax;
    p.x = wx(p.x + p.vx); p.y = clamp(p.y + p.vy, 60, H - 16);
    if ((press & IN.B) && p.cd === 0 && S.ph < 3) {
      p.cd = 95; push(ev, { e: 'gust', x: p.x, y: p.y - 16, p: p.id });
      const sh = (o, oy, k) => { const dx = dw(o.x - p.x), dy = oy - (p.y - 16), d = Math.sqrt(dx * dx + dy * dy); if (d < 120) { o.vx += dx / (d || 1) * k; o.vy += dy / (d || 1) * k; } };
      for (const b of S.B) if (b.n === 0) sh(b, b.y, 4); for (const q of S.P) if (q.st === 1) sh(q, q.y - 17, 4.5); for (const q of S.M) if (q.st === 1) sh(q, q.y - 14, 4); for (const q of S.I) sh(q, q.y, 3);
    }
    return;
  }
  if (p.st === 2) {                                         /* 被噗啾：翻滾飛出去 */
    p.vy = min(p.vy + .34, 9); p.x = wx(p.x + p.vx); p.y += p.vy;
    if (--p.t <= 0) { if (p.lives > 0) respawn(S, m, p, ev); else { p.st = 3; p.y = 120; p.vx = p.vy = 0; p.cd = 40; push(ev, { e: 'out', x: p.x, y: p.y, p: p.id }); } }
    return;
  }
  if (p.st === 1) {                                         /* 被包在大泡泡裡 */
    p.tt++;
    if (press) p.wig = 10; if (p.wig > 0) p.wig--;
    p.tx += (1 + (press ? 7 : 0)) * PJ.STR[ch.str];
    let ax = 0; if (inp & IN.L) ax--; if (inp & IN.R) ax++; if (ax) p.face = ax;
    p.vx = p.vx * .95 + ax * .05; p.vy += (-.95 - p.vy) * .06;
    if (inVent(S, m, p.x, p.y)) p.vy = max(p.vy - .5, -4.5);
    if (m.bump.length && bump(m, p, p.y - 17, TR - 4, 4)) push(ev, { e: 'bump', x: p.x, y: p.y - 17 });
    let nx = p.x + p.vx, ny = p.y + p.vy;
    if (ny < 82) { ny = 82; p.vy = 0; }
    const cx = wc(flo(nx / T)), rt = flo((ny - 17 - 20) / T);
    if (rt >= 0 && rt < ROWS && solid(m.grid[rt * COLS + cx])) { ny = p.y; p.vy = 0; }
    const rm = flo((ny - 17) / T), cs = wc(flo((nx + sgn(p.vx) * 20) / T));
    if (rm >= 0 && rm < ROWS && solid(m.grid[rm * COLS + cs])) { nx = p.x; p.vx *= -.6; }
    p.x = wx(nx); p.y = min(ny, H + 10);
    if (p.tx >= ESC) { p.st = 0; p.inv = slip(p, 50); p.vy = -5.5; p.air = 0; push(ev, { e: 'esc', x: p.x, y: p.y - 17, p: p.id }); }
    return;
  }

  /* 一般狀態 */
  const lock = S.ph === 0, x0 = p.x;
  if (p.conf > 0) { p.conf--; if ((inp & 3) === 1) inp = (inp & ~3) | 2; else if ((inp & 3) === 2) inp = (inp & ~3) | 1; }
  if (p.frz > 0) { p.frz--; inp = 0; }
  if (p.diz > 0) p.diz--;
  if (p.stick > 0) p.stick--;
  let pr = lock || p.frz ? 0 : press; if (lock) inp = 0;
  if (p.burn > 0) { p.burn--; inp = (inp & IN.J) | (p.face > 0 ? IN.R : IN.L); pr &= IN.J; }
  let sp = PJ.SPD[ch.spd]; if (p.fast) sp *= 1.45; if (p.burn) sp = 5.6; if (p.stick) sp *= .5;
  let ax = 0; if (inp & IN.L) ax--; if (inp & IN.R) ax++;
  if (ax && p.diz < 25) p.face = ax;
  const acc = p.on ? .55 : .38;
  if (p.ds > 0) { p.ds--; p.vx = p.dd * (6.2 + p.ds * .22); }                     /* 飛撲中 */
  else if (p.diz > 20) { p.vx *= .985; }
  else if (ax) { const t = ax * sp; p.vx += clamp(t - p.vx, -acc, acc); }
  else p.vx -= clamp(p.vx, -(p.on ? .5 : .16), p.on ? .5 : .16);

  /* 跳 */
  if (p.on) { p.coy = 7; p.air = 0; } else if (p.coy > 0) p.coy--;
  if (pr & IN.J) p.jb = 8; else if (p.jb > 0) p.jb--;
  if (p.wt > 0) p.wt--;
  const jv = JUMP * (ch.trait === 'high' ? 1.17 : ch.trait === 'stomp' ? 1.08 : 1);
  if (p.jb > 0 && !p.stick) {
    if (p.coy > 0) { p.vy = jv; p.coy = 0; p.jb = 0; p.jh = 1; p.on = 0; p.ride = -1; push(ev, { e: 'jump', x: p.x, y: p.y, p: p.id }); }
    else if (ch.trait === 'wall' && p.wt > 0 && p.air < 4) { p.vy = JUMP * .94; p.vx = -p.wl * 4.4; p.face = -p.wl; p.jb = 0; p.jh = 1; p.wt = 0; p.air++; push(ev, { e: 'wjump', x: p.x, y: p.y, p: p.id }); }
    else if (ch.trait === 'double' && p.air < 1 && p.vy > -7) { p.vy = JUMP * .92; p.jb = 0; p.jh = 1; p.air++; push(ev, { e: 'djump', x: p.x, y: p.y, p: p.id }); }
    else if (ch.trait === 'flap' && p.air < 3 && p.vy > -7) { p.vy = JUMP * .74; p.jb = 0; p.jh = 1; p.air++; push(ev, { e: 'flap', x: p.x, y: p.y, p: p.id }); fanAway(S, p, ev); }
    else if ((ch.trait === 'wall' && p.air < 1 || ch.trait === 'cloud' && p.air < 2) && !p.ds && p.vy > -7) {      /* 飛撲：石虎一次，雲豹兩次而且撲到就包住 */
      p.dd = ax || p.face; p.face = p.dd; p.ds = ch.trait === 'cloud' ? 15 : 13; p.vy = -2.6; p.jb = 0; p.air++; if (ch.trait === 'cloud') p.inv = max(p.inv, 18);
      push(ev, { e: 'pounce', x: p.x, y: p.y, p: p.id, d: p.dd });
    }
  }
  if (p.jh && !(inp & IN.J)) { if (p.vy < -4) p.vy = -4; p.jh = 0; }
  if (p.vy >= 0) p.jh = 0;
  if ((pr & IN.D) && p.on) { const r = flo((p.y + 2) / T), c = flo(p.x / T); if (r + 1 < ROWS ? !solid(m.grid[(r + 1) * COLS + c]) : m.wrapY) { if (r >= ROWS || !solid(m.grid[r * COLS + c])) { p.drop = 5; p.ride = -1; p.on = 0; p.coy = 0; push(ev, { e: 'drop', x: p.x, y: p.y, p: p.id }); } } }
  if (p.drop > 0) p.drop--;

  /* 重力 */
  p.vy = min(p.vy + (p.ds > 0 ? .16 : GRAV), MAXF);
  if ((ch.trait === 'glide' || ch.trait === 'pierce') && (inp & IN.J) && p.vy > 1.3 && !p.stick) p.vy = 1.3;
  if (inVent(S, m, p.x, p.y)) { p.vy = max(p.vy - 1.25, -6.8); p.ride = -1; }
  if (m.bump.length) { const q = bump(m, p, p.y - 17, 15, 7.6); if (q) { p.air = 0; p.ride = -1; push(ev, { e: 'bump', x: q.x, y: q.y }); } }

  const was = p.on, vy0 = p.vy, f = move(S, m, p, PW, PH, p.drop > 0, p.belt);
  p.on = f & 1; p.belt = 0; if (p.on) p.ds = 0;
  if (abs(p.x - x0) > HW) push(ev, { e: 'wrapx', x: p.x, y: p.y - 17, p: p.id, d: p.x < x0 ? 1 : -1 });
  if (f & 1) {
    if (mvCode === 3) { p.vy = -13.4; p.on = 0; p.jh = 0; p.air = 0; p.coy = p.jb = 0;      /* 踩到彈簧時正好按跳，不會反而變矮 */ push(ev, { e: 'spring', x: p.x, y: p.y, p: p.id }); }
    else { p.vy = 0; p.belt = beltOf(mvCode); if (!was && vy0 > 4) push(ev, { e: 'land', x: p.x, y: p.y, p: p.id }); }
  }
  if (f & 8) p.vy = max(p.vy, .5);
  if (f & 6) { p.ds = 0; if (p.burn) p.face = -p.face; p.vx = 0; if (ch.trait === 'wall' && !p.on) { p.wl = f & 4 ? 1 : -1; p.wt = 9; if (p.vy > 2 && ax === p.wl) p.vy = 2; } }
  if (p.y < 8) { p.y = 8; if (p.vy < 0) p.vy = 0; }
  if (p.y > H + 36) { if (m.wrapY) { p.y = -8; p.vy = min(p.vy, 4); push(ev, { e: 'wrap', x: p.x, y: 0, p: p.id }); } else { p.y = 100; } }

  /* 出招 */
  if (lock || p.frz || p.burn || p.diz) return;
  if ((inp & IN.B) && p.cd === 0) blow(S, m, p, ev);
  if ((pr & IN.P) && p.pearl > 0) {
    p.pearl--; const v = ch.trait === 'pearl' ? 5.7 : 4.5, q = wx(p.x + p.face * 14);
    if (ch.trait === 'tri') for (const [a, b] of [[1.25, -1.2], [1, -4.4], [.7, -7.4]]) addThing(S, TH.PEARL, p.id, p.team, q, p.y - 12, p.face * v * a, b, 300, PJ.PK.SMALL);
    else addThing(S, TH.PEARL, p.id, p.team, q, p.y - 12, p.face * v, -1.5, 340, ch.trait === 'cloud' ? PJ.PK.GOLD : PJ.PK.NORMAL);
    push(ev, { e: 'pearl', x: p.x, y: p.y, p: p.id });
  }
  if ((pr & IN.I) && p.item) useItem(S, p, ev);
}

function useItem(S, p, ev) {
  const k = p.item, d = p.face; p.item = 0; push(ev, { e: 'use', x: p.x, y: p.y - 17, p: p.id, k });
  if (k === IT.SAUCE) addThing(S, TH.FLAME, p.id, p.team, wx(p.x + d * 16), p.y - 6, d * 4.2, -2, 120, 0);
  else if (k === IT.STINK) addThing(S, TH.STINK, p.id, p.team, wx(p.x + d * 12), p.y - 24, d * 5.2, -4.4, 240, 0);
  else if (k === IT.ICE) addThing(S, TH.SNOW, p.id, p.team, wx(p.x + d * 12), p.y - 24, d * 6.2, -3.6, 200, 0);
  else if (k === IT.ROCKET) addThing(S, TH.ROCKET, p.id, p.team, wx(p.x + d * 16), p.y - 20, d * 2.5, 0, 130, 0);
  else if (k === IT.MOCHI) addThing(S, TH.MOCHI, p.id, p.team, p.x, p.y - 4, 0, 0, 900, 0);
  else if (k === IT.MIC) {
    push(ev, { e: 'mic', x: p.x, y: p.y - 17, p: p.id });
    const kn = (o, oy, r) => { const dx = o.k === 23 ? o.x - p.x : dw(o.x - p.x), dy = oy - (p.y - 17); return dx * dx + dy * dy < r * r ? (sgn(dx) || p.face) : 0; };
    for (const q of S.P) if (q.team !== p.team) { const s = kn(q, q.y - 17, 200); if (!s) continue; if (q.st === 0 && !q.inv) { q.vx = s * 8; q.vy = -5.5; q.diz = 55; q.on = 0; q.ride = -1; q.burn = 0; } else if (q.st === 1) q.vx = s * 5; }
    for (const b of S.B) { const s = kn(b, b.y, 200); if (s) { if (b.n > 0 && b.tm !== p.team) { b.n = 0; } b.vx = s * 7; } }
    for (const b of S.M) { const s = kn(b, b.y - 14, 200); if (s) { if (PJ.MOBS[b.k].boss) { b.stun = max(b.stun, 40); } else { b.vx = s * 7; b.stun = 80; if (b.st === 1) b.vx = s * 5; } } }
    for (const h of S.H) if (h.tm === -2 && h.k !== TH.WARN && h.k !== TH.STEAM && h.k !== TH.TENT && kn(h, h.y, 200)) h.t = 0;
  }
}

/* 外帶：帶進場的消耗品，一格一場只能用一次。用不上的時候不會消耗 */
function snack(S, m, p, bits, ev) {
  let i = 0; while (i < 6 && !(bits >> i & 1)) i++;
  const k = p.hb[i] | 0; if (i > 5 || !k || p.hu >> i & 1) return;
  const x0 = p.x, y0 = p.y; let ok = 1;
  if (k === 1) { if (p.st !== 1) ok = 0; else { p.st = 0; p.inv = slip(p, 60); p.vy = -5.5; p.air = 0; p.tx = 0; push(ev, { e: 'esc', x: p.x, y: p.y - 17, p: p.id }); } }
  else if (p.st !== 0) ok = 0;
  else if (k === 2) { if (p.lives >= 5 || S.cfg.rule === 'score') ok = 0; else p.lives++; }
  else if (k === 3) { if (p.sh) ok = 0; else p.sh = 1; }
  else if (k === 4) p.fast = 480;
  else if (k === 5) p.rapid = 480;
  else if (k === 6) { if (p.pearl >= PRL.max) ok = 0; else p.pearl = min(PRL.max, p.pearl + 5); }
  else if (k === 7) { const s = safest(S, m, p, 1); p.x = s.x; p.y = s.y; p.vx = p.vy = 0; p.ride = -1; p.on = 0; p.air = 0; p.belt = 0; p.inv = max(p.inv, 45); calm(p); }
  else if (k === 8) { p.coat = 600; calm(p); }
  else if (k === 9) addThing(S, TH.CRACK, p.id, p.team, p.x, p.y - 2, 0, 0, 34, 0);
  else if (k === 10) { S.dark = 300; S.dkb = p.team; }
  if (!ok) { push(ev, { e: 'hbno', x: p.x, y: p.y - 40, p: p.id, k }); p.hcd = 12; return; }
  p.hu |= 1 << i; p.hcd = 60; push(ev, { e: 'hb', x: x0, y: y0 - 17, x2: p.x, y2: p.y - 17, p: p.id, k, i });
}

/* 撿道具 */
function pickup(S, p, o, ev) {
  const k = o.k; p.sc += k === IT.FOOD || k === IT.STAMP ? 300 : k === IT.COIN ? 100 : 50;
  if (k === IT.COIN || k === IT.FOOD) p.coin += trOf(p) === 'rich' ? 2 : 1;
  else if (k === IT.MILK) p.fast = 480;
  else if (k === IT.STRAW) p.rg = min(3, p.rg + 1);
  else if (k === IT.TEA) p.rapid = 480;
  else if (k === IT.CHOP) p.sh = 1;
  else if (k === IT.HAW) p.lives = min(5, p.lives + 1);
  else if (k === IT.PEARL) p.pearl = min(PRL.max, p.pearl + 2);
  else if (k === IT.POKE) poke(S, p, ev);
  else if (k === IT.STAMP) { S.stamp |= 1 << o.f; if (S.stamp === 31 && !S.bon) { S.bon = 1; for (const q of S.P) if (q.st < 3) q.lives = min(5, q.lives + 1); push(ev, { e: 'stampfull', x: 480, y: 200 }); } }
  else p.item = k;
  push(ev, { e: 'item', x: o.x, y: o.y - 14, p: p.id, k, f: o.f });
}
function poke(S, p, ev) {
  const r = ri(S, 100); let n;
  if (r < 28) { n = 0; for (let i = 0; i < 8; i++) addItem(S, IT.COIN, p.x, p.y - 20, (i - 3.5) * 1.1, -6 - (i % 3)); }
  else if (r < 50) {
    n = 1; const c = []; if (isPve(S)) { for (const b of S.M) if (b.st === 0 && !PJ.MOBS[b.k].boss) c.push(b); if (c.length) { const b = c[ri(S, c.length)]; push(ev, { e: 'bolt', x: b.x, y: b.y - 14 }); trapMob(S, b, p.id, ev); } }
    else { for (const q of S.P) if (q.team !== p.team && q.st === 0 && !q.inv) c.push(q); if (c.length) { const q = c[ri(S, c.length)]; push(ev, { e: 'bolt', x: q.x, y: q.y - 17 }); trap(S, q, p.id, ev); } }
  }
  else if (r < 64) { n = 2; S.dark = 420; S.dkb = -1; }
  else if (r < 78) { n = 3; p.pearl = PRL.max; }
  else if (r < 90) { n = 4; }
  else { n = 5; addThing(S, TH.STINK, -1, -9, p.x, p.y - 20, 0, 0, 190, 1); }
  push(ev, { e: 'poke', x: p.x, y: p.y - 40, p: p.id, n });
}
function stepItems(S, m, ev) {
  if (S.cfg.items && (S.ph === 1 || S.ph === 2) && --S.itT <= 0) {
    const pv = isPve(S), np = S.P.length; S.itT = (pv ? 560 : 330 - np * 24) + ri(S, 140); if (S.cfg.items === 2) S.itT = (S.itT * .36) | 0;
    let c = 0; for (const o of S.I) if (o.k !== IT.COIN && o.k !== IT.FOOD) c++;
    if (c < (S.cfg.items === 2 ? 11 : 5) && S.bon !== 2) {
      let tot = 0; for (const it of PJ.ITEMS) tot += it.w; let r = rnd(S) * tot, k = 0; for (; k < PJ.ITEMS.length; k++) { r -= PJ.ITEMS[k].w; if (r < 0) break; }
      const f = m.floor[ri(S, m.floor.length)]; addItem(S, min(k, 13), f.x, f.y - 2, 0, 0); push(ev, { e: 'drop0', x: f.x, y: f.y - 14 });
    }
  }
  let n = 0; const I = S.I;
  for (let i = 0; i < I.length; i++) {
    const o = I[i]; o.t--; o.vy = min(o.vy + .3, 6);
    const f = move(S, m, o, 9, 18, 0, 0); if (f & 1) { o.vy = o.vy > 3 ? -o.vy * .35 : 0; o.vx *= .8; } if (f & 6) o.vx = -o.vx;
    if (o.y > H + 30) { if (m.wrapY) o.y = -5; else o.t = 0; }
    let got = o.t <= 0;
    if (!got && o.t < 765) for (const p of S.P) if (p.st === 0 && abs(dw(p.x - o.x)) < 24 && o.y > p.y - 46 && o.y - 20 < p.y) { pickup(S, p, o, ev); got = true; break; }
    if (!got) I[n++] = o;
  }
  I.length = n;
}

/* ───────────── 場上物件 ───────────── */
function boom(S, h, ev) {
  push(ev, { e: 'boom', x: h.x, y: h.y }); const R = 78;
  for (const b of S.B) { const dx = dw(b.x - h.x), dy = b.y - h.y; if (dx * dx + dy * dy < R * R && b.n === 0) fuse(b, h.o, 2); }
  for (const p of S.P) if (p.team !== h.tm) { if (hitP(h.x, h.y, R, p)) { if (p.st === 1) popTrapped(S, p, h.o, ev); else trap(S, p, h.o, ev); } }
  for (const b of S.M) { const d = PJ.MOBS[b.k]; if (hitM(h.x, h.y, R, b)) { if (d.boss) foam(S, b, 7, ev); else if (b.st === 1) popMob(S, b, h.o, ev, sgn(dw(b.x - h.x)) || 1); else if (b.st === 0) trapMob(S, b, h.o, ev); } }
}
function stepThings(S, m, ev) {
  const Hs = S.H, n0 = Hs.length, live = S.ph === 1 || S.ph === 2;
  for (let i = 0; i < n0; i++) {
    const h = Hs[i]; if (h.t <= 0 && h.k !== TH.CLAW) continue; h.t--;
    switch (h.k) {
      case TH.PEARL: {
        h.vy = min(h.vy + GRAV, MAXF); const v = abs(h.vx); const oy = h.vy, f = move(S, m, h, 13, 26, 0, 0);
        /* 珍珠的 y 是底部 */
        if (f & 1) { if (mvCode === 3) h.vy = -12; else h.vy = oy > 4 ? -oy * .3 : 0; }
        if (f & 6) { h.vx = (f & 4 ? -1 : 1) * v; push(ev, { e: 'tok', x: h.x, y: h.y - 13 }); }
        if (inVent(S, m, h.x, h.y)) h.vy = max(h.vy - 1.1, -6);
        if (m.bump.length) { const q = bump(m, h, h.y - 13, 13, 7); if (q) { h.vx = (h.vx >= 0 ? 1 : -1) * max(4, v); push(ev, { e: 'bump', x: q.x, y: q.y }); } }
        if (h.y > H + 34) { if (m.wrapY) h.y = -4; else h.t = 0; }
        const sm = h.a === PJ.PK.SMALL, gd = h.a === PJ.PK.GOLD, pr = sm ? 10 : 13;
        if (h.tm === -2) { for (const p of S.P) if (p.st === 0 && !p.inv && hitP(h.x, h.y - 13, 12, p)) { hurt(S, p, ev); h.t = 0; break; } }      /* 特大杯珍奶滾出來的 */
        else {
          let bang = false;
          for (const p of S.P) if (p.team !== h.tm && p.st === 0 && !p.inv && hitP(h.x, h.y - 13, pr, p)) { if (gd) { bang = true; break; } if (trap(S, p, h.o, ev)) S.P[h.o].sc += 150; if (++h.n >= (sm ? 1 : 3)) { h.t = 0; break; } }
          if (!bang && h.t > 0) for (const b of S.M) if (b.st === 0 && hitM(h.x, h.y - 13, pr, b)) { if (gd) { bang = true; break; } if (PJ.MOBS[b.k].boss) { if (b.inv <= 0) { foam(S, b, sm ? 2 : 4, ev); h.t = 0; break; } } else { trapMob(S, b, h.o, ev); if (++h.n >= (sm ? 1 : 4)) { h.t = 0; break; } } }
          if (bang) { h.t = 0; h.y -= 13; boom(S, h, ev); break; }
        }
        if (h.t <= 0) push(ev, { e: 'splat', x: h.x, y: h.y - 13 });
        break;
      }
      case TH.FLAME: {
        h.vy = min(h.vy + GRAV, MAXF); const v = h.vx, f = move(S, m, h, 10, 20, 0, 0); if (f & 1) h.vy = 0; if (f & 6) h.vx = -v;
        if (h.y > H + 30) { if (m.wrapY) h.y = -4; else h.t = 0; }
        for (const p of S.P) if (p.team !== h.tm && p.st === 0 && !p.inv && !p.burn && !p.coat && hitP(h.x, h.y - 12, 14, p)) { if (p.sh) { p.sh = 0; p.inv = 40; push(ev, { e: 'shield', x: p.x, y: p.y - 17, p: p.id }); } else { p.burn = 95; p.frz = 0; push(ev, { e: 'burn', x: p.x, y: p.y - 17, p: p.id }); } }
        for (const b of S.M) if (b.st < 2) { const d = PJ.MOBS[b.k]; if (hitM(h.x, h.y - 12, 14, b)) { if (d.boss) { if (b.inv <= 0 && b.st === 0) { foam(S, b, 6, ev); h.t = 0; } } else popMob(S, b, h.o, ev, sgn(h.vx)); } }
        break;
      }
      case TH.STINK: {
        if (!h.a) { h.vy = min(h.vy + .3, 7); const f = move(S, m, h, 8, 16, 0, 0); if (f || h.t < 190) { h.a = 1; h.t = 210; h.vx = h.vy = 0; h.y -= 14; push(ev, { e: 'stink', x: h.x, y: h.y }); } }
        else {
          for (const p of S.P) if (p.team !== h.tm && p.st === 0 && !p.inv && !p.coat && hitP(h.x, h.y, 52, p)) { if (!p.conf) push(ev, { e: 'conf', x: p.x, y: p.y - 40, p: p.id }); p.conf = 110; }
          if (h.tm !== -2) for (const b of S.M) if (b.st === 0) { const d = PJ.MOBS[b.k]; if (!d.boss && hitM(h.x, h.y, 52, b)) b.stun = 40; }
        }
        break;
      }
      case TH.SNOW: {
        h.vy = min(h.vy + .26, 7); const f = move(S, m, h, 9, 18, 0, 0); let hit = f !== 0;
        for (const p of S.P) if (p.team !== h.tm && p.st === 0 && hitP(h.x, h.y - 9, 10, p)) hit = true;
        for (const b of S.M) if (b.st === 0 && hitM(h.x, h.y - 9, 10, b)) hit = true;
        if (hit) {
          h.t = 0; push(ev, { e: 'ice', x: h.x, y: h.y - 9 });
          for (const p of S.P) if (p.team !== h.tm && p.st === 0 && !p.inv && hitP(h.x, h.y - 9, 72, p)) { if (p.coat) { p.inv = 20; } else if (p.sh) { p.sh = 0; p.inv = 40; } else { p.frz = 95; p.burn = 0; p.vx = 0; } }
          for (const b of S.M) if (b.st === 0 && hitM(h.x, h.y - 9, 72, b)) b.stun = PJ.MOBS[b.k].boss ? 70 : 170;
        }
        break;
      }
      case TH.ROCKET: {
        const d = sgn(h.vx); h.vx = d * min(abs(h.vx) + .22, 8.5); let ty = null, bd = 420;
        for (const p of S.P) if (p.team !== h.tm && p.st < 2) { const u = dw(p.x - h.x); if (sgn(u) === d && abs(u) < bd && abs(p.y - 17 - h.y) < 150) { bd = abs(u); ty = p.y - 17; } }
        for (const b of S.M) if (b.st < 2) { const u = -mdx(b, h.x); if (sgn(u) === d && abs(u) < bd && abs(b.y - 14 - h.y) < 150) { bd = abs(u); ty = b.y - PJ.MOBS[b.k].h / 2; } }
        if (ty !== null) h.vy += clamp((ty - h.y) * .02, -.3, .3); h.vy = clamp(h.vy * .96, -3.4, 3.4);
        h.x = wx(h.x + h.vx); h.y += h.vy; const c = wc(flo((h.x + d * 10) / T)), r = flo(h.y / T); let hit = r >= 0 && r < ROWS && solid(m.grid[r * COLS + c]);
        for (const p of S.P) if (p.team !== h.tm && p.st < 2 && !(p.st === 0 && p.inv) && hitP(h.x, h.y, 12, p)) hit = true;
        for (const b of S.M) if (b.st < 2 && hitM(h.x, h.y, 12, b)) hit = true;
        if (hit || h.t <= 0) { h.t = 0; boom(S, h, ev); }
        break;
      }
      case TH.CRACK: {
        h.vy = min(h.vy + GRAV, MAXF); if (move(S, m, h, 8, 16, 0, 0) & 1) h.vy = 0;
        if (h.t % 7 === 0) push(ev, { e: 'fizz', x: h.x, y: h.y - 8 });
        if (h.t <= 0) { h.y -= 14; boom(S, h, ev); }
        break;
      }
      case TH.MOCHI: {
        h.vy = min(h.vy + GRAV, MAXF); const f = move(S, m, h, 8, 10, 0, 0); if (f & 1) { h.vy = 0; h.a = min(h.a + 1, 40); } if (h.y > H + 20) h.t = 0;
        if (h.a >= 26) {
          for (const p of S.P) if (p.team !== h.tm && p.st === 0 && !p.inv && !p.coat && p.stick < 20 && abs(dw(p.x - h.x)) < 22 && abs(p.y - h.y) < 10) { p.stick = 170; push(ev, { e: 'sticky', x: p.x, y: p.y, p: p.id }); if (++h.n >= 3) h.t = 0; }
          for (const b of S.M) if (b.st === 0 && !PJ.MOBS[b.k].boss && b.stun < 20 && abs(dw(b.x - h.x)) < 22 && abs(b.y - h.y) < 12) { b.stun = 220; if (++h.n >= 3) h.t = 0; }
        }
        break;
      }
      case TH.WARN: if (h.t <= 0) {
        const d = sgn(h.vx) || 1;
        if (h.a === TH.TRUCK) { addThing(S, TH.TRUCK, -1, -2, d > 0 ? -100 : W + 100, h.y, h.vx, 0, 600, 0); push(ev, { e: 'truck', x: d > 0 ? 40 : W - 40, y: h.y - 30 }); }
        else if (h.a === TH.STEAM) { addThing(S, TH.STEAM, h.o, -2, h.x, h.y, d, 0, 46, h.n); push(ev, { e: 'steam', x: h.x, y: h.y }); }
        else if (h.a === TH.TENT) { addThing(S, TH.TENT, h.o, -2, h.x, h.y, 0, 0, 70, 0); push(ev, { e: 'tent', x: h.x, y: h.y }); }
      } break;
      case TH.TRUCK: {
        h.x += h.vx; if ((h.vx > 0 && h.x > W + 110) || (h.vx < 0 && h.x < -110)) h.t = 0;
        for (const p of S.P) if (p.st < 2 && circ0(clamp(p.x, h.x - 66, h.x + 66) - p.x, h.y - 30, 26, p.y, PW, PH)) { if (p.st === 1) lose(S, p, p.by, ev); else hurt(S, p, ev); }
        for (const b of S.B) if (b.f === 0 && abs(b.x - h.x) < 78 && b.y > h.y - 74 && b.y < h.y + 8) fuse(b, -1, 1);
        break;
      }
      case TH.TRAIN: {
        h.x += h.vx; if ((h.vx > 0 && h.x > W + 420) || (h.vx < 0 && h.x < -420)) h.t = 0;
        for (const p of S.P) if (p.st < 2 && abs(p.x - h.x) < 212 && p.y > h.y - 62 && p.y < h.y + 40) { if (p.st === 1) lose(S, p, p.by, ev); else if (!p.inv) { p.vy = -11.5; p.vx = sgn(h.vx) * 6.5; p.diz = 50; p.inv = 34; p.on = 0; p.ride = -1; push(ev, { e: 'bonk', x: p.x, y: p.y - 17, p: p.id }); } }
        for (const b of S.M) if (b.st < 2 && !PJ.MOBS[b.k].boss && abs(b.x - h.x) < 212 && b.y > h.y - 62 && b.y < h.y + 40) popMob(S, b, -1, ev, sgn(h.vx));
        break;
      }
      case TH.CLAW: stepClaw(S, m, h, ev, live); break;
      case TH.INK: case TH.BAG: {
        h.vy = min(h.vy + .22, 8); h.x += h.vx; h.y += h.vy;
        h.x = wx(h.x); const r = flo(h.y / T), c = flo(h.x / T); const k = r >= 0 && r < ROWS ? m.grid[r * COLS + c] : 0;
        if (solid(k) || h.y > H + 20) { h.t = 0; push(ev, { e: h.k === TH.INK ? 'inks' : 'bags', x: h.x, y: h.y }); }
        /* 墨汁黏腳、垃圾袋撞暈，都不扣命，但接下來就危險了 */
        for (const p of S.P) if (p.st === 0 && !p.inv && h.t > 0 && hitP(h.x, h.y, h.k === TH.INK ? 8 : 13, p)) {
          h.t = 0; if (p.sh) { p.sh = 0; p.inv = 40; push(ev, { e: 'shield', x: p.x, y: p.y - 17, p: p.id }); break; }
          if (h.k === TH.INK && p.coat) p.inv = max(p.inv, 12);
          else if (h.k === TH.INK) { p.stick = max(p.stick, 100); push(ev, { e: 'inkp', x: p.x, y: p.y - 20, p: p.id }); }
          else { p.diz = 46; p.vx = sgn(h.vx || 1) * 5; p.vy = -4.5; p.on = 0; p.ride = -1; push(ev, { e: 'bonk', x: p.x, y: p.y - 17, p: p.id }); }
        }
        break;
      }
      case TH.SHARD: {
        h.x = wx(h.x + h.vx); const r = flo(h.y / T), c = flo(h.x / T); if (r >= 0 && r < ROWS && solid(m.grid[r * COLS + c])) h.t = 0;
        for (const p of S.P) if (p.st === 0 && !p.inv && hitP(h.x, h.y, 9, p)) { h.t = 0; if (p.coat) p.inv = max(p.inv, 12); else if (p.sh) { p.sh = 0; p.inv = 40; } else { p.frz = 80; p.vx = 0; } push(ev, { e: 'ice', x: h.x, y: h.y, s: 1 }); }
        break;
      }
      case TH.WAVE: {
        h.x = wx(h.x + h.vx); const r = flo((h.y + 2) / T), c = flo(h.x / T); if (r >= ROWS || !m.grid[r * COLS + c] || solid(m.grid[(r - 1) * COLS + c])) h.t = 0;
        for (const p of S.P) if (p.st === 0 && abs(dw(p.x - h.x)) < 18 && p.y > h.y - 22 && p.y < h.y + 6) hurt(S, p, ev);
        break;
      }
      case TH.STEAM: for (const p of S.P) if (p.st === 0 && h.t < 42 && h.t > 6) { if (abs(dw(p.x - h.x - sgn(h.vx) * h.a / 2)) < h.a / 2 + PW && p.y > h.y - 12 && p.y - PH < h.y + 12) hurt(S, p, ev); } break;
      case TH.TENT: for (const p of S.P) if (p.st === 0 && h.t > 8 && h.t < 64 && abs(dw(p.x - h.x)) < 24 && p.y > h.y - 112) hurt(S, p, ev); break;
    }
  }
  let k = 0; for (let i = 0; i < Hs.length; i++) if (Hs[i].t > 0 || Hs[i].k === TH.CLAW) Hs[k++] = Hs[i]; Hs.length = k;
}

/* 夾娃娃機的爪子：a 0 尋找 1 下降 2 上升 3 搬運 */
function stepClaw(S, m, h, ev, live) {
  const held = h.n > 0 ? S.P[h.n - 1] : null;
  if (held && held.st !== 4) h.n = 0;
  if (!live) { if (held && held.st === 4) { held.st = 0; held.inv = 30; h.n = 0; } h.a = 0; h.t = 200; h.y += (34 - h.y) * .1; return; }
  if (h.a === 0) {
    h.y += (34 - h.y) * .1;
    const tg = S.P[h.o >= 0 ? h.o : 0]; if (h.o < 0 || tg.st !== 0) { const c = S.P.filter(p => p.st === 0); if (c.length) h.o = c[ri(S, c.length)].id; }
    if (h.o >= 0) h.x = wx(h.x + clamp(dw(S.P[h.o].x - h.x), -2.3, 2.3));
    if (h.t <= 0) { h.a = 1; h.t = 200; push(ev, { e: 'claw', x: h.x, y: h.y }); }
  } else if (h.a === 1) {
    h.y += 5.2;
    for (const p of S.P) if (p.st === 0 && !p.inv && abs(dw(p.x - h.x)) < 26 && p.y - PH < h.y + 40 && p.y > h.y) { p.st = 4; p.vx = p.vy = 0; p.ride = -1; p.on = 0; calm(p); h.n = p.id + 1; h.a = 2; push(ev, { e: 'grab', x: p.x, y: p.y - 17, p: p.id }); break; }
    if (h.a === 1 && h.y > 436) h.a = 2;
  } else if (h.a === 2) { h.y -= 3.4; if (h.y <= 44) { h.a = 3; h.t = held ? 80 : 1; h.vx = 60 + ri(S, W - 120); } }
  else { h.x = wx(h.x + clamp(dw(h.vx - h.x), -4, 4)); if (h.t <= 0) { if (held) { held.st = 0; held.vy = 1; held.diz = 24; held.inv = 26; push(ev, { e: 'release', x: held.x, y: held.y - 17, p: held.id }); } h.n = 0; h.a = 0; h.o = -1; h.t = 250; } }
  if (h.n > 0) { const p = S.P[h.n - 1]; p.x = h.x; p.y = h.y + 58; }
}

/* ───────────── 怪物 ───────────── */
function trapMob(S, b, by, ev) {
  if (b.st !== 0) return;
  if (b.k === 10 && !b.cr) { b.cr = 1; b.stun = 46; b.vx = 0; if (by >= 0) S.P[by].sc += 50; push(ev, { e: 'crack', x: b.x, y: b.y - 14, k: b.k }); return; }   /* 茶葉蛋：先敲殼 */
  b.st = 1; b.tt = 0; b.by = by; b.vx *= .3; b.vy = -1.5; b.a = 0; b.n = 0; b.ride = -1;
  if (by >= 0) S.P[by].sc += 50; push(ev, { e: 'mtrap', x: b.x, y: b.y - 14, k: b.k });
}
function popMob(S, b, by, ev, dir) {
  const d = PJ.MOBS[b.k]; if (b.st > 1 || d.boss) return;
  b.st = 2; b.t = 70; b.vx = dir * 4.4; b.vy = -7.2; b.by = by;
  S.cmb = S.cmt > 0 ? S.cmb + 1 : 1; S.cmt = 70; if (by >= 0) { S.P[by].sc += d.sc * min(S.cmb, 8); S.P[by].pops++; }
  push(ev, { e: 'mpop', x: b.x, y: b.y - 14, k: b.k, by, n: S.cmb });
  if (b.k === 7) for (let i = 0; i < 2; i++) { const q = addMob(S, 8, wx(b.x + (i ? 12 : -12)), b.y, 0); q.vx = i ? 3 : -3; q.vy = -6; q.face = i ? 1 : -1; q.stun = 26; }
}
function foam(S, b, n, ev) {
  if (b.st !== 0 || b.inv > 0) return; b.fo += n; push(ev, { e: 'foam', x: b.x, y: b.y - PJ.MOBS[b.k].h / 2, n });
  if (b.fo >= b.fn) { b.fo = b.fn; b.st = 1; b.tt = 0; b.vx = b.vy = 0; b.stun = 0; push(ev, { e: 'wrapb', x: b.x, y: b.y - 40, k: b.k }); }
}
function stepMob(S, m, b, ev) {
  const d = PJ.MOBS[b.k], live = S.ph === 1;
  if (b.inv > 0) b.inv--;
  if (b.st === 3) { if (S.ph === 0) return; if (--b.t <= 0) b.st = 0; return; }
  if (b.st === 2) {                                         /* 被撞破：變成小吃飛出去，撞到別隻會一起帶走 */
    b.vy += .3; b.x = b.k === 23 ? b.x + b.vx : wx(b.x + b.vx); b.y += b.vy; b.t--;
    if (!d.boss) for (const q of S.M) if (q !== b && q.st < 2 && !(q.st === 0 && q.stun > 20 && q.k === 8) && !PJ.MOBS[q.k].boss && abs(dw(q.x - b.x)) < 24 && abs(q.y - b.y) < 28) popMob(S, q, b.by, ev, sgn(b.vx) || 1);
    if (!d.boss && (b.t <= 0 || (b.t < 40 && b.vy > 4) || b.y > H)) { b.st = 9; const X = clamp(b.x, 20, W - 20), Y = min(b.y, H - 70);
      if (S.cfg.mode === 'adv' && !S.bon && ri(S, 100) < 24) { /* 五味集章：掉還沒蒐集到的 */ let f = ri(S, 5); while (S.stamp >> f & 1) f = (f + 1) % 5; const o = addItem(S, IT.STAMP, X, Y, b.vx * .3, -3); o.f = f; o.t = 760; }
      else addItem(S, ri(S, 12) === 0 ? IT.PEARL : IT.FOOD, X, Y, b.vx * .3, -2).t = 760; }
    return;
  }
  if (d.boss) { stepBoss(S, m, b, d, ev, live); return; }
  if (b.st === 1) {
    b.tt++; b.vx *= .95; b.vy += (-.85 - b.vy) * .06; if (inVent(S, m, b.x, b.y)) b.vy = max(b.vy - .5, -4);
    b.x = wx(b.x + b.vx); let ny = b.y + b.vy; if (ny < 84) { ny = 84; b.vy = 0; b.vx += (b.id & 1) ? .04 : -.04; }
    const r = flo((ny - 34) / T), c = flo(b.x / T); if (r >= 0 && r < ROWS && solid(m.grid[r * COLS + c])) { ny = b.y; b.vy = 0; } b.y = ny;
    if (b.tt > (S.cfg.easy ? 660 : 520)) { b.st = 0; b.ang = 1; b.stun = 20; if (b.k === 4) { b.vx = b.face * 1.35; b.vy = 1.1; } push(ev, { e: 'mesc', x: b.x, y: b.y - 14, k: b.k }); }
    for (const p of S.P) if (p.st === 0 && b.tt > 8 && hitP(b.x, b.y - 14, 23, p)) {
      if (p.vy > .5 && p.y < b.y - 6) p.vy = p.pin & IN.J ? -9.6 : -5.5;
      popMob(S, b, p.id, ev, sgn(dw(b.x - p.x)) || p.face); break;
    }
    return;
  }
  if (b.stun > 0) { b.stun--; if (b.k !== 4 && b.k !== 6 && b.k !== 11) { b.vy = min(b.vy + GRAV, MAXF); b.vx *= .92; const f = move(S, m, b, d.hw, d.h, 0, 0); if (f & 1) b.vy = 0; b.on = f & 1; wrapMob(m, b); } return; }

  const an = b.ang || S.ang ? 1.5 : 1, ez = S.cfg.easy ? .82 : 1, sp = an * ez, tg = near(S, b.x, b.y), dx = tg ? dw(tg.x - b.x) : 0, dy = tg ? tg.y - b.y : 0;
  let f = 0;
  const walk = v => { b.vx = b.face * v; b.vy = min(b.vy + GRAV, MAXF); f = move(S, m, b, d.hw, d.h, 0, b.belt); b.belt = 0; b.on = f & 1; if (f & 1) { if (mvCode === 3) b.vy = -12; else { b.vy = 0; b.belt = beltOf(mvCode); } } if (f & 8) b.vy = .5; if (f & 6) b.face = f & 4 ? -1 : 1; if (inVent(S, m, b.x, b.y)) b.vy = max(b.vy - 1.2, -6); };
  const edge = () => { const c = wc(flo((b.x + b.face * (d.hw + 5)) / T)), r = flo((b.y + 3) / T); return r < ROWS && !m.grid[r * COLS + c]; };
  switch (b.k) {
    case 1: case 7: case 8: case 10: {
      const v = (b.k === 8 ? 2.5 : b.k === 7 ? 1.45 : b.k === 10 ? (b.cr ? 1.9 : .85) : 1.15) * sp; walk(v);
      if (b.on) {
        if (edge() && b.n <= 0) { if (tg && dy > 30) b.n = 30; else if (ri(S, 100) < 62) { b.face = -b.face; b.n = 6; } else b.n = 30; }
        if (b.n > 0) b.n--;
        if (tg && dy < -50 && ri(S, 110) === 0) { const c = flo(b.x / T), r = flo(b.y / T); let up = 0; for (let q = 2; q <= 3; q++) if (r - q >= 0 && m.grid[(r - q) * COLS + c] > 1 && m.grid[(r - q) * COLS + c] !== 6) up = q; if (up) { b.vy = -9.6; b.on = 0; push(ev, { e: 'mjump', x: b.x, y: b.y }); } }
        if (tg && ri(S, 160) === 0) b.face = sgn(dx) || b.face;
      }
      break;
    }
    case 2: {
      b.vy = min(b.vy + GRAV * .86, MAXF); f = move(S, m, b, d.hw, d.h, 0, b.belt); b.belt = 0; if (f & 6) { b.vx = -b.vx; b.face = -b.face; } if (f & 8) b.vy = .5;
      if (inVent(S, m, b.x, b.y)) b.vy = max(b.vy - 1.2, -6);
      if (f & 1) { b.vx = 0; b.vy = 0; b.belt = beltOf(mvCode); if (!b.on) { b.n = ((26 + ri(S, 26)) / an) | 0; push(ev, { e: 'mland', x: b.x, y: b.y }); } b.on = 1; if (mvCode === 3) { b.vy = -12; b.on = 0; } else if (--b.n <= 0) { b.face = ri(S, 100) < 74 ? (sgn(dx) || 1) : -b.face; b.vx = b.face * 2 * sp; b.vy = dy < -40 ? -9.2 : -6.4; b.on = 0; } } else b.on = 0;
      break;
    }
    case 3: {
      if (b.a === 0) { walk(.95 * sp); if (b.on && edge() && b.n <= 0) { if (ri(S, 100) < 70) { b.face = -b.face; b.n = 6; } else b.n = 30; } if (b.n > 0) b.n--; if (tg && b.on && abs(dy) < 26 && abs(dx) < 260 && live) { b.face = sgn(dx) || 1; b.a = 1; b.n = (30 / an) | 0; push(ev, { e: 'mwarn', x: b.x, y: b.y - 40 }); } }
      else if (b.a === 1) { walk(0); if (--b.n <= 0) { b.a = 2; b.n = 64; push(ev, { e: 'dash', x: b.x, y: b.y }); } }
      else if (b.a === 2) { walk(4.7 * ez); if (--b.n <= 0 || (f & 6)) { b.a = 3; b.n = 46; } }
      else { walk(0); if (--b.n <= 0) { b.a = 0; b.n = 20; } }
      break;
    }
    case 4: {
      const v = sp; b.x = wx(b.x + b.vx * v); b.y += b.vy * v; const hx = b.x + sgn(b.vx) * 15, hy = b.vy > 0 ? b.y : b.y - 34, c = wc(flo(hx / T)), r = clamp(flo((b.y - 16) / T), 0, ROWS - 1), r2 = clamp(flo(hy / T), 0, ROWS - 1), c2 = flo(b.x / T);
      if (solid(m.grid[r * COLS + c])) { b.vx = -b.vx; b.x = wx(b.x + b.vx * v * 2); } if (b.y < 74 || b.y > H - 34 || solid(m.grid[r2 * COLS + c2])) { b.vy = -b.vy; b.y += b.vy * v * 2; } b.y = clamp(b.y, 60, H - 20);
      b.face = sgn(b.vx) || 1; if ((b.ang || S.ang) && tg) { b.vx += sgn(dx) * .02; b.vy += sgn(dy) * .02; b.vx = clamp(b.vx, -1.8, 1.8); b.vy = clamp(b.vy, -1.6, 1.6); }
      break;
    }
    case 5: {
      if (b.a === 0) { walk(.9 * sp); if (b.on && edge() && b.n <= 0) { b.face = -b.face; b.n = 6; } if (b.n > 0) b.n--; if (++b.tt > 130 / an && tg && abs(dy) < 44 && abs(dx) < 380 && live) { b.face = sgn(dx) || 1; b.a = 1; b.n = 26; b.tt = 0; } }
      else { walk(0); if (--b.n === 8) { addThing(S, TH.SHARD, b.id, -2, b.x + b.face * 16, b.y - 17, b.face * 4.6 * ez, 0, 150, 0); push(ev, { e: 'throw', x: b.x, y: b.y - 17 }); } if (b.n <= 0) { b.a = 0; b.n = 10; } }
      break;
    }
    case 6: {
      b.t++; const k = b.t % 240, u = k < 120 ? k / 120 : 2 - k / 120, s = u * u * (3 - 2 * u); b.y = b.y0 - 8 + s * 22; if (abs(dx) > 130) b.x += clamp(dx, -.55, .55) * sp; else if (abs(dx) < 90) b.x -= (sgn(dx) || 1) * .5 * sp; b.x = wx(b.x); b.face = sgn(dx) || 1;
      if (++b.tt > 150 / an && tg && live && abs(dx) < 430) { b.tt = 0; const n = 54, vx = clamp(dx / n, -5, 5), vy = clamp((dy - .5 * .22 * n * n) / n, -9, 3); addThing(S, TH.INK, b.id, -2, b.x, b.y - 22, vx * ez, vy, 260, 0); push(ev, { e: 'throw', x: b.x, y: b.y - 20 }); }
      break;
    }
    case 11: {                                             /* 棉花糖：穿過平台慢慢飄過來，靠近了會停一下 */
      b.n++; const u = b.n % 150, go = u < 104 ? 1 : .12; if (tg) { b.vx += clamp(dx, -1, 1) * .05; b.vy += clamp(dy - 6, -1, 1) * .045; }
      b.vx = clamp(b.vx, -1.25, 1.25); b.vy = clamp(b.vy, -1.05, 1.05); b.x = wx(b.x + b.vx * sp * go); b.y = clamp(b.y + b.vy * sp * go, 62, H - 20); b.face = sgn(dx) || b.face; break;
    }
    case 9: { walk(2.5 * sp); if (f & 6) push(ev, { e: 'tok', x: b.x, y: b.y - 12 }); if (b.on && tg && dy < -60 && ri(S, 140) === 0) b.vy = -9.6; break; }
  }
  wrapMob(m, b);
  if (live) for (const p of S.P) if (p.st === 0 && !p.inv && abs(dw(p.x - b.x)) < d.hw + PW - 6 && p.y > b.y - d.h + 5 && p.y - PH < b.y - 4) hurt(S, p, ev);
}
function wrapMob(m, b) { if (b.y > H + 34) { if (m.wrapY) { b.y = -4; b.vy = 1; } else { b.y = 100; b.vy = 0; } } }

/* ───────────── 魔王 ───────────── */
function stepBoss(S, m, b, d, ev, live) {
  const tg = near(S, b.x, b.y), dx = tg ? mdx(b, tg.x) : 0, dy = tg ? tg.y - b.y : 0, rage = 1 + (b.hpM - b.hp) * .16, ez = S.cfg.easy ? .85 : 1;
  if (b.st === 5) {                                         /* 倒下 */
    if (b.t % 12 === 0) push(ev, { e: 'bboom', x: b.x + (ri(S, 80) - 40), y: b.y - ri(S, d.h) });
    if (--b.t <= 0) { b.st = 9; for (let i = 0; i < 14; i++) addItem(S, i % 3 ? IT.COIN : IT.FOOD, clamp(b.x + (i - 7) * 8, 20, W - 20), b.y - 40, (i - 6.5) * .9, -6 - (i % 4)); push(ev, { e: 'bdie', x: b.x, y: b.y - 40, k: b.k }); }
    return;
  }
  if (b.st === 4) { b.vy = min(b.vy + GRAV, MAXF); b.vx *= .96; const f = move(S, m, b, d.hw * .7, d.h, 0, 0); if (f & 1) b.vy = 0; if (--b.t <= 0) { b.st = 0; b.a = 0; b.n = 0; b.t = 50; } wrapMob(m, b); return; }
  if (b.st === 1) {
    b.tt++; const fy = b.y0 - 26; b.y += clamp(fy - b.y, -1, 1.5);
    if (b.k === 23) b.x += clamp(clamp(b.x, 120, W - 120) - b.x, -4, 4);
    for (const p of S.P) if (p.st === 0 && b.tt > 20 && circ0(mdx(b, p.x), b.y - d.h / 2, d.h * .62 + 8, p.y, PW, PH)) {
      b.hp--; b.fo = 0; b.inv = 110; p.vy = -7; p.vx = sgn(mdx(b, p.x)) * 5; S.P[p.id].sc += 1500; S.H = S.H.filter(h => h.tm !== -2); push(ev, { e: 'bpop', x: b.x, y: b.y - d.h / 2, k: b.k, by: p.id, hp: b.hp });
      for (let i = 0; i < 4; i++) addItem(S, i ? IT.COIN : (ri(S, 2) ? IT.PEARL : IT.CHOP), b.x, b.y - 50, (i - 1.5) * 2, -6);
      if (b.hp <= 0) { b.st = 5; b.t = 130; for (const q of S.M) if (q !== b && q.st < 2) popMob(S, q, p.id, ev, sgn(mdx(b, q.x)) || 1); }
      else { b.st = 4; b.t = 70; b.vy = -6; b.vx = -sgn(mdx(b, p.x)) * 3; }
      return;
    }
    if (b.tt > 360) { b.st = 0; b.fo = (b.fn * .35) | 0; b.inv = 40; b.a = 0; b.t = 30; push(ev, { e: 'mesc', x: b.x, y: b.y - 40, k: b.k }); }
    return;
  }
  if (S.tick % 80 === 0 && b.fo > 0) b.fo--;
  const touch = (hw, h) => { if (live && !b.inv) for (const p of S.P) if (p.st === 0 && !p.inv && abs(mdx(b, p.x)) < hw + PW - 10 && p.y > b.y - h + 8 && p.y - PH < b.y - 6) hurt(S, p, ev); };
  if (b.stun > 0) { b.stun--; if (b.k !== 22 && b.k !== 23) { b.vy = min(b.vy + GRAV, MAXF); b.vx *= .9; const f = move(S, m, b, d.hw * .7, d.h, 0, 0); if (f & 1) b.vy = 0; } return; }
  if (b.k !== 22 && b.k !== 23) wrapMob(m, b);
  if (!live) return;
  const small = S.M.reduce((n, q) => n + (q.k < 20 && q.st < 2 ? 1 : 0), 0);

  if (b.k === 20) {                                         /* 臭豆腐大王：走 → 跳砸／臭雲／召喚 */
    b.vy = min(b.vy + GRAV, MAXF);
    if (b.a === 0) { b.face = sgn(dx) || b.face; b.vx = b.face * 1.15 * rage * ez; if (--b.t <= 0) { const r = ri(S, 100); b.vx = 0; if (r < 56) { b.a = 1; b.t = 34; b.n = b.hp <= b.hpM / 2 ? 2 : 1; } else if (r < 82 || small > 3) { b.a = 2; b.t = 46; } else { b.a = 3; b.t = 46; } push(ev, { e: 'mwarn', x: b.x, y: b.y - 100 }); } }
    else if (b.a === 1) { b.vx *= .8; if (--b.t <= 0) { b.a = 4; b.vy = -12.6; b.vx = clamp(dx / 58, -5.5, 5.5); push(ev, { e: 'bjump', x: b.x, y: b.y }); } }
    else if (b.a === 2) { b.vx = 0; if (--b.t === 20) for (let i = -1; i < 2; i++) addThing(S, TH.STINK, b.id, -2, b.x, b.y - 70, i * 3.6 + clamp(dx / 90, -2, 2), -6, 240, 0); if (b.t <= 0) { b.a = 0; b.t = (110 / rage) | 0; } }
    else if (b.a === 3) { b.vx = 0; if (--b.t === 20) for (let i = 0; i < 2; i++) { const q = addMob(S, 1, wx(b.x + (i ? 60 : -60)), b.y - 40, 0); q.vy = -6; q.vx = i ? 3 : -3; q.stun = 40; } if (b.t <= 0) { b.a = 0; b.t = (120 / rage) | 0; } }
    const v = b.vy, f = move(S, m, b, d.hw * .7, d.h, b.a === 4 && b.vy > 0 && b.y < 450, 0);
    if (f & 1) { b.vy = 0; b.y0 = b.y; if (b.a === 4 && v > 2) { b.vx = 0; push(ev, { e: 'quake', x: b.x, y: b.y }); addThing(S, TH.WAVE, b.id, -2, wx(b.x - 40), b.y, -4.6 * ez, 0, 88, 0); addThing(S, TH.WAVE, b.id, -2, wx(b.x + 40), b.y, 4.6 * ez, 0, 88, 0); if (--b.n > 0) { b.a = 1; b.t = 26; } else { b.a = 0; b.t = (130 / rage) | 0; } } }
    if (f & 6) b.vx = 0; touch(d.hw, d.h);
  } else if (b.k === 21) {                                  /* 蒸籠塔：慢走 → 丟小籠包／三層蒸氣 */
    b.vy = min(b.vy + GRAV, MAXF);
    if (b.a === 0) { b.face = sgn(dx) || b.face; b.vx = b.face * .75 * rage * ez; if (--b.t <= 0) { b.vx = 0; const r = ri(S, 100); if (r < 45 && small < 5) { b.a = 1; b.t = 66; } else { b.a = 2; b.t = 128; } push(ev, { e: 'mwarn', x: b.x, y: b.y - 130 }); } }
    else if (b.a === 1) { b.vx = 0; b.t--; if (b.t === 40 || b.t === 26 || (b.t === 12 && rage > 1.2)) { const q = addMob(S, 2, b.x, b.y - 100, 0); q.vy = -8.5; q.vx = clamp(dx / 60, -3.4, 3.4) + (b.t - 26) * .1; q.on = 0; push(ev, { e: 'throw', x: b.x, y: b.y - 110 }); } if (b.t <= 0) { b.a = 0; b.t = (150 / rage) | 0; } }
    else if (b.a === 2) { b.vx = 0; if (b.t === 126) { const pick = rage > 1.3 ? 3 : 2, off = ri(S, 3); for (let i = 0; i < pick; i++) { const lv = (off + i) % 3, y = b.y - 20 - lv * 36; for (let s = -1; s < 2; s += 2) { const w = addThing(S, TH.WARN, b.id, -2, wx(b.x + s * 40), y, s, 0, 56 + i * 6, TH.STEAM); w.n = 300; } } } if (--b.t <= 0) { b.a = 0; b.t = (130 / rage) | 0; } }
    const f = move(S, m, b, d.hw * .7, d.h, 0, 0); if (f & 1) { b.vy = 0; b.y0 = b.y; } if (f & 6) b.vx = 0; touch(d.hw, d.h);
  } else if (b.k === 22) {                                  /* 烤魷魚船長：巡航 → 俯衝／噴墨／觸手 */
    if (b.a === 0) { /* 跟玩家保持一段距離對峙，高度也會跟著 */
      b.y0 = 260; const gx = (tg ? tg.x : 480) + (sgn(-dx) || 1) * 175;
      b.x += clamp(dw(wx(gx) - b.x), -2.1, 2.1) * rage * ez; b.n++; const k = b.n % 160, u = k < 80 ? k / 80 : 2 - k / 80, gy = clamp((tg ? tg.y : 300) + 14, 190, 420) + u * 46 - 20; b.y += clamp(gy - b.y, -1.8, 1.8); b.face = sgn(dx) || 1; if (--b.t <= 0) { const r = ri(S, 100); b.a = r < 40 ? 1 : r < 72 ? 2 : 3; b.t = b.a === 1 ? 40 : b.a === 2 ? 60 : 100; push(ev, { e: 'mwarn', x: b.x, y: b.y - 90 }); } }
    else if (b.a === 1) { b.x += clamp(dx, -1.2, 1.2); if (--b.t <= 0) { b.a = 4; b.vy = 3; push(ev, { e: 'bjump', x: b.x, y: b.y }); } }
    else if (b.a === 4) { b.vy = min(b.vy + .5, 10 * ez); b.y += b.vy; if (b.y >= 478) { b.y = 478; b.a = 5; b.t = 54; push(ev, { e: 'quake', x: b.x, y: b.y }); addThing(S, TH.WAVE, b.id, -2, wx(b.x - 40), 480, -4.4 * ez, 0, 88, 0); addThing(S, TH.WAVE, b.id, -2, wx(b.x + 40), 480, 4.4 * ez, 0, 88, 0); } }
    else if (b.a === 5) { if (--b.t <= 0) { b.y -= 3.2; if (b.y < 236) { b.a = 0; b.t = (110 / rage) | 0; } } }
    else if (b.a === 2) { if (--b.t === 30 || (b.t === 12 && rage > 1.2)) { const n = rage > 1.3 ? 7 : 5; for (let i = 0; i < n; i++) addThing(S, TH.INK, b.id, -2, b.x, b.y - 30, (i - (n - 1) / 2) * 1.5, -3.6 + (i % 2) * .8, 260, 0); push(ev, { e: 'throw', x: b.x, y: b.y - 30 }); } if (b.t <= 0) { b.a = 0; b.t = (110 / rage) | 0; } }
    else { if (b.t === 98) { const n = rage > 1.2 ? 4 : 3; for (let i = 0; i < n; i++) { const w = addThing(S, TH.WARN, b.id, -2, i === 0 && tg ? tg.x : 60 + ri(S, W - 120), 480, 1, 0, 50 + i * 6, TH.TENT); w.n = 0; } } if (--b.t <= 0) { b.a = 0; b.t = (120 / rage) | 0; } }
    b.x = wx(b.x); touch(d.hw - 6, d.h);
  } else if (b.k === 24) bossCup(S, m, b, d, ev, { tg, dx, dy, rage, ez, small, touch });
  else {                                                  /* 收攤車：換樓層衝刺 → 停車丟垃圾／叫小弟 */
    if (b.a === 0) { b.vx *= .9; b.x += b.vx; if (--b.t <= 0) { b.a = 1; b.t = 26; b.face = b.x < W / 2 ? 1 : -1; push(ev, { e: 'mwarn', x: b.x, y: b.y - 90 }); } }
    else if (b.a === 1) { b.x -= b.face * .5; if (--b.t <= 0) { b.a = 2; b.vx = 0; push(ev, { e: 'truck', x: b.x, y: b.y - 30 }); } }
    else if (b.a === 2) {
      b.vx = b.face * min(abs(b.vx) + .22, (5.6 + rage) * ez); b.x += b.vx;
      if (b.x > W + 120 || b.x < -120) {
        const rows = m.rows, r = ri(S, 100); b.vx = 0;
        if (r < 36) { const row = tg ? rows.reduce((a, q) => abs(q * T - tg.y) < abs(a * T - tg.y) ? q : a, rows[0]) : 16; b.y = b.y0 = row * T; b.a = 3; b.t = (54 / rage) | 0; b.face = b.x > W / 2 ? -1 : 1; const w = addThing(S, TH.WARN, b.id, -2, b.face > 0 ? 40 : W - 40, b.y, b.face * 6, 0, b.t, 0); w.n = 1; }
        else { b.y = b.y0 = 480; b.a = 4; b.t = 60; b.face = b.x > W / 2 ? -1 : 1; }
      }
    }
    else if (b.a === 3) { if (--b.t <= 0) { b.a = 2; push(ev, { e: 'truck', x: b.face > 0 ? 30 : W - 30, y: b.y - 30 }); } }
    else if (b.a === 4) { const gx = b.face > 0 ? 190 : W - 190; b.x += clamp((gx - b.x) * .05, -6, 6); if (--b.t <= 0) { b.a = small < 3 && ri(S, 3) === 0 ? 6 : 5; b.t = 190; } }
    else if (b.a === 5) { b.t--; if (b.t % 34 === 0 && b.t > 20) { const n = 60, vx = clamp((dx + (ri(S, 120) - 60)) / n, -8, 8), vy = clamp((dy + 40 - .5 * .22 * n * n) / n, -11, 0); addThing(S, TH.BAG, b.id, -2, b.x - b.face * 40, b.y - 70, vx, vy, 300, 0); push(ev, { e: 'throw', x: b.x, y: b.y - 70 }); } if (b.t <= 0) { b.a = 0; b.t = 40; } }
    else if (b.a === 6) { b.t--; if (b.t === 80 || b.t === 50) { const q = addMob(S, ri(S, 2) ? 9 : 7, clamp(b.x - b.face * 60, 30, W - 30), b.y - 30, 0); q.vy = -7; q.vx = -b.face * 2; q.stun = 40; } if (b.t <= 0) { b.a = 0; b.t = 40; } }
    touch(d.hw - 8, d.h);
  }
}

/* 特大杯珍奶：滑過來 → 滾珍珠／吸管砲／大吸一口／叫小點心 */
function bossCup(S, m, b, d, ev, q) {
  const { tg, dx, rage, ez, small, touch } = q; b.vy = min(b.vy + GRAV, MAXF);
  const roll = (s, v, vy, t) => addThing(S, TH.PEARL, b.id, -2, wx(b.x + s * 46), b.y - 6, s * v * ez, vy, t, 0);
  if (b.a === 0) {
    b.face = sgn(dx) || b.face; b.vx = b.face * 1.05 * rage * ez;
    if (--b.t <= 0) { b.vx = 0; const r = ri(S, 100); if (r < 32) { b.a = 1; b.t = 70; } else if (r < 60) { b.a = 2; b.t = 74; } else if (r < 86 || small > 3) { b.a = 3; b.t = 150; } else { b.a = 4; b.t = 50; } push(ev, { e: 'mwarn', x: b.x, y: b.y - 132 }); }
  } else if (b.a === 1) {                                   /* 兩邊滾珍珠，間隔剛好夠跳 */
    b.vx = 0; b.t--; if (b.t === 34 || b.t === 6 && rage > 1.2) { roll(1, 3.5, -1, 230); roll(-1, 3.5, -1, 230); push(ev, { e: 'pearl', x: b.x, y: b.y }); }
    if (b.t <= 0) { b.a = 0; b.t = (120 / rage) | 0; }
  } else if (b.a === 2) {                                   /* 吸管砲：往天上噴，散開落下再滾一小段 */
    b.vx = 0; b.t--; const n = rage > 1.3 ? 6 : 4; if (b.t <= 44 && b.t % 7 === 0 && (44 - b.t) / 7 < n) { const i = ((44 - b.t) / 7) | 0, s = i % 2 ? 1 : -1; addThing(S, TH.PEARL, b.id, -2, b.x, b.y - 128, s * (1.1 + (i >> 1) * 1.25 + ri(S, 40) / 100) * ez, -8.6, 190, 0); push(ev, { e: 'throw', x: b.x, y: b.y - 130 }); }
    if (b.t <= 0) { b.a = 0; b.t = (120 / rage) | 0; }
  } else if (b.a === 3) {                                   /* 大吸一口：站著會被拉過去，往反方向跑就好 */
    b.vx = 0; b.t--; b.face = sgn(dx) || b.face;
    if (b.t < 118 && b.t > 12) {
      if (b.t % 24 === 0) push(ev, { e: 'suck', x: b.x, y: b.y - 60 });
      for (const p of S.P) if (p.st === 0 && !p.coat) { const u = mdx(b, p.x); if (abs(u) < 430) p.belt = -sgn(u) * (p.on ? 1.7 : 1.25) * ez; }
      for (const o of S.B) if (o.n === 0) { const u = mdx(b, o.x); if (abs(u) < 330) o.vx = clamp(o.vx - sgn(u) * .12, -3, 3); }
      for (const o of S.I) { const u = mdx(b, o.x); if (abs(u) < 330 && abs(u) > 30) o.vx = clamp(o.vx - sgn(u) * .2, -2.4, 2.4); }
    }
    if (b.t <= 0) { b.a = 0; b.t = (130 / rage) | 0; }
  } else if (b.a === 4) {
    b.vx = 0; if (--b.t === 22) for (let i = 0; i < 2; i++) { const o = addMob(S, i ? 11 : 10, wx(b.x + (i ? 64 : -64)), b.y - 44, 0); o.vy = -6; o.vx = i ? 3 : -3; o.stun = 36; }
    if (b.t <= 0) { b.a = 0; b.t = (120 / rage) | 0; }
  }
  const f = move(S, m, b, d.hw * .7, d.h, 0, 0); if (f & 1) { b.vy = 0; b.y0 = b.y; } if (f & 6) b.vx = 0; touch(d.hw - 4, d.h - 12);
}

/* 長鬃山羊踩踏、雲豹飛撲：碰到就包住 */
function lunge(S, p, ev) {
  const tr = trOf(p), st = tr === 'stomp' && p.vy > 2.2 && !p.on, cl = tr === 'cloud' && p.ds > 0; if (p.st !== 0 || !st && !cl) return;
  const hit = (dx, top, bot, hw) => cl ? abs(dx) < hw + 20 && p.y > top + 4 && p.y - PH < bot - 2 : abs(dx) < hw + 9 && p.y > top - 7 && p.y < top + 15;
  for (const q of S.P) if (q.team !== p.team && q.st === 0 && !q.inv && hit(dw(q.x - p.x), q.y - PH, q.y, PW)) { if (trap(S, q, p.id, ev)) p.sc += 150; if (st) { p.vy = p.pin & IN.J ? -10 : -7.4; p.air = 0; } push(ev, { e: 'stomp', x: p.x, y: p.y, p: p.id }); if (st) return; }
  for (const b of S.M) if (b.st === 0 && b.inv <= 0) {
    const d = PJ.MOBS[b.k]; if (!hit(mdx(b, p.x), b.y - d.h, b.y, d.hw)) continue;
    if (d.boss) { foam(S, b, 4, ev); p.vy = -9.6; p.ds = 0; p.vx = (sgn(mdx(b, p.x)) || 1) * 3; p.inv = max(p.inv, 26); p.air = 0; } else { trapMob(S, b, p.id, ev); if (st) { p.vy = p.pin & IN.J ? -10 : -7.4; p.air = 0; } }
    push(ev, { e: 'stomp', x: p.x, y: p.y, p: p.id }); if (st || d.boss) return;
  }
}

/* ───────────── 一個 tick ───────────── */
PJ.step = function (S, inp, ev) {
  S.tick++; const m = PJ.getMap(S.map), P = S.P;
  if (S.ph === 4) return;
  if (S.dark > 0) S.dark--; if (S.cmt > 0) S.cmt--;

  for (let i = 0; i < P.length; i++) stepPlayer(S, m, P[i], inp[i] | 0, ev);
  if (S.ph === 1 || S.ph === 2) for (let i = 0; i < P.length; i++) lunge(S, P[i], ev);
  stepBubbles(S, m, ev); stepThings(S, m, ev); stepItems(S, m, ev);
  if (S.M.length) { const n = S.M.length; for (let i = 0; i < n; i++) stepMob(S, m, S.M[i], ev); let k = 0; for (let i = 0; i < S.M.length; i++) if (S.M[i].st !== 9) S.M[k++] = S.M[i]; S.M.length = k; }
  bubbleHits(S, m, ev);
  /* 撞破被包住的人 */
  for (const q of P) if (q.st === 1 && q.tt > 12) for (const p of P) if (p !== q && p.st === 0 && hitP(q.x, q.y - 17, TR, p)) {
    if (p.vy > .5 && p.y < q.y - 14) p.vy = p.pin & IN.J ? -9.4 : -5.5;
    const x = q.x, y = q.y - 17; popTrapped(S, q, p.id, ev);
    for (const b of S.B) if (b.n === 0) { const dx = dw(b.x - x), dy = b.y - y; if (dx * dx + dy * dy < 3600) fuse(b, p.id, 3); }
    break;
  }
  /* 火車 */
  if (m.train && (S.ph === 1 || S.ph === 2)) { S.trT--; if (S.trT === 110) push(ev, { e: 'bell', x: 480, y: 460 }); if (S.trT <= 0) { const d = ri(S, 2) ? 1 : -1; addThing(S, TH.TRAIN, -1, -3, d > 0 ? -400 : W + 400, 480, d * 13, 0, 400, 0); S.trT = 760 + ri(S, 260); push(ev, { e: 'train', x: 480, y: 440 }); } }
  phase(S, m, ev);
};

function phase(S, m, ev) {
  const cfg = S.cfg, P = S.P;
  if (S.ph === 0) { if (--S.t <= 0) { S.ph = 1; push(ev, { e: 'go', x: 480, y: 200 }); } return; }
  if (isPve(S)) {
    if (S.ph === 1 && S.bon === 2) {                          /* 銅板雨：15 秒撿到飽 */
      S.time++; if (S.time < 840 && S.time % 7 === 0) { const r = ri(S, 100); addItem(S, r < 68 ? IT.COIN : r < 97 ? IT.FOOD : IT.PEARL, 40 + ri(S, W - 80), 6, (ri(S, 5) - 2) * .3, 0).t = 420; }
      if (S.time >= 960) { S.ph = 3; S.t = 110; push(ev, { e: 'bonusend', x: 480, y: 200 }); }
    } else if (S.ph === 1) {
      S.time++; if (S.time === 3600 && !m.boss) { S.ang = 1; push(ev, { e: 'hurry', x: 480, y: 200 }); }
      if (P.every(p => p.st === 3 || (p.st === 2 && p.lives <= 0))) { S.ph = 5; S.t = 170; push(ev, { e: 'fail', x: 480, y: 200 }); return; }
      if (S.M.length === 0) { S.ph = 3; S.t = 230; S.H = S.H.filter(h => h.tm !== -2); push(ev, { e: 'clear', x: 480, y: 200 }); }
    } else if (S.ph === 3) {
      if (--S.t <= 0) {
        if (cfg.mode === 'surv') { S.wave++; S.ph = 1; S.time = 0; S.ang = 0; S.B = []; for (const p of P) { if (p.st === 3) { p.lives = 1; respawn(S, m, p, ev); } else if (S.wave % 5 === 1 || S.wave % 5 === 3) p.lives = min(5, p.lives + 1); } wave(S, m); push(ev, { e: 'wave', x: 480, y: 200, n: S.wave }); }
        else if (S.bon === 1 && S.lv + 1 < PJ.ADV.length) { S.bon = 2; load(S, ev); push(ev, { e: 'bonus', x: 480, y: 200 }); }
        else if (S.lv + 1 >= PJ.ADV.length) { S.ph = 4; S.res = 1; push(ev, { e: 'allclear', x: 480, y: 200 }); }
        else { if (S.bon === 2) { S.bon = 0; S.stamp = 0; } if (S.lv % 5 === 4) for (const p of P) p.lives = min(5, p.lives + 1); S.lv++; load(S, ev); }
      }
    } else if (S.ph === 5) { if (--S.t <= 0) { S.ph = 4; S.res = 0; } }
    return;
  }
  if (S.ph === 1 || S.ph === 2) {
    if (cfg.notime) return;
    if (S.time > 0) S.time--;
    if (S.time === 600) push(ev, { e: 'ten', x: 480, y: 200 });
    const stock = cfg.rule !== 'score';
    /* 收攤：垃圾車開始掃街 */
    if (S.ph === 1 && S.time <= (stock ? 0 : 1080)) { S.ph = 2; S.sd = 0; S.sdt = 60; push(ev, { e: 'sudden', x: 480, y: 200 }); }
    if (S.ph === 2 && --S.sdt <= 0) {
      S.sd++; S.sdt = max(56, 190 - S.sd * 16); const k = S.sd > 7 ? 2 : 1;
      for (let i = 0; i < k; i++) {
        const c = P.filter(p => p.st === 0); let y = m.rows[ri(S, m.rows.length)] * T;
        if (c.length && ri(S, 100) < 78) { const p = c[ri(S, c.length)]; y = m.rows.reduce((a, q) => abs(q * T - p.y) < abs(a - p.y) ? q * T : a, m.rows[0] * T); }
        const d = ri(S, 2) ? 1 : -1; addThing(S, TH.WARN, -1, -2, d > 0 ? 40 : W - 40, y, d * min(10, 5 + S.sd * .45), 0, 82, TH.TRUCK).n = 1; push(ev, { e: 'warn', x: d > 0 ? 40 : W - 40, y: y - 30 });
      }
    }
    if (stock) {
      let a = -1, n = 0; for (const p of P) if (p.lives > 0) { if (n === 0) { a = p.team; n = 1; } else if (p.team !== a) { n = 2; break; } }
      if (n <= 1) endRound(S, n ? a : -1, ev);
    } else if (S.time <= 0) {
      const sc = {}; for (const p of P) sc[p.team] = (sc[p.team] || 0) + p.pops; let b = -1, bs = -1, tie = 0; for (const t of Object.keys(sc)) { if (sc[t] > bs) { bs = sc[t]; b = +t; tie = 0; } else if (sc[t] === bs) tie = 1; }
      endRound(S, tie ? -1 : b, ev);
    }
  } else if (S.ph === 3) {
    if (--S.t <= 0) {
      if (P.some(p => p.w >= cfg.rounds) || (S.round >= cfg.rounds * 2 + 3)) { S.ph = 4; S.res = 1; }
      else { S.round++; load(S, ev); }
    }
  }
}
function endRound(S, team, ev) { S.win = team; S.ph = 3; S.t = 250; if (team >= 0) for (const p of S.P) if (p.team === team) { p.w++; p.sc += 1000; p.coin += 10; } for (const p of S.P) if (p.st === 1) { p.st = 0; p.inv = 60; } push(ev, { e: 'rend', x: 480, y: 200, team }); }

PJ.platPos = platPos; PJ.ventOn = ventOn; PJ.isPve = isPve; PJ.PW = PW; PJ.PH = PH; PJ.ESC = ESC; PJ.solid = solid; PJ.dw = dw; PJ.wx = wx; PJ.wc = wc; PJ.pearlBase = pbase; PJ.pearlEvery = pevery;
if (typeof module !== 'undefined' && module.exports) module.exports = PJ;
})(typeof window !== 'undefined' ? window : globalThis);
