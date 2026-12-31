/* 噗啾夜市 Online — 底層：狀態、版面、輸入、遊戲迴圈
   其他檔案（flow.js 連線流程、views.js 畫面、main.js 按鈕動作）都掛在 PJ.X 上。 */
(function () {
'use strict';
const PJ = window.PJ, A = PJ.Art, Au = PJ.Audio, Sv = PJ.Save, { IN, IT, CHARS } = PJ;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app'), ui = $('#ui'), frameEl = $('#frame'), pad = $('#pad'), bar = $('#bar'), hbEl = $('#hb'), emos = $('#emos'), gsay = $('#gsay');
const prof = Sv.load(), touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;

const X = PJ.X = {
  $, esc, ui, pad, bar, hbEl, emos, gsay, app, prof, touch, R: new PJ.Render($('#cv')), ME: 'me',
  scr: 'gate', inGame: false, paused: false, result: 0, T: 0,
  room: null,      /* 自己主持的房間（單機也是） */
  link: null,      /* 連到別人房間的線路 */
  host: null,      /* 開放給別人連進來的線路 */
  net: null,       /* 私人伺服器的常駐連線 */
  game: null, lobby: null, tut: null, sim: null, chat: [], says: {}, code: '', opening: false, street: prof.street | 0,
  env: { server: null, croom: null, art: !!window.claude || /claude/.test(location.hostname) }
};
X.online = () => !!(X.link || X.host);
X.myId = () => X.link ? X.game && X.game.id : X.ME;
X.isOwner = () => !X.lobby || X.lobby.npc < 0 && X.lobby.owner === X.myId();
X.act = m => { if (X.link) X.link.send(m); else if (X.room) X.room.msg(X.ME, m); };
X.applySet = () => { Au.mv = prof.set.mv; Au.sv = prof.set.sv; Au.vol(); X.R.calm = !!prof.set.calm; }; X.applySet();
let tt = 0; X.toast = (s, ms) => { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms || 2300); }; X.untoast = () => $('#toast').classList.remove('on');

/* ───────────── 版面 ───────────── */
let rot = false, L = null;
const inset = n => { const d = document.createElement('div'); d.style.cssText = `position:absolute;visibility:hidden;height:var(${n})`; document.body.appendChild(d); const v = d.offsetHeight; d.remove(); return v; };
const box = (e, x, y, w, h) => { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = w === undefined ? '' : w + 'px'; e.style.height = h === undefined ? '' : h + 'px'; e.style.right = e.style.bottom = ''; };
function layout() {
  const vw = innerWidth, vh = innerHeight; if (!vw || !vh) return;
  rot = vh > vw * 1.02 && !!prof.set.rot; const w = rot ? vh : vw, h = rot ? vw : vh, tall = h > w * 1.02, g = X.inGame, tab = !tall && w >= 820 && h >= 540, win = g ? !touch && w >= 560 && h >= 420 : tab, pt = tall && !win, st = rot ? 0 : inset('--st'), sb = rot ? 0 : inset('--sb'), dpr = Math.min(w * h > 1.6e6 ? 1.5 : 2, window.devicePixelRatio || 1);
  app.style.width = w + 'px'; app.style.height = h + 'px'; app.style.transform = rot ? 'rotate(90deg) translateY(-100%)' : ''; app.className = (pt ? 'pt' : win ? 'win' : 'ls') + (prof.set.swap ? ' swap' : '') + (touch ? ' touch' : '');
  /* 桌機：4:3 的視窗 */
  const m = 12, wh = Math.min(h - m * 2, (w - m * 2) * .75), ww = wh / .75, wx = Math.round((w - ww) / 2), wy = Math.round((h - wh) / 2), rem = win ? Math.max(ww / 64, Math.min(14, ww / 56)) : pt ? Math.max(13, Math.min(touch ? 24 : 18, w / 25)) : Math.max(12, Math.min(22, Math.min(h / 25.5, w / 52)));
  document.documentElement.style.fontSize = rem.toFixed(3) + 'px'; if (pt && w / rem > 36) app.className += ' wide'; if (win) box(ui, wx, wy, ww, wh); else box(ui, 0, 0, w, h); box(frameEl, wx, wy, ww, wh); frameEl.hidden = !win;
  const n = X.game && X.game.S ? X.game.S.P.length : 4;
  if (win && !touch) { const gh = ww * 9 / 16, k = ww / 960; L = { w, h, dpr, win: 1, wx, wy, ww, wh, gx: wx, gy: wy, gw: ww, gh, hk: 1, hud: { x: wx, y: wy, w: ww, h: 40 } }; if (g) { box(hbEl, wx + 442 * k, wy + gh + 100 * k, 402 * k); box(bar, wx + 856 * k, wy + gh + 100 * k, 96 * k, 74 * k); box(gsay, wx + 8 * k, wy + gh + 128 * k, 424 * k); box(emos, wx + ww - 330 * k, wy + gh - 210 * k); } }
  else if (pt) { const rows = n <= 2 ? 1 : n === 4 ? 2 : Math.ceil(n / 3), hh = g ? rows * 44 + 6 : 0, top = g ? st : 0, ph = g && touch ? 332 + sb : g ? 110 : 0, gy = top + hh, gh = g ? Math.max(220, Math.min(h - gy - ph, w * 1.5)) : h; L = { w, h, dpr, pt: 1, gx: 0, gy: g ? gy : 0, gw: w, gh, hud: { x: 0, y: top, w, h: hh }, hk: 1, ww: w, wh: h }; if (g) { const y = gy + gh + 5; box(hbEl, 6, y + rem * 3.1, w - 12); box(bar, 6, y, w - 12); bar.style.justifyContent = 'center'; box(gsay, 8, top + hh + 40, w - 16); box(emos, 10, y - rem * 6.6, w - 20); } }
  else { const tc = g && touch, s = Math.min(w / 960, h / 540) * (tc && h < 620 ? .93 : 1), gh = 540 * s, gy = tab && touch ? Math.min(60, (h - gh) / 3) : tc && h < 620 ? 2 : (h - gh) / 2, gw = 960 * s, hk = Math.max(.8, Math.min(1.7, s)); L = { w, h, dpr, win: win && !g ? 1 : 0, wx, wy, ww: win ? ww : w, wh: win ? wh : h, gx: 0, gy, gw: w, gh, hud: { x: (w - gw) / 2, y: gy > 48 * hk ? gy - 46 * hk : gy + 1, w: gw, h: 46 * hk }, hk }; if (g) { const by = tab ? gy + gh + 14 : Math.min(h - rem * 3, gy + gh - 45 * s); box(hbEl, 0, by, w); box(bar, w - rem * 11.5 - inset('--sr'), L.hud.y + L.hud.h + 4); box(gsay, w * .28, L.hud.y + L.hud.h + 6, w * .44); box(emos, w - rem * 17, L.hud.y + L.hud.h + rem * 3.4); } }
  X.L = L; X.R.layout(L); X.hud(true);
}
X.layout = layout; X.rotated = () => rot;
addEventListener('resize', () => { clearTimeout(layout.t); layout.t = setTimeout(layout, 60); }); addEventListener('orientationchange', () => setTimeout(layout, 250));

/* ───────────── 鍵盤 ───────────── */
const keys = new Set(), latch = new Set(); X.keys = keys;
const K1 = { L: ['KeyA'], R: ['KeyD'], D: ['KeyS'], J: ['KeyW'], B: ['KeyF'], P: ['KeyG'], I: ['KeyH'] }, K2 = { L: ['ArrowLeft'], R: ['ArrowRight'], D: ['ArrowDown'], J: ['ArrowUp'], B: ['Comma', 'Numpad1', 'KeyM'], P: ['Period', 'Numpad2'], I: ['Slash', 'Numpad3'] };
/* 一個人玩：照早期線上遊戲的習慣，上鍵跳、空白鍵吹泡 */
const KD = { L: ['ArrowLeft', 'KeyA'], R: ['ArrowRight', 'KeyD'], D: ['ArrowDown', 'KeyS'], J: ['ArrowUp', 'KeyW'], B: ['Space', 'KeyZ'], P: ['KeyC'], I: ['KeyX', 'KeyV'] };
const KN = { Space: '空白鍵', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", ShiftLeft: '左 Shift', ShiftRight: '右 Shift', ControlLeft: '左 Ctrl', ControlRight: '右 Ctrl', AltLeft: '左 Alt', AltRight: '右 Alt', Enter: 'Enter', Tab: 'Tab' };
X.keyName = c => KN[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', '數字鍵 ');
X.keyMap = () => { const o = prof.set.keys || {}, r = {}; for (const k in KD) r[k] = o[k] ? [o[k]] : KD[k].filter(c => !Object.values(o).includes(c)); return r; };
let KS = X.keyMap(), GK = new Set(); X.rekey = () => { KS = X.keyMap(); GK = new Set([K1, K2, KS].flatMap(k => Object.values(k).flat())); }; X.rekey();
const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
X.bind = null;                                                                    /* 設定畫面正在等一個按鍵 */
addEventListener('keydown', e => {
  Au.init(); if (X.bind) { e.preventDefault(); const f = X.bind; X.bind = null; f(e.code === 'Escape' ? null : e.code); return; }
  if (typing(e)) { if (e.code === 'Escape') e.target.blur(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP' && X.inGame) { if (X.inGame && !X.result) X.go.pause(); else if (!X.inGame) { const d = ui.querySelector('.dlg [data-a="closed"]') || ui.querySelector('[data-a="back"]'); if (d) d.click(); } return; }
  if (!X.inGame) return;
  if (e.code === 'Enter' && !X.result && !ui.querySelector('.dlg')) { e.preventDefault(); X.go.gchat(); return; }
  if (e.code === 'KeyT' && !X.result) { X.go.emo(); return; }
  if (/^Digit[1-8]$/.test(e.code)) { const n = +e.code[5] - 1; e.preventDefault(); if (!emos.hidden) { X.go.shout({ n }); return; } if (n < 6 && !e.repeat) hbBits |= PJ.HB(n); return; }
  if (GK.has(e.code)) { e.preventDefault(); keys.add(e.code); latch.add(e.code); }
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); ptr.clear(); });
const kb = m => { let b = 0; for (const k in m) for (const c of m[k]) if (keys.has(c) || latch.has(c)) b |= IN[k]; return b; };

/* ───────────── 手把 ───────────── */
const gps = () => { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(g => g && g.connected && g.buttons.length > 3); } catch (e) { return []; } };
const gpb = g => { const p = i => g.buttons[i] && g.buttons[i].pressed; let b = 0; const x = g.axes[0] || 0, y = g.axes[1] || 0; if (x < -.4 || p(14)) b |= IN.L; if (x > .4 || p(15)) b |= IN.R; if (y > .6 || p(13)) b |= IN.D; if (p(0) || p(12)) b |= IN.J; if (p(2) || p(7)) b |= IN.B; if (p(1) || p(5)) b |= IN.P; if (p(3) || p(4)) b |= IN.I; return b; };

/* ───────────── 觸控：手指可以在按鍵之間滑動，不用抬起來 ───────────── */
const ptr = new Map(); let tb = 0, tl = 0, hbBits = 0; const BT = [['#bJ', IN.J], ['#bB', IN.B], ['#bP', IN.P], ['#bI', IN.I]].map(([s, b]) => ({ el: $(s), b })), dp = $('#dpad'), di = { l: dp.querySelector('.l'), r: dp.querySelector('.r'), d: dp.querySelector('.d') };
const loc = e => rot ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };
function touchBits() {
  let b = 0; const dx0 = dp.offsetLeft, dy0 = dp.offsetTop, dw = dp.offsetWidth, dh = dp.offsetHeight;
  for (const p of ptr.values()) {
    if (p.k === 'd') { const x = p.x - (dx0 + dw / 2), y = p.y - (dy0 + dh / 2); if (y > dh * .2 && Math.abs(x) < dw * .24) b |= IN.D; else { if (x < -7) b |= IN.L; else if (x > 7) b |= IN.R; if (y > dh * .36) b |= IN.D; } }
    else { let bd = 1e9, q = null; for (const t of BT) { const r = t.el.offsetWidth / 2, d = Math.hypot(p.x - t.el.offsetLeft - r, p.y - t.el.offsetTop - r) / r; if (d < bd) { bd = d; q = t; } } if (q && bd < 1.65) b |= q.b; }
  }
  return b;
}
function upd() { const n = touchBits(); tl |= n & ~tb; if (n !== tb) { tb = n; for (const t of BT) t.el.classList.toggle('on', !!(n & t.b)); di.l.classList.toggle('on', !!(n & 1)); di.r.classList.toggle('on', !!(n & 2)); di.d.classList.toggle('on', !!(n & 4)); } }
X.liftTouch = () => { ptr.clear(); upd(); };
app.addEventListener('pointerdown', e => { Au.init(); if (!X.inGame || X.paused || pad.hidden || e.target.closest('button,input,#ui>*,#emos,#hb,#gsay')) return; const p = loc(e), l = dp.offsetLeft - 40, t = dp.offsetTop - 60; p.k = p.x > l && p.x < dp.offsetLeft + dp.offsetWidth + 40 && p.y > t ? 'd' : 'b'; ptr.set(e.pointerId, p); upd(); });
addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const q = loc(e); p.x = q.x; p.y = q.y; upd(); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (ptr.delete(e.pointerId)) upd(); });
for (const n of ['touchstart', 'touchmove']) app.addEventListener(n, e => { if (X.inGame && !e.target.closest('button,input,.scr,.dlg,#emos,#hb')) e.preventDefault(); }, { passive: false });
app.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea,.log')) e.preventDefault(); }); document.addEventListener('gesturestart', e => e.preventDefault());
hbEl.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); hbBits |= PJ.HB(+b.dataset.i); });

