/* 噗啾夜市 Online — 按鈕動作與開機 */
(function () {
'use strict';
const PJ = window.PJ, X = PJ.X, A = PJ.Art, Au = PJ.Audio, Sv = PJ.Save, { CHARS, HATS, CARDS, SKINS, BAG } = PJ, { $, esc, ui, app, prof, toast, act, dlg } = X;

const copyT = (s, msg) => { const f = () => { const t = document.createElement('textarea'); t.value = s; ui.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); if (!ok) throw new Error('copy'); }; const p = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(s).catch(f) : new Promise(r => r(f())); p.then(() => toast(msg)).catch(() => { const d = dlg('<h2>請長按全選後複製</h2><p><textarea readonly rows="5"></textarea></p><div class="btns"><button type="button" class="b red" data-a="closed">好了</button></div>'), t = d.querySelector('textarea'); t.value = s; t.focus(); t.select(); }); };
const saveName = () => { const i = $('#nm'); if (i) { const n = i.value.trim() ? PJ.cleanName(i.value) : ''; if (n !== prof.name) Sv.pick({ name: n }); } };
const turnCh = d => { saveName(); let i = prof.ch; do { i = (i + d + CHARS.length) % CHARS.length; } while (!prof.un.includes(i)); Sv.pick({ ch: i }); X.vGate(); };
const enterHall = () => { if (!X.sim) X.openStreet(X.street); X.vHall(); X.presence(); };
const setBag = hb => { Sv.pick({ hb: hb.map(k => k.toString(36)).join('') }); X.pushLook({ hb: X.myBag() }); };

const go = X.go = {
  /* 導覽 */
  back() { Au.fx('back'); if (X.scr === 'shop') return X.shopLeave(); if (X.scr === 'how') return X.howBack(); if (X.scr === 'room') return go.leave(); if (X.scr === 'hall') return go.street(); if (X.scr === 'adv') return enterHall(); X.vGate(); },
  gate() { X.presence(); X.vGate(); }, street() { X.vStreet(); }, street1(d) { X.openStreet(+d.i); X.vHall(); }, prevch() { turnCh(-1); }, nextch() { turnCh(1); }, tut() { X.startTut(); }, tutdone() { X.leave(true); enterHall(); }, how() { X.vHow(); }, set() { X.vSet(); },
  /* 大廳 */
  filt(d) { X.setFilt(d.k); }, tab(d) { X.setTab(+d.i); }, stall() { X.askStall(); }, md(d, b) { b.parentNode.querySelectorAll('button').forEach(q => q.classList.toggle('on', q === b)); }, quick() { X.quick(); }, code() { X.askCode(); }, sit(d) { const r = X.shown && X.shown[+d.i]; if (r) X.sit(r); },
  solo() { X.vAdv(); }, stage(d) { X.startStage(+d.i); }, advset(d) { if (d.k === 'easy') Sv.local({ easy: +d.v }); else { prof.set.mate = +d.v; Sv.local({}); } X.vAdv(); },
  /* 房間 */
  leave() { X.leave(); }, start() { if (X.room && X.room.waiting()) Au.fx('nope'); act({ t: 'start' }); }, ready() { act({ t: 'ready' }); Au.fx('join'); }, addbot() { X.callBot(); }, rmbot(d) { act({ t: 'cfg', k: 'fill', v: 0 }); act({ t: 'bot', op: 'rm', i: +d.i }); }, botch(d) { act({ t: 'bot', op: 'ch', i: +d.i }); }, kick(d) { act({ t: 'kick', i: +d.i }); }, openon() { X.openOnline(); },
  title() { const d = dlg(`<h2>改招牌</h2><form data-f="title"><p><input type="text" id="tl" maxlength="14" value="${esc(X.lobby.title)}" autocomplete="off"></p><div class="btns"><button class="b red">好了</button></div></form>`); d.querySelector('input').focus(); },
  addme() { const n = X.lobby.seats.filter(s => s.c === X.myId()).length; act({ t: 'add', name: (n + 1) + 'P', ch: (prof.ch + n * 2) % 6, hat: 0, lv: 1 }); act({ t: 'ready', v: 1 }); toast(n === 1 ? '1P 用 WASD，2P 用方向鍵；也可以接手把' : '第 ' + (n + 1) + ' 人請接手把', 3400); }, rmme(d) { act({ t: 'rm', li: +d.li }); }, guest(d) { X.openShop('ch', +d.li); },
  team(d) { const s = X.lobby.seats[+d.i]; if (s.c === null) act({ t: 'bot', op: 'team', i: +d.i }); else act({ t: 'seat', li: s.li, team: s.team ^ 1 }); }, cfg(d) { act({ t: 'cfg', k: d.k, v: /^\d+$/.test(d.v) ? +d.v : d.v }); },
  map(d) { const L = ['rand'].concat(PJ.VS.map(m => m.id)), i = L.indexOf(X.lobby.cfg.map); act({ t: 'cfg', k: 'map', v: L[(i + +d.d + L.length) % L.length] }); },
  copy(d) { copyT(d.t, '複製好了，貼給家人'); }, share(d) { navigator.share({ title: '噗啾夜市 Online', text: '來我的攤位一起玩，點開就會連進來：', url: d.t }).catch(() => {}); }, qr(d) { const x = dlg('<h2>掃一下就打開</h2><p><span class="qr"></span></p><div class="btns"><button type="button" class="b red" data-a="closed">關閉</button></div>'), q = PJ.qrCanvas(d.t); if (q) x.querySelector('.qr').appendChild(q); },
  /* 商店 */
  shop(d) { X.openShop(d.k); }, stab(d) { X.vShop(d.k); },
  buybag(d) { const i = +d.i, b = BAG[i]; if (prof.coins < b.price) { Au.fx('nope'); return toast(`還差 ${b.price - prof.coins} 元，去打幾場再來`); } Sv.add({ o: b.price, ['b' + i]: 1 }); Au.fx('buy'); X.vShop(); },
  tobag(d) { const i = +d.i, hb = X.myBag(), n = hb.filter(k => k === i).length; if (n >= prof.bag[i]) return toast('手上沒有更多了'); const e = hb.indexOf(0); if (e < 0) return toast('6 格都滿了，先拿掉一樣'); hb[e] = i; setBag(hb); Au.fx('item'); X.vShop(); }, unbag(d) { const hb = X.myBag(); if (!hb[+d.i]) return; hb[+d.i] = 0; setBag(hb); X.vShop(); },
  setch(d) { const i = +d.i, li = X.guest(); if (!X.canUse(i)) return X.peek(i); if (!li) { if (prof.un.includes(i)) Sv.pick({ ch: i }); X.pushLook({ ch: i }); } else act({ t: 'seat', li, ch: i }); setTimeout(() => X.scr === 'shop' && X.vShop(), X.link ? 140 : 0); },
  buych(d) { const i = +d.i; X.closeDlg(); X.buy(CHARS[i].lock.price, () => Sv.own('un', i), CHARS[i].name + '（' + CHARS[i].animal + '）'); }, goadv(d) { X.closeDlg(); if (X.lobby) return toast('先離開這個攤位，再按「闖關地圖」', 3000); go.solo(); },
  usemate(d) { X.useMate(+d.i); go.resume(); },
  setx(d) { const i = +d.i, k = d.k, li = X.guest(), T = { hat: [HATS, 'hats'], bg: [CARDS, 'cards'], sk: [SKINS, 'skins'] }[k], use = () => { if (li) act({ t: 'seat', li, [k]: i }); else { Sv.pick({ [k]: i }); X.pushLook({ [k]: i }); } }; if (!prof[T[1]].includes(i)) return X.buy(T[0][i].price, () => { Sv.own(T[1], i); use(); }, T[0][i].name); use(); setTimeout(() => X.scr === 'shop' && X.vShop(), X.link ? 140 : 0); },
  /* 比賽中 */
  pause() { if (!X.inGame || X.result) return; if (ui.querySelector('.dlg')) { if (!ui.querySelector('.dlg[data-p]')) go.resume(); return; } const on = X.online(), own = X.isOwner(); if (!on) X.paused = true; Au.fx('click'); X.liftTouch(); dlg(`<h2>${on ? '選單' : '暫停'}</h2><p>${esc(PJ.TIPS[Math.random() * PJ.TIPS.length | 0])}</p><div class="btns" style="flex-direction:column"><button type="button" class="b red" data-a="resume">繼續玩</button>${own && !X.tut && !on && !PJ.isPve(X.game.S) ? '<button type="button" class="b" data-a="again">重新開始</button>' : ''}<button type="button" class="b teal" data-a="set">設定</button>${own && !X.tut ? '<button type="button" class="b" data-a="allback">回房間</button>' : ''}<button type="button" class="b pa" data-a="leave">${X.tut ? '不學了' : '離開攤位'}</button></div>`); },
  resume() { ui.querySelectorAll('.dlg').forEach(d => d.remove()); X.paused = false; X.zero(); X.keyHint(); }, allback() { X.settle(); act({ t: 'lobby' }); if (X.inGame) X.toRoom(); }, toroom() { X.toRoom(); }, tomap() { X.leave(true); X.vAdv(); },
  again() { X.settle(); ui.innerHTML = ''; X.result = 0; X.paused = false; const r = X.room; r.toLobby(); r.msg(X.ME, { t: 'seat', li: 0, hb: X.myBag() }); r.start({ force: 1 }); }, cont() { const lv = X.game.S.lv, r = X.room; ui.innerHTML = ''; X.result = 0; r.toLobby(); r.msg(X.ME, { t: 'seat', li: 0, hb: X.myBag() }); act({ t: 'cfg', k: 'lv', v: lv }); r.start({ force: 1, lv }); },
  zoom() { X.R.zoomOut = !X.R.zoomOut; $('#btZoom').textContent = X.R.zoomOut ? '拉近' : '全景'; X.R.smk = ''; }, emo() { const e = X.emos; e.hidden = !e.hidden; if (!e.hidden) e.innerHTML = PJ.SHOUTS.map((s, i) => `<button type="button" class="b s pa" data-a="shout" data-n="${i}"><kbd>${i + 1}</kbd>${s}</button>`).join(''); }, shout(d) { act({ t: 'emo', li: 0, n: +d.n }); X.emos.hidden = true; },
  gchat() { const g = X.gsay; g.hidden = !g.hidden; if (!g.hidden) { X.keys.clear(); $('#gs').focus(); } },
  /* 設定與存檔 */
  closed() { X.closeDlg(); }, sset(d) { prof.set[d.k] = +d.v; Sv.local({}); X.applySet(); if (d.k === 'npc' && X.scr === 'hall') X.vHallLists(); X.layout(); X.vSet(true); }, key(d, b) { ui.querySelectorAll('.ky button').forEach(q => q.classList.remove('on')); b.classList.add('on'); b.querySelector('b').textContent = '請按鍵…'; X.bind = c => { if (c && !/^(Escape|Enter|F\d+|Digit\d|Meta|KeyT|KeyP)/.test(c)) { const k = Object.assign({}, prof.set.keys); for (const q in k) if (k[q] === c) delete k[q]; k[d.k] = c; prof.set.keys = k; Sv.local({}); X.rekey(); } else if (c) toast('這個鍵有別的用途，換一個'); X.vSet(true); }; }, keyreset() { prof.set.keys = null; Sv.local({}); X.rekey(); X.vSet(true); },
  sync() { ui.querySelectorAll('.dlg').forEach(d => d.remove()); dlg(X.syH()).dataset.sy = 1; }, svcopy() { copyT(Sv.code(), '存檔碼複製好了，到另一台貼上'); }, svqr() { const x = dlg('<h2>用另一台掃這個</h2><p class="note">掃完會打開遊戲，按「合併」就搬好了。</p><p><span class="qr"></span></p><div class="btns"><button type="button" class="b red" data-a="closed">關閉</button></div>'), q = PJ.qrCanvas(X.webUrl() + '#s=' + Sv.code()); if (q) x.querySelector('.qr').appendChild(q); else { x.remove(); toast('存檔太長，請改用「複製存檔碼」', 3200); } }
};
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; Au.init(); const f = go[b.dataset.a]; if (!f) return; if (!['back', 'leave', 'setch', 'pause', 'ready', 'buybag', 'tobag', 'gate', 'street'].includes(b.dataset.a)) Au.fx('click'); f(b.dataset, b); });
app.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.f, v = q => { const i = $(q); return i ? i.value.trim() : ''; };
  if (f === 'enter') { saveName(); Au.init(); Au.fx('go'); if (prof.been === undefined && !Sv.prof.games && !X.sim) X.vStreet(); else enterHall(); }
  else if (f === 'say') { const s = v('#say'); $('#say').value = ''; if (!s) return; if (X.scr === 'hall') X.talk(s); else { act({ t: 'say', s }); if (X.room && X.room.npc) setTimeout(() => X.npcSay(/嗨|安|你好|hi/i.test(s) ? 'hi' : 'room', .7), 1300); } }
  else if (f === 'stall') { const m = $('#md .on'), k = $('#lk .on'), t = v('#tl'); X.closeDlg(); X.openStall({ title: t, lock: k && k.dataset.k === '1', cfg: { mode: m ? m.dataset.k : 'vs', lv: Math.min(prof.adv, PJ.ADV.length - 1) } }); }
  else if (f === 'title') { act({ t: 'title', s: v('#tl') }); X.closeDlg(); } else if (f === 'code') { const c = v('#cd'); X.closeDlg(); X.joinCode(c); } else if (f === 'key') { const n = e.target.dataset.no, c = v('#ky'); X.closeDlg(); X.joinCode(n, c); } else if (f === 'load') X.loadCode(v('#svc'));
  else if (e.target.id === 'gsay') { const s = v('#gs'); $('#gs').value = ''; X.gsay.hidden = true; $('#gs').blur(); if (s) act({ t: 'say', s }); }
});
$('#gs').addEventListener('blur', () => setTimeout(() => { X.gsay.hidden = true; }, 120));
/* 大廳的時間：電腦玩家走動、自己來坐 */
setInterval(() => { if (!X.sim || document.hidden) return; const ch = X.sim.step(); if (X.scr === 'hall' && ch) X.vHallLists(); X.fillStep(); }, 1000);

