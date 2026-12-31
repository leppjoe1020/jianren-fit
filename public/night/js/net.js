/* 噗啾夜市 Online — 連線
   Room     主持端：管座位、設定、電腦玩家，並決定每個 tick 大家按了什麼（單機也用它）
   NetGame  客戶端：自己先預測、收到主持端確認後校正，所以按下去立刻有反應
   Room 在瀏覽器（單機／房主）和 Node 伺服器上跑的是同一份程式。 */
(function (G) {
'use strict';
const PJ = G.PJ = G.PJ || {};
const MAXSEAT = 6, KEEP = 240;
const enc = b => String.fromCharCode(48 + b), dec = (s, i) => (s.charCodeAt(i) - 48) & PJ.INM;
const cleanName = s => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 8) || '攤主';
const int = (v, a, b, d) => { v = Math.round(Number(v)); return v >= a && v <= b ? v : d; };
PJ.cleanName = cleanName;
const cleanTitle = s => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14);
PJ.cleanTitle = cleanTitle;
/* 外面送來的外觀、等級、外帶包一律檢查過 */
const looks = i => ({ hat: int(i.hat, 0, PJ.HATS.length - 1, 0), bg: int(i.bg, 0, PJ.CARDS.length - 1, 0), sk: int(i.sk, 0, PJ.SKINS.length - 1, 0), lv: int(i.lv, 1, 99, 1), hb: Array.from({ length: PJ.HBMAX }, (_, k) => Array.isArray(i.hb) ? int(i.hb[k], 0, PJ.BAG.length - 1, 0) : 0) });
PJ.looks = looks;

const DEF = () => ({ mode: 'vs', rule: 'stock', map: 'v0', rounds: 2, time: 120, lives: 3, items: 1, easy: 0, bot: 1, lv: 0, hb: 1, fill: 1 });
PJ.defaultCfg = DEF;
function fixCfg(c, k, v) {
  if (k === 'mode' && ['vs', 'team', 'adv', 'surv'].includes(v)) c.mode = v;
  else if (k === 'rule' && ['stock', 'score'].includes(v)) c.rule = v;
  else if (k === 'map' && (v === 'rand' || (/^v\d$/.test(v) && +v[1] < PJ.VS.length))) c.map = v;
  else if (k === 'rounds') c.rounds = int(v, 1, 3, c.rounds); else if (k === 'time') c.time = int(v, 60, 300, c.time);
  else if (k === 'lives') c.lives = int(v, 1, 5, c.lives); else if (k === 'items') c.items = int(v, 0, 2, c.items); else if (k === 'hb') c.hb = v ? 1 : 0; else if (k === 'fill') c.fill = v ? 1 : 0; else if (k === 'easy') c.easy = v ? 1 : 0;
  else if (k === 'bot') c.bot = int(v, 0, 2, c.bot); else if (k === 'lv') c.lv = int(v, 0, PJ.ADV.length - 1, c.lv);
}