/* 把這台裝置上每個人的按鍵收成位元，依 li（第幾個本機玩家）排列 */
function collect() {
  const seats = X.game.mine().map(i => X.lobby ? X.lobby.seats[i].li : 0), n = seats.length ? Math.max(...seats) + 1 : 1, g = gps(), o = new Array(n).fill(0);
  if (n === 1) { o[0] = kb(KS) | tb | tl; for (const q of g) o[0] |= gpb(q); }
  else { const kbs = [K1, K2]; let gi = 0, ki = 0; const free = Math.max(0, n - g.length); for (let i = 0; i < n; i++) { if (i < free && ki < 2) o[i] = kb(kbs[ki++]); else if (g[gi]) o[i] = gpb(g[gi++]); } o[0] |= tb | tl; }
  o[0] |= hbBits; latch.clear(); tl = 0; hbBits = 0; for (let i = 0; i < n; i++) if ((o[i] & 3) === 3) o[i] &= ~3; return o;
}

/* 觸控鍵上的道具圖示、快捷列：只有內容變了才重畫 */
let padK = '', padR = -1, hbK = '', hbC = '';
X.hud = force => {
  const S = X.game && X.game.S; if (!X.inGame || !S) { padK = hbK = ''; return; } const p = S.P[X.game.mine()[0]]; if (!p) { hbEl.hidden = true; return; }
  if (!pad.hidden) { const k = p.item + ':' + p.pearl; if (k !== padK || force) { padK = k; const bi = BT[3].el, bp = BT[2].el; bi.querySelectorAll('canvas').forEach(c => c.remove()); bi.classList.toggle('has', !!p.item); bi.classList.toggle('off', !p.item); if (p.item) bi.appendChild(A.iconCanvas(p.item, 36)); bi.querySelector('b').textContent = p.item ? PJ.ITEMS[p.item].name.slice(0, 4) : '道具'; bp.classList.toggle('off', !p.pearl); bp.querySelector('b').innerHTML = '珍珠<br>×' + p.pearl; }
    const rf = p.pearl < PJ.pearlBase(p) ? Math.round(p.prt / PJ.pearlEvery(p) * 24) / 24 : 0; if (rf !== padR || force) { padR = rf; BT[2].el.style.setProperty('--rf', rf * 360 + 'deg'); } }
  const has = S.cfg.hb && (X.L.win || p.hb.some(k => k)), k = has ? p.hb.join() + '|' + p.hu : ''; hbEl.hidden = !has || !!X.result; if (k !== hbK || force) { hbK = k; hbEl.innerHTML = has ? Array.from({ length: 6 }, (_, i) => { const q = p.hb[i] | 0; return q ? `<button type="button" data-i="${i}" class="${p.hu >> i & 1 ? 'u' : ''}" aria-label="${PJ.BAG[q].name}" title="${PJ.BAG[q].name}：${PJ.BAG[q].desc}"><img src="${A.bagURL(q)}" alt=""><b>${i + 1}</b></button>` : '<button type="button" class="e" disabled aria-label="空格"></button>'; }).join('') : ''; }
  const cd = p.hcd > 0 || p.st > 1 ? 'cool' : ''; if (cd !== hbC) { hbC = cd; hbEl.className = cd; }
};

