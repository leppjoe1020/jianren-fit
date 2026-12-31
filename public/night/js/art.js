/* 噗啾夜市 — 美術（全部用 Canvas 向量繪製，沒有任何外部圖片）
   座標慣例：角色與怪物以「腳底中心」為原點，往上是負值，預設面向右邊。 */
(function (G) {
'use strict';
const PJ = G.PJ = G.PJ || {};
const INK = '#2a1a2b', TAU = Math.PI * 2;
const sin = Math.sin, cos = Math.cos, abs = Math.abs;
const A = PJ.Art = {};

/* ── 小工具 ── */
const ell = (c, x, y, rx, ry, r, f, s, w) => { c.beginPath(); c.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), r || 0, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w || 2; c.stroke(); } };
const path = (c, d, f, s, w) => { const p = P2(d); if (f) { c.fillStyle = f; c.fill(p); } if (s) { c.strokeStyle = s; c.lineWidth = w || 2; c.stroke(p); } };
const cacheP = {}; const P2 = d => cacheP[d] || (cacheP[d] = new Path2D(d));
/* 每幀都在變的形狀用 pathd，不進快取，才不會越玩越慢 */
const pathd = (c, d, f, s, w) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (s) { c.strokeStyle = s; c.lineWidth = w || 2; c.stroke(p); } };
const rr = (c, x, y, w, h, r, f, s, lw) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw || 2; c.stroke(); } };
const line = (c, pts, s, w) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.strokeStyle = s; c.lineWidth = w; c.stroke(); };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = A.mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const rgba = A.rgba = (h, a) => { const p = hex(h); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; };
const canvas = A.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

