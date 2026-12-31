/* 噗啾夜市 Online — 流程：大廳、開攤、入座、連線、進場、離開
   房間有四種來源，畫面上長得一樣：
   1. 自己開的（單機）            X.room，自己當主持端
   2. 電腦開的攤位                X.room，但房主是電腦（room.npc）
   3. 私人伺服器上的攤位           X.link = X.net（WebSocket）
   4. 家人開的（房號直連／Claude）  X.link = PeerLink / CroomLink；自己開放時 X.host = PeerHost / CroomHost */
(function () {
'use strict';
const PJ = window.PJ, X = PJ.X, Au = PJ.Audio, Sv = PJ.Save, { CHARS } = PJ, { prof, toast, act } = X;
const R = n => Math.random() * n | 0;

/* 這次要帶進場的外帶：背包裡真的有才算數 */
X.myBag = () => { const left = prof.bag.slice(); return prof.hb.map(k => k && left[k] > 0 ? (left[k]--, k) : 0); };
X.info = () => ({ name: prof.name || '攤主', ch: prof.ch, hat: prof.hat, bg: prof.bg, sk: prof.sk, lv: PJ.levelOf(prof.xp).lv, hb: X.myBag(), uid: prof.uid, un: prof.un.reduce((n, i) => n | 1 << i, 0), v: PJ.VER });

/* ───────────── 大廳 ───────────── */
X.srv = { rooms: [], ppl: [] };                                                   /* 私人伺服器送來的名單 */
X.log = [];                                                                       /* 大廳聊天 */
X.sayHall = m => { X.log.push(m); if (X.log.length > 80) X.log.shift(); if (X.scr === 'hall') X.vLog(); };
X.openStreet = k => {
  X.street = k; Sv.local({ street: k, been: 1 }); if (X.sim) X.sim.close(); X.log = [{ sys: 1, s: `歡迎來到${PJ.STREETS[k].name}。標示「電腦」的都是電腦玩家。` }];
  X.sim = new PJ.HallSim(k); X.sim.onsay = m => { if (prof.set.npc) X.sayHall(m); }; X.netHello(); X.presence();
};
/* 所有攤位合在一起：真人的排前面 */
X.roomList = () => {
  const real = X.env.server ? X.srv.rooms.map(r => Object.assign({ src: 'srv' }, r)) : X.env.croom ? X.croomRooms() : [];
  const sim = prof.set.npc && X.sim ? X.sim.rooms.map(r => ({ src: 'npc', no: r.no, title: r.title, mode: r.mode, map: r.map, lv: r.lv, n: r.seats.length, max: r.max, st: r.st, lock: 0, bot: 1, host: X.sim.man(r.host) || {} })) : [];
  return real.concat(sim);
};
X.people = () => {
  const real = (X.env.server ? X.srv.ppl : X.env.croom ? X.croomPeople() : []).filter(p => !p.me);
  return [{ name: prof.name || '攤主', ch: prof.ch, hat: prof.hat, lv: PJ.levelOf(prof.xp).lv, me: 1, at: 0 }].concat(real, prof.set.npc && X.sim ? X.sim.people : []);
};
X.talk = s => { s = String(s).trim().slice(0, 60); if (!s) return; if (X.net) X.net.send({ t: 'hsay', s }); else { X.sayHall({ n: prof.name || '攤主', s, me: 1 }); if (X.env.croom) X.env.croom.emit('m', { h: 1, n: prof.name || '攤主', s }).catch(() => {}); } if (X.sim && prof.set.npc) X.sim.hear(s); };

/* 私人伺服器：進大廳就連上，之後一直用同一條線 */
const wsUrl = () => (location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + location.pathname.replace(/[^/]*$/, '') + 'ws';
X.netHello = () => {
  if (!X.env.server) return; if (X.net) { X.net.send(Object.assign({ t: 'me' }, X.info())); return; }
  const l = X.net = new PJ.WsLink(wsUrl()); l.onopen = () => { l.send(Object.assign({ t: 'hi' }, X.info())); };
  l.onmsg = m => {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'you') { l.id = m.id; return; } if (m.t === 'hall') { X.srv = { rooms: m.rooms || [], ppl: (m.ppl || []).map(p => Object.assign(p, { me: p.id === l.id ? 1 : 0 })) }; if (X.scr === 'hall') X.vHallLists(); return; }
    if (m.t === 'hsay') { X.sayHall({ n: m.n, s: m.s, me: m.id === l.id ? 1 : 0, real: 1 }); if (X.scr === 'hall' && m.id !== l.id) Au.fx('chat'); return; }
    if (m.t === 'no') { X.untoast(); toast(m.why || '進不去', 3000); if (X.link === l) X.leave(true); else X.joining = 0; return; }
    if (m.t === 'room' && X.link !== l) { if (!X.joining) return; X.joining = 0; X.untoast(); X.useLink(l, null); }
    if (X.link === l) X.linkMsg(m);
  };
  l.onclose = () => { X.net = null; if (X.link === l) { toast('連線中斷了', 3200); X.link = null; X.leave(true); } X.srv = { rooms: [], ppl: [] }; if (X.scr === 'hall') { X.sayHall({ sys: 1, s: '跟伺服器斷線了，5 秒後重連。' }); X.vHallLists(); } clearTimeout(X.netHello.t); X.netHello.t = setTimeout(() => { if (!X.net && X.scr !== 'gate') X.netHello(); }, 5000); };
};

/* Claude 頁面：同時開著這頁的人互相看得到 */
const cr = () => X.env.croom;
X.presence = () => { if (!cr()) return; const l = X.lobby; cr().presence({ me: { n: prof.name || '攤主', ch: prof.ch, h: prof.hat, lv: PJ.levelOf(prof.xp).lv, at: X.scr === 'gate' ? -1 : l ? 1 : 0 }, host: X.host && X.code && l ? { c: X.code, ti: l.title, m: l.cfg.mode, map: l.cfg.map, lv: l.cfg.lv, n: l.seats.filter(s => s.c !== null).length, st: l.st } : null }).catch(() => {}); };
const str = (v, n) => String(v === undefined || v === null ? '' : v).slice(0, n), num = (v, a, b) => { v = Math.round(Number(v)); return v >= a && v <= b ? v : a; };
const peers = () => cr().peers().filter(p => !p.sameTab && p.presence);
X.croomRooms = () => peers().filter(p => p.presence.host && /^[A-Z]{4}$/.test(p.presence.host.c)).map(p => { const h = p.presence.host, m = p.presence.me || {}; return { src: 'cr', code: h.c, no: h.c, title: PJ.cleanTitle(h.ti) || '家人的攤位', mode: PJ.MODEN[h.m] ? h.m : 'vs', map: /^v\d$/.test(h.map) ? h.map : 'rand', lv: num(h.lv, 0, PJ.ADV.length - 1), n: num(h.n, 1, 6), max: 6, st: h.st === 'play' ? 'play' : 'wait', lock: 0, host: { name: PJ.cleanName(m.n), ch: num(m.ch, 0, CHARS.length - 1), hat: num(m.h, 0, PJ.HATS.length - 1), lv: num(m.lv, 1, 99) } }; });
X.croomPeople = () => peers().filter(p => p.presence.me && p.presence.me.at >= 0).map(p => { const m = p.presence.me; return { name: PJ.cleanName(m.n), ch: num(m.ch, 0, CHARS.length - 1), hat: num(m.h, 0, PJ.HATS.length - 1), lv: num(m.lv, 1, 99), at: m.at ? 1 : 0, real: 1 }; });
X.useCroom = r => { X.env.croom = r; if (!r) return; r.onPeers(() => { if (X.scr === 'hall') X.vHallLists(); }); r.on('m', e => { const d = e.data; if (e.sameTab || !d || !d.h || typeof d.s !== 'string') return; X.sayHall({ n: PJ.cleanName(d.n), s: str(d.s, 60), real: 1 }); if (X.scr === 'hall') Au.fx('chat'); }); X.presence(); if (X.scr === 'hall') X.vHallLists(); if (X.scr === 'room') X.vRoom(); };

/* ───────────── 建立房間（自己主持） ───────────── */
X.newRoom = npc => {
  X.dropNet(); X.tut = null; const r = X.room = new PJ.Room(''); r.onlocal = X.onMsg; if (npc) npc(r);
  r.join(X.ME, X.info()); r.conns[X.ME].local = true; X.game = new PJ.HostGame(r, X.ME); X.lobby = r.lobby(); return r;
};
/* 自己開攤 */
X.openStall = o => {
  o = o || {}; const st = PJ.STREETS[X.street], cfg = Object.assign({ mode: 'vs', map: 'rand', rounds: 1, bot: st.bot, easy: prof.easy, fill: 1 }, o.cfg), title = PJ.cleanTitle(o.title) || (prof.name || '攤主') + '的攤位';
  if (X.net && !o.solo) { X.joining = 1; toast('開攤中…', 6000); X.net.send(Object.assign({ t: 'make', title, lock: o.lock ? 1 : 0, cfg }, X.info())); return; }
  const r = X.newRoom(); Object.assign(r.cfg, cfg); r.title = title; r.no = X.sim ? ++X.sim.no : 1; X.lobby = r.lobby(); X.scr = 'room'; X.vRoom(); Au.music('title');
  if (!o.solo && (cr() || !X.env.art)) X.openOnline();                                            /* Claude 頁面：開攤就讓家人看得到 */
};
/* 到電腦開的攤位坐下 */
X.joinNpc = no => {
  const s = X.sim, q = s && s.room(no); if (!q) return toast('這攤收了'); if (q.st === 'play') return toast('正在打，等下一場'); if (q.seats.length >= q.max) return toast('客滿了');
  s.mine = no; const r = X.newRoom(r => { Object.assign(r.cfg, { mode: q.mode, map: q.map, lv: Math.min(q.lv, Math.max(prof.adv, q.lv)), rule: q.rule, items: q.items, rounds: 1, bot: s.st.bot, easy: s.k < 2 ? 1 : 0, fill: 0 }); r.no = q.no; r.title = q.title; r.max = q.max; for (const id of q.seats) { const p = s.man(id), t = r.addBot(p); if (t) { t.pid = id; if (id === q.host) r.npc = t; } } });
  r.npcT = 0; X.scr = 'room'; X.vRoom(); Au.music('title'); Au.fx('join'); setTimeout(() => X.npcSay('hi', .9), 900);
};
X.npcSay = (k, p) => { const r = X.room; if (!r || Math.random() > (p || 1)) return; const b = r.seats.filter(s => s.bot !== null && s.nick); if (!b.length) return; const s = b[R(b.length)], a = PJ.TALK[k]; r.onlocal({ t: 'say', i: r.seats.indexOf(s), n: s.name, s: a[R(a.length)], bot: 1 }); };
/* 電腦玩家自己來坐：自己開的攤、或電腦的攤，每秒檢查一次 */
X.fillStep = () => {
  const l = X.lobby; if (!l || X.inGame || l.st === 'play') return; const r = X.room, pve = l.cfg.mode === 'adv' || l.cfg.mode === 'surv';
  if (r && r.npc) {                                                               /* 電腦當房主 */
    if (r.st === 'result') r.toLobby(); const min = l.cfg.mode === 'team' ? 4 : pve ? 1 : 2; r.npcT++;
    const mx = r.max || 6; if (r.seats.length < mx && Math.random() < (r.seats.length < min || r.waiting() === 0 && r.seats.length < min + 1 ? .75 : .16)) { const p = X.sim && (X.sim.free() || X.sim.enter()); if (p) { p.at = r.no; const t = r.addBot(p); t.pid = p.id; r.push(); Au.fx('join'); X.npcSay('room', .4); } }
    if (r.waiting()) { r.go = 0; if (r.npcT % 16 === 15) X.npcSay('room'); return; }
    if (r.seats.length >= min && ++r.go >= 3) { r.go = 0; r.npcT = 0; if (l.cfg.mode === 'team') X.evenTeams(r); r.start({ force: 1 }); }
    return;
  }
  if (!X.isOwner() || !l.cfg.fill || X.opening) return; const want = pve ? 2 : l.cfg.mode === 'team' ? (l.seats.length > 4 ? 6 : 4) : 4;
  if (l.seats.length >= want || Math.random() < .35) return; X.callBot();
};
/* 叫一個電腦玩家過來 */
X.callBot = () => { const p = X.sim && (X.sim.free() || X.sim.enter()), l = X.lobby; if (p) p.at = l.no || -1; act(p ? { t: 'bot', op: 'add', name: p.name, ch: p.ch, hat: p.hat, bg: p.bg, sk: p.sk, lv: p.lv } : { t: 'bot', op: 'add' }); Au.fx('join'); };
X.evenTeams = r => { const h = r.seats.findIndex(s => s.conn !== null); r.seats.forEach((s, i) => { if (i !== h) s.team = r.seats.slice(0, i).concat(h > i ? [r.seats[h]] : []).filter(q => q.team === 0).length > r.seats.slice(0, i).concat(h > i ? [r.seats[h]] : []).filter(q => q.team === 1).length ? 1 : 0; }); };

/* ───────────── 收訊息 ───────────── */
let lastG = -1;
X.onMsg = m => {
  switch (m.t) {
    case 'room': X.lobby = m; if (m.code) X.code = m.code; if (m.st === 'lobby' && X.inGame && !X.tut && X.result) { /* 房主回房間了，結算看完再自己回去 */ } else if (m.st === 'lobby' && X.inGame && !X.tut) X.toRoom(); else if (X.scr === 'room' && !X.inGame) X.vRoom(); if (X.inGame) X.layout(); if (X.host) X.presence(); break;
    case 'go': if (X.link && X.inGame && !X.result && m.g === lastG) return; lastG = m.g === undefined ? -1 : m.g; X.enter(); break;
    case 'end': setTimeout(X.showResult, 900); break;
    case 'say': X.chat.push(m); if (X.chat.length > 50) X.chat.shift(); Au.fx('chat'); X.bubble(m.i === undefined ? -1 : m.i, m.s); if (X.inGame) X.feed(m.n + '：' + m.s, '#bfe6f2'); else if (X.scr === 'room') X.vSay(m); break;
    case 'emo': X.bubble(m.i, PJ.SHOUTS[m.n]); Au.fx('chat'); if (!X.inGame && X.scr === 'room') X.vSay({ i: m.i, s: PJ.SHOUTS[m.n], quiet: 1 }); break;
    case 'note': toast(m.s, 2600); Au.fx('nope'); break;
    case 'no': toast(m.why || '無法加入', 3000); X.leave(true); break;
  }
};
X.linkMsg = m => {
  if (m.t === 'you') { X.untoast(); X.game.id = m.id; return; } if (['say', 'emo', 'end', 'no', 'note'].includes(m.t)) return X.onMsg(m);
  if (m.t === 'room' && X.retry) { const n = X.retry; setTimeout(() => { if (X.retry === n && X.link) X.retry = 0; }, 12000); }
  X.game.msg(m); if (m.t === 'go') X.onMsg(m); else if (m.t === 'room') { X.onMsg(m); if (X.scr !== 'room' && !X.inGame && m.st !== 'play') { X.scr = 'room'; X.vRoom(); Au.music('title'); } }
};
X.useLink = (l, open) => {
  if (X.link && X.link !== X.net) X.link.close(); if (X.host) { X.host.close(); X.host = null; } X.link = l; X.room = null; X.chat = []; X.says = {}; X.game = new PJ.NetGame(l, l.id || null); X.lobby = null; if (l === X.net) return;
  l.onopen = () => { X.game.id = l.id || X.game.id; open(); }; l.onmsg = m => { if (m && typeof m === 'object' && X.link === l && X.game) X.linkMsg(m); }; l.onclose = r => {
    /* 線斷了：用同一個房號自動再連兩次，座位還在就坐回去 */
    const c = X.code, n = X.retry | 0, re = c && n < 2 && (X.lobby || n > 0) && !/收攤|請出/.test(r); X.link = null; X.opening = false; X.leave(true);
    if (!re) { X.retry = 0; toast(r, 3200); return; }
    X.retry = n + 1; toast('斷線了，重新連線中…', 9000); setTimeout(() => { if (X.retry === n + 1 && !X.link && !X.room) X.joinCode(c); }, 900 + n * 1600);
  };
};

/* ───────────── 開放家人連線（房號） ───────────── */
const CS = 'ABCDEFGHJKMNPQRSTUVWXYZ', mkCode = () => Array.from({ length: 4 }, () => CS[R(CS.length)]).join('');
X.canOnline = () => !!(X.env.server || X.env.croom || !X.env.art);
X.openOnline = async retry => {
  if (X.opening || X.online() || !X.room) return; X.opening = true; const room = X.room; if (X.scr === 'room') X.vRoom();
  try {
    const c = mkCode(); let h; if (cr()) h = X.host = new PJ.CroomHost(cr(), c); else h = X.host = new PJ.DualHost(c);
    h.onmsg = (id, m) => { if (m && m.t === 'hi') { if (m.v !== PJ.VER) return h.send(id, { t: 'no', why: '遊戲版本不同，請重新整理網頁' }); if (!room.join(id, m)) return h.send(id, { t: 'no', why: '客滿了（最多 6 人）' }); h.send(id, { t: 'you', id }); h.send(id, room.lobby()); if (room.st === 'play') room.sendGo(id); Au.fx('join'); toast(PJ.cleanName(m.name) + ' 來了'); } else room.msg(id, m); };
    h.onleave = id => { const s = room.seats.find(q => q.conn === id); if (s) toast(s.name + ' 離開了'); room.leave(id); };
    h.onerr = e => { if (e === 'dup' && !retry) { X.host = null; X.opening = false; X.openOnline(true); return; } if (!X.code) { toast(e === 'network' || e === 'server-error' ? '連不上牽線伺服器，請檢查網路' : '開放失敗：' + e, 3200); X.host = null; X.opening = false; if (X.scr === 'room') X.vRoom(); } };
    h.onopen = () => { X.opening = false; X.code = c; room.code = c; room.io = { send: (i, o) => h.send(i, o), all: o => h.all(o) }; room.opt.every = h.every; room.opt.red = h.red; room.push(); X.presence(); X.awake(true); };
  } catch (e) { X.opening = false; X.host = null; toast(e.message || '開放失敗', 3000); if (X.scr === 'room') X.vRoom(); }
};
X.joinCode = async (c, key) => {
  c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (X.env.server) { if (!/^\d{1,4}$/.test(c)) return toast('請輸入攤位號碼'); if (!X.net) return toast('還沒連上伺服器'); X.joining = 1; toast('入座中…', 6000); X.net.send(Object.assign({ t: 'join', no: +c, key: key || '' }, X.info())); return; }
  if (!/^[A-Z]{4}$/.test(c)) return toast('房號是 4 個英文字母'); if (X.host && X.code === c) return toast('這就是你自己的攤位，把網址傳給家人就好', 3000); X.dropNet(); X.tut = null; toast('連線中…', 22000);
  try { let l; if (cr()) l = new PJ.CroomLink(cr(), c); else l = new PJ.DualLink(c); X.useLink(l, () => l.send(Object.assign({ t: 'hi' }, X.info()))); X.code = c; } catch (e) { toast(e.message || '連線失敗', 3000); }
};
/* 大廳點攤位 */
X.sit = r => { if (r.src === 'npc') return X.joinNpc(r.no); if (r.st === 'play' && r.src !== 'srv') return toast('正在打，等下一場'); if (r.n >= 6) return toast('客滿了'); if (r.lock) return X.askKey(r); X.joinCode(r.src === 'srv' ? String(r.no) : r.code); };
X.quick = () => { const L = X.roomList().filter(r => r.st !== 'play' && r.n < r.max && !r.lock), real = L.filter(r => !r.bot), a = real.length ? real : L.filter(r => r.mode === 'vs' || r.mode === 'team' || X.street === 3); if (!a.length) return X.openStall({}); a.sort((p, q) => q.n / q.max - p.n / p.max); X.sit(a[0]); };

/* ───────────── 進場、離場 ───────────── */
X.settle = () => { /* 用掉的外帶在這裡扣，中途離開也一樣 */
  const g = X.game, S = g && g.S; if (!S || !S.cfg.hb || X.settled) return; const i = g.mine()[0], p = S.P[i]; if (!p || X.lobby && X.lobby.seats[i] && X.lobby.seats[i].li) return; X.settled = 1; const o = {}; p.hb.forEach((k, q) => { if (k && p.hu >> q & 1) o['u' + k] = (o['u' + k] || 0) + 1; }); if (Object.keys(o).length) Sv.add(o); };
X.dropNet = () => {
  if (X.link) { if (X.link === X.net) X.net.send({ t: 'leave' }); else { X.link.send({ t: 'bye' }); X.link.close(); } }
  if (X.host) { X.host.all({ t: 'no', why: '房主收攤了' }); const h = X.host; h.onmsg = h.onleave = h.onerr = () => {}; setTimeout(() => h.close(), 300); }
  if (X.room) { clearTimeout(X.room.rt); X.room.onlocal = null; if (X.sim) { const q = X.sim.room(X.sim.mine), r = X.room; if (q && r.npc) { q.seats = r.seats.filter(s => s.pid).map(s => s.pid); q.st = 'wait'; q.age = 0; } else for (const p of X.sim.people) if (p.at === (r.no || -1)) p.at = 0; X.sim.mine = 0; } }
  else if (X.link && X.sim) for (const p of X.sim.people) if (!X.sim.room(p.at)) p.at = 0;
  X.link = X.host = X.room = null; X.code = ''; X.chat = []; X.says = {}; X.opening = false; X.joining = 0;
};
X.leave = quiet => { if (!quiet) X.retry = 0; X.awake(false); X.settle(); X.dropNet(); X.game = X.lobby = X.tut = null; X.result = 0; X.inGame = X.paused = false; X.off(); if (!quiet) Au.fx('back'); if (X.sim) X.vHall(); else X.vGate(); X.presence(); };
X.off = () => { X.pad.hidden = X.bar.hidden = X.emos.hidden = X.hbEl.hidden = X.gsay.hidden = true; };
X.enter = () => {
  X.awake(true);  X.scr = 'game'; X.inGame = true; X.result = 0; X.paused = false; X.settled = 0; X.zero(); X.ui.innerHTML = ''; X.emos.hidden = X.gsay.hidden = true; X.pad.hidden = !X.touch; X.bar.hidden = false; X.R.reset(); X.layout();
  const S = X.game.S; if (S) { Au.music(Au.themeFor(PJ.getMap(S.map))); Au.tempo(1); X.chapter(S); } if (!X.paused) X.keyHint(); X.$('#btChat').hidden = !!X.tut; X.$('#btEmo').hidden = !!X.tut;
};
X.keyHint = () => { if (X.touch || X.tut || prof.kbh > 2) return; Sv.local({ kbh: (prof.kbh | 0) + 1 }); const k = X.keyMap(), n = c => X.keyName(k[c][0]); toast(X.game.mine().length > 1 ? '1P：WASD＋F G H　2P：方向鍵＋, . /' : `←→ 移動　${n('J')} 跳　${n('B')} 吹泡　${n('P')} 珍珠　${n('I')} 道具　1–6 外帶`, 5600); };
X.toRoom = () => { X.settle(); X.ui.innerHTML = ''; X.inGame = false; X.result = 0; X.paused = false; X.off(); X.says = {}; if (X.room && X.room.st === 'result') X.room.toLobby(); if (X.room && X.room.conns[X.ME]) X.room.msg(X.ME, { t: 'seat', li: 0, hb: X.myBag(), lv: X.info().lv }); else if (X.link) X.link.send({ t: 'seat', li: 0, hb: X.myBag(), lv: X.info().lv }); Au.music('title'); Au.tempo(1); X.layout(); X.scr = 'room'; X.vRoom(); X.presence(); if (X.room) setTimeout(() => X.npcSay(Math.random() < .5 ? 'win' : 'lose', .8), 700); };
/* 換裝之後同步到座位 */
X.pushLook = o => { if (X.lobby) act(Object.assign({ t: 'seat', li: 0 }, o)); else if (X.net) X.net.send(Object.assign({ t: 'me' }, X.info())); X.presence(); };
})();