/* ───────────── 迴圈 ───────────── */
let last = 0, acc = 0, av = 0, wk = null, gt = 0; X.zero = () => { acc = 0; };
function run() {
  const S0 = X.game.S; if (!S0) { X.game.tick([0]); return; } if (X.tut) X.tut.pre(S0);
  X.game.tick(collect()); const ev = X.game.take(), S = X.game.S; if (!S) return;
  for (const e of ev) { X.R.on(e, X.game); if (e.e === 'item') Au.fx(e.k === IT.COIN ? 'coin' : e.k === IT.FOOD ? 'food' : 'item'); else Au.fx(e.e, e); hook(e, S); }
  if (S.ph === 0 && (S.t === 150 || S.t === 100 || S.t === 50)) Au.fx('tick'); if (X.tut) X.tut.step(S, ev);
}
function frame(ts) {
  requestAnimationFrame(frame); let dt = Math.min(.25, (ts - last) / 1000 || 0); last = ts; if (Math.abs(dt - 1 / 60) < .0025) dt = 1 / 60; X.T += dt;
  if (X.inGame) {
    if (!X.paused) { acc += dt; let n = 0; while (acc >= 1 / 60 - 1e-6 && n < 8) { acc -= 1 / 60; n++; run(); if (!X.game || !X.inGame) break; } if (n === 8) acc = 0; }
    if (X.inGame && X.game && X.game.S) { X.R.draw(X.game, X.paused ? 0 : dt); if ((ts | 0) % 3 === 0) X.hud(); }
  } else if (X.scr === 'gate' && !document.hidden) { gt += dt; if (gt > 1 / 40) { X.R.gate(gt); gt = 0; } }
  if (!X.inGame || X.result) { av += dt; if (av > .05) { av = 0; X.avatars(); } }
}
X.start = () => requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => {
  const h = document.hidden; if (X.inGame && !X.online() && h && !X.paused && !X.result) X.go.pause(); Au.pause(h); keys.clear(); ptr.clear();
  /* 房主切到背景時，用背景計時器撐住，不讓大家卡住 */
  if (h && X.host && X.inGame) { try { wk = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000/60)'], { type: 'text/javascript' }))); wk.onmessage = () => { if (document.hidden && X.game) run(); }; } catch (e) {} } else if (!h && wk) { wk.terminate(); wk = null; last = performance.now(); }
});