/* ───────────── 眼睛與表情 ───────────── */
/* m: 0 普通 1 眨眼 2 痛 3 暈 4 開心 5 緊張 */
function eye(c, x, y, m, col, s, big) {
  s = s || 1; c.lineCap = 'round'; c.lineJoin = 'round';
  if (m === 1) { line(c, [x - 2.6 * s, y, x + 2.6 * s, y], INK, 1.8 * s); return; }
  if (m === 2) { const d = big ? 1 : -1; line(c, [x - 2.4 * s * d, y - 2.6 * s, x + 2 * s * d, y, x - 2.4 * s * d, y + 2.6 * s], INK, 1.9 * s); return; }
  if (m === 3) { c.beginPath(); for (let i = 0; i < 14; i++) { const a = i * .75, r = i * .26 * s; c.lineTo(x + cos(a) * r, y + sin(a) * r); } c.strokeStyle = INK; c.lineWidth = 1.3 * s; c.stroke(); return; }
  if (m === 4) { c.beginPath(); c.arc(x, y + 1.4 * s, 2.8 * s, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = INK; c.lineWidth = 2 * s; c.stroke(); return; }
  ell(c, x, y, 2.9 * s, 3.9 * s, 0, INK);
  if (col) ell(c, x + .3 * s, y + .9 * s, 1.9 * s, 2.3 * s, 0, col);
  ell(c, x + .9 * s, y - 1.5 * s, 1.15 * s, 1.35 * s, 0, '#fff'); ell(c, x - .9 * s, y + 1.6 * s, .6 * s, .6 * s, 0, 'rgba(255,255,255,.8)');
}
const blush = (c, x, y, col) => ell(c, x, y, 2.7, 1.7, 0, col || 'rgba(255,110,110,.45)');

/* ───────────── 角色 ─────────────
   每隻定義：毛色、肚子、耳朵、尾巴、花紋、臉 */
const C = [
  { /* 焦糖 石虎 */ fur: '#eaa552', dk: '#c47c34', belly: '#fff1da', limb: '#d98f42', w: 1,
    tail(c, t) { c.save(); c.translate(-8, -8); c.rotate(sin(t * 6) * .16 - .1); path(c, 'M0 2C-10 4-19-1-17-13C-16-18-10-18-10-13C-11-6-6-5 1-5Z', '#eaa552', INK, 2.2); line(c, [-13, -3, -10, -7], '#6d3f1f', 2.4); line(c, [-17, -9, -12, -9], '#6d3f1f', 2.4); c.restore(); },
    ears(c) { path(c, 'M-10-36C-13-46-8-50-4-48C0-46 2-42 2-40Z', '#eaa552', INK, 2.2); path(c, 'M-7-39C-9-45-6-46-4-45C-2-44-1-42 0-41Z', '#6d3f1f'); path(c, 'M9-41C10-47 14-50 17-48C20-46 19-40 17-37Z', '#c47c34', INK, 2.2); },
    mark(c) { path(c, 'M-13-30C-11-33-8-33-7-31C-8-28-11-27-13-28Z', '#6d3f1f'); path(c, 'M-11-24C-9-26-7-25-7-23C-8-21-11-21-12-22Z', '#6d3f1f'); line(c, [-4, -38, -5, -33], '#6d3f1f', 2); line(c, [12, -40, 12.5, -36], '#6d3f1f', 2); path(c, 'M1-42C2-37 1-33 3-31L5.5-31C6-34 5-38 5-42Z', '#fff6e6'); path(c, 'M7-42C7.5-38 7.5-34 8.5-31L11-31C11-35 10-39 9.5-42Z', '#fff6e6'); line(c, [6.2, -42, 7, -33], '#6d3f1f', 1.6); },
    muz(c) { ell(c, 9.5, -22.3, 7.6, 4.9, 0, '#fff6e6'); path(c, 'M8-25L13-25L10.5-22.5Z', '#e4757a'); }, spots(c) { for (const [x, y] of [[-6, -14], [-3, -9], [-7, -8]]) ell(c, x, y, 1.6, 1.2, .5, '#6d3f1f'); }, eyc: '#8fae3a' },
  { /* 黑糖 台灣黑熊 */ fur: '#4a3640', dk: '#33232c', belly: '#4a3640', limb: '#3e2c36', w: 1.14,
    tail(c) { ell(c, -11, -7, 3.6, 3.4, 0, '#4a3640', INK, 2); },
    ears(c) { ell(c, -8, -41, 5.2, 5.2, 0, '#4a3640', INK, 2.2); ell(c, -8, -40.4, 2.6, 2.6, 0, '#8c6758'); ell(c, 14, -41, 4.8, 5, 0, '#33232c', INK, 2.2); },
    mark(c) { /* 毛巾頭帶 */ path(c, 'M-14-34C-6-41 12-42 18-35L18-39C11-46-7-45-14-38Z', '#f7f3ea', INK, 1.8); line(c, [-6, -40.6, -4, -37], '#4aa3c7', 1.7); line(c, [3, -42.4, 4, -38.6], '#4aa3c7', 1.7); line(c, [11, -41.6, 11, -38], '#4aa3c7', 1.7); path(c, 'M-13-36C-18-39-21-37-20-34C-18-34-16-33-14-34Z', '#f7f3ea', INK, 1.8); },
    muz(c) { ell(c, 10.5, -22.5, 7.8, 5.6, 0, '#d8ab7c'); ell(c, 12.6, -25.2, 3, 2, 0, INK); }, spots(c) { path(c, 'M-6-19L1-11L8-19L5.6-19.6L1-14.6L-3.6-19.6Z', '#fbe9c4'); }, eyc: null },
  { /* 蝶豆 台灣藍鵲 */ fur: '#2b2f5c', dk: '#1d2044', belly: '#7fb0f6', limb: '#e8513f', body: '#4a86ea', w: .94, bird: 1,
    tail(c, t) { c.save(); c.translate(-7, -8); c.rotate(sin(t * 3) * .08 + .12); path(c, 'M2-3L-24 3C-28 5-27 9-23 9L2 4Z', '#3b74d8', INK, 2.1); path(c, 'M-20 2.6L-24 3C-28 5-27 9-23 9L-19 8Z', '#fff'); path(c, 'M2-5L-17-7C-21-7-21-3-17-2L2 1Z', '#5f98f4', INK, 2.1); path(c, 'M-13-6.6L-17-7C-21-7-21-3-17-2L-13-1.4Z', '#fff'); c.restore(); },
    ears(c) { path(c, 'M-3-41C-7-48-12-47-13-44C-9-43-8-40-6-38Z', '#2b2f5c', INK, 2); },
    mark(c) { path(c, 'M-13.4-30C-13-37-8-41-3-42C-8-37-9-32-9-26C-9-22-8-19-7-17C-11-19-13.6-24-13.4-30Z', '#dfe9fb'); },
    muz(c, p) { const o = p.blow ? 1.6 : 0; path(c, 'M11-27C16-28 22-25.5 25-22.5C20-21.5 15-21 11-21.5Z', '#f0513c', INK, 1.9); pathd(c, `M11-${22 - o}C15-${21 - o} 19-${20.6 - o} 21-${20 - o}C17-${17 - o} 13-${17 - o} 10-${19 - o}Z`, '#c93424', INK, 1.7); }, spots() {}, eyc: '#f7c531', ex: -1 },
  { /* 梅子 梅花鹿 */ fur: '#cf8450', dk: '#a8622f', belly: '#fff0dc', limb: '#b87040', w: .98,
    tail(c, t) { c.save(); c.translate(-10, -11); c.rotate(sin(t * 6) * .2); path(c, 'M2 3C-4 3-7-1-5-5C-2-7 2-5 3-1Z', '#fffaf0', INK, 2); c.restore(); },
    ears(c) { line(c, [-4, -41, -8, -51], INK, 5.6); line(c, [-6.5, -47, -12, -49], INK, 5); line(c, [-4, -41, -8, -51], '#e9cfa2', 2.6); line(c, [-6.5, -47, -12, -49], '#e9cfa2', 2.4); line(c, [12, -41, 15, -51], INK, 5.6); line(c, [14, -47, 19, -50], INK, 5); line(c, [12, -41, 15, -51], '#e9cfa2', 2.6); line(c, [14, -47, 19, -50], '#e9cfa2', 2.4); path(c, 'M-9-36C-16-40-22-38-22-35C-19-31-13-30-9-31Z', '#cf8450', INK, 2.1); path(c, 'M-11-35C-15-37-18-36.5-19-35C-17-33-14-32.6-11-33Z', '#ffc9c0'); path(c, 'M17-36C21-40 26-39 26-36C24-33 20-31 17-32Z', '#a8622f', INK, 2.1); },
    mark(c) { for (const [x, y, r] of [[-9, -33, 1.9], [-10, -27, 1.6], [-4, -37, 1.6]]) ell(c, x, y, r, r, 0, '#fff4e2'); /* 梅花髮飾 */ for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; ell(c, -5 + cos(a) * 2.9, -42.5 + sin(a) * 2.9, 2.2, 2.2, 0, '#ff8fa8', INK, 1); } ell(c, -5, -42.5, 1.7, 1.7, 0, '#ffe08a'); },
    muz(c) { ell(c, 10.5, -22, 6.8, 4.9, 0, '#fff0dc'); ell(c, 13.4, -24.4, 2.5, 1.9, 0, INK); }, spots(c) { for (const [x, y] of [[-7, -15], [-4, -11], [-8, -9]]) ell(c, x, y, 1.5, 1.5, 0, '#fff4e2'); }, eyc: '#7a4326' },
  { /* 紅豆 穿山甲 */ fur: '#b9774a', dk: '#8a4f2c', belly: '#f4d9b4', limb: '#a5663d', w: 1,
    tail(c, t) { c.save(); c.translate(-7, -5); c.rotate(sin(t * 3) * .07); path(c, 'M3-6C-8-8-18-6-25 1C-27 4-24 6-20 5C-12 3-4 4 3 4Z', '#a5663d', INK, 2.2); for (let i = 0; i < 4; i++) pathd(c, `M${-3 - i * 5}-6C${-6 - i * 5}-3 ${-6 - i * 5} 1 ${-4 - i * 5} 4`, null, '#6f3a1e', 1.5); c.restore(); },
    ears(c) { ell(c, -4, -25, 3.4, 3.8, 0, '#d79a6c', INK, 1.7); },
    mark(c) { path(c, 'M-14-27C-16-38-6-45 4-43C11-42 15-38 16-34C10-36 4-35 0-31C-3-28-6-24-8-18C-11-20-13-23-14-27Z', '#a5663d', INK, 2); for (const d of ['M-12-30C-9-32-6-31-5-28', 'M-9-36C-6-38-3-37-1-33', 'M-3-41C0-42 3-41 5-37', 'M5-42C8-42 10-40 11-36', 'M-13-24C-10-26-8-25-7-22']) path(c, d, null, '#6f3a1e', 1.6); },
    muz(c) { path(c, 'M8-28C14-28 22-24 25-20.5C25-18 22-17.5 19-18C13-18 9-18 6-19Z', '#f4d9b4', INK, 2); ell(c, 23.6, -20.4, 2, 1.6, .3, INK); }, spots(c) { path(c, 'M-9-18C-6-19-4-17-3-14M-10-13C-7-14-5-12-4-9', null, '#6f3a1e', 1.5); }, eyc: null, ex: -1.5, ey: .5 },
  { /* 抹茶 莫氏樹蛙 */ fur: '#7fce50', dk: '#4e9a33', belly: '#f7f6d2', limb: '#68b83f', w: 1.04, frog: 1,
    tail() {}, ears(c, p) { /* 凸眼睛 */ ell(c, -3, -40, 6.6, 6.6, 0, '#7fce50', INK, 2.2); ell(c, 12, -40.5, 6, 6.4, 0, '#69b93f', INK, 2.2); const m = p.eye; if (m === 0 || m === 5) { ell(c, -2, -40.4, 4.3, 4.6, 0, '#fff'); ell(c, 12.6, -40.8, 3.9, 4.5, 0, '#fff'); ell(c, -.9, -40, 2.8, 3.4, 0, '#f26b3a'); ell(c, 13.6, -40.4, 2.6, 3.3, 0, '#f26b3a'); ell(c, -.7, -39.8, 1.6, 2.4, 0, INK); ell(c, 13.8, -40.2, 1.5, 2.3, 0, INK); ell(c, .1, -41.4, 1, 1, 0, '#fff'); ell(c, 14.5, -41.8, 1, 1, 0, '#fff'); } else { eye(c, -2, -40, m, null, 1.05, 1); eye(c, 12.6, -40.4, m, null, 1.05); } },
    mark(c) { ell(c, -8, -30, 1.7, 1.4, 0, '#4e9a33'); ell(c, -10.5, -26, 1.3, 1.1, 0, '#4e9a33'); ell(c, 4, -35.5, 1.5, 1.1, 0, '#4e9a33'); },
    muz(c, p) { ell(c, 4.5, -21, 11, 5.2, 0, '#e9f5b0'); if (!p.blow) path(c, 'M-4-24.5C2-20 10-20 16.5-25', null, INK, 1.9); ell(c, 5, -29, .8, .8, 0, INK); ell(c, 8.6, -29.2, .8, .8, 0, INK); }, spots() {}, eyc: null, noeye: 1 },
  { /* 奶蓋 歐亞水獺 */ fur: '#93705a', dk: '#6e503d', belly: '#fbead0', limb: '#7d5d49', w: 1,
    tail(c, t) { c.save(); c.translate(-7, -5); c.rotate(sin(t * 6) * .12); path(c, 'M3-6C-6-7-15-4-23 3C-25 6-22 8-18 7C-11 4-4 4 3 4Z', '#7d5d49', INK, 2.2); c.restore(); },
    ears(c) { ell(c, -10, -37, 3.9, 3.7, 0, '#93705a', INK, 2); ell(c, -10, -36.6, 1.8, 1.7, 0, '#d9a58b'); ell(c, 16, -37, 3.4, 3.5, 0, '#6e503d', INK, 2); },
    mark(c) { path(c, 'M-12-26C-10-29-3-29 2-28C8-28 14-29 18-27C18-19 11-13.6 3-13.6C-5-13.6-11-18-12-26Z', '#fbead0'); /* 頭上一團奶蓋 */ path(c, 'M-6-41C-9-46-4-49-1-47C1-51 7-50 8-47C12-48 14-44 11-41.6C6-43-1-43-6-41Z', '#fffdf6', INK, 1.8); },
    muz(c) { ell(c, 12, -25.4, 3.2, 2.3, 0, INK); line(c, [17, -21.5, 24, -23], INK, 1); line(c, [17, -19.6, 23.6, -18.4], INK, 1); path(c, 'M12-23C12-20.6 9-19.6 7-20.6M12-23C12-20.6 14.6-19.8 16-20.8', null, INK, 1.4); }, spots() {}, eyc: null },
  { /* 芋圓 大赤鼯鼠 */ fur: '#a1657a', dk: '#7a4760', belly: '#fff0e8', limb: '#8b5268', w: .98, glide: 1,
    tail(c, t) { c.save(); c.translate(-9, -7); c.rotate(sin(t * 3) * .13); path(c, 'M3 2C-7 7-19 2-19-11C-19-24-9-29-6-23C-4-19-9-15-7-9C-5-5 0-5 3-4Z', '#b87b90', INK, 2.2); path(c, 'M-14-6C-15-15-11-21-8-21', null, '#8b5268', 1.7); c.restore(); },
    ears(c) { path(c, 'M-11-36C-15-44-9-47-5-43C-3-41-3-39-3-38Z', '#a1657a', INK, 2.1); path(c, 'M-9-38C-11-42-8-43-6-41Z', '#ffc9c0'); path(c, 'M11-41C13-47 19-46 19-40C19-38 18-36 17-35Z', '#7a4760', INK, 2.1); },
    mark(c) { path(c, 'M-9-27C-8-35-1-37 5-35C11-37 18-34 18.5-27C18-18.6 11-13.6 4-13.6C-3-13.6-9-19-9-27Z', '#fff0e8'); },
    muz(c) { path(c, 'M9-23.4C10-24.6 13-24.6 14-23.4C13.4-21.6 12.4-21 11.5-21C10.6-21 9.6-21.6 9-23.4Z', '#e4757a'); path(c, 'M11.5-21C11.5-19 9-18.4 7.6-19.4M11.5-21C11.5-19 14-18.4 15.2-19.4', null, INK, 1.3); }, spots() {}, eyc: null, es: 1.28 }
];
A.C = C;

