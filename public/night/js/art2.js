/* 噗啾夜市 Online — 大廳美術：外帶圖示、集章、泡泡花樣、等級燈籠、大頭貼、夜市牌樓
   全部用 Canvas / SVG 畫，沒有外部圖片。 */
(function (G) {
'use strict';
const PJ = G.PJ, A = PJ.Art, { ell, path, pathd, rr, line, INK, mix, rgba, txt, canvas } = A;
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;

/* ───────────── 外帶圖示（中心為原點，約 28px） ───────────── */
A.bagIcon = function (c, k) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  switch (k) {
    case 1: c.save(); c.rotate(.72); line(c, [0, -14, 0, 14], INK, 5.6); line(c, [0, -13, 0, 13], '#f1d3a0', 3); path(c, 'M-2.6-10L0-17L2.6-10Z', '#f1d3a0', INK, 1.6); path(c, 'M-2.6 10L0 17L2.6 10Z', '#f1d3a0', INK, 1.6); c.restore(); path(c, 'M-9-11L-7.6-7.6L-4-6.4L-7.6-5.2L-9-1.6L-10.4-5.2L-14-6.4L-10.4-7.6Z', '#fff', INK, 1.3); path(c, 'M9 4L10 6.4L12.6 7.4L10 8.4L9 11L8 8.4L5.4 7.4L8 6.4Z', '#ffe066', INK, 1.2); break;
    case 2: A.icon(c, 5); plus(c, 9, 9); break;
    case 3: A.icon(c, 4); path(c, 'M3 1L13 1L13 8C13 12 8 14 8 14C8 14 3 12 3 8Z', '#7fb7e8', INK, 1.8); line(c, [8, 3.6, 8, 11], '#fff', 1.8); break;
    case 4: A.icon(c, 1); speed(c); break;
    case 5: A.icon(c, 3); speed(c); break;
    case 6: path(c, 'M-11-3C-13 5-11 13 0 13C11 13 13 5 11-3Z', '#e9f3f6', INK, 2.1); for (const [x, y] of [[-5, 6], [3, 7.4], [0, 1], [7, 2.4], [-7, 0]]) ell(c, x, y, 3.8, 3.8, 0, '#3a2020', INK, 1.2); for (const [x, y] of [[-6.2, 4.8], [1.8, 6.2], [-1.2, -.2], [5.8, 1.2]]) ell(c, x, y, 1.1, .8, -.6, 'rgba(255,255,255,.8)'); path(c, 'M-11-3C-6-7-4-9-4-13L4-13C4-9 6-7 11-3C5-1-5-1-11-3Z', 'rgba(255,255,255,.85)', INK, 2); line(c, [-4.6, -9, 4.6, -9], '#e24a3f', 3); break;
    case 7: path(c, 'M-15 7C-16 0-13-2-9-3L-5-10C-4-11-3-11-2-11L6-11C8-11 9-10 10-8L12-3C15-2 16 1 15 7Z', '#ffc928', INK, 2.1); path(c, 'M-6.4-3.4L-3.4-8.6L1-8.6L1-3.4ZM3-3.4L3-8.6L6.4-8.6L9-3.4Z', '#bfe6f2', INK, 1.3); rr(c, -3, -15, 8, 4.4, 1.2, '#fff6dc', INK, 1.5); for (const x of [-8, 8]) { ell(c, x, 7.4, 4.2, 4.2, 0, '#33303a', INK, 1.5); ell(c, x, 7.4, 1.7, 1.7, 0, '#cfd8dc'); } ell(c, 14, 1.4, 1.5, 1.9, 0, '#fff7c0'); line(c, [-14, 2.4, 14, 2.4], '#d99c12', 1.4); break;
    case 8: path(c, 'M-4-13C-8-13-9-9-8-6L-14 6L-9 9L-8 6L-9 14L9 14L8 6L9 9L14 6L8-6C9-9 8-13 4-13C2-15-2-15-4-13Z', '#ffd94a', INK, 2.1); path(c, 'M-4-10C-5-7-3-4 0-4C3-4 5-7 4-10C2-12-2-12-4-10Z', '#fff2c4', INK, 1.4); line(c, [0, -3, 0, 13], '#d9a51e', 1.5); for (const y of [0, 5, 10]) ell(c, 2.6, y, .9, .9, 0, INK); for (const [x, y] of [[-12, -9], [12, -10], [13, -3]]) path(c, `M${x} ${y - 3}C${x + 2.4} ${y} ${x + 1.6} ${y + 2.4} ${x} ${y + 2.4}C${x - 1.6} ${y + 2.4} ${x - 2.4} ${y} ${x} ${y - 3}Z`, '#6cc1ea', INK, 1); break;
    case 9: line(c, [0, -14, 0, 12], '#b98a4a', 2.4); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { c.save(); c.translate(s * 3, -8 + i * 6); c.rotate(s * .7); rr(c, -2.6, -1.4, 5.2, 9.4, 1.4, '#e3262e', INK, 1.5); line(c, [-2, .8, 2, .8], '#ffd23c', 1.5); c.restore(); } path(c, 'M0-18L1.6-14.6L5-14L1.8-12L2-8.6L0-11L-2-8.6L-1.8-12L-5-14L-1.6-14.6Z', '#ffe066', INK, 1.1); break;
    case 10: path(c, 'M-7 1C-12-4-10-14 0-14C10-14 12-4 7 1C5 3 5 5 5 7L-5 7C-5 5-5 3-7 1Z', '#6a7488', INK, 2.1); path(c, 'M-6-6C-5-9-3-10.6 0-11', null, 'rgba(255,255,255,.6)', 2); rr(c, -5, 7, 10, 6, 2, '#aeb6c2', INK, 1.8); line(c, [-4.4, 10, 4.4, 10], '#6a7488', 1.3); path(c, 'M2-9L-4-1L0-1L-2 5L5-4L1-4Z', '#ffe066', INK, 1.5); break;
  }
  c.restore();
};
function plus(c, x, y) { ell(c, x, y, 5.6, 5.6, 0, '#43b05c', INK, 1.7); line(c, [x - 3, y, x + 3, y], '#fff', 2); line(c, [x, y - 3, x, y + 3], '#fff', 2); }
function speed(c) { for (let i = 0; i < 3; i++) line(c, [-16, -2 + i * 5, -10.6 - (i % 2), -2 + i * 5], '#fff', 2); path(c, 'M8 4L14 8.6L8 13.2Z', '#43b05c', INK, 1.7); }
A.bagSprite = (k, s) => A.sprite('g' + k, 38, 40, s, c => A.bagIcon(c, k));
const url = {};
const toURL = (key, w, h, draw) => { if (url[key]) return url[key]; const d = 2, cv = canvas(w * d, h * d), c = cv.getContext('2d'); c.scale(d, d); draw(c); return url[key] = cv.toDataURL(); };
A.bagURL = k => toURL('g' + k, 38, 40, c => { c.translate(19, 20); A.bagIcon(c, k); });
A.itemURL = k => toURL('i' + k, 36, 38, c => { c.translate(18, 19); A.icon(c, k, 0); });

/* 大頭貼（名單、聊天用；靜態圖，不用每幀重畫） */
A.faceURL = (ch, hat, eye) => toURL('f' + ch + '_' + (hat || 0) + '_' + (eye || 0), 48, 52, c => { c.translate(22, hat ? 60 : 66); const z = hat ? .96 : 1.22; c.scale(z, z); A.char(c, ch, { t: 1, face: 1, eye: eye || 0, hat: hat || 0, lid: 0, curl: 1 }); });

/* 五味集章 */
A.stamp = (c, f, r, on) => { const [s, col] = PJ.FLAV[f]; ell(c, 0, 0, r, r, 0, on === 0 ? 'rgba(255,246,224,.12)' : '#fff6e0', on === 0 ? 'rgba(255,246,224,.4)' : INK, r * .14); if (on !== 0) { c.beginPath(); c.arc(0, 0, r * .8, 0, TAU); c.strokeStyle = col; c.lineWidth = r * .13; c.stroke(); } txt(c, s, 0, r * .06, r * 1.08, on === 0 ? 'rgba(255,246,224,.42)' : col); };
const icon0 = A.icon; A.icon = function (c, k, f) { if (k === PJ.IT.STAMP) { c.save(); c.rotate(-.12); A.stamp(c, f | 0, 12.5); c.restore(); } else icon0(c, k, f); };

/* 泡泡花樣 */
const MARK = {
  1: c => path(c, 'M0 7C-9 1-8-6-4-6C-1.6-6 0-4 0-2.4C0-4 1.6-6 4-6C8-6 9 1 0 7Z', '#ff6f8f'),
  2: c => path(c, 'M0-8L2.3-2.6L8-2L3.7 1.8L5 7.4L0 4.4L-5 7.4L-3.7 1.8L-8-2L-2.3-2.6Z', '#ffd24a'),
  3: c => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; ell(c, cos(a) * 4.6, sin(a) * 4.6, 3.5, 3.5, 0, '#fff'); } ell(c, 0, 0, 2.7, 2.7, 0, '#ffc93c'); },
  4: c => { ell(c, 0, 2.6, 4.6, 3.8, 0, '#e48a9d'); for (const [x, y] of [[-5.4, -1.6], [-2, -4.8], [2, -4.8], [5.4, -1.6]]) ell(c, x, y, 1.9, 2.3, 0, '#e48a9d'); },
  5: c => { ell(c, -3.4, -2, 1.5, 2.2, 0, INK); ell(c, 3.4, -2, 1.5, 2.2, 0, INK); path(c, 'M-4.6 2.4C-2.4 5.8 2.4 5.8 4.6 2.4', null, INK, 1.9); },
  6: c => { for (const [x, y] of [[-5, 5], [0, 7.4], [5, 5], [-2, 2.6], [3, 2.2]]) ell(c, x, y, 2.3, 2.3, 0, '#4a2a22'); },
  7: c => { ['#ff6b6b', '#ffd24a', '#5fd38a', '#5fb4f0'].forEach((k, i) => { c.beginPath(); c.arc(0, 5, 11 - i * 2.4, Math.PI * 1.08, Math.PI * 1.92); c.strokeStyle = k; c.lineWidth = 2.3; c.stroke(); }); }
};
const bub0 = A.bubble;
A.bubble = (ch, s, team, sk) => { if (!sk) return bub0(ch, s, team); return A.sprite('b' + ch + (team || '') + '#' + sk, 44, 44, s, c => { c.save(); c.translate(-22, -22); c.drawImage(bub0(ch, s, team), 0, 0, 44, 44); c.restore(); c.lineCap = 'round'; c.globalAlpha = .86; MARK[sk](c); c.globalAlpha = 1; c.beginPath(); c.arc(0, 0, 12.4, 3.5, 4.6); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.8; c.stroke(); }); };

