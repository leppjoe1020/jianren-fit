/* 噗啾夜市 Online — 後來加入的夥伴、茶園的小點心、特大杯珍奶、雲海茶園的場景 */
(function (G) {
'use strict';
const PJ = G.PJ, A = PJ.Art, { ell, path, pathd, rr, line, eye, INK, mix, rgba } = A, C = A.C;
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
/* 有描邊的粗線：尾巴用 */
const tube = (c, d, col, w) => { path(c, d, null, INK, w + 4.4); path(c, d, null, col, w); };

C.push(
  { /* 草莓 台灣獼猴 */ fur: '#b58a62', dk: '#86603f', belly: '#f3dfc6', limb: '#a3764e', w: 1, noblush: 1,
    tail(c, t) { c.save(); c.translate(-8, -6); c.rotate(sin(t * 3) * .12); tube(c, 'M2 1C-7 4-16 1-17-8C-18-15-12-18-9-14', '#a3764e', 4.4); c.restore(); },
    ears(c) { ell(c, -12.6, -28, 4.8, 5.6, 0, '#b58a62', INK, 2.1); ell(c, -12.6, -27.6, 2.5, 3.3, 0, '#f2a48e'); ell(c, 18, -28.4, 3.8, 5, 0, '#86603f', INK, 2.1); path(c, 'M-5-40C-6-47-1-49 0-44C1-51 7-50 6-44C9-48 13-45 11-40Z', '#9c7350', INK, 2); },
    mark(c) { path(c, 'M-7-28C-9-37 0-41 5.5-35.5C11-41 20.5-37 19-28C18.6-19.6 12.6-15 6-15C-.6-15-6.4-19.6-7-28Z', '#f8c4ae'); ell(c, -1.6, -24, 3.6, 2.6, 0, 'rgba(236,74,74,.5)'); ell(c, 16, -24, 2.8, 2.3, 0, 'rgba(236,74,74,.42)'); },
    muz(c, p) { ell(c, 8.6, -24.6, 1, 1.1, 0, '#8a3d34'); ell(c, 11.8, -24.6, 1, 1.1, 0, '#8a3d34'); if (!p.blow) path(c, 'M4.6-21C7.4-17.6 13-17.6 16-21.4', null, INK, 1.8); }, spots() {}, eyc: '#7d4a1c', ex: -.6 },
  { /* 仙草 長鬃山羊 */ fur: '#7d5b47', dk: '#4a342a', belly: '#a98567', limb: '#3f2c26', w: 1.02, noblush: 1,
    tail(c, t) { c.save(); c.translate(-10, -10); c.rotate(sin(t * 7) * .22); path(c, 'M2 3C-5 4-9 0-7-5C-3-7 2-5 3-1Z', '#432f27', INK, 2); c.restore(); },
    ears(c) { path(c, 'M-2-40C-3-48-8-54-16-55C-13-50-11-45-10-37Z', '#4b4650', INK, 2.1); path(c, 'M-5-43L-9-41M-7.4-47.4L-11.4-45M-10.6-51L-14-49', null, '#8b8593', 1.5); path(c, 'M9-41.5C10-49 7-55 0-58C1.4-52 1.6-47 2-41Z', '#36313a', INK, 2.1); path(c, 'M8.6-45.6L3-44.4M7.6-50L2.6-49', null, '#7a7482', 1.5); path(c, 'M-9-35C-17-40-24-38-25-33.6C-20-30-14-29-9-30.6Z', '#7d5b47', INK, 2.1); path(c, 'M-11-34C-16-37-20-36.4-21.6-34C-18-32-14-31.6-11-32Z', '#e8b9a4'); path(c, 'M17-34C22-39 28-37 28-34C25-30.6 21-29.6 17-30.6Z', '#432f27', INK, 2.1); },
    mark(c) { path(c, 'M6-42.6C5-37 6-31 8-27L11.6-27C12.4-32 12.4-38 11-42Z', '#4a342a'); ell(c, 2.4, -29, 5.6, 6, 0, '#a9836a'); ell(c, 15.4, -29, 3.4, 5.6, 0, '#a9836a'); path(c, 'M-13-25C-12-20-8-16-3-14.6C-6-19-8-23-9-28Z', '#432f27'); },
    muz(c) { ell(c, 11.4, -21.8, 6.6, 5, 0, '#a98a70'); ell(c, 14.4, -24.2, 2.9, 2, 0, INK); path(c, 'M14-22C14-20 12-19 10-19.6', null, INK, 1.4); path(c, 'M5-16.6C5-12 8-9.6 9-7.4C10.4-10 12-13 11.6-16.6C9.6-15.8 7-15.8 5-16.6Z', '#efe0c4', INK, 1.6); }, spots(c) { ell(c, 4, -19, 9, 5, 0, '#e9b75e'); }, eyc: '#e0a22c' },
  { /* 愛玉 綠蠵龜 */ fur: '#93c67c', dk: '#5c9654', belly: '#f6efc6', limb: '#7cb768', w: 1.02,
    tail(c) { path(c, 'M-8-6C-13-5-16-3-18 0C-14 1-10 0-7-2Z', '#7cb768', INK, 2); },
    shell(c) { path(c, 'M-3-32C-20-35-30-15-16-3C-8-1-2-4-1-12C0-22 0-28-3-32Z', '#9a7238', INK, 2.5); path(c, 'M-5-28C-16-29-23-16-15-7C-9-6-5-9-4-14C-3-20-3-25-5-28Z', '#c79a52'); path(c, 'M-9-27L-13-20L-9-13L-4-15M-13-20L-21-18M-9-13L-13-6', null, '#7d5a28', 1.9); path(c, 'M-14-26C-18-23-20-19-20-16', null, 'rgba(255,255,255,.5)', 2); },
    ears() {}, mark(c) { path(c, 'M-9-38C-5-43 4-44 9-42.4L6.6-37L-1.6-35.6Z', '#5c9654', '#d4e9bd', 1.4); path(c, 'M10-42.2C14-41 17-38 18-35L12.6-34.4L8-37Z', '#5c9654', '#d4e9bd', 1.4); path(c, 'M-13-30C-13-34-11.6-36.6-10-37.6L-3-35L-6-29.4Z', '#5c9654', '#d4e9bd', 1.4); for (const [x, y, q] of [[-9, -25, 2.5], [-5.6, -21.4, 2.1], [-10, -20.6, 1.7]]) ell(c, x, y, q, q * .86, 0, '#5c9654', '#d4e9bd', 1); },
    muz(c, p) { path(c, 'M6-25C11-27.6 19-25.6 20-21.8C18-18 10-17 5-18.6C3.6-20.6 4-23.6 6-25Z', '#eef3cc'); path(c, 'M11-26.2C16-26.4 19.4-24.4 20-21.8C18.4-18.6 13-17.6 9-17.8', null, INK, 1.9); if (!p.blow) path(c, 'M9-21C13-20.4 16-20.6 19.6-22', null, INK, 1.5); ell(c, 14.6, -24.6, .8, .8, 0, INK); ell(c, 17, -24.2, .7, .7, 0, INK); }, spots(c) { path(c, 'M-2-20L-2-4M-9-12L12-12', null, 'rgba(190,160,70,.55)', 1.4); }, eyc: null, es: 1.16, ex: -1, ey: -.8, mx: 18 },
  { /* 荔枝 中華白海豚 */ fur: '#ffb9d3', dk: '#ee94b8', belly: '#fff5f8', limb: '#ffa5c6', w: 1, noblush: 1,
    tail(c, t) { c.save(); c.translate(-7, -6); c.rotate(sin(t * 4) * .16); path(c, 'M3 3C-5 6-13 3-16-2C-23-1-28-6-27-11C-22-11-18-9-16-6C-17-12-14-17-9-18C-9-12-10-8-8-5C-5-2 0-3 3-3Z', '#ffa5c6', INK, 2.2); c.restore(); },
    ears(c) { path(c, 'M-4-41C-6-49-14-54-21-52C-17-48-15-42-13-34Z', '#ffa5c6', INK, 2.2); path(c, 'M-8-43C-10-47-13-49.6-16-50', null, 'rgba(255,255,255,.7)', 2); },
    mark(c) { path(c, 'M-12-25C-9-28 0-26 8-25C14-24 19-24 18-22C16-16.6 10-13.6 3-13.6C-5-13.6-10.6-18-12-25Z', '#fff5f8'); for (const [x, y, q] of [[-7, -36, 1.4], [-3, -39, 1.1], [-10, -31, 1.1], [1, -37.4, 1]]) ell(c, x, y, q, q, 0, '#e07fa6'); ell(c, -2.4, -24.6, 3, 1.9, 0, 'rgba(255,90,140,.4)'); },
    muz(c, p) { path(c, 'M6-26C14-28 25-25 27-21.6C25-17.8 15-16.6 6-17.6C4-20 4-24 6-26Z', '#ffc7dc'); path(c, 'M11-26.6C19-26.4 26-24 27-21.6C25.4-18.4 17-17 9-17.4', null, INK, 2); if (!p.blow) path(c, 'M7-20.6C14-19.2 21-19.8 26.4-21.6', null, INK, 1.6); path(c, 'M12-24.6C17-24.8 21-23.8 23-22.4', null, 'rgba(255,255,255,.75)', 1.8); }, spots() {}, eyc: null, es: 1.12, ex: -2.4, ey: -2, mx: 26, my: -19,
    over(c, t, p) { if (p.blow) for (let i = 0; i < 3; i++) ell(c, 1 + i * 3 - 3, -47 - i % 2 * 3, 1.8, 2.6, 0, '#9fdcff', INK, 1); } },
  { /* 薄荷 黃魚鴞 */ fur: '#c98f4c', dk: '#8d5d2b', belly: '#f4dcae', limb: '#8d5d2b', legc: '#e6b23c', w: 1.04, noblush: 1, noeye: 1,
    back(c, t, p, bob) { if (!p.air) return; const f = p.air < 0 ? sin(t * 22) * .5 : -.25; for (const s of [-1, 1]) { c.save(); c.translate(s * 6, -17 + bob); c.rotate(s * (f - .1)); c.scale(-s, 1); path(c, 'M3-7C-8-17-23-18-31-11C-35-7-34-1-29-2C-30 3-25 5-22 2C-21 7-16 8-13 4C-11 8-5 8-3 4L3 4Z', '#a9733a', INK, 2.2); path(c, 'M1-5C-8-12-19-13-27-9C-20-9-10-6-2 1Z', '#d8a464'); path(c, 'M-27-3C-24-5-20-6-17-6M-20 0C-17-2-13-3-11-3M-12 2C-10 0-7-1-5-1', null, '#f4dcae', 1.7); c.restore(); } },
    tail(c) { path(c, 'M-4-9C-10-7-17-3-18 1C-18 4-14 4-13 2C-13 5-9 5-8 2C-6 3-4 1-3-2Z', '#8d5d2b', INK, 2); },
    ears(c) { path(c, 'M-3-41C-9-43-14-47-20-47C-20-43-19-41-18-40C-20-39-20-37-19-35C-16-32-14-31-12-30Z', '#8d5d2b', INK, 2.1); path(c, 'M-8-39.6C-12-41.6-15-43.6-17.4-44.4M-10-36C-13-37-15-37.4-17-37.4', null, '#e8b877', 1.7); path(c, 'M11-41C15-43.6 20-47 25-47C25.4-43 24.6-41 23.6-40C25-39 25-37 24-35.6C21.6-33 19.6-32 18-31Z', '#7a4f24', INK, 2.1); },
    mark(c) { path(c, 'M5-42C6-37 7-34 8.6-32C10-34 11-37 11.6-42Z', '#f4dcae'); ell(c, 2, -28.6, 8.6, 9, 0, '#f7e3bb', '#8d5d2b', 1.4); ell(c, 14.4, -28.8, 6.8, 8.6, 0, '#f7e3bb', '#8d5d2b', 1.4); line(c, [-12, -33, -10, -29], '#8d5d2b', 2); line(c, [-13, -27, -10.6, -24], '#8d5d2b', 2); },
    muz(c, p) { const m = p.eye || 0; if (m === 0 || m === 5) { for (const [x, q] of [[2.6, 5.8], [14.4, 5]]) { ell(c, x, -29.4, q, q * 1.06, 0, '#ffcf2e', INK, 1.7); ell(c, x + .9, -29.4, q * .52, q * .62, 0, INK); ell(c, x + 2, -31.4, q * .24, q * .28, 0, '#fff'); } } else { eye(c, 2.6, -29.4, m, null, 1.35, 1); eye(c, 14.2, -29.4, m, null, 1.2); } path(c, 'M6.6-26C8-28 11-28 12.2-26C12-22 10.8-19.6 9.6-18.8C8-19.6 6.8-22 6.6-26Z', '#5b5f6b', INK, 1.7); },
    spots(c) { for (const [x, y] of [[0, -16], [4, -14.6], [8, -16], [-2, -11], [2, -9.6], [6, -10.6], [0, -5.6], [5, -5]]) line(c, [x, y, x, y + 2.6], '#a9733a', 1.6); }, eyc: null, hand: '#a9733a', mx: 13, my: -20 },
  { /* 葡萄 帝雉 */ fur: '#2d2b6b', dk: '#1c1a49', belly: '#4a46b8', limb: '#7d8a5e', legc: '#8b9668', body: '#3a37a6', hand: '#3a37a6', w: .96, bird: 1, ring: '#ea3b40', ringr: 6.4,
    tail(c, t) { c.save(); c.translate(-6, -9); c.rotate(sin(t * 2.4) * .07 + .1); path(c, 'M3-4L-30-17C-35-18-36-12-32-11L2 5Z', '#2a2880', INK, 2.1); for (let i = 0; i < 5; i++) line(c, [-4 - i * 5.6, -5.6 - i * 2.2, -5.4 - i * 5.6, .6 - i * 2.1], '#fff', 2.2); path(c, 'M3-1L-22-3C-26-3-26 2-22 2.6L2 5Z', '#3a37a6', INK, 2); for (let i = 0; i < 3; i++) line(c, [-5 - i * 5.4, -1.4 - i * .4, -5.6 - i * 5.4, 3 - i * .2], '#fff', 2); c.restore(); },
    ears(c) { path(c, 'M-2-41C-5-47-10-49-13-47C-11-45-10-42-8-38Z', '#2d2b6b', INK, 2); },
    mark(c) { path(c, 'M-12-25C-10-20-6-16.4-1-15', null, '#6f6ae0', 2.4); path(c, 'M-8-38C-4-41 1-41.6 5-41', null, '#6f6ae0', 2.2); },
    muz(c, p) { const o = p.blow ? 1.4 : 0; path(c, 'M12-27C16-28 20-26 22-22.6C18-21.6 14-21.4 11.6-21.8Z', '#dfe3c0', INK, 1.8); pathd(c, `M12-${22.4 - o}C15-${21 - o} 18-${21 - o} 20-${20.6 - o}C16-${17.6 - o} 13-${18 - o} 10.6-${19.4 - o}Z`, '#b9bf96', INK, 1.6); }, spots(c) { path(c, 'M-9-15C-3-13 4-13 10-15', null, '#fff', 2.2); }, eyc: '#ffb648', ex: 0, mx: 20 },
  { /* 椰果 黑面琵鷺 */ fur: '#fbfcff', dk: '#cdd7e2', belly: '#ffffff', limb: '#33343f', legc: '#3b3c48', body: '#f3f6fb', hand: '#e6ecf4', w: .96, bird: 1, ring: '#ffffff', ringr: 4.6,
    back(c, t, p, bob) { if (!p.air) return; c.save(); c.translate(-6, -18 + bob); c.rotate(-.1 + sin(t * 9) * .12); path(c, 'M4-4C-6-16-22-17-30-8C-26-6-24-4-23 0C-18-1-16 2-15 5C-9 3-3 5 4 5Z', '#f3f6fb', INK, 2.2); path(c, 'M-23 0C-25-3-27-6-30-8C-29-11-27-12.6-25-13', '#3b3c48', INK, 1.4); c.restore(); },
    tail(c, t) { c.save(); c.translate(-7, -9); c.rotate(sin(t * 3) * .08); path(c, 'M2-3L-14 0C-17 2-16 6-12 6L3 4Z', '#e6ecf4', INK, 2.1); c.restore(); },
    ears(c, p) { c.save(); c.translate(-8, -36); c.rotate(p.air ? -.18 : 0); path(c, 'M4-4C-4-10-13-9-18-2C-13-3-10-2-9 0C-13 1-15 4-16 8C-10 5-4 5 3 4Z', '#ffe08a', INK, 2); c.restore(); },
    mark(c) { path(c, 'M1-41C10-44 18.6-38 18.6-28.5C18.4-20 12-14.4 4-14.4C6-20 1-24 0-30C-.6-34-.4-38 1-41Z', '#2c2c37'); },
    muz(c, p) { const o = p.blow ? 1 : 0; path(c, 'M12-26.6C18-27 23-26 28-25.4C31-29 38-28 39.6-23.6C39-19.6 32-18.4 28.4-21L12-20.6Z', '#454653', INK, 2); path(c, 'M15-24L26-23.4M31-24.6C33-25.6 36-25 37-23.6', null, '#8a8c9c', 1.5); if (o) ell(c, 38, -23.4, 2, 2, 0, '#454653'); }, spots() {}, eyc: '#d8332f', ex: 0, mx: 36, my: -20 },
  { /* 金萱 台灣雲豹 */ fur: '#ecca80', dk: '#c09a4c', belly: '#fff6de', limb: '#dcb568', w: 1.04,
    back(c, t, p, bob) { A.glowS(c, 0, -26, 40, '#ffd24a', .4); if (p.curl) return; for (let i = 0; i < 4; i++) { const x = [-19, -9, 9, 18][i] + sin(t * 1.7 + i * 1.9) * 2.4, y = -1.6 + (i % 2) * 1.8, q = 5.4 + (i * 3 % 4); ell(c, x, y, q, q * .56, 0, 'rgba(255,255,255,.72)'); ell(c, x + 3.4, y - 2, q * .6, q * .46, 0, 'rgba(255,255,255,.86)'); } },
    tail(c, t) { c.save(); c.translate(-7, -7); c.rotate(sin(t * 2.6) * .13); tube(c, 'M3 1C-8 6-22 3-23-9C-23.4-18-15-22-12-16', '#ecca80', 6.4); for (const d of ['M-6 .6L-7.6 6', 'M-13-.4L-16.4 4', 'M-19-5L-24.6-3.4', 'M-19.6-11.4L-25-12.6']) path(c, d, null, '#5a4326', 2.6); path(c, 'M-12-16C-13-19-16-19.6-18-18', null, '#5a4326', 5); c.restore(); },
    ears(c) { ell(c, -8.6, -40, 5.4, 5.6, 0, '#ecca80', INK, 2.2); ell(c, -8.6, -39.4, 2.8, 3, 0, '#5a4326'); ell(c, 14.6, -40, 4.8, 5.4, 0, '#c09a4c', INK, 2.2); ell(c, 14.8, -39.4, 2.3, 2.8, 0, '#5a4326'); },
    mark(c) { const cl = (d, k) => path(c, d, '#a98146', '#5a4326', k || 1.8); cl('M-13-31C-13-35-9-36-7-33.6C-5-31-7-27-10-27C-12.6-27-13.4-29-13-31Z'); cl('M-10-23.6C-9-25.6-6-25-5.6-23C-5.4-21-8-19.6-9.4-20.6C-10.6-21.4-10.6-22.4-10-23.6Z', 1.5); cl('M-4-40C-2-42.4 1-42 1-40C1-38-2-36.6-3.6-37.4C-5-38-4.8-39-4-40Z', 1.5); line(c, [5, -42, 5.6, -36], '#5a4326', 2); line(c, [9.4, -42, 9.6, -36.4], '#5a4326', 2); },
    muz(c) { ell(c, 9.6, -22.2, 7.8, 5, 0, '#fff6de'); path(c, 'M7.8-25.2L13.4-25.2L10.6-22.4Z', '#d9736f', INK, 1.1); path(c, 'M10.6-22.4C10.6-20 8-19.4 6.6-20.4M10.6-22.4C10.6-20 13.2-19.4 14.6-20.4', null, INK, 1.4); line(c, [15.6, -21.4, 22, -23], INK, 1); line(c, [15.6, -19.8, 21.6, -18.6], INK, 1); }, spots(c) { for (const [x, y] of [[-6, -15], [-7, -8], [-3, -11]]) ell(c, x, y, 2.4, 1.9, .4, '#a98146', '#5a4326', 1.2); }, eyc: '#3fbf9a', es: 1.06 }
);

/* ───────────── 茶葉蛋：殼完整時花紋像冰裂，敲開後露出白白的蛋 ───────────── */
A.egg = function (c, b, t, m, wk, an, angry) {
  ell(c, -5 + wk * 2, -1.6, 4, 2.5, 0, '#5c3a22', INK, 1.8); ell(c, 6 - wk * 2, -1.6, 4, 2.5, 0, '#5c3a22', INK, 1.8); c.rotate(wk * .07);
  if (b.cr) { path(c, 'M-13-11C-14-22-6-30 1-30C9-30 15-22 14-11C13-4 7-2 0-2C-7-2-12-4-13-11Z', '#f3dfbf', INK, 2.3); path(c, 'M-10-20C-6-17-6-13-9-9M4-29C2-25 6-23 5-20M12-12C8-11 7-8 9-4', null, '#c9a06a', 1.5); path(c, 'M-13-12L-9-9L-5-12L-1-8L4-11L8-8L14-11C13-4 7-2 0-2C-7-2-12-5-13-12Z', '#8a5a34', INK, 1.9); }
  else { path(c, 'M-13-11C-14-22-6-30 1-30C9-30 15-22 14-11C13-4 7-2 0-2C-7-2-12-4-13-11Z', '#8a5a34', INK, 2.3); path(c, 'M-12-15L-6-18L-3-13L-7-8M-6-18L-4-26M-3-13L4-11L6-5M4-11L11-14M-4-26L3-23L9-26M3-23L3-20M-7-8L-3-4', null, '#4d2e18', 1.7); ell(c, -5.4, -23, 2.6, 1.8, -.6, 'rgba(255,255,255,.4)'); }
  eye(c, 1, -16, m, null, 1, 1); eye(c, 9, -16, m, null, .92); if (an || b.cr && m === 0) angry(c, 1, 9, -21, .95); path(c, 'M3-10.4C5-9 7-9 8.4-10.6', null, INK, 1.6);
};
/* ───────────── 棉花糖 ───────────── */
A.floss = function (c, b, t, m, an, angry) {
  const y = sin(t * 2.6 + b.id) * 2; c.translate(0, y); line(c, [0, 2, 0, -14], INK, 4.4); line(c, [0, 2, 0, -14], '#f3e2c4', 2.2);
  const k = an ? '#ff9fb4' : '#ffc6dc', o = i => sin(t * 2 + i * 1.7) * 1.1; for (const [x, yy, q, i] of [[-8, -18, 9, 0], [8, -18, 9, 1], [0, -13, 9, 2], [-5, -27, 9, 3], [6, -27, 9, 4], [0, -33, 7, 5]]) ell(c, x + o(i), yy, q + 1.6, q + 1, 0, INK); for (const [x, yy, q, i, z] of [[-8, -18, 9, 0, k], [8, -18, 9, 1, '#c9e4ff'], [0, -13, 9, 2, k], [-5, -27, 9, 3, '#ffd9e8'], [6, -27, 9, 4, k], [0, -33, 7, 5, '#e2f0ff']]) ell(c, x + o(i), yy, q - .6, q - 1.2, 0, z); ell(c, 1, -21, 9, 7, 0, 'rgba(255,255,255,.4)');
  eye(c, .6, -21, m, null, 1, 1); eye(c, 8.6, -21, m, null, .9); if (an) angry(c, .6, 8.6, -26, .9); ell(c, 5, -15.4, 1.8, an ? 2.4 : 1.4, 0, INK);
};
/* ───────────── 特大杯珍奶 ───────────── */
A.cup = function (c, b, t, m, angry) {
  const mv = abs(b.vx) > .2 && b.a === 0 ? sin(t * 9) : 0, suck = b.a === 3 && b.t < 122 && b.t > 8 && b.st === 0, sq = b.a === 1 && b.t > 34 ? .07 * sin(t * 40) : suck ? .05 + sin(t * 30) * .02 : sin(t * 3) * .012;
  ell(c, -17 + mv * 5, -4, 12, 6, 0, '#7a4b2a', INK, 3); ell(c, 17 - mv * 5, -4, 12, 6, 0, '#7a4b2a', INK, 3); c.rotate(mv * .025); c.scale(1 + sq, 1 - sq);
  /* 吸管 */
  c.save(); c.translate(4, -104); c.rotate(suck ? .92 + sin(t * 30) * .05 : b.a === 2 ? sin(t * 26) * .06 : .14 + sin(t * 2) * .03); const L = suck ? 50 : 40; rr(c, -8, -L, 16, L + 16, 3, '#ff6f8f', INK, 3); for (let i = 0; i < 4; i++) { c.save(); c.beginPath(); c.rect(-6.6, -L + 1.6, 13.2, L + 12); c.clip(); path(c, `M-9 ${-L + 12 + i * 15}L9 ${-L + 4 + i * 15}L9 ${-L + 10 + i * 15}L-9 ${-L + 18 + i * 15}Z`, '#ffd6df'); c.restore(); } ell(c, 0, -L, 8, 3.4, 0, '#7a2038', INK, 2.4);
  if (suck) for (let i = 0; i < 5; i++) { const u = (t * 2.4 + i / 5) % 1, d = (1 - u) * 62; c.globalAlpha *= .9; ell(c, sin(i * 2.4 + t * 6) * d * .3, -L - d, 3 + d * .05, 2 + d * .03, 0, 'rgba(255,255,255,.75)'); } c.restore();
  /* 杯身：上寬下窄，奶茶會晃 */
  path(c, 'M-41-96L41-96L31-10C30-4 25-2 20-2L-20-2C-25-2-30-4-31-10Z', '#fff8ee', INK, 3.4); c.save(); c.beginPath(); c.moveTo(-39, -94); c.lineTo(39, -94); c.lineTo(29.4, -10); c.quadraticCurveTo(28, -4, 20, -4); c.lineTo(-20, -4); c.quadraticCurveTo(-28, -4, -29.4, -10); c.closePath(); c.clip();
  pathd(c, `M-44 ${-80 + sin(t * 4) * 2}C-20 ${-86 - sin(t * 4) * 3} 16 ${-74 + sin(t * 4) * 3} 44 ${-80 - sin(t * 4) * 2}L44 4L-44 4Z`, '#d9a26c'); path(c, 'M-44-40C-20-46 16-34 44-40L44 4L-44 4Z', '#c98d55'); for (let i = 0; i < 15; i++) { const x = -27 + (i * 11) % 55, y = -9 - ((i * 7) % 4) * 6 + sin(t * 5 + i) * 1.4; ell(c, x, y, 5.6, 5.4, 0, '#3a2020', INK, 1.4); ell(c, x - 1.8, y - 2, 1.5, 1, -.6, 'rgba(255,255,255,.7)'); } path(c, 'M-34-90L-25-90L-20-10L-27-10Z', 'rgba(255,255,255,.4)'); c.restore();
  /* 圓蓋 */
  path(c, 'M-44-96C-42-120-22-128 0-128C22-128 42-120 44-96Z', 'rgba(232,246,255,.62)', INK, 3); path(c, 'M-34-100C-32-114-20-121-8-122', null, 'rgba(255,255,255,.9)', 4); rr(c, -47, -101, 94, 11, 5, '#fff', INK, 3);
  /* 臉 */
  eye(c, 0, -62, m, '#ff5a4a', 2.3, 1); eye(c, 25, -62, m, '#ff5a4a', 2.1); if (!m) angry(c, 0, 25, -74, 2.3); if (suck) ell(c, 14, -44, 6, 7.6, 0, '#6b2f1c', INK, 2.6); else path(c, b.a ? 'M2-46C9-53 21-53 27-46C21-38 8-38 2-46Z' : 'M4-46C11-41 20-41 26-47', b.a ? '#6b2f1c' : null, INK, 3); if (b.a && !suck) line(c, [8, -49, 12, -44, 16, -50, 20, -44, 23, -48], '#fff', 2);
  ell(c, -10, -50, 5, 3.2, 0, 'rgba(255,110,110,.5)'); ell(c, 35, -50, 3.6, 3, 0, 'rgba(255,110,110,.4)');
};

/* ───────────── 雲海茶園 ───────────── */
const { BGF, PT, rng } = A, H = PJ.H, W = PJ.W;
const lg = (c, y0, y1, ...cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((q, i) => g.addColorStop(i / (cs.length - 1), q)); return g; };
PT.tea = { a: '#cfe39a', b: '#7da24c', d: '#4c6a2a', g1: '#8a6a44', g2: '#664c30', gl: '#9cc25a' };
BGF.tea = function (c, r) {
  c.fillStyle = lg(c, 0, H, '#3f86bd', '#8cc0de', '#ffd9a6', '#fff0c8'); c.fillRect(0, 0, W, H);
  /* 日出 */
  A.glow(c, 480, 300, 320, '#ffe2a0', .85); ell(c, 480, 296, 54, 54, 0, '#fff4cf'); for (let i = 0; i < 9; i++) { c.save(); c.translate(480, 296); c.rotate(-Math.PI + i * Math.PI / 8); path(c, 'M70-5L260-15L260 15L70 5Z', 'rgba(255,240,190,.12)'); c.restore(); }
  /* 遠山：兩側高度一樣，左右才接得起來 */
  const ridge = (col, y, a, n, ph) => { c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 12) { const u = x / W * TAU; c.lineTo(x, y - (sin(u * n + ph) * .5 + .5) * a - (sin(u * (n + 3) + ph * 2) * .5 + .5) * a * .4); } c.lineTo(W, H); c.closePath(); c.fillStyle = col; c.fill(); };
  ridge('#86a9c4', 330, 120, 2, .6); ridge('#6794a4', 366, 92, 3, 2.1);
  const sea = (y, a, k) => { for (let i = 0; i < 15; i++) { const x = i * 68 + r() * 30, q = 34 + r() * 30; for (const o of [-W, 0, W]) { ell(c, x + o, y + r() * 4, q * 1.5, q * .5, 0, `rgba(255,255,255,${a})`); ell(c, x + o + 20, y - q * .26, q * .8, q * .5, 0, `rgba(255,${k},${k - 16},${a})`); } } }; sea(372, .5, 246);
  ridge('#4f8a68', 418, 60, 3, 4); sea(420, .42, 240);
  /* 神木 */
  for (const [x, s] of [[92, 1], [866, 1.1]]) { c.save(); c.translate(x, 470); c.scale(s, s); path(c, 'M-15 6C-12-60-11-130-7-210L7-210C10-130 12-60 16 6Z', '#6b4a35'); path(c, 'M-6 2C-5-60-4-120-2-200M5 0C5-50 4-100 3-160', null, '#523726', 2.4); for (const [px, py, q] of [[-26, -170, 30], [24, -186, 30], [0, -218, 34], [-14, -132, 22], [26, -138, 24]]) { ell(c, px, py, q, q * .55, 0, '#2f6148'); ell(c, px - 4, py - 5, q * .7, q * .34, 0, '#47835f'); } c.restore(); }
  /* 茶園：一排一排的茶樹 */
  for (let k = 0; k < 4; k++) { const y = 424 + k * 22; c.fillStyle = ['#5d9a4c', '#4f8b43', '#437b3a', '#386c32'][k]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, y - abs(sin(x / W * TAU * (10 - k) / 2 + k)) * 8); c.lineTo(W, H); c.closePath(); c.fill(); for (let i = 0; i < 40; i++) { const x = (i * 24 + k * 11) % W; for (const o of x < 10 ? [0, W] : x > W - 10 ? [-W, 0] : [0]) ell(c, x + o, y + 4, 9, 4.4, 0, 'rgba(200,232,130,.3)'); } }
  /* 茶亭 */
  c.save(); c.translate(296, 430); rr(c, -44, -48, 88, 52, 2, '#7a4c30'); rr(c, -36, -40, 72, 34, 2, '#ffdc9c'); path(c, 'M-62-46C-40-52-20-70 0-86C20-70 40-52 62-46Z', '#8d3a2c'); path(c, 'M-62-46C-40-52-20-70 0-86', null, '#c15b43', 4); rr(c, -22, -62, 44, 16, 3, '#5a2f1e'); A.txt(c, '奉茶', 0, -53.6, 13, '#ffe3a8'); for (const x of [-30, 0, 30]) line(c, [x, -40, x, -6], '#7a4c30', 3); c.restore();
  /* 小火車遠景 */
  c.save(); c.translate(640, 408); for (let i = 0; i < 3; i++) { rr(c, i * 40, -20, 36, 20, 3, i ? '#c8453c' : '#a92e28'); for (let q = 0; q < 2; q++) rr(c, i * 40 + 5 + q * 15, -16, 10, 8, 1.5, '#ffe9b0'); ell(c, i * 40 + 8, 1, 4, 4, 0, '#2f2a30'); ell(c, i * 40 + 28, 1, 4, 4, 0, '#2f2a30'); } line(c, [-30, 6, 150, 6], '#4a3a30', 3); c.restore();
  for (let i = 0; i < 9; i++) { const x = 40 + i * 110 + r() * 20, y = 128 + r() * 40, q = 30 + r() * 16, z = 7 + r() * 4; for (const o of [-W, 0, W]) ell(c, x + o, y, q, z, 0, 'rgba(255,240,226,.28)'); }
};
/* 平台：竹架上面鋪茶葉 */
A.platTea = function (c, x, y, w, r) {
  rr(c, x - 2, y + 5, w + 4, 12, 5, '#c99b5a', INK, 2.3); for (let q = x + 14; q < x + w - 4; q += 30) { line(c, [q, y + 6.4, q, y + 16], '#8a6231', 2); } rr(c, x + 2, y + 7, w - 4, 2.6, 1.3, '#ecc98a');
  const n = Math.max(2, Math.round(w / 12)), s = w / n; for (let i = 0; i < n; i++) ell(c, x + (i + .5) * s, y + 4, s * .66, 5.4, 0, INK); for (let i = 0; i < n; i++) ell(c, x + (i + .5) * s, y + 3.8, s * .6 - .6, 4, 0, i % 2 ? '#7fae4c' : '#93c25c'); rr(c, x - 1, y - .4, w + 2, 3, 1.5, '#cfe39a'); for (let i = 0; i < w / 34; i++) { const g = x + 8 + r() * (w - 16); path(c, `M${g | 0} ${y | 0}l-4-5l5 1l2-5l2 5l5-1l-4 5Z`, '#a9d46a', INK, 1.2); }
};
/* 纜車：平台是車廂頂，下面吊著車廂 */
A.gondola = function (c, p, w, t, dir) {
  const x = p.x - w / 2, y = p.y; line(c, [p.x, y - 40, p.x, y], INK, 5); line(c, [p.x, y - 40, p.x, y], '#cfd8dc', 2.4); c.save(); c.translate(p.x, y - 42); c.rotate(t * 5 * dir); ell(c, 0, 0, 6, 6, 0, '#5b6670', INK, 2); line(c, [-4, 0, 4, 0], '#cfd8dc', 1.8); c.restore();
  rr(c, x + 12, y + 8, w - 24, 25, 8, '#e8513f', INK, 2.4); for (let i = 0; i < 3; i++) rr(c, x + 18 + i * (w - 36) / 3, y + 13, (w - 36) / 3 - 4, 11, 3, '#ffeeb8', INK, 1.5); rr(c, x + 13, y + 27, w - 26, 3, 1.5, '#ffd24a'); rr(c, x, y, w, 10, 5, '#fff6e0', INK, 2.5); rr(c, x + 4, y + 1.8, w - 8, 2.8, 1.4, '#ffffff'); rr(c, x + 6, y + 6, w - 12, 2, 1, '#e8513f');
};
/* 圓形徽章：關卡上的「過關會加入誰」。還沒拿到的只有剪影 */
const bd = {}; A.mateURL = (ch, got) => { const k = ch + (got ? '+' : '-'); if (bd[k]) return bd[k]; const d = 2, n = 52, cv = A.canvas(n * d, n * d), c = cv.getContext('2d'); c.scale(d, d); ell(c, 26, 26, 23, 23, 0, got ? '#fff1c9' : '#ffd24a', INK, 3); const q = A.canvas(n * d, n * d), g = q.getContext('2d'); g.scale(d, d); g.translate(22, 58); g.scale(1.04, 1.04); A.char(g, ch, { t: 1, face: 1, lid: 0, curl: 1 }); if (!got) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4a3350'; g.fillRect(0, 0, q.width, q.height); } c.save(); c.beginPath(); c.arc(26, 26, 21.6, 0, TAU); c.clip(); c.drawImage(q, 0, 0, n, n); c.restore(); if (!got) A.txt(c, '？', 26, 28, 22, '#fff6e0', INK, 5); return bd[k] = cv.toDataURL(); };
if (typeof module !== 'undefined' && module.exports) module.exports = PJ;
})(typeof window !== 'undefined' ? window : globalThis);