/* p: {t,run,air,eye,blow,face,squash,rot,lid,hat,scarf,inv,carry} */
A.char = function (c, ch, p) {
  const d = C[ch], def = PJ.CHARS[ch], t = p.t || 0, run = p.run || 0, air = p.air || 0, w = d.w; p.eye = p.eye || 0;
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  if (p.face < 0) c.scale(-1, 1);
  const q = p.squash || 0; c.scale(1 + q * .22, 1 - q * .2);
  const ph = run ? t * 15 : 0, bob = run ? -abs(sin(ph)) * 2.2 : p.curl ? 0 : sin(t * 3) * .5;
  if (d.back) d.back(c, t, p, bob);
  /* 尾巴 */
  c.save(); c.translate(0, bob); d.tail(c, run ? t * 2.5 : t); c.restore();
  /* 背後的鍋蓋 */
  if (d.shell) { c.save(); c.translate(0, bob + (run ? sin(ph * 2) * .6 : 0)); d.shell(c, p); c.restore(); }
  else if (p.lid !== 0) { c.save(); c.translate(-1 - (w - 1) * 10, bob + (run ? sin(ph * 2) * .6 : 0)); path(c, 'M-7-30C-20-29-23-10-8-5C-4-12-4-23-7-30Z', '#c9d3da', INK, 2.3); path(c, 'M-9-27C-17-25-19-13-10-8C-14-14-14-21-9-27Z', '#eef4f7'); path(c, 'M-7-30C-4-23-4-12-8-5', null, '#8597a3', 1.6); ell(c, -19.6, -18, 3, 3.6, 0, def.col, INK, 1.9); c.restore(); }
  /* 遠側手腳 */
  const l1 = run ? sin(ph) * 6 : 0, l2 = -l1, y1 = run ? Math.max(0, cos(ph)) * -3.4 : 0, y2 = run ? Math.max(0, -cos(ph)) * -3.4 : 0, sp = air ? 2 : 0;
  const leg = (x, y, col) => { if (d.bird || d.legc) { const k = d.legc || '#e8513f'; line(c, [x, -7, x + 1, y - 1.5], INK, 4.2); line(c, [x, -7, x + 1, y - 1.5], k, 2); pathd(c, `M${x - 2} ${y}L${x + 6} ${y}L${x + 1} ${y - 3.4}Z`, k, INK, 1.6); } else { ell(c, x + 1, y - 3, 5.2, 3.7, air ? .5 : 0, col, INK, 2.1); if (d.frog) { ell(c, x + 5.4, y - 1.6, 1.5, 1.3, 0, '#f2a14a'); ell(c, x + 2.6, y - 1, 1.4, 1.1, 0, '#f2a14a'); } } };
  leg(5 * w + l2 * .8 + sp, y2 - sp, mix(d.limb, '#000000', .18));
  c.translate(0, bob);
  /* 飛膜 */
  if (d.glide && air) path(c, 'M-9-18C-22-16-22-6-13-3L12-3C20-6 20-15 12-18Z', '#c68fa4', INK, 2);
  /* 身體 */
  const by = -12.5, body = d.body || d.fur; ell(c, 0, by, 10.6 * w, 10.4, 0, body, INK, 2.3);
  c.save(); c.beginPath(); c.ellipse(0, by, 9.6 * w, 9.4, 0, 0, TAU); c.clip(); ell(c, 4, by + 2, 7 * w, 8.6, 0, d.belly); ell(c, -8, by + 7, 13, 6, 0, 'rgba(40,16,40,.16)'); d.spots(c); c.restore();
  /* 圍兜：角色代表色 */
  pathd(c, `M${-9 * w}-19C-4-15 6-15 ${10 * w}-19L${9.4 * w}-15.5C5-12-4-12 ${-9.6 * w}-15.5Z`, def.col, INK, 1.7); pathd(c, `M${-8 * w}-16C-12-14-13-10-11-8C-9-9-7-12-6-14Z`, def.col, INK, 1.6);
  /* 近側腳 */
  c.translate(0, -bob); leg(-4.5 * w + l1 * .8 - sp, y1, d.limb); c.translate(0, bob);
  /* 頭 */
  c.save(); const tilt = p.blow ? -.05 : p.tilt || 0; c.translate(0, -14); c.rotate(tilt + (air ? air * .06 : 0)); c.translate(0, 14); const puff = p.blow ? 1 : 0;
  if (d.frog) { ell(c, 3.5, -27, 16.4 + puff, 12.4, 0, d.fur, INK, 2.4); d.ears(c, p); } else { d.ears(c, p); ell(c, 2.5, -28.5, 16 + puff * .6, 14.4, 0, d.fur, INK, 2.4); }
  c.save(); c.beginPath(); if (d.frog) c.ellipse(3.5, -27, 15.3, 11.3, 0, 0, TAU); else c.ellipse(2.5, -28.5, 15, 13.4, 0, 0, TAU); c.clip(); ell(c, -4, -14, 20, 7.5, 0, 'rgba(40,16,40,.15)'); ell(c, -5, -38, 7, 3.4, -.5, 'rgba(255,255,255,.2)'); c.restore();
  d.mark(c);
  if (d.bird) { ell(c, 6, -30, d.ringr || 4.8, (d.ringr || 4.8) + .6, 0, d.ring || '#fff8e0'); }
  d.muz(c, p);
  if (!d.noeye) { const ex = d.ex || 0, ey = d.ey || 0, s = d.es || 1; if (d.bird) { eye(c, 6.2, -30, p.eye, p.eye ? null : d.eyc, 1.08, 1); } else { eye(c, 4 + ex, -29.5 + ey, p.eye, d.eyc, s, 1); eye(c, 14.4 + ex * .6, -29.6 + ey, p.eye, d.eyc, s * .92); } }
  if (!d.bird && !d.noblush && ch !== 4) { blush(c, d.frog ? -5 : .4, d.frog ? -24 : -23.4); if (!d.frog) ell(c, 15.4, -23.2, 1.9, 1.5, 0, 'rgba(255,110,110,.34)'); }
  if (p.eye === 5) { path(c, 'M-9-38C-12-34-12-31-9.6-31C-7.4-31-7.4-34-9-38Z', '#a9e4ff', INK, 1.2); }
  if (d.over) d.over(c, t, p);
  if (p.hat) A.hat(c, p.hat, ch);
  c.restore();
  /* 吸管 */
  const mx = d.mx || (d.bird ? 22 : ch === 4 ? 23 : 15), my = d.my || (d.bird ? -21 : ch === 4 ? -19 : d.frog ? -22 : -20), hand = d.hand || (d.bird ? '#4a86ea' : d.limb);
  if (p.blow && mx > 24) { line(c, [9, -10, mx - 6, my + 5], INK, 7); line(c, [9, -10, mx - 6, my + 5], hand, 3.2); }
  if (p.blow) { straw(c, mx - 1, my, mx + 13, my + .5, def.col); ell(c, mx - 4, my + 5, 3.8, 3.4, 0, hand, INK, 1.9); }
  else if (!p.curl) { const s = run ? sin(ph) * 2.4 : 0; straw(c, 7 + s, -6, 13 + s, -21, def.col); ell(c, 8.6 + s, -10.4, 3.9, 3.5, 0, hand, INK, 1.9); }
  c.restore();
};
function straw(c, x0, y0, x1, y1, col) { c.lineCap = 'butt'; line(c, [x0, y0, x1, y1], INK, 7.4); line(c, [x0, y0, x1, y1], '#fffaf0', 4.2); const n = 4; for (let i = 0; i < n; i++) { const a = (i + .1) / n, b = (i + .55) / n; line(c, [x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b], col, 4.2); } c.lineCap = 'round'; }

/* 角色動畫圖集：同一個姿勢只畫一次，之後直接貼圖，舊手機也跑得動 */
const AT = {}, BW = 104, BH = 96, OX = 52, OY = 80; let atN = 0;
A.charS = function (c, ch, p, s) {
  const hat = p.hat || 0, k0 = ch + '|' + hat + '|' + s.toFixed(2); let a = AT[k0];
  if (!a) { if (atN >= 14) { for (const k in AT) delete AT[k]; atN = 0; } a = AT[k0] = { cv: canvas(BW * s * 8, BH * s * 6), m: {}, n: 0 }; a.c = a.cv.getContext('2d'); atN++; }
  const run = p.run ? 1 : 0, w = run ? 15 : 3, n = run ? 10 : p.air ? 3 : p.curl ? 4 : 12, f = ((((p.t || 0) * w / TAU) % 1 + 1) % 1 * n) | 0, key = w + '.' + f + '.' + (p.air || 0) + '.' + (p.eye || 0) + '.' + (p.blow ? 1 : 0) + (p.curl ? 1 : 0) + (p.lid === 0 ? 0 : 1); let i = a.m[key];
  const cw = Math.floor(BW * s), chh = Math.floor(BH * s);
  if (i === undefined) { if (a.n >= 48) { a.m = {}; a.n = 0; } i = a.m[key] = a.n++; const q = a.c; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect((i % 8) * cw, ((i / 8) | 0) * chh, cw, chh); q.save(); q.beginPath(); q.rect((i % 8) * cw, ((i / 8) | 0) * chh, cw, chh); q.clip(); q.setTransform(s, 0, 0, s, (i % 8) * cw + OX * s, ((i / 8) | 0) * chh + OY * s); A.char(q, ch, { t: (f + .5) / n * TAU / w, run, air: p.air, eye: p.eye, blow: p.blow, curl: p.curl, lid: p.lid, hat, face: 1 }); q.restore(); }
  c.save(); if (p.face < 0) c.scale(-1, 1); if (p.squash) c.scale(1 + p.squash * .22, 1 - p.squash * .2); c.drawImage(a.cv, (i % 8) * cw, ((i / 8) | 0) * chh, cw, chh, -OX, -OY, cw / s, chh / s); c.restore();
};
/* 光暈也用貼圖 */
const GL = {}; A.glowS = (c, x, y, r, col, al) => { let g = GL[col]; if (!g) { g = GL[col] = canvas(64, 64); const q = g.getContext('2d'), z = q.createRadialGradient(32, 32, 0, 32, 32, 32); z.addColorStop(0, col); z.addColorStop(1, rgba(col, 0)); q.fillStyle = z; q.fillRect(0, 0, 64, 64); } const o = c.globalAlpha; c.globalAlpha = o * al; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = o; };