PJ.Room = class {
  /* io: { send(id,obj), all(obj) }；單機時不用給 */
  constructor(code, io, opt) {
    this.code = code; this.io = io || { send() {}, all() {} }; this.opt = Object.assign({ every: 2, red: 0 }, opt || {});
    this.seats = []; this.cfg = DEF(); this.owner = null; this.st = 'lobby'; this.conns = {}; this.S = null; this.gid = 0; this.events = []; this.v = 0; this.left = []; this.onresult = null; this.dirty = false; this.quiet = 0; this.title = ''; this.lock = 0; this.no = 0; this.npc = null; this.rt = 0; this.seed = (Date.now() ^ (Math.random() * 1e9)) | 0;
  }
  humans() { return this.seats.filter(s => s.conn !== null).length; }

  /* ── 進出 ── */
  join(id, info) {
    if (this.conns[id]) return true;
    /* 同一台裝置斷線後重連：先把舊的那條線收掉，座位才空得出來 */
    const uid = String(info.uid || '').slice(0, 24); if (uid) for (const k in this.conns) if (this.conns[k].uid === uid && !this.conns[k].local) this.leave(k);
    const c = this.conns[id] = { id, uid, q: {}, last: -1, hold: [], late: [], lead: 0, lt: Date.now(), kb: Date.now(), n: 0 };
    if (!this.npc && (this.owner === null || !this.conns[this.owner])) this.owner = id;
    if (this.owner === id) this.un = int(info.un, 0, 0xffffff, 0);
    if (this.st !== 'lobby' && this.S && this.S.ph !== 4) {
      /* 比賽中加入：回到自己原本的座位，或接手一個電腦角色 */
      const s = this.seats.find(q => q.gone && q.gone === c.uid) || this.seats.find(q => q.conn === null && q.bot !== null);
      if (s) { s.conn = id; s.li = 0; s.gone = null; s.bot = null; s.name = cleanName(info.name); Object.assign(s, looks(info)); s.rd = 0; }
      this.push(); this.sendGo(id); return true;
    }
    if (!this.addSeat(id, 0, info)) { const b = this.seats.findIndex(s => s.conn === null && s !== this.npc); if (b >= 0) { this.seats.splice(b, 1); this.addSeat(id, 0, info); } else { delete this.conns[id]; return false; } }
    this.push(); return true;
  }
  addSeat(conn, li, info) {
    if (this.seats.length >= MAXSEAT) return null;
    const s = Object.assign({ conn, li, name: cleanName(info.name), ch: 0, team: 0, bot: null, gone: null, rd: 0 }, looks(info));
    s.ch = this.freeChar(int(info.ch, 0, PJ.CHARS.length - 1, 0), null); const r = this.seats.filter(q => q.team === 0).length; s.team = r > this.seats.length - r ? 1 : 0;
    this.seats.push(s); return s;
  }
  /* 角色不重複，這樣奶泡顏色才分得出是誰的；電腦占用的話就讓給真人 */
  freeChar(want, self) {
    const holder = this.seats.find(s => s !== self && s.ch === want); if (!holder) return want;
    if (holder.bot !== null && self && self.bot === null || holder.bot !== null && !self) { const u = this.unused(self, want); holder.ch = u; return want; }
    return self ? self.ch : this.unused(null, -1);
  }
  unused(self, ex) { for (let i = 0; i < PJ.CHARS.length; i++) { const k = i < 8 ? (i * 3 + 3) % 8 : i;      /* 先給基本的八隻，強的留給自己解鎖 */ if (k !== ex && !this.seats.some(s => s !== self && s.ch === k)) return k; } return 0; }
  leave(id) {
    if (!this.conns[id]) return; const uid = this.conns[id].uid; delete this.conns[id];
    if (this.st === 'play') { for (const s of this.seats) if (s.conn === id) { s.conn = null; s.bot = this.cfg.bot; s.gone = uid; this.botOf(this.seats.indexOf(s)); } }
    else this.seats = this.seats.filter(s => s.conn !== id);
    if (this.owner === id) { const k = Object.keys(this.conns); this.owner = k.length ? k[0] : null; }
    this.push();
  }
  /* 電腦玩家：可以帶暱稱和造型 */
  addBot(m) {
    if (this.seats.length >= MAXSEAT) return null; m = m || {}; const want = int(m.ch, 0, PJ.CHARS.length - 1, -1), ch = want >= 0 && !this.seats.some(s => s.ch === want) ? want : this.unused(null, -1), r = this.seats.filter(q => q.team === 0).length;
    const s = Object.assign({ conn: null, li: 0, name: m.name ? cleanName(m.name) : PJ.CHARS[ch].name, ch, team: r > this.seats.length - r ? 1 : 0, bot: this.cfg.bot, gone: null, rd: 1, nick: m.name ? 1 : 0 }, looks(m)); this.seats.push(s); return s;
  }

  /* ── 訊息 ── */
  msg(id, m) {
    const c = this.conns[id]; if (!c || !m || typeof m !== 'object') return; c.lt = Date.now(); const own = id === this.owner;
    switch (m.t) {
      case 'in': this.gotInput(c, m); break;
      case 'seat': { const s = this.seats.find(q => q.conn === id && q.li === (m.li | 0)); if (!s || this.st === 'play') break; if (m.ch !== undefined) s.ch = this.freeChar(int(m.ch, 0, PJ.CHARS.length - 1, s.ch), s); if (m.team !== undefined) s.team = m.team ? 1 : 0; if (m.name !== undefined) s.name = cleanName(m.name); for (const k of ['hat', 'bg', 'sk', 'lv', 'hb']) if (m[k] !== undefined) s[k] = looks(m)[k]; this.push(); break; }
      case 'ready': if (this.st !== 'play' && !own) { const v = m.v === undefined ? null : m.v ? 1 : 0; let ch = false; for (const s of this.seats) if (s.conn === id) { s.rd = v === null ? s.rd ^ 1 : v; ch = true; } if (ch) this.push(); } break;
      case 'kick': if (own && this.st !== 'play') { const s = this.seats[m.i | 0]; if (s && s.conn !== null && s.conn !== id) { const k = s.conn; this.io.send(k, { t: 'no', why: '你被請出攤位了' }); this.leave(k); if (this.onkick) this.onkick(k); } } break;
      case 'title': if (own) { this.title = cleanTitle(m.s) || this.title; this.push(); } break;
      case 'add': if (this.st !== 'play' && this.seats.filter(s => s.conn === id).length < 4) { const li = [0, 1, 2, 3].find(k => !this.seats.some(s => s.conn === id && s.li === k)); if (this.seats.length >= MAXSEAT) { const b = this.seats.findIndex(s => s.conn === null && s !== this.npc); if (b >= 0) this.seats.splice(b, 1); } this.addSeat(id, li, m); this.push(); } break;
      case 'rm': if (this.st !== 'play') { const li = m.li | 0; if (li > 0) { this.seats = this.seats.filter(s => !(s.conn === id && s.li === li)); this.push(); } } break;
      case 'bot': if (own && this.st !== 'play') { if (m.op === 'add') this.addBot(m); else if (m.op === 'rm') { const i = m.i === undefined ? this.seats.map(s => s.conn).lastIndexOf(null) : m.i | 0; if (this.seats[i] && this.seats[i].conn === null) this.seats.splice(i, 1); } else if (m.op === 'team') { const s = this.seats[m.i | 0]; if (s && s.conn === null) s.team ^= 1; } else if (m.op === 'ch') { const s = this.seats[m.i | 0]; if (s && s.conn === null) { for (let k = 1; k <= PJ.CHARS.length; k++) { const n = (s.ch + k) % PJ.CHARS.length; if (!this.seats.some(q => q !== s && q.ch === n)) { s.ch = n; if (!s.nick) s.name = PJ.CHARS[n].name; break; } } } } this.push(); } break;
      case 'cfg': if (own && this.st !== 'play') { fixCfg(this.cfg, m.k, m.v); if (m.k === 'bot') for (const s of this.seats) if (s.bot !== null) s.bot = this.cfg.bot; this.push(); } break;
      case 'start': if (own && this.st !== 'play') this.start(m); break;
      case 'lobby': if (own) this.toLobby(); break;
      case 'say': { if (this.flood(c)) break; const s = this.seats.find(q => q.conn === id); const o = { t: 'say', i: this.seats.indexOf(s), n: s ? s.name : '觀眾', s: String(m.s || '').replace(/[\u0000-\u001f]/g, '').slice(0, 60) }; if (o.s) { this.io.all(o); if (this.onlocal) this.onlocal(o); } break; }
      case 'emo': { if (this.flood(c)) break; const i = this.seats.findIndex(q => q.conn === id && q.li === (m.li | 0)); if (i >= 0) { const o = { t: 'emo', i, n: int(m.n, 0, PJ.SHOUTS.length - 1, 0) }; this.io.all(o); if (this.onlocal) this.onlocal(o); } break; }
      case 'sync': if (c.sy && Date.now() - c.sy < 400) break; c.sy = Date.now(); if (this.st === 'play' && this.S) this.sendGo(id); else this.io.send(id, this.lobby()); break;
      case 'bye': this.leave(id); break;
    }
  }
  flood(c) { const n = Date.now(); if (n - (c.f0 || 0) > 5000) { c.f0 = n; c.fn = 0; } return ++c.fn > 10; }
  lobby() { return { t: 'room', v: this.v, code: this.code, no: this.no, title: this.title, lock: this.lock, owner: this.owner, un: this.un | 0, npc: this.npc ? this.seats.indexOf(this.npc) : -1, st: this.st, cfg: this.cfg, seats: this.seats.map(s => ({ c: s.conn, li: s.li, name: s.name, ch: s.ch, hat: s.hat, team: s.team, bot: s.bot, rd: s.rd ? 1 : 0, lv: s.lv, bg: s.bg, sk: s.sk })) }; }
  /* 還沒按準備的人 */
  waiting() { return this.seats.filter(s => s.conn !== null && s.conn !== this.owner && !s.rd).length; }
  push() { this.v++; const l = this.lobby(); this.io.all(l); if (this.onlocal) this.onlocal(l); }

  /* ── 比賽 ── */
  start(m) {
    const c = this.cfg, pve = c.mode === 'adv' || c.mode === 'surv';
    if (this.waiting() && !(m && m.force)) { const o = { t: 'note', s: '還有 ' + this.waiting() + ' 個人沒按準備' }; if (this.owner !== null) { this.io.send(this.owner, o); if (this.onlocal && this.conns[this.owner] && this.conns[this.owner].local) this.onlocal(o); } return false; }
    clearTimeout(this.rt); if (m && m.lv !== undefined) c.lv = int(m.lv, 0, PJ.ADV.length - 1, 0);
    if (!pve && this.seats.length < 2) this.addBot(m && m.bot);
    if (c.mode === 'team') { const a = this.seats.filter(s => s.team === 0).length; if (a === 0) this.seats[0].team = 0; else if (a === this.seats.length) this.seats[this.seats.length - 1].team = 1; }
    this.seed = (Math.imul(this.seed, 1103515245) + 12345) | 0; let map = c.map; if (map === 'rand') map = 'v' + ((this.seed >>> 8) % PJ.VS.length);
    const g = { mode: c.mode, rule: pve ? 'stock' : c.rule, map, rounds: c.rounds, time: c.time, lives: pve ? (c.easy ? 5 : 3) : c.lives, items: c.items, easy: c.easy, lv: c.lv, seed: this.seed, notime: c.notime || 0, hb: c.hb,
      P: this.seats.map((s, i) => ({ ch: s.ch, team: pve ? 1 : c.mode === 'team' ? s.team : 10 + i, hb: !c.hb ? [] : s.bot !== null ? this.botBag(s, i) : (s.hb || []).slice() })) };
    this.begin(g);
  }
  /* 電腦帶的外帶：新手不太帶，高手帶好帶滿 */
  botBag(s, i) { const n = [1, 3, 5][s.bot | 0], a = []; let r = (this.seed ^ (i * 7919 + 13)) >>> 0; while (a.length < n) { r = (Math.imul(r, 1103515245) + 12345) >>> 0; const k = 1 + (r >>> 9) % (PJ.BAG.length - 1); if (!a.includes(k)) a.push(k); } while (a.length < PJ.HBMAX) a.push(0); return a; }
  begin(g) {
    this.gid = (this.gid % 9999) + 1; this.S = PJ.newGame(g); this.g = g; this.F = []; this.f0 = 1; this.bots = this.seats.map(() => null); this.seats.forEach((s, i) => { if (s.bot !== null) this.botOf(i); }); this.st = 'play'; this.sent = 0; this.events = []; this.endT = 0;
    for (const k in this.conns) Object.assign(this.conns[k], { q: {}, last: -1, hold: [], late: [], lead: 0 });
    this.push(); for (const k in this.conns) this.sendGo(k); if (this.onlocal) this.onlocal({ t: 'go' });
  }
  botOf(i) { this.bots[i] = PJ.makeBot ? PJ.makeBot(i, this.seats[i], this) : new PJ.Bot(i, this.seats[i].bot | 0, (this.seed >>> 4) + i); }
  sendGo(id) { const S = this.S, s = Object.assign({}, S); delete s.cfg; this.io.send(id, { t: 'go', g: this.gid, cfg: this.g, s, you: id }); }
  gotInput(c, m) {
    if (!this.S || m.g !== this.gid || typeof m.d !== 'string') return; const n = Math.max(1, m.n | 0), k0 = m.k | 0, cnt = Math.min(60, (m.d.length / n) | 0), T = this.S.tick;
    for (let j = 0; j < cnt; j++) { const k = k0 + j; if (k <= c.last) continue; const a = []; for (let i = 0; i < n; i++) a.push(dec(m.d, j * n + i)); if (k > T + 90) break; const pv = c.last >= 0 && c.q[c.last] ? c.q[c.last] : c.hold; if (k <= T) { for (let i = 0; i < n; i++) c.late[i] = (c.late[i] | 0) | (a[i] & ~(pv[i] | 0)); c.hold = a; } c.q[k] = a; c.last = k; }
    c.lead = c.last - T; if (m.a) c.ack = m.a;
  }
  /* local：主持端自己這台裝置的按鍵（依 li 排） */
  tick(local) {
    if (this.st !== 'play' || !this.S) return; const S = this.S; if (S.ph === 4) { if (++this.endT === 2) this.finish(); return; }
    const T = S.tick + 1, inp = new Array(this.seats.length).fill(0);
    this.seats.forEach((s, i) => {
      if (s.conn === null) { inp[i] = this.bots[i] ? this.bots[i].think(S) & PJ.INM : 0; return; }
      const c = this.conns[s.conn]; if (!c) return; if (c.local) { inp[i] = ((local && local[s.li]) | 0) & PJ.INM; return; }
      const a = c.q[T]; if (a) c.hold = a; inp[i] = ((c.hold[s.li] | 0) | (c.late[s.li] | 0)) & PJ.INM;
      if (Date.now() - c.lt > 2500) inp[i] = 0;
    });
    for (const k in this.conns) { const c = this.conns[k]; c.late.length = 0; if (T % 30 === 0) for (const q in c.q) if (+q < T - 4 && +q !== c.last) delete c.q[q]; }
    PJ.step(S, inp, this.events); this.F.push(inp.map(enc).join('')); if (this.F.length > KEEP) { this.F.shift(); this.f0++; }
    if (S.tick % this.opt.every === 0) this.flush();
  }
  flush() {
    let any = false; for (const k in this.conns) if (!this.conns[k].local) any = true; if (!any) { this.sent = this.S.tick; return; }
    const S = this.S, from = Math.max(this.f0, Math.min(this.sent + 1, S.tick - this.opt.red)), l = {}; for (const k in this.conns) if (!this.conns[k].local) l[k] = this.conns[k].lead;
    const m = { t: 'fr', g: this.gid, k: from, n: this.seats.length, d: this.F.slice(from - this.f0).join(''), l }; if (S.tick % 60 < this.opt.every) m.h = [S.tick, PJ.hashState(S)];
    this.sent = S.tick; this.io.all(m);
  }
  finish() { this.flush(); this.st = 'result'; for (const s of this.seats) if (s.gone) s.gone = null; const r = { t: 'end', g: this.gid }; this.io.all(r); this.push(); if (this.onlocal) this.onlocal(r); clearTimeout(this.rt); this.rt = setTimeout(() => { if (this.st === 'result') this.toLobby(); }, 20000); if (this.rt.unref) this.rt.unref(); }
  toLobby() { clearTimeout(this.rt); this.st = 'lobby'; this.S = null; this.seats = this.seats.filter(s => s.conn !== null || (s.bot !== null && !s.gone)); this.seats.forEach(s => { s.gone = null; s.rd = s.bot !== null ? 1 : 0; if (s.bot !== null && !s.nick) s.name = PJ.CHARS[s.ch].name; }); this.push(); }
};