/* ───────────── 開機 ───────────── */
async function boot() {
  const late = X.grant(); X.vGate(); X.start(); if (late.length) setTimeout(() => toast('新夥伴加入：' + late.map(i => CHARS[i].name).join('、') + '。到「商店 → 角色」看看', 5200), 900);
  if (document.fonts && document.fonts.load) { const s = '噗啾夜市泡鹹酥雞愛玉木瓜牛奶撈金魚珍珠奶茶臭豆腐蚵仔煎烤玉米地瓜球棉花糖開打收攤囉過關一二三四第回合你讚香辣酸甜鹹' + CHARS.map(c => c.name).join('') + PJ.ITEMS.map(i => i.name).join('') + PJ.FOODS.join(''); Promise.race([document.fonts.load('700 30px Huninn', s), new Promise(r => setTimeout(r, 6000))]).then(() => { X.clearThumbs(); X.R.fonts(); }).catch(() => {}); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { X.R.lb = {}; A.gateV++; }); }
  if (window.claude && window.claude.use) { Sv.cloud(); window.claude.use('room').then(r => { X.useCroom(r); if (X.scr === 'gate' && r && document.activeElement.id !== 'nm') X.vGate(); }).catch(() => {}); }
  else if (/^http/.test(location.protocol) && !document.querySelector('meta[name=puchu-static]')) { try { const r = await fetch('api/ping', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); if (j && j.puchu === 2) { X.env.server = j; if (X.scr === 'gate' && document.activeElement.id !== 'nm') X.vGate(); if (X.sim) X.netHello(); } } } catch (e) {} }
  /* 網址後面帶房號或存檔碼 */
  const inv = () => { const h = location.hash.slice(1); if (!h || X.inGame) return; const wipe = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }; if (/^s=/.test(h)) { wipe(); let c = h.slice(2); try { c = decodeURIComponent(c); } catch (e) {} return X.loadCode(c); } if (/^[A-Za-z]{4}$/.test(h)) { wipe(); if (!X.sim) X.openStreet(X.street); X.joinCode(h); } }; addEventListener('hashchange', inv); inv();
}
boot();
})();