/* ── 帽子：原點在頭頂附近 ── */
A.hat = function (c, id, ch) {
  c.save(); const lift = ch === 5 ? -4 : ch === 6 ? -3 : C[ch] && C[ch].lift || 0; c.translate(2.5, -40 + lift);
  switch (id) {
    case 1: path(c, 'M-13 2C-12-10-2-18 6-15C14-13 18-6 21-1C17-1 15-3 13-4C12-1 11 1 11 2Z', '#d8332f', INK, 2.1); rr(c, -15, -1, 29, 6, 3, '#fffaf0', INK, 2); ell(c, 20.5, 0, 3.8, 3.8, 0, '#fffaf0', INK, 1.9); break;
    case 2: path(c, 'M-20 5C-12-1-3-13 1-14C5-13 14-1 22 5C12 9-10 9-20 5Z', '#e3c078', INK, 2.2); path(c, 'M-11 4C-4 0 0-7 1-13M13 4C6 0 2-7 1-13M1-13L1 7', null, '#b08a45', 1.4); path(c, 'M-15 3C-5 6 7 6 17 3', null, '#b08a45', 1.4); break;
    case 3: path(c, 'M-15 1C-17-5-9-9-3-7C2-11 12-9 14-4C19-2 18 5 11 5C4 8-13 7-15 1Z', '#fffdf5', INK, 2.1); ell(c, 1, -3, 5.6, 4.6, 0, '#ffc02e', '#d98c10', 1.4); ell(c, -.6, -4.6, 1.7, 1.2, -.4, '#fff2bf'); break;
    case 4: path(c, 'M-10 1C-18-4-15-14-7-14C-5-20 7-20 9-14C17-14 20-4 12 1Z', '#fffdf6', INK, 2.1); rr(c, -11, -1, 24, 7, 2, '#f1ece0', INK, 2); line(c, [-4, -1, -4, -6], '#cfc7b6', 1.5); line(c, [5, -1, 5, -6], '#cfc7b6', 1.5); break;
    case 5: path(c, 'M-15 4C-17-12-6-18 1-18C10-18 19-11 17 4Z', '#3fae5a', INK, 2.2); path(c, 'M-7 4C-9-7-5-15-1-18M8 4C10-7 6-15 3-18', null, '#1f6e38', 3); path(c, 'M-16 3L23 3C22 7 14 7 8 7L-15 7Z', '#2b8a45', INK, 2); ell(c, -8, -8, 2.4, 3.6, .5, 'rgba(255,255,255,.5)'); break;
    case 6: c.rotate(-.14); path(c, 'M-20 3C-20-2-10-4 2-4C14-4 23-1 23 3C23 7 12 8 2 8C-10 8-20 7-20 3Z', '#fffdf6', INK, 2.1); path(c, 'M-20 3C-10 6 12 6 23 3C23 7 12 8 2 8C-10 8-20 7-20 3Z', '#2f7fd6'); path(c, 'M-6 1C-6-9 8-13 13-8C15-6 15-2 14 1C10-3 0-4-6 1Z', '#2f7fd6', INK, 2.1); break;
    case 7: path(c, 'M-9-19L12-19L9 5L-6 5Z', '#e7c39a', INK, 2.1); path(c, 'M-8.4-14L11.4-14L9 5L-6 5Z', '#c98f5a'); for (const [x, y] of [[-3, 2], [1, 3], [5, 1.6], [-1, -1], [3.6, -1.6]]) ell(c, x, y, 1.9, 1.9, 0, '#4a2a22'); path(c, 'M-11-19C-8-25 11-25 14-19Z', '#fffdf6', INK, 2); line(c, [3, -22, 7, -31], INK, 5); line(c, [3, -22, 7, -31], '#ff7f9c', 2.6); break;
    case 8: path(c, 'M-15 4C-17-5-7-14 1-17C9-14 19-5 17 4C10 8-8 8-15 4Z', '#fff6e8', INK, 2.1); path(c, 'M1-17C-3-9-8-4-12 0M1-17C0-9-2-3-3 3M1-17C3-9 6-3 7 3M1-17C6-10 11-5 14 0', null, '#d9bd98', 1.6); ell(c, 1, -17, 2.4, 2, 0, '#fff6e8', INK, 1.5); break;
    case 9: path(c, 'M1-12C-4-20-12-22-13-20C-10-16-8-14-5-10C-3-22 1-28 3-28C5-28 7-20 7-10C10-14 13-16 16-20C15-22 7-20 1-12Z', '#5fae3a', INK, 2); path(c, 'M-11 4C-13-5-7-12 1-12C9-12 15-5 13 4C8 8-6 8-11 4Z', '#f6b62c', INK, 2.1); path(c, 'M-9-2L4 6M-5-8L11 3M11-2L-2 6M7-8L-9 3', null, '#c57f12', 1.3); break;
    case 10: path(c, 'M-10-24L12-24L15-2C8 2-6 2-13-2Z', '#ffd27a', INK, 2.1); path(c, 'M-5-23C-6-14-6-7-6-1M7-23C8-14 8-7 8-1', null, '#e39a35', 1.4); path(c, 'M-2-3C-3-9 1-10 1-14C4-10 5-7 4-3Z', '#ff7a3a'); break;
    case 11: path(c, 'M-13 3L-17-14L-7-6L1-19L9-6L19-14L15 3Z', '#ffcc33', INK, 2.2); rr(c, -13, 0, 28, 6, 2, '#ffb11f', INK, 2); ell(c, 1, 3, 2.6, 2.4, 0, '#ff5a5f', INK, 1.2); ell(c, -8, 3, 1.8, 1.8, 0, '#46c7c7'); ell(c, 10, 3, 1.8, 1.8, 0, '#46c7c7'); for (const [x, y] of [[-17, -14], [1, -19], [19, -14]]) ell(c, x, y, 2.6, 2.6, 0, '#fff4c4', INK, 1.5); break;
  }
  c.restore();
};

/* 小燈籠（出局後） */
A.ghost = function (c, ch, t, face) {
  const d = PJ.CHARS[ch]; c.save(); c.translate(0, -18 + sin(t * 3) * 2.5); c.globalAlpha *= .86; const g = c.createRadialGradient(0, 0, 4, 0, 0, 36); g.addColorStop(0, rgba(d.col, .5)); g.addColorStop(1, rgba(d.col, 0)); c.fillStyle = g; c.fillRect(-36, -36, 72, 72);
  line(c, [0, 12, sin(t * 4) * 3, 22], '#d8332f', 2.4); rr(c, -6, -17, 12, 5, 2, '#4b2f28', INK, 1.8); rr(c, -5, 10, 10, 4, 2, '#4b2f28', INK, 1.8); ell(c, 0, -1.5, 15, 12.6, 0, d.col, INK, 2.2); path(c, 'M-6-13C-10-6-10 3-6 10M6-13C10-6 10 3 6 10M0-14L0 11', null, rgba('#2a1a2b', .22), 1.6); ell(c, 0, -1.5, 9, 8.6, 0, 'rgba(255,244,196,.75)'); eye(c, -3.4 + face * 1.6, -2, 0, null, .8); eye(c, 4 + face * 1.6, -2, 0, null, .8); c.restore();
};

/* ───────────── 奶泡 ───────────── */
const sprites = {};
A.sprite = (key, w, h, s, draw) => { const k = key + '@' + s; if (sprites[k]) return sprites[k]; const cv = canvas(w * s, h * s), c = cv.getContext('2d'); c.scale(s, s); c.translate(w / 2, h / 2); draw(c); cv.lw = w; cv.lh = h; return sprites[k] = cv; };
A.clearSprites = () => { for (const k in sprites) delete sprites[k]; };
A.bubble = (ch, s, team) => A.sprite('b' + ch + (team || ''), 44, 44, s, c => {
  const col = PJ.CHARS[ch].col, r = 16; const g = c.createRadialGradient(-5, -6, 2, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,.72)'); g.addColorStop(.55, rgba(mix(col, '#ffffff', .5), .46)); g.addColorStop(1, rgba(col, .74)); ell(c, 0, 0, r, r, 0, g, team || rgba(mix(col, '#2a1a2b', .35), .95), 2.2);
  c.beginPath(); c.arc(0, 0, 12.4, 3.5, 4.6); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.8; c.lineCap = 'round'; c.stroke(); ell(c, -9.6, 3.6, 1.6, 1.6, 0, 'rgba(255,255,255,.9)'); c.beginPath(); c.arc(0, 0, 12.6, .3, 1.2); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.stroke(); for (const [x, y, q] of [[4, 6, 2], [7.4, 2.4, 1.3], [1, 9, 1.2]]) ell(c, x, y, q, q, 0, 'rgba(255,255,255,.42)');
});
A.bigBubble = (c, x, y, r, col, t, prog, warn) => {
  c.save(); c.translate(x, y); const w = 1 + sin(t * 6) * .025; c.scale(w, 2 - w); const g = c.createRadialGradient(-r * .3, -r * .35, r * .15, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(.6, rgba(mix(col, '#ffffff', .55), .2)); g.addColorStop(1, rgba(col, .56)); ell(c, 0, 0, r, r, 0, g, mix(col, '#2a1a2b', .3), 2.4);
  c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r * .8, 3.45, 4.55); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = r * .15; c.stroke(); ell(c, -r * .66, r * .3, r * .08, r * .08, 0, 'rgba(255,255,255,.9)'); c.restore();
  if (prog !== undefined) { c.beginPath(); c.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, prog)); c.strokeStyle = INK; c.lineWidth = 6.5; c.lineCap = 'round'; c.stroke(); c.strokeStyle = warn || '#ffe066'; c.lineWidth = 3.6; c.stroke(); }
};
A.pearl = (c, x, y, r, a) => { c.save(); c.translate(x, y); ell(c, 0, 0, r, r, 0, '#3a2020', INK, 2.2); c.rotate(a); pathd(c, `M${-r * .5} ${r * .1}C${-r * .2} ${r * .55} ${r * .4} ${r * .5} ${r * .55} 0`, null, '#6d4136', r * .16); ell(c, r * .2, -r * .15, r * .16, r * .16, 0, '#6d4136'); c.rotate(-a); ell(c, -r * .36, -r * .42, r * .3, r * .19, -.7, 'rgba(255,255,255,.82)'); ell(c, r * .38, r * .42, r * .22, r * .1, -.7, 'rgba(255,190,150,.4)'); c.restore(); };