/* 等級燈籠：顏色跟著稱號走，中間是等級 */
const TIER = ['#9fb0a8', '#7fb069', '#2a9d8f', '#3b8fc4', '#7a6bd0', '#c05ab0', '#e2603f', '#e0962e', '#d9b21e', '#e3262e'];
A.badge = lv => { const k = Math.min(9, (lv - 1) / 3 | 0), col = TIER[k]; return `<svg class="bdg" viewBox="0 0 28 30" aria-label="等級 ${lv}"><path d="M9 3h10v4H9z M10 24h8v3h-8z" fill="#4b2f28"/><ellipse cx="14" cy="15.5" rx="12.4" ry="9.8" fill="${col}" stroke="#2a1a2b" stroke-width="2"/><path d="M8.6 7.6C5.6 12 5.6 19 8.6 23.4M19.4 7.6c3 4.4 3 11.4 0 15.8" stroke="rgba(42,26,43,.25)" stroke-width="1.5" fill="none"/>${k > 6 ? '<path d="M14 27v3M11.6 27v2M16.4 27v2" stroke="#ffd24a" stroke-width="1.6"/>' : ''}<text x="14" y="${lv > 9 ? 19.6 : 20}" text-anchor="middle" font-size="${lv > 9 ? 11.5 : 13}" font-weight="700" fill="#fff" stroke="#2a1a2b" stroke-width="2.6" paint-order="stroke">${lv | 0}</text></svg>`; };