/* 同一個效果，預測時播過就不要在確認時再播一次 */
class Gate {
  constructor() { this.m = new Map(); }
  pass(e, t) { const k = e.e + ':' + (e.p === undefined ? ((e.x / 48) | 0) + ',' + ((e.y / 48) | 0) : e.p) + (e.k || ''), w = e.e === 'shoot' ? 7 : e.e === 'bub' ? 30 : 26, l = this.m.get(k); if (l !== undefined && Math.abs(t - l) < w) return false; this.m.set(k, t); if (this.m.size > 400) { for (const [a, b] of this.m) if (b < t - 200) this.m.delete(a); } return true; }
}

PJ.HostGame = class {
  constructor(room, conn) { this.room = room; this.conn = conn; this.host = true; }
  get S() { return this.room.S; }
  mine() { return this.room.seats.map((s, i) => s.conn === this.conn ? i : -1).filter(i => i >= 0); }
  info(i) { return this.room.seats[i] || { name: '', hat: 0 }; }
  tick(bits) { this.room.tick(bits); }
  take() { const e = this.room.events; this.room.events = []; return e; }
  get lag() { return 0; }
};

PJ.NetGame = class {
  constructor(link, id) { this.link = link; this.id = id; this.host = false; this.conf = null; this.S = null; this.lobby = null; this.gid = -1; this.ev = []; this.q = {}; this.mineIn = {}; this.C = 0; this.adj = 0; this.leads = []; this.last = []; this.sentT = 0; this.gate = new Gate(); this.syncAt = 0; this.recv = Date.now(); this.stall = 0; this.hashes = {}; this.resync = 0; this.max = 45; }
  mine() { return this.lobby ? this.lobby.seats.map((s, i) => s.c === this.id ? i : -1).filter(i => i >= 0) : []; }
  info(i) { return this.lobby && this.lobby.seats[i] ? this.lobby.seats[i] : { name: '', hat: 0 }; }
  get lag() { return this.conf ? this.C - this.conf.tick : 0; }
  sync() { const n = Date.now(); if (n - this.syncAt < 600) return; this.syncAt = n; this.link.send({ t: 'sync' }); }
  msg(m) {
    if (m.t === 'room') { if (this.lobby && m.v < this.lobby.v && this.lobby.code === m.code) return; this.lobby = m; }
    else if (m.t === 'go') { const s = m.s; s.cfg = m.cfg; this.conf = s; this.gid = m.g; this.S = PJ.cloneState(s); this.C = s.tick + 6; this.q = {}; this.mineIn = {}; this.leads = []; this.last = new Array(s.P.length).fill(0); this.recv = Date.now(); this.gate = new Gate(); this.adj = 0; }
    else if (m.t === 'fr') {
      if (m.g !== this.gid || !this.conf) { this.sync(); return; } this.recv = Date.now(); const n = m.n, cnt = (m.d.length / n) | 0;
      for (let j = 0; j < cnt; j++) { const k = m.k + j; if (k > this.conf.tick && !this.q[k]) { const a = new Array(n); for (let i = 0; i < n; i++) a[i] = dec(m.d, j * n + i); this.q[k] = a; } }
      if (m.k > this.conf.tick + 1 && !this.q[this.conf.tick + 1]) this.sync();
      if (m.h) this.hashes[m.h[0]] = m.h[1];
      const l = m.l && m.l[this.id]; if (l !== undefined) { this.leads.push(l); if (this.leads.length > 24) this.leads.shift(); }
    }
  }
  tick(bits) {
    const c = this.conf; if (!c) return;
    /* 套用主持端確認過的按鍵 */
    let moved = false; while (this.q[c.tick + 1]) { const k = c.tick + 1, a = this.q[k], ev = []; delete this.q[k]; PJ.step(c, a, ev); this.last = a; moved = true; for (const e of ev) if (this.gate.pass(e, k)) this.ev.push(e); delete this.mineIn[k - 1]; if (this.hashes[k] !== undefined) { if (this.hashes[k] !== PJ.hashState(c)) { this.resync++; this.sync(); } delete this.hashes[k]; } }
    if (this.C < c.tick + 1) { this.C = c.tick + 3; this.leads.length = 0; this.adj = 12; }   /* 從背景切回來：直接跳到最新 */
    /* 調整自己要跑在主持端前面多少，讓按鍵剛好準時送到 */
    let adv = 1;
    if (this.leads.length >= 6) { const lo = Math.min(...this.leads); if (--this.adj <= 0) { if (lo < 1) { adv = lo < -6 ? 3 : 2; this.adj = 8; this.leads.length = 0; } else if (lo > 5) { adv = 0; this.adj = 10; this.leads.length = 0; } } }
    if (c.ph === 4) adv = 0; if (this.C + adv - c.tick > this.max) { adv = 0; this.stall++; } else this.stall = 0;
    const ms = this.mine(), seats = this.lobby ? this.lobby.seats : [], nl = ms.length ? Math.max(...ms.map(i => seats[i].li)) + 1 : 1;
    for (let i = 0; i < adv; i++) { this.C++; const a = []; for (let k = 0; k < nl; k++) a.push((bits[k] | 0) & PJ.INM); this.mineIn[this.C] = a; }
    /* 從確認過的狀態往前預測 */
    if (moved || !this.S || this.S.tick > this.C || adv !== 1) this.S = PJ.cloneState(c);
    const S = this.S; while (S.tick < this.C) { const k = S.tick + 1, inp = this.last.slice(), mi = this.mineIn[k]; if (mi) for (const i of ms) inp[i] = mi[seats[i].li] | 0; const ev = k === this.C ? [] : null; PJ.step(S, inp, ev); if (ev) for (const e of ev) if (this.gate.pass(e, k)) this.ev.push(e); }
    /* 送出按鍵：多帶幾格，掉包也不怕 */
    const ev = this.link.every || 2; if (adv && this.C - this.sentT >= ev || Math.abs(this.C - this.sentT) > 60) { const f = Math.max(this.C - ev - (this.link.red || 4), 1); let d = '', k0 = -1; for (let k = f; k <= this.C; k++) { const a = this.mineIn[k]; if (!a) { d = ''; k0 = -1; continue; } if (k0 < 0) k0 = k; for (let i = 0; i < nl; i++) d += enc(a[i] | 0); } if (k0 > 0) this.link.send({ t: 'in', g: this.gid, k: k0, n: nl, d }); this.sentT = this.C; }
    if (Date.now() - this.recv > 1800 && c.ph !== 4) this.sync();
  }
  take() { const e = this.ev; this.ev = []; return e; }
};