/* ───────────── 道具圖示（中心為原點，約 26px） ───────────── */
A.icon = function (c, k, f) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  switch (k) {
    case 0: ell(c, 0, 0, 10, 10.6, 0, '#ffc93c', INK, 2.2); ell(c, 0, 0, 6.8, 7.4, 0, '#ffe08a', '#e09a1c', 1.4); rr(c, -2.2, -2.8, 4.4, 5.4, .6, '#c57f12'); break;
    case 1: path(c, 'M-7-7L8-7L5.6 12L-4.6 12Z', '#ffb56b', INK, 2.1); path(c, 'M-6.4-2C-2-4 3 0 7.4-2L5.6 12L-4.6 12Z', '#ff8f4a'); path(c, 'M-9-7C-7-12 8-12 10-7Z', '#fffaf0', INK, 2); straw(c, 2, -9, 6, -15, '#5fb85a'); path(c, 'M-2 2C1 0 4 3 2 6C0 8-3 6-2 2Z', '#ffd9a0'); break;
    case 2: straw(c, -7, 11, -3, -12, '#ff5a5f'); straw(c, 0, 12, 1, -13, '#2f9bff'); straw(c, 7, 11, 6, -12, '#ffc21a'); break;
    case 3: path(c, 'M-9-6C-4-9 4-9 9-6C12 3 9 12 0 12C-9 12-12 3-9-6Z', 'rgba(255,255,255,.75)', INK, 2.1); path(c, 'M-10-1C-4-3 4 1 10-1C11 7 7 11 0 11C-7 11-11 7-10-1Z', '#b4452c'); rr(c, -5, 1, 5, 5, 1, 'rgba(255,255,255,.55)'); rr(c, 1.6, 3.4, 4.6, 4.6, 1, 'rgba(255,255,255,.5)'); path(c, 'M-9-6C-6-11 6-11 9-6', null, '#e8404a', 3); straw(c, 2, -7, 5, -15, '#ff7f9c'); break;
    case 4: path(c, 'M-11-3C-12-11-2-14 5-11C13-10 13-1 10 5C7 12-4 13-8 8C-13 6-11 1-11-3Z', '#e09a3e', INK, 2.2); path(c, 'M-8-3C-8-8-1-10 4-8C9-7 9-1 7 3', null, '#f5c878', 2.4); for (const [x, y] of [[-4, 2], [1, -3], [4, 5], [-1, 7], [6, 0], [-6, -4]]) ell(c, x, y, 1.1, 1.1, 0, '#9c5a1c'); break;
    case 5: line(c, [-9, 13, 8, -13], INK, 4); line(c, [-9, 13, 8, -13], '#e9cfa2', 2); for (const [x, y] of [[-4, 5.4], [0, -.6], [4.4, -7]]) { ell(c, x, y, 5.6, 5.6, 0, '#e3262e', INK, 2); ell(c, x - 1.6, y - 2, 1.7, 1.2, -.6, '#ffd3d0'); } break;
    case 6: A.pearl(c, 0, 0, 10.5, .5); break;
    case 7: path(c, 'M-6-4C-7-7-3-7-3-10L3-10C3-7 7-7 6-4L6 10C6 13-6 13-6 10Z', '#e3262e', INK, 2.1); rr(c, -3.6, -14, 7.2, 5, 1.4, '#43a047', INK, 1.9); rr(c, -6, -1, 12, 8, 0, '#fff3df', INK, 1.3); path(c, 'M-2.4 4C-1 0 3 1 3.4 4.6C1 5.6-1 5.4-2.4 4Z', '#e3262e'); break;
    case 8: rr(c, -9, -8, 18, 15, 3, '#c98a35', INK, 2.1); rr(c, -7, -7, 14, 5, 2, '#eab55a'); path(c, 'M-10-7C-7-13-2-9 0-12C3-9 8-13 10-7C6-5-6-5-10-7Z', '#dfe8a3', INK, 1.8); path(c, 'M-7 9C-5 11-9 12-7 14M0 9C2 11-2 12 0 14M7 9C9 11 5 12 7 14', null, '#8bbf3f', 1.9); break;
    case 9: path(c, 'M-11 1C-10-9-4-13 0-13C5-13 11-8 11 1Z', '#e8fbff', INK, 2.1); path(c, 'M-7-3C-5-10-1-12 3-11C6-9 5-5 2-4C1-1-3 0-7-3Z', '#ff6f91'); path(c, 'M-12 1L12 1C11 9 6 12 0 12C-6 12-11 9-12 1Z', '#6ec6ea', INK, 2.1); path(c, 'M-8 5C-3 8 3 8 8 5', null, '#fff', 1.6); break;
    case 10: c.rotate(.6); line(c, [0, 4, 0, 15], INK, 3.6); line(c, [0, 4, 0, 15], '#d9b06a', 1.8); rr(c, -5, -8, 10, 13, 2, '#ff5a5f', INK, 2.1); rr(c, -5, -4, 10, 3.6, 0, '#ffd23c'); path(c, 'M-6-7L0-15L6-7Z', '#2f9bff', INK, 2); break;
    case 11: path(c, 'M-12 6C-13-3-6-9 0-9C7-9 13-3 12 6C8 9-8 9-12 6Z', '#fff5f2', INK, 2.1); path(c, 'M-9 3C-9-3-4-6 0-6', null, '#fff', 2.4); path(c, 'M-12 6C-6 8 6 8 12 6C8 10-8 10-12 6Z', '#f3b9c4'); ell(c, -3.4, 1, 1.2, 1.6, 0, INK); ell(c, 3.4, 1, 1.2, 1.6, 0, INK); break;
    case 12: rr(c, -11, -11, 22, 22, 3, '#f0453a', INK, 2.2); for (let i = 0; i < 9; i++) { const x = -6.4 + (i % 3) * 6.4, y = -6.4 + ((i / 3) | 0) * 6.4; ell(c, x, y, 2.5, 2.5, 0, i === 4 ? INK : ['#ffd23c', '#fff3df', '#6fd3e0'][i % 3], INK, 1.1); } break;
    case 13: c.rotate(-.7); path(c, 'M-3.4-2L3.4-2L2.2 13L-2.2 13Z', '#4b5563', INK, 2); ell(c, 0, -6.4, 6.6, 7, 0, '#cfd8dc', INK, 2.1); path(c, 'M-5-9L5-4M-5-4L5-9M0-13L0 0', null, '#8597a3', 1.2); rr(c, -5, -2.6, 10, 3.4, 1, '#ffc93c', INK, 1.6); break;
    case 14: food(c, f | 0); break;
  }
  c.restore();
};
function food(c, f) {
  switch (f) {
    case 0: c.rotate(.5); line(c, [0, 6, 0, 15], INK, 4); line(c, [0, 6, 0, 15], '#e9cfa2', 2); rr(c, -5.4, -12, 10.8, 20, 5.4, '#ffc93c', INK, 2.1); for (let y = -8; y < 6; y += 4) line(c, [-4, y, 4, y], '#c9741c', 1.4); line(c, [0, -11, 0, 7], '#e09a1c', 1.2); break;
    case 1: ell(c, 0, 1, 12, 10, 0, '#e8bf74', INK, 2.1); for (const [x, y] of [[-5, -2], [3, -4], [5, 3], [-3, 5], [0, 0]]) line(c, [x, y, x + 2.4, y + 1], '#4f9a3a', 2); ell(c, -5, 4, 2, 1.4, 0, '#b97a30'); break;
    case 2: for (const [x, y] of [[-6, 5], [6, 5], [0, -5]]) { ell(c, x, y, 6.6, 6.6, 0, x < 0 ? '#b07ae0' : '#ffb84d', INK, 2); ell(c, x - 2, y - 2, 1.8, 1.3, -.5, 'rgba(255,255,255,.7)'); } break;
    case 3: rr(c, -11, -4, 22, 11, 5, '#e2a14e', INK, 2.1); rr(c, -11, -1, 22, 5, 0, '#6b2d1e'); path(c, 'M-10-3C-8-9 8-9 10-3Z', '#f3c47c', INK, 2); break;
    case 4: path(c, 'M-10 1C-9-8-4-12 0-12C5-12 10-7 10 1Z', '#fff6d8', INK, 2.1); rr(c, -5, -7, 6, 6, 1.4, '#ffab1a', INK, 1.4); rr(c, 1, -5, 6, 6, 1.4, '#ffbf3c', INK, 1.4); path(c, 'M-12 1L12 1C11 9 6 12 0 12C-6 12-11 9-12 1Z', '#ff8f6b', INK, 2.1); break;
    case 5: path(c, 'M-8-3L8-3L5 13L-5 13Z', '#fff3df', INK, 2.1); line(c, [-5.6, 2, 6, 2], '#e3262e', 2); for (const [x, y] of [[-5, -5], [1, -8], [6, -4], [-1, -3]]) ell(c, x, y, 4.2, 3.6, 0, '#d98f35', INK, 1.7); path(c, 'M3-10C6-12 8-9 5-7Z', '#4f9a3a'); break;
    case 6: ell(c, 0, 4, 12, 6.6, 0, '#e4f1f5', INK, 2.1); ell(c, 0, 1, 11, 5, 0, '#f6e6b8', INK, 1.7); for (const [x, y] of [[-5, 0], [1, -2], [5, 1]]) ell(c, x, y, 3.6, 3.4, 0, '#fffaf0', INK, 1.5); line(c, [-1, 2, 2, 3], '#4f9a3a', 1.7); break;
    default: ell(c, 0, 2, 13, 9, 0, '#f7efe2', INK, 2.1); path(c, 'M-9 1C-8-6 4-8 9-2C10 4 2 8-5 6C-9 5-10 3-9 1Z', '#f3cf73', '#b97a30', 1.4); for (const [x, y] of [[-3, 0], [3, 2], [1, -3]]) ell(c, x, y, 2.4, 1.9, 0, '#8d9aa0', INK, 1.1); path(c, 'M-7 3C-2 0 3 6 8 1', null, '#e2542c', 2.4);
  }
}
A.iconSprite = (k, f, s) => A.sprite('i' + k + '_' + f, 36, 38, s, c => A.icon(c, k, f));
A.iconCanvas = (k, px, f) => { const d = Math.min(3, (G.devicePixelRatio || 1) * 1.0), cv = canvas(px * d, px * d), c = cv.getContext('2d'); c.scale(px * d / 36, px * d / 36); c.translate(18, 18.5); A.icon(c, k, f || 0); cv.style.width = cv.style.height = px + 'px'; return cv; };