/* ───────────── 夜市牌樓（入口畫面） ───────────── */
const GW = 960, GH = 720; let gs = null, gk = '';
const WALK = [0, 8, 9, 3, 12, 5, 10, 13].map((c, i) => i % 2 && Math.random() < .5 ? [15, 11, 14, 1][i >> 1] : c);
function gateBack(c) {
  const g = c.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#0f2f42'); g.addColorStop(.5, '#1f6670'); g.addColorStop(.84, '#e58f56'); g.addColorStop(1, '#f7c878'); c.fillStyle = g; c.fillRect(-900, -700, GW + 1800, GH + 1400);
  const r = A.rng(77); for (let i = 0; i < 150; i++) ell(c, -500 + r() * 1960, -420 + r() * 680, .8 + r() * 1.1, .8 + r() * 1.1, 0, 'rgba(255,244,214,.75)');
  A.glow(c, 742, 128, 190, '#ffe6a3', .5); ell(c, 742, 128, 52, 52, 0, '#fff2c9'); ell(c, 726, 116, 10, 8, 0, 'rgba(217,164,65,.25)'); ell(c, 760, 146, 8, 6, 0, 'rgba(217,164,65,.25)');
  for (let i = -12; i < 30; i++) { const x = i * 62 - 14, h = 120 + r() * 170; c.fillStyle = '#1a4854'; c.fillRect(x, 520 - h, 56, h + 60); for (let y = 0; y < h - 24; y += 22) for (let q = 0; q < 3; q++) if (r() < .42) { c.fillStyle = r() < .3 ? 'rgba(255,190,100,.7)' : 'rgba(255,226,150,.42)'; c.fillRect(x + 7 + q * 15, 534 - h + y, 9, 11); } }
  /* 兩側招牌 */
  for (const [x, y, s, col] of [[66, 214, '鹹酥雞', '#e8513f'], [-60, 190, '愛玉', '#e0b01f'], [894, 208, '木瓜牛奶', '#ff8f3c'], [1020, 190, '撈金魚', '#2fa6b8']]) { rr(c, x - 21, y, 42, s.length * 31 + 16, 8, mix(col, '#12333e', .25)); rr(c, x - 16, y + 5, 32, s.length * 31 + 6, 6, '#fff3d4'); [...s].forEach((q, i) => txt(c, q, x, y + 25 + i * 30, 26, mix(col, '#12333e', .1))); A.glow(c, x, y + 60, 96, col, .26); }
  /* 攤位 */
  const st = (x, y, w, h, col, name) => { rr(c, x, y - h, w, h, 3, '#33202f'); const q = c.createLinearGradient(0, y - h, 0, y); q.addColorStop(0, '#ffd98a'); q.addColorStop(1, '#ff9d4d'); c.fillStyle = q; c.fillRect(x + 9, y - h + 34, w - 18, h - 84); for (let i = 0; i < 4; i++) { const px = x + 26 + i * (w - 52) / 3; ell(c, px, y - 56, 13, 9, 0, ['#d9683c', '#f3d08a', '#8fbf5a', '#e4757a'][(i + name.length) % 4]); ell(c, px - 3, y - 59, 4, 2.4, -.4, 'rgba(255,255,255,.5)'); } rr(c, x - 5, y - 48, w + 10, 48, 3, '#a8562e'); rr(c, x - 5, y - 48, w + 10, 9, 3, '#e0a05a'); for (let i = 1; i < 5; i++) line(c, [x + i * w / 5, y - 36, x + i * w / 5, y - 4], '#8a4422', 2); const n = Math.round(w / 23), s = w / n; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(x + i * s, y - h - 6); c.lineTo(x + (i + 1) * s, y - h - 6); c.lineTo(x + (i + 1) * s, y - h + 34); c.arc(x + (i + .5) * s, y - h + 34, s / 2, 0, Math.PI); c.closePath(); c.fillStyle = i % 2 ? '#fff3df' : col; c.fill(); } rr(c, x + w * .14, y - h - 42, w * .72, 38, 7, mix(col, '#1a1030', .35)); rr(c, x + w * .14 + 4, y - h - 38, w * .72 - 8, 30, 5, '#fff6dc'); txt(c, name, x + w / 2, y - h - 22, 21, mix(col, '#1a1030', .2)); A.glow(c, x + w / 2, y - 90, w * .8, '#ffb35c', .24); };
  st(-400, 590, 190, 164, '#b34a86', '地瓜球'); st(1172, 590, 190, 164, '#7a4bb0', '棉花糖'); st(-190, 590, 190, 164, '#8a5a3c', '珍珠奶茶'); st(14, 590, 196, 164, '#d8433a', '臭豆腐'); st(750, 590, 196, 164, '#2f8f83', '蚵仔煎'); st(962, 590, 190, 164, '#d9932a', '烤玉米');
  /* 牌樓 */
  const post = x => { rr(c, x - 25, 214, 50, 384, 5, '#c8362c', INK, 4); rr(c, x - 18, 216, 11, 380, 4, 'rgba(255,255,255,.2)'); rr(c, x + 10, 216, 11, 380, 4, 'rgba(60,8,16,.24)'); for (const y of [262, 520]) { rr(c, x - 29, y, 58, 17, 4, '#ffc93c', INK, 3); } rr(c, x - 40, 570, 80, 36, 7, '#8b8f96', INK, 4); rr(c, x - 40, 570, 80, 10, 5, '#b9bdc3'); }; post(262); post(698);
  rr(c, 214, 292, 532, 34, 5, '#a92a22', INK, 4); for (let i = 0; i < 14; i++) rr(c, 232 + i * 36, 299, 24, 20, 4, i % 2 ? '#ffc93c' : '#2a9d8f', INK, 2);
  const roof = (y, w, h, k) => { const L = 480 - w / 2, Rr = 480 + w / 2; pathd(c, `M${L - 34} ${y - 16}C${L - 10} ${y + 6} ${L + 20} ${y + 4} ${L + 44} ${y}L${Rr - 44} ${y}C${Rr - 20} ${y + 4} ${Rr + 10} ${y + 6} ${Rr + 34} ${y - 16}C${Rr + 8} ${y - 26} ${Rr - 40} ${y - h * .6} ${Rr - 70} ${y - h}L${L + 70} ${y - h}C${L + 40} ${y - h * .6} ${L - 8} ${y - 26} ${L - 34} ${y - 16}Z`, k, INK, 4); c.save(); c.beginPath(); c.rect(L - 40, y - h, w + 80, h); c.clip(); for (let i = 0; i < w / 17; i++) { const x = L + 8 + i * 17, d = (x - 480) / (w / 2); line(c, [x + d * 20, y, 480 + (x - 480) * .74, y - h], 'rgba(255,255,255,.17)', 3); } c.restore(); rr(c, L + 62, y - h - 8, w - 124, 13, 6, '#ffc93c', INK, 3.4); };
  roof(222, 616, 52, '#23766c'); rr(c, 262, 86, 436, 122, 14, '#7c1f1c', INK, 5); rr(c, 276, 99, 408, 96, 9, '#fff3d4', INK, 3); roof(94, 470, 44, '#2a8c80');
  path(c, 'M480 30L488 46L506 48L493 60L497 78L480 69L463 78L467 60L454 48L472 46Z', '#ffd24a', INK, 3.4);
  /* 地面 */
  const f = c.createLinearGradient(0, 588, 0, GH); f.addColorStop(0, '#7a5a5a'); f.addColorStop(1, '#3c2a3c'); c.fillStyle = f; c.fillRect(-900, 590, GW + 1800, 900); c.strokeStyle = 'rgba(255,224,170,.13)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = 600 + i * i * 7 + i * 10; c.beginPath(); c.moveTo(-900, y); c.lineTo(GW + 900, y); c.stroke(); } for (let i = -22; i < 40; i++) { c.beginPath(); c.moveTo(480 + (i - 9) * 40, 590); c.lineTo(480 + (i - 9) * 160, 1070); c.stroke(); } A.glow(c, 480, 640, 330, '#ffb35c', .34);
}
/* v: { s 縮放, cx 牌樓中心的 x, y0 場景頂端的 y }；靜態部分先畫成一張圖，只在尺寸改變時重畫 */
A.gate = function (c, W, H, t, dpr, v) {
  const s = v.s, x0 = 480 - v.cx / s, y0 = -v.y0 / s, vw = W / s, vh = H / s, ds = Math.min(2.2, s * dpr), key = [ds.toFixed(2), W | 0, H | 0, v.cx | 0, v.y0 | 0, A.gateV].join();
  if (gk !== key) { gk = key; gs = canvas(vw * ds, vh * ds); const q = gs.getContext('2d'); q.scale(ds, ds); q.translate(-x0, -y0); q.lineJoin = 'round'; q.lineCap = 'round'; gateBack(q); }
  c.save(); c.scale(s, s); c.translate(-x0, -y0); c.lineJoin = 'round'; c.lineCap = 'round'; c.drawImage(gs, x0, y0, vw, vh);
  /* 招牌字：一個一個輕輕晃 */
  [...'噗啾夜市'].forEach((q, i) => { c.save(); c.translate(332 + i * 98.6, 149); c.rotate([-.08, .06, -.05, .08][i] + sin(t * 1.6 + i) * .018); txt(c, q, 0, 0, 82, i === 1 ? '#fff6e0' : '#ffd24a', INK, 17); txt(c, q, 0, 0, 82, i === 1 ? '#ffffff' : '#e24a3f', null, 0); c.restore(); });
  /* 跑馬燈泡 */
  const N = 46; for (let i = 0; i < N; i++) { const p = i / N * 1068, on = (i + (t * 7 | 0)) % 3 === 0; let x, y; if (p < 408) { x = 276 + p; y = 92; } else if (p < 534) { x = 691; y = 92 + (p - 408) * .87; } else if (p < 942) { x = 684 - (p - 534); y = 202; } else { x = 269; y = 202 - (p - 942) * .87; } if (on) A.glowS(c, x, y, 13, '#ffe08a', .8); ell(c, x, y, 3.6, 3.6, 0, on ? '#fff7cf' : '#d9973a'); }
  /* 燈籠與燈串 */
  const L = (x, y, k, z, ch) => { c.save(); c.translate(x, y); c.rotate(sin(t * 1.3 + x) * .07); A.glowS(c, 0, 24 * z, 56 * z, k, .5); line(c, [0, -16, 0, 4], 'rgba(20,16,30,.8)', 2.4); rr(c, -8 * z, 2, 16 * z, 7 * z, 2, '#3a2420', INK, 1.6); ell(c, 0, 24 * z, 22 * z, 18 * z, 0, k, INK, 2.6); path(c, 'M-9 9C-15 17-15 31-9 39M9 9C15 17 15 31 9 39', null, 'rgba(60,10,20,.28)', 2); rr(c, -8 * z, 39 * z, 16 * z, 6 * z, 2, '#3a2420', INK, 1.6); line(c, [0, 45 * z, sin(t * 2 + x) * 2, 60 * z], '#ffcc4d', 3); if (ch) txt(c, ch, 0, 24.6 * z, 19 * z, '#ffe9a8'); c.restore(); };
  L(322, 336, '#e23c32', 1.05, '泡'); L(638, 336, '#e23c32', 1.05, '泡'); L(400, 334, '#f0932e', .8); L(560, 334, '#f0932e', .8);
  A.bulbs(c, -260, 176, 226, 236, 40, 15, ['#ffd24a', '#ff8f6b', '#8fe3d0']); A.bulbs(c, 734, 236, 1220, 176, 40, 15, ['#ffd24a', '#ff8f6b', '#8fe3d0']);
  /* 逛街的角色：每隻速度不同 */
  for (let i = 0; i < 8; i++) {
    const per = 1700, d = i % 2 ? 1 : -1, u = ((i * 211 + t * (34 + i * 5.3)) % per + per) % per - 370, x = d > 0 ? u : GW - u, y = 614 + (i * 37 % 5) * 10, z = 1.3 + (y - 614) / 110;
    c.save(); c.translate(x, y); c.scale(z, z); ell(c, 0, 1, 15, 3.4, 0, 'rgba(20,10,24,.34)'); A.char(c, WALK[i], { t: (t + i) * .62, run: 1, face: d, hat: [1, 4, 0, 9, 0, 5, 7, 0][i], eye: (t * .9 + i) % 3.7 < .12 ? 1 : 0 }); c.restore();
  }
  /* 飄起來的泡泡 */
  for (let i = 0; i < 11; i++) { const u = ((t * (.045 + i * .004) + i * .137) % 1), x = 60 + (i * 167 % 860) + sin(t + i * 2) * 18, y = 640 - u * 700, r = 13 + (i * 7 % 13); c.globalAlpha = Math.min(1, u * 8, (1 - u) * 5) * .85; c.drawImage(A.bubble(i % 8, 2, '', i % 4 === 0 ? 1 + i % 7 : 0), x - r * 1.36, y - r * 1.36, r * 2.72, r * 2.72); c.globalAlpha = 1; }
  c.restore();
};
A.gateV = 0;
})(typeof window !== 'undefined' ? window : globalThis);