/* 闖過的關數夠了，夥伴就會加入；回傳這次新來的 */
X.grant = () => { const a = []; CHARS.forEach((c, i) => { if (c.lock && prof.adv >= c.lock.lv && !prof.un.includes(i)) { Sv.own('un', i); a.push(i); } }); return a; };
/* 下一位會加入的夥伴 */
X.nextMate = () => { let b = -1; CHARS.forEach((c, i) => { if (c.lock && c.lock.lv > prof.adv && !prof.un.includes(i) && (b < 0 || c.lock.lv < CHARS[b].lock.lv)) b = i; }); return b; };
/* 這個角色我能不能用：自己有，或房主有（一個人解鎖，同攤的人都能用） */
X.canUse = i => prof.un.includes(i) || !!(X.lobby && X.lobby.un >> i & 1);

/* 螢幕保持亮著：房主的畫面一暗，大家就斷了 */
let lock = null; X.awake = async on => { try { if (on && !lock && navigator.wakeLock && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch (e) { lock = null; } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && (X.inGame || X.host || X.link)) X.awake(true); });

/* 比賽事件 → 音樂、解鎖、戰況 */
const nm = i => { const q = X.game.info(i); return q.name || (X.game.S.P[i] ? CHARS[X.game.S.P[i].ch].name : ''); };
X.feed = (s, c) => { const F = X.R.feed; F.push({ s, c }); if (F.length > 30) F.shift(); };
function hook(e, S) {
  const me = X.game.mine(), mine = me.includes(e.p), hi = i => me.includes(i) ? '#ffd24a' : '#fff6e0';
  switch (e.e) {
    case 'load': layout(); Au.music(Au.themeFor(PJ.getMap(S.map))); Au.tempo(1); X.chapter(S); break;
    case 'sudden': case 'hurry': Au.tempo(1.22); break;
    case 'clear': if (S.cfg.mode === 'adv' && (!(X.room && X.room.npc) || S.lv <= prof.adv)) { /* 跟電腦的攤位闖太後面的關，不會一口氣跳過前面 */ Sv.top('adv', S.lv + 1); const got = X.grant(); if (got.length) setTimeout(() => X.welcome(got), 1500); } break;
    case 'pop': if (mine && navigator.vibrate) try { navigator.vibrate(60); } catch (x) {}
      X.feed(e.by >= 0 && e.by !== e.p ? `${nm(e.by)} 噗啾了 ${nm(e.p)}${e.last ? '，出局！' : ''}` : `${nm(e.p)} 噗啾了${e.last ? '，出局！' : ''}`, mine ? '#ff9d8f' : hi(e.by)); break;
    case 'save': X.feed(`${nm(e.by)} 救了 ${nm(e.p)}`, '#8ff0b0'); break;
    case 'hb': X.feed(`${nm(e.p)} 用了${PJ.BAG[e.k].name}`, hi(e.p)); break;
    case 'chain': if (e.n >= 10) X.feed(`${nm(e.p)} 連爆 ${e.n} 顆`, hi(e.p)); break;
    case 'bpop': X.feed(`${nm(e.by)} 撞破魔王！`, '#ffd24a'); break;
  }
}
/* 頭上的說話泡泡：比賽中畫在角色頭上，房間裡畫在座位上 */
X.bubble = (i, s) => { if (i < 0) return; X.R.say[i] = { s: s.length > 14 ? s.slice(0, 13) + '…' : s, t: 0, L: 2.2 + Math.min(2, s.length * .12) }; X.says[i] = { s, at: Date.now() }; };
})();