/* ───────────── 怪物 ───────────── */
const angry = (c, x1, x2, y, s) => { line(c, [x1 - 3 * s, y - 2.4 * s, x1 + 2.4 * s, y], INK, 1.9 * s); line(c, [x2 + 3 * s, y - 2.4 * s, x2 - 2.4 * s, y], INK, 1.9 * s); };
A.mob = function (c, b, t) {
  const k = b.k, m = b.st === 1 || b.st === 2 ? (b.st === 2 ? 3 : 5) : b.stun > 20 ? 3 : 0, an = b.ang || (k === 3 && b.a), T0 = t + b.id * .37; c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; if (b.face < 0 && k !== 9) c.scale(-1, 1);
  const wk = b.on && b.st === 0 && abs(b.vx) > .2 ? sin(T0 * 13) : 0;
  switch (k) {
    case 1: {
      ell(c, -6 + wk * 2, -1.6, 4, 2.6, 0, '#7a4218', INK, 1.8); ell(c, 6 - wk * 2, -1.6, 4, 2.6, 0, '#7a4218', INK, 1.8); c.rotate(wk * .06); rr(c, -14, -26, 28, 24, 5, '#cf9238', INK, 2.3); path(c, 'M-11-24L11-24L13-17C5-15-5-15-13-17Z', '#efc062'); path(c, 'M-14-9C-9-6-7-11-2-8C3-5 6-10 14-8L14-6C14-3 12-2 10-2L-10-2C-13-2-14-4-14-6Z', '#8c4a1d'); path(c, 'M-11-25C-9-31-4-27-1-30C3-27 8-31 11-25C6-23-6-23-11-25Z', '#e3ecac', INK, 1.8); path(c, 'M-5-27C-3-26-1-27 1-26M5-28L7-26', null, '#e2542c', 1.5);
      eye(c, 0, -15.5, m, null, .95, 1); eye(c, 8.4, -15.5, m, null, .9); if (an) angry(c, 0, 8.4, -20, .9); path(c, 'M2-10C4-9 6-9 7.4-10', null, INK, 1.6); for (let i = 0; i < 2; i++) { const y = ((t * 14 + i * 9) % 18); c.globalAlpha = .75 * (1 - y / 18); path(c, 'M0 0C3-3-3-5 0-9', null, '#9fd04a', 2.2); c.translate(0, 0); c.save(); c.translate(-7 + i * 12, -31 - y); path(c, 'M0 0C3-3-3-5 0-9', null, '#9fd04a', 2.2); c.restore(); } c.globalAlpha = 1; break; }
    case 2: {
      const q = b.on ? .12 + .05 * sin(T0 * 6) : -.1; c.scale(1 + q, 1 - q); path(c, 'M-15-4C-17-14-8-20-1-26C1-28 3-26 4-24C10-19 17-13 15-4C11 1-11 1-15-4Z', '#fff3df', INK, 2.3); path(c, 'M1-25C-4-19-9-16-12-12M1-25C-1-18-3-16-4-13M1-25C3-19 5-16 6-13M1-25C6-19 10-16 13-12', null, '#dcbf98', 1.7); path(c, 'M-13-3C-8 0 8 0 13-3', null, '#e5cda9', 2.4); eye(c, 1, -8, m === 0 ? (an ? 0 : 4) : m, null, .85, 1); eye(c, 9.6, -8, m === 0 ? (an ? 0 : 4) : m, null, .8); if (an) angry(c, 1, 9.6, -12, .8); blush(c, -4, -4.6); blush(c, 13, -5); c.save(); c.globalAlpha = .6; const y = (t * 12 + b.id * 5) % 14; ell(c, 3 + sin(t * 3) * 2, -31 - y, 3 + y * .15, 2.4 + y * .1, 0, `rgba(255,255,255,${.8 - y / 18})`); c.restore(); break; }
    case 3: {
      const ch = b.a === 2, wu = b.a === 1; if (wu) c.translate(sin(t * 60) * 1.6, 0); ell(c, -4 + (ch ? sin(t * 30) * 4 : wk * 2), -1.6, 3.6, 2.4, 0, '#8c1512', INK, 1.7); ell(c, 5 - (ch ? sin(t * 30) * 4 : wk * 2), -1.6, 3.6, 2.4, 0, '#8c1512', INK, 1.7); c.save(); c.translate(0, -3); c.rotate(ch ? .42 : wk * .05); path(c, 'M-9-20C-11-31-3-35 3-34C10-33 13-27 11-18C9-7 2 0-8 1C-12 1-12-2-9-4C-6-8-8-13-9-20Z', '#e5322d', INK, 2.3); path(c, 'M-6-22C-7-28-2-31 1-31', null, '#ff8a7a', 2.6); path(c, 'M-10-29C-9-36-1-37 3-36C8-36 12-32 12-28C8-30 6-28 4-30C2-28-1-30-3-28C-5-30-8-28-10-29Z', '#4aa53c', INK, 2); line(c, [1, -36, -3, -43], INK, 5); line(c, [1, -36, -3, -43], '#4aa53c', 2.6); eye(c, 1, -20, m, '#ffdf3c', .95, 1); eye(c, 8.6, -20, m, '#ffdf3c', .88); if (m === 0) angry(c, 1, 8.6, -25, 1); path(c, wu || ch ? 'M1-12C4-15 7-15 9-12C7-10 3-10 1-12Z' : 'M2-13C4-14 6-14 8-13', wu || ch ? '#fff' : null, INK, 1.6); c.restore(); break; }
    case 4: {
      const y = sin(T0 * 2.4) * 2; c.translate(0, y); const g = c.createRadialGradient(0, -18, 3, 0, -18, 34); g.addColorStop(0, 'rgba(255,190,80,.5)'); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.fillRect(-34, -52, 68, 68); pathd(c, `M-7-3C-6 4-10 5-8 11C-3 8-2 4 0 7C2 10 5 8 6 4C8 6 10 3 8-3Z`, 'rgba(255,240,205,.85)', INK, 1.8); path(c, 'M-10-36C-6-39 6-39 10-36L15-6C8-2-8-2-15-6Z', '#ffcf73', INK, 2.3); path(c, 'M-4-38C-6-26-6-14-7-3.4M4-38C6-26 6-14 7-3.4', null, '#e79a35', 1.5); path(c, 'M-12-9C-6-6 6-6 13-9L14-6C8-2-8-2-14-6Z', '#e8513f'); pathd(c, `M-3-8C-6-14 0-16 0-${21 + sin(t * 20) * 1.5}C4-16 6-13 3-8Z`, 'rgba(255,120,50,.55)'); eye(c, 1, -23, m, null, 1, 1); eye(c, 9, -23, m, null, .9); if (an) angry(c, 1, 9, -28, 1); ell(c, 5, -16, 2, an ? 2.6 : 1.6, 0, INK); break; }
    case 5: {
      ell(c, -5 + wk * 2, -1.4, 3.8, 2.4, 0, '#3f86ad', INK, 1.7); ell(c, 6 - wk * 2, -1.4, 3.8, 2.4, 0, '#3f86ad', INK, 1.7); if (b.a) c.rotate(-.12); path(c, 'M-13-12C-14-22-7-31 0-33C8-31 15-22 14-12Z', '#e4faff', INK, 2.3); path(c, 'M-8-19C-8-26-2-31 1-31C7-29 10-24 9-20C6-17 4-21 1-19C-2-16-5-16-8-19Z', '#ff7fa0'); ell(c, 1, -34, 3.4, 3.2, 0, '#e3262e', INK, 1.7); path(c, 'M-15-13L15-13C14-5 9-2 0-2C-9-2-14-5-15-13Z', '#67bfe6', INK, 2.3); path(c, 'M-11-5.6C-5-3 5-3 11-5.6', null, '#fff', 1.7); eye(c, 1, -15, m, null, .95, 1); eye(c, 9, -15, m, null, .88); if (an || b.a) angry(c, 1, 9, -20, .9); path(c, 'M3-8.4C5-7 7-7 8-8.4', null, INK, 1.5); break; }
    case 6: {
      const y = sin(T0 * 3) * 1.6; c.translate(0, y); line(c, [0, 8, 0, -44], INK, 4.6); line(c, [0, 8, 0, -44], '#dcb878', 2.4); for (let i = 0; i < 5; i++) { const x = -9 + i * 4.5, s = sin(T0 * 5 + i) * 2.6; pathd(c, `M${x}-10C${x + s}-5 ${x - s}-1 ${x + s * .6} 4`, null, INK, 5.4); pathd(c, `M${x}-10C${x + s}-5 ${x - s}-1 ${x + s * .6} 4`, null, '#e2725b', 3); } path(c, 'M0-43C9-37 13-26 11-13C8-7-8-7-11-13C-13-26-9-37 0-43Z', '#e98a6c', INK, 2.3); path(c, 'M-1-40C-8-41-14-36-14-30C-10-29-8-31-7-33M1-40C8-41 14-36 14-30C10-29 8-31 7-33', '#d86a50', INK, 1.9); line(c, [-8, -29, -2, -26], '#8c3a26', 2.2); line(c, [3, -34, 8, -31], '#8c3a26', 2.2); line(c, [-8, -21, -4, -19], '#8c3a26', 2.2); eye(c, 1, -19, m, null, 1.05, 1); eye(c, 8, -19, m, null, .95); if (an) angry(c, 1, 8, -24, .9); ell(c, 5, -12.6, 2.4, 2, 0, INK); break; }
    case 7: case 8: {
      const s = k === 8 ? .66 : 1; c.scale(s, s); ell(c, -4 + wk * 2, -1.4, 3.6, 2.3, 0, '#4d8a2e', INK, 1.7); ell(c, 5 - wk * 2, -1.4, 3.6, 2.3, 0, '#4d8a2e', INK, 1.7); rr(c, -6, -13, 13, 12, 5, '#a8d46a', INK, 2.1); c.save(); c.translate(0, -12); c.rotate(wk * .08); path(c, 'M-2-1C-9 2-16-2-16-8C-20-12-15-17-11-15C-12-21-5-25-1-21C2-26 9-24 10-19C15-21 19-16 16-11C19-6 13 0 7-2C5 1 0 1-2-1Z', '#5cb338', INK, 2.2); path(c, 'M0-3C-4-9-8-10-12-9M1-4C1-11-1-15-2-19M2-4C6-10 9-12 13-12', null, '#38801f', 1.7); path(c, 'M-10-11C-8-16-4-18-1-17', null, '#a5e07a', 2); c.restore(); eye(c, .6, -20, m === 0 ? 0 : m, null, .95, 1); eye(c, 8.6, -20, m === 0 ? 0 : m, null, .88); if (an) angry(c, .6, 8.6, -25, .9); path(c, 'M2-14.6C5-12.6 7-13 8.6-15', null, INK, 1.6); break; }
    case 9: {
      const r = b.st === 0 ? b.x / 13 : t * 2; c.translate(0, -13); c.save(); c.rotate(r); ell(c, 0, 0, 13, 14.4, 0, '#27474a', INK, 2.3); ell(c, 0, 1, 7.4, 7.6, 0, '#4a7a55'); ell(c, .6, 1.6, 4.2, 4.4, 0, '#c98f2e'); path(c, 'M-8-7L-6-10M-6.6-8.6L-9-10.4M7-8L9-6M8-7L10.6-8M-9 6L-7 8', null, '#8fb8b0', 1.3); c.restore(); ell(c, -4.4, -7.4, 3.4, 1.9, -.6, 'rgba(255,255,255,.55)'); c.scale(b.face, 1); eye(c, 1, -3, m, '#ffdf3c', .95, 1); eye(c, 8.4, -3, m, '#ffdf3c', .86); angry(c, 1, 8.4, -8, .9); break; }
    case 10: A.egg(c, b, t, m, wk, an, angry); break;
    case 11: A.floss(c, b, t, m, an, angry); break;
    case 20: case 21: case 22: case 23: case 24: A.boss(c, b, t, m); break;
  }
  c.restore();
};