/* ───────────── 傳輸層 ───────────── */
/* 1. 私人伺服器（WebSocket） */
PJ.WsLink = class {
  constructor(url) { this.every = 2; this.red = 3; this.onmsg = this.onclose = this.onopen = () => {}; this.ok = false; const w = this.w = new WebSocket(url); w.onopen = () => { this.ok = true; this.onopen(); }; w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } this.onmsg(m); }; w.onclose = () => { this.onclose(this.ok ? '連線中斷了' : '連不上伺服器'); }; w.onerror = () => {}; }
  send(o) { if (this.w.readyState === 1) this.w.send(JSON.stringify(o)); }
  close() { this.onclose = () => {}; try { this.w.close(); } catch (e) {} }
};
/* 2. 房號直連（WebRTC，用 PeerJS 牽線），放在 GitHub Pages 這類靜態網站就能用 */
const PFX = 'puchu-night-market-';
PJ.peerOpts = null;
PJ.loadPeer = () => G.Peer ? Promise.resolve() : new Promise((ok, no) => { const L = ['js/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js']; const go = i => { if (i >= L.length) return no(new Error('載入連線元件失敗')); const s = document.createElement('script'); s.src = L[i]; s.onload = () => ok(); s.onerror = () => go(i + 1); document.head.appendChild(s); }; go(0); });
PJ.PeerHost = class {
  constructor(code) { this.every = 2; this.red = 0; this.c = {}; this.onjoin = this.onmsg = this.onleave = this.onopen = this.onerr = () => {}; const p = this.p = new G.Peer(PFX + code, PJ.peerOpts || undefined); p.on('open', () => this.onopen()); p.on('error', e => this.onerr(e.type === 'unavailable-id' ? 'dup' : e.type)); p.on('disconnected', () => { try { p.reconnect(); } catch (e) {} });
    p.on('connection', d => { const id = d.peer; d.on('open', () => { this.c[id] = d; this.onjoin(id); }); d.on('data', m => this.onmsg(id, m)); const bye = () => { if (this.c[id] === d) { delete this.c[id]; this.onleave(id); } }; d.on('close', bye); d.on('error', bye); }); }
  send(id, o) { const d = this.c[id]; if (d && d.open) d.send(o); }
  all(o) { for (const k in this.c) this.send(k, o); }
  close() { try { this.p.destroy(); } catch (e) {} }
};
PJ.PeerLink = class {
  constructor(code) { this.every = 2; this.red = 3; this.onmsg = this.onclose = this.onopen = () => {}; const p = this.p = new G.Peer(PJ.peerOpts || undefined); this.t = setTimeout(() => this.fail('等太久了，房主可能不在線上'), 15000); p.on('error', e => this.fail(e.type === 'peer-unavailable' ? '找不到這個房號' : '連線失敗（' + e.type + '）'));
    p.on('open', id => { this.id = id; const d = this.d = p.connect(PFX + code, { reliable: true, serialization: 'json' }); d.on('open', () => { clearTimeout(this.t); this.onopen(); }); d.on('data', m => this.onmsg(m)); d.on('close', () => this.fail('房主離開了')); }); }
  fail(r) { clearTimeout(this.t); const f = this.onclose; this.onclose = () => {}; f(r); this.close(); }
  send(o) { if (this.d && this.d.open) this.d.send(o); }
  close() { this.onclose = () => {}; clearTimeout(this.t); try { this.p.destroy(); } catch (e) {} }
};
/* 3. Claude 頁面內的即時房間：訊息會掉、每則 4KB，所以要分段並多帶幾格 */
const chop = o => { const s = JSON.stringify(o), n = 2600; if (s.length <= n) return [o]; const id = (Math.random() * 1e6) | 0, a = [], c = Math.ceil(s.length / n); for (let i = 0; i < c; i++) a.push({ t: '~', id, i, c, s: s.slice(i * n, i * n + n) }); return a; };
const glue = () => { const b = {}; return m => { if (m.t !== '~') return m; const e = b[m.id] = b[m.id] || { a: [], n: 0 }; if (e.a[m.i] === undefined) { e.a[m.i] = m.s; e.n++; } if (e.n === m.c) { delete b[m.id]; try { return JSON.parse(e.a.join('')); } catch (x) { return null; } } return null; }; };
PJ.CroomHost = class {
  constructor(room, code) { this.every = 3; this.red = 18; this.c = {}; this.onjoin = this.onmsg = this.onleave = this.onopen = this.onerr = () => {}; this.gl = {}; room.join('g-' + code.toLowerCase()).then(r => { this.r = r; r.on('m', e => { const d = e.data; if (e.sameTab || !d || d.to !== 'H') return; const g = this.gl[e.peer] = this.gl[e.peer] || glue(), m = g(d.m); if (!m) return; if (!this.c[e.peer]) { this.c[e.peer] = 1; this.onjoin(e.peer); } this.onmsg(e.peer, m); }); r.onPeers(c => c.left.forEach(p => { if (this.c[p.peer]) { delete this.c[p.peer]; this.onleave(p.peer); } })); this.onopen(); }, () => this.onerr('無法開房')); }
  send(id, o) { if (this.r) for (const m of chop(o)) this.r.emit('m', { to: id, m }).catch(() => {}); }
  all(o) { if (this.r && Object.keys(this.c).length) for (const m of chop(o)) this.r.emit('m', { to: '*', m }).catch(() => {}); }
  close() { if (this.r) this.r.leave().catch(() => {}); }
};
PJ.CroomLink = class {
  constructor(room, code) { this.every = 3; this.red = 12; this.onmsg = this.onclose = this.onopen = () => {}; const g = glue(); this.t = setTimeout(() => this.fail('房主沒有回應'), 12000); room.join('g-' + code.toLowerCase()).then(r => { this.r = r; r.on('m', e => { const d = e.data; if (e.sameTab || !d || (d.to !== '*' && d.to !== this.id)) return; const m = g(d.m); if (!m) return; this.hp = e.peer; clearTimeout(this.t); this.onmsg(m); }, () => this.fail('連線中斷了')); let first = true; r.onPeers(c => { const me = c.peers.find(p => p.sameTab); if (me) this.id = me.peer; if (this.id && first) { first = false; this.onopen(); this.re = setInterval(() => { if (this.hp) clearInterval(this.re); else this.onopen(); }, 1500); } if (this.hp && c.left.some(p => p.peer === this.hp)) this.fail('房主離開了'); }); }, () => this.fail('無法加入房間')); }
  fail(r) { clearTimeout(this.t); clearInterval(this.re); const f = this.onclose; this.onclose = () => {}; f(r); this.close(); }
  send(o) { if (this.r) for (const m of chop(o)) this.r.emit('m', { to: 'H', m }).catch(() => {}); }
  close() { this.onclose = () => {}; clearTimeout(this.t); clearInterval(this.re); if (this.r) this.r.leave().catch(() => {}); }
};

if (typeof module !== 'undefined' && module.exports) module.exports = PJ;
})(typeof window !== 'undefined' ? window : globalThis);