const foamSpots = [[-.7, -.12], [.6, -.2], [-.2, -.95], [.75, -.72], [-.78, -.62], [.15, -.1], [.38, -.98], [-.5, -.88], [.86, -.45], [-.88, -.36], [0, -.5], [.45, -.5], [-.4, -.42], [.1, -.75]];
A.boss = function (c, b, t, m) {
  const d = PJ.MOBS[b.k], hurtS = b.st === 4 || b.st === 5; m = hurtS ? 2 : b.st === 1 ? 5 : b.stun ? 3 : 0; if (b.inv > 0 && b.st === 0 && (t * 16 | 0) % 2) c.globalAlpha = .6; if (hurtS) c.rotate(sin(t * 26) * .06);
  if (b.k === 20) {
    const sq = b.a === 1 ? .16 : b.a === 4 ? -.12 : sin(t * 4) * .02; c.scale(1 + sq, 1 - sq); const w = abs(b.vx) > .2 && b.a === 0 ? sin(t * 9) : 0; ell(c, -24 + w * 6, -5, 15, 7, 0, '#6a3512', INK, 3); ell(c, 24 - w * 6, -5, 15, 7, 0, '#6a3512', INK, 3); ell(c, -50, -38 + sin(t * 4) * 3, 9, 13, .5, '#b9772b', INK, 3); c.rotate(w * .03);
    rr(c, -46, -86, 92, 80, 14, '#c78630', INK, 3.4); path(c, 'M-38-82L38-82L44-58C18-50-18-50-44-58Z', '#eebc5c'); path(c, 'M-46-34C-32-26-26-42-10-32C6-22 16-38 28-30C36-26 42-32 46-32L46-20C46-10 40-6 32-6L-32-6C-42-6-46-12-46-20Z', '#7c3f17'); ell(c, -30, -46, 5, 4, 0, '#9c5f1d'); ell(c, 34, -52, 4, 3, 0, '#9c5f1d'); path(c, 'M-40-83C-36-104-22-92-14-102C-6-92 4-106 14-96C22-104 34-100 40-83C24-76-24-76-40-83Z', '#e3ecac', INK, 3); path(c, 'M-24-92C-18-88-12-92-8-88M6-94C10-90 16-94 20-88M28-90L32-86', null, '#e2542c', 2.8); line(c, [20, -88, 44, -122], INK, 6.6); line(c, [20, -88, 44, -122], '#d8a25a', 3.6); line(c, [12, -90, 30, -126], INK, 6.6); line(c, [12, -90, 30, -126], '#d8a25a', 3.6);
    eye(c, 0, -58, m, '#ff9d3c', 2.3, 1); eye(c, 28, -58, m, '#ff9d3c', 2.1); if (!m) angry(c, 0, 28, -70, 2.4); path(c, b.a ? 'M2-42C10-50 24-50 30-42C24-34 8-34 2-42Z' : 'M4-42C12-37 22-37 28-43', b.a ? '#fff3df' : null, INK, 3); if (b.a) line(c, [9, -46, 9, -38, 16, -47, 16, -37, 23, -46, 23, -38], INK, 1.6); path(c, 'M-2-46C-8-44-12-40-10-36M34-46C40-44 42-40 40-36', null, '#7c3f17', 4); for (let i = 0; i < 4; i++) { const y = (t * 26 + i * 14) % 54; c.save(); c.globalAlpha *= .75 * (1 - y / 54); c.translate(-34 + i * 24, -104 - y); path(c, 'M0 0C7-6-7-12 0-20', null, '#9fd04a', 4.4); c.restore(); } ell(c, 52, -36 - sin(t * 4) * 3, 9, 13, -.5, '#b9772b', INK, 3);
  } else if (b.k === 21) {
    const w = abs(b.vx) > .1 ? sin(t * 8) : 0, sh = b.a === 2 && b.t < 84 ? sin(t * 60) * 2 : 0; ell(c, -20 + w * 5, -4, 12, 6, 0, '#7a5324', INK, 3); ell(c, 20 - w * 5, -4, 12, 6, 0, '#7a5324', INK, 3); c.translate(sh, 0);
    for (let i = 0; i < 3; i++) { const y = -10 - i * 34, o = sin(t * 3 + i) * 2 + w * (i - 1) * 1.6; c.save(); c.translate(o, y); rr(c, -44, -32, 88, 30, 7, '#e2b468', INK, 3.2); rr(c, -44, -32, 88, 8, 4, '#f5d492', INK, 2.4); rr(c, -44, -9, 88, 7, 3, '#b57f38', INK, 2.4); for (let x = -36; x < 40; x += 12) line(c, [x, -22, x, -11], '#c08c42', 2.2); if (i === 1) { rr(c, -10, -24, 50, 16, 7, '#3b2320'); eye(c, 4, -16, m, '#ffdf3c', 1.7, 1); eye(c, 27, -16, m, '#ffdf3c', 1.6); if (!m) angry(c, 4, 27, -24, 1.8); } if (i === 0) path(c, 'M4-20C12-15 24-15 30-20C28-12 8-12 4-20Z', '#3b2320', INK, 2); c.restore(); }
    c.save(); c.translate(sin(t * 3 + 3) * 2 + w * 3, -112); c.rotate(b.a === 1 ? -.34 : sin(t * 2.4) * .03); if (b.a === 1) c.translate(-6, -8); path(c, 'M-46 0C-42-20-20-28 0-28C20-28 42-20 46 0Z', '#efc87e', INK, 3.2); path(c, 'M-34-6C-28-16-12-22 0-22M34-6C28-16 12-22 0-22', null, '#c08c42', 2.4); ell(c, 0, -30, 8, 5, 0, '#b57f38', INK, 2.8); c.restore(); for (let i = 0; i < 3; i++) { const y = (t * 22 + i * 15) % 46; ell(c, -20 + i * 20 + sin(t * 2 + i) * 4, -146 - y, 7 + y * .2, 5 + y * .15, 0, `rgba(255,255,255,${.6 - y / 80})`); }
  } else if (b.k === 22) {
    c.translate(0, sin(t * 3) * 2); c.rotate(b.a === 4 ? 0 : b.a === 1 ? sin(t * 50) * .03 : sin(t * 1.7) * .05); for (let i = 0; i < 7; i++) { const x = -36 + i * 12, s = sin(t * 4 + i * .9) * 8; pathd(c, `M${x}-22C${x + s}-8 ${x - s} 4 ${x + s * .7} 16`, null, INK, 13); pathd(c, `M${x}-22C${x + s}-8 ${x - s} 4 ${x + s * .7} 16`, null, i % 2 ? '#d86a50' : '#e98a6c', 8); } path(c, 'M0-96C26-84 44-58 42-28C34-12-34-12-42-28C-44-58-26-84 0-96Z', '#ec8f70', INK, 3.6); path(c, 'M-30-62C-46-70-62-62-62-48C-50-42-40-48-36-54M30-62C46-70 62-62 62-48C50-42 40-48 36-54', '#d86a50', INK, 3); for (const [x, y, q] of [[-26, -52, 16], [-20, -34, 14], [14, -74, 16], [-6, -76, 10]]) line(c, [x, y, x + q, y + q * .5], '#8c3a26', 4); ell(c, -16, -66, 5, 9, .5, 'rgba(255,255,255,.35)');
    path(c, 'M-34-80C-30-104 30-108 38-82C24-90-18-90-34-80Z', '#23395b', INK, 3.2); path(c, 'M-34-80C-18-90 24-90 38-82L46-76C28-84-20-83-40-73Z', '#e9f1f2', INK, 2.8); ell(c, 4, -95, 6, 6, 0, '#ffcc33', INK, 2.2); eye(c, 2, -46, m, '#ffdf3c', 2.3, 1); if (m) eye(c, 28, -46, m, null, 2); else { ell(c, 28, -46, 8, 8, 0, INK); line(c, [-8, -66, 40, -40], INK, 2.6); } if (!m) line(c, [-8, -58, 8, -54], INK, 4); path(c, 'M6-30C12-34 22-34 26-30C22-24 10-24 6-30Z', '#5e1f1a', INK, 2.6);
  } else if (b.k === 24) A.cup(c, b, t, m, angry);
  else {
    A.truck(c, t, b.a === 2 || b.a === 1, m, 1.08, 1); if (b.a === 4 || b.a === 5 || b.a === 6) for (let i = 0; i < 2; i++) { const y = (t * 30 + i * 16) % 32; ell(c, -86 - y * .5, -14 - y * .6, 5 + y * .2, 4 + y * .2, 0, `rgba(90,90,100,${.5 - y / 70})`); }
  }
  if (b.fo > 0 && b.st === 0) { const n = Math.ceil(b.fo / b.fn * foamSpots.length); for (let i = 0; i < n; i++) { const [x, y] = foamSpots[i], r = 9 + (i * 5 % 7); const X = x * d.hw, Y = y * d.h; ell(c, X, Y, r, r, 0, '#fffdf6', INK, 2); ell(c, X + r * .8, Y + r * .4, r * .62, r * .62, 0, '#fffdf6', INK, 1.8); ell(c, X - r * .3, Y - r * .34, r * .3, r * .22, -.5, '#fff'); ell(c, X + r * .2, Y + r * .4, r * .5, r * .3, 0, '#efe2cc'); } }
};

/* 收攤車（黃色垃圾車），車頭朝右 */
A.truck = function (c, t, drive, m, s, boss) {
  c.save(); c.scale(s || 1, s || 1); if (drive) c.translate(0, sin(t * 40) * 1.1);
  path(c, 'M-72-64C-72-68-69-70-66-70L22-70L26-18L-72-18Z', '#f2b41c', INK, 3); path(c, 'M-72-34L25-34L26-18L-72-18Z', '#d18f0e'); path(c, 'M-72-64L-58-64L-58-18L-72-18Z', '#5b6670', INK, 2.4); for (let y = -58; y < -22; y += 9) line(c, [-70, y, -60, y], '#8997a3', 2); line(c, [-34, -68, -34, -20], '#c0830b', 2.2); line(c, [-6, -68, -6, -20], '#c0830b', 2.2); rr(c, -50, -58, 64, 20, 4, '#fffaf0', INK, 2.2); c.fillStyle = '#d8332f'; c.font = '700 15px Huninn,"Noto Sans TC",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); if (A.flipText) c.scale(-1, 1); c.fillText('收攤囉', A.flipText ? 18 : -18, -47.5); c.restore();
  path(c, 'M26-62L50-62C58-62 64-54 67-42L71-40C74-39 75-36 75-32L75-18L26-18Z', '#ffd24a', INK, 3); path(c, 'M33-56L48-56C54-56 58-50 60-42L33-42Z', '#bfe9f2', INK, 2.2); path(c, 'M36-54L44-54L38-44L35-44Z', 'rgba(255,255,255,.7)');
  if (boss) { eye(c, 43, -48, m || 0, '#ff5a2a', 1.25, 1); eye(c, 53, -48, m || 0, '#ff5a2a', 1.1); if (!m) angry(c, 43, 53, -53, 1.2); path(c, 'M44-30L72-30L70-22L46-22Z', '#fff3df', INK, 2.2); line(c, [51, -30, 51, -22], INK, 1.7); line(c, [58, -30, 58, -22], INK, 1.7); line(c, [65, -30, 65, -22], INK, 1.7); } else { ell(c, 70, -30, 4, 5, 0, '#fff6bf', INK, 2); rr(c, 44, -30, 18, 6, 2, '#5b6670', INK, 1.8); }
  path(c, 'M28-68L38-76L46-76L46-66L38-66Z', '#8fa3ad', INK, 2.2); ell(c, 34, -80 + 6, 0.1, 0.1, 0, null); rr(c, 8, -78, 12, 8, 3, (t * 5 | 0) % 2 ? '#ff5a3a' : '#ffb03a', INK, 2.2);
  for (const x of [-46, -20, 52]) { c.save(); c.translate(x, -9); c.rotate(t * (drive ? 16 : 0)); ell(c, 0, 0, 10.5, 10.5, 0, '#30303a', INK, 2.6); ell(c, 0, 0, 5, 5, 0, '#cfd8dc', INK, 1.8); line(c, [-4, 0, 4, 0], '#7c8a94', 1.7); line(c, [0, -4, 0, 4], '#7c8a94', 1.7); c.restore(); } c.restore();
};
A.train = function (c, t) {
  for (let i = 0; i < 2; i++) { c.save(); c.translate(i ? -106 : 106, 0); rr(c, -102, -70, 204, 58, i ? 12 : [12, 26, 8, 12], '#f6ead2', INK, 3); c.save(); c.beginPath(); c.roundRect(-101, -69, 202, 56, i ? 12 : [12, 26, 8, 12]); c.clip(); c.fillStyle = '#1f8a8a'; c.fillRect(-104, -36, 208, 26); c.fillStyle = '#ff8a3c'; c.fillRect(-104, -40, 208, 5); c.restore(); for (let x = -86; x < (i ? 86 : 52); x += 29) { rr(c, x, -61, 21, 18, 4, '#ffe9a8', INK, 2.2); pathd(c, `M${x + 3}-58L${x + 9}-58L${x + 4}-47Z`, 'rgba(255,255,255,.8)'); } if (!i) { path(c, 'M66-62L82-62C90-62 95-54 97-44L66-44Z', '#bfe9f2', INK, 2.4); ell(c, 95, -26, 5, 6, 0, '#fff6bf', INK, 2.2); } for (const x of [-74, -48, 48, 74]) { c.save(); c.translate(x, -8); c.rotate(t * 22); ell(c, 0, 0, 8.6, 8.6, 0, '#3a3a45', INK, 2.4); line(c, [-5, 0, 5, 0], '#aab6bf', 2); c.restore(); } c.restore(); } rr(c, -6, -34, 12, 20, 2, '#3a3a45', INK, 2.2);
};
A.claw = function (c, open, t) { line(c, [0, -400, 0, -8], INK, 5); line(c, [0, -400, 0, -8], '#cfd8dc', 2.6); rr(c, -13, -10, 26, 16, 5, '#ff5da2', INK, 2.6); ell(c, 0, -2, 4, 4, 0, '#ffe066', INK, 2); const o = open ? 13 : 3; for (const s of [-1, 1]) { pathd(c, `M${s * 7} 4C${s * (16 + o)} 10 ${s * (18 + o)} 22 ${s * (9 + o * .6)} 34`, null, INK, 7.4); pathd(c, `M${s * 7} 4C${s * (16 + o)} 10 ${s * (18 + o)} 22 ${s * (9 + o * .6)} 34`, null, '#dfe7eb', 4); } };

A.INK = INK; A.ell = ell; A.path = path; A.pathd = pathd; A.cacheP = cacheP; A.rr = rr; A.line = line; A.eye = eye; A.straw = straw;
})(typeof window !== 'undefined' ? window : globalThis);
