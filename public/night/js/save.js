/* 噗啾夜市 Online — 存檔與跨裝置同步
   每台裝置只累加自己的計數（賺多少、花多少、經驗…），合併時逐台取最大值、解鎖取聯集，
   所以不管先後順序、重複合併幾次，結果都一樣，金幣和進度不會互相蓋掉。 */
(function (G) {
'use strict';
const PJ = G.PJ = G.PJ || {}, S = PJ.Save = {}; const K0 = 'puchu.v2', K2 = 'puchu.v3', BASE = 50, NB = PJ.BAG.length - 1;
/* 計數欄位：賺、花、經驗、場數、勝場、撞破，後面接每種外帶的「拿到」和「用掉」。新欄位只能往後加 */
const CNT = ['i', 'o', 'x', 'g', 'w', 'p']; for (let k = 1; k <= NB; k++) CNT.push('b' + k); for (let k = 1; k <= NB; k++) CNT.push('u' + k);
const GIFT = [0, 3, 1, 2, 2, 2, 2, 1, 1, 0, 0];                                  /* 開店禮：每個人一開始就有的外帶 */
const FREE_CH = [0, 1, 2, 3, 4, 5], FREE_HAT = [0, 1], FREE0 = [0]; const SETS = [['un', FREE_CH, () => PJ.CHARS.length], ['hats', FREE_HAT, () => PJ.HATS.length], ['cards', FREE0, () => PJ.CARDS.length], ['skins', FREE0, () => PJ.SKINS.length]]; const rid = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0');
const n0 = (v, m) => { v = Math.floor(Number(v)); return v > 0 ? Math.min(v, m) : 0; };
const ids = (a, free, max) => [...new Set([...free, ...(Array.isArray(a) ? a : []).map(Number).filter(v => Number.isInteger(v) && v >= 0 && v < max)])].sort((x, y) => x - y);
const fresh = () => ({ v: 2, dev: {}, un: FREE_CH.slice(), hats: FREE_HAT.slice(), cards: [0], skins: [0], adv: 0, best: 0, tut: 0, sel: { name: '', nt: 0, ch: 3, ct: 0, hat: 1, ht: 0, bg: 0, bt: 0, sk: 0, kt: 0, hb: '132000', bgt: 0 } }); const SEL = [['name', 'nt'], ['ch', 'ct'], ['hat', 'ht'], ['bg', 'bt'], ['sk', 'kt'], ['hb', 'bgt']];
const hbs = v => { v = String(v || ''); let r = ''; for (let i = 0; i < PJ.HBMAX; i++) { const k = parseInt(v[i], 36); r += (k >= 0 && k <= NB ? k : 0).toString(36); } return r; };
/* 外面來的資料一律檢查過才用 */
S.clean = d => { const r = fresh(); if (!d || typeof d !== 'object') return r; const dv = d.dev && typeof d.dev === 'object' ? d.dev : {}; Object.keys(dv).sort().slice(0, 80).forEach(k => { if (!/^[a-z0-9]{2,12}$/.test(k) || !dv[k] || typeof dv[k] !== 'object') return; const o = r.dev[k] = {}; for (const c of CNT) o[c] = n0(dv[k][c], 1e8); }); for (const [k, f, m] of SETS) r[k] = ids(d[k], f, m()); r.adv = n0(d.adv, PJ.ADV.length); r.best = n0(d.best, 9999); r.tut = d.tut ? 1 : 0; const s = d.sel && typeof d.sel === 'object' ? d.sel : {}; const ch = Number(s.ch), hat = Number(s.hat), bg = Number(s.bg), sk = Number(s.sk); r.sel = { bg: r.cards.includes(bg) ? bg : 0, sk: r.skins.includes(sk) ? sk : 0, hb: s.hb === undefined ? '132000' : hbs(s.hb), bt: n0(s.bt, 9e15), kt: n0(s.kt, 9e15), bgt: n0(s.bgt, 9e15), name: s.name ? PJ.cleanName(s.name) : '', ch: r.un.includes(ch) ? ch : 3, hat: r.hats.includes(hat) ? hat : 1, nt: n0(s.nt, 9e15), ct: n0(s.ct, 9e15), ht: n0(s.ht, 9e15) }; return r; };
const canon = d => JSON.stringify([Object.keys(d.dev).sort().map(k => [k, ...CNT.map(c => d.dev[k][c] || 0)]), ...SETS.map(([k]) => d[k]), d.adv, d.best, d.tut, SEL.map(([k, t]) => [d.sel[k], d.sel[t]])]);
S.same = (a, b) => canon(a) === canon(b);
S.merge = (a, b) => { const r = fresh(); for (const k of [...new Set([...Object.keys(a.dev), ...Object.keys(b.dev)])].sort()) { const o = r.dev[k] = {}, x = a.dev[k] || {}, y = b.dev[k] || {}; for (const c of CNT) o[c] = Math.max(x[c] || 0, y[c] || 0); } for (const [k, f] of SETS) r[k] = ids([...a[k], ...b[k]], f, 99); for (const k of ['adv', 'best', 'tut']) r[k] = Math.max(a[k], b[k]); for (const [k, t] of SEL) { const p = a.sel, q = b.sel, w = p[t] !== q[t] ? p[t] > q[t] : String(p[k]) >= String(q[k]); r.sel[k] = w ? p[k] : q[k]; r.sel[t] = Math.max(p[t], q[t]); } return r; };

/* ───── 這台裝置 ───── */
let doc = fresh(), loc = { id: '', uid: '', easy: 1, helper: 1, kbh: 0, set: {} }, keep = true; const prof = S.prof = {}; S.onchange = () => {}; S.state = 'local';
const view = S.view = d => { const t = {}; for (const c of CNT) t[c] = Object.values(d.dev).reduce((n, o) => n + (o[c] || 0), 0); const bag = [0]; for (let k = 1; k <= NB; k++) bag.push(Math.max(0, GIFT[k] + t['b' + k] - t['u' + k])); return { name: d.sel.name, ch: d.sel.ch, hat: d.sel.hat, bg: d.sel.bg, sk: d.sel.sk, hb: [...hbs(d.sel.hb)].map(c => parseInt(c, 36)), bag, cards: d.cards, skins: d.skins, coins: Math.max(0, BASE + t.i - t.o), xp: t.x, games: t.g, wins: t.w, pops: t.p, un: d.un, hats: d.hats, adv: d.adv, best: d.best, tut: d.tut }; };
const refresh = () => { Object.assign(prof, view(doc), { easy: loc.easy, helper: loc.helper, kbh: loc.kbh, street: loc.street | 0, set: loc.set, uid: loc.uid }); return prof; };
const store = () => { try { localStorage.setItem(K2, JSON.stringify({ loc, doc })); } catch (e) { keep = false; } };
S.load = () => {
  let raw = null, old = null; try { raw = JSON.parse(localStorage.getItem(K2) || 'null'); old = raw ? null : JSON.parse(localStorage.getItem(K0) || 'null'); } catch (e) {}
  try { localStorage.setItem('puchu.t', '1'); localStorage.removeItem('puchu.t'); } catch (e) { keep = false; }
  if (raw && raw.doc) { doc = S.clean(raw.doc); Object.assign(loc, raw.loc && typeof raw.loc === 'object' ? raw.loc : {}); }
  loc.set = Object.assign({ mv: .55, sv: .8, rot: 0, calm: 0, swap: 0, npc: 1, keys: null }, loc.set); if (!/^[a-z0-9]{2,12}$/.test(loc.id || '')) loc.id = keep ? rid() : 'tmp'; if (!loc.uid) loc.uid = rid() + rid();
  if (old && old.doc) { doc = S.merge(doc, S.clean(old.doc)); if (old.loc) { loc.id = old.loc.id || loc.id; loc.uid = old.loc.uid || loc.uid; for (const k of ['mv', 'sv', 'rot', 'calm', 'swap']) if (old.loc.set && old.loc.set[k] !== undefined) loc.set[k] = old.loc.set[k]; } }   /* 同網址上的第一代存檔直接搬過來 */
  store(); return refresh();
};
const mine = () => doc.dev[loc.id] = doc.dev[loc.id] || Object.fromEntries(CNT.map(c => [c, 0]));
const done = () => { doc = S.clean(doc); store(); refresh(); if (S._push) S._push(); };
S.pick = o => { for (const [k, t] of SEL) if (o[k] !== undefined) { doc.sel[k] = o[k]; doc.sel[t] = Math.max(Date.now(), doc.sel[t] + 1); } done(); };                      /* 換角色、帽子、名字 */
S.add = o => { const m = mine(); for (const k in o) m[k] = (m[k] || 0) + Math.max(0, Math.floor(o[k] || 0)); done(); };   /* {i:賺,o:花,x:經驗,g,w,p} */
S.own = (k, v) => { if (!doc[k].includes(v)) { doc[k] = [...doc[k], v].sort((a, b) => a - b); done(); } };
S.top = (k, v) => { if (v > doc[k]) { doc[k] = v; done(); } };
S.local = o => { Object.assign(loc, o); store(); refresh(); };                                                             /* 音量、版面這些只留在本機 */
const absorb = d => { const m = S.merge(doc, d), ch = !S.same(m, doc); if (ch) { doc = m; store(); refresh(); } return ch; };

/* ───── 存檔碼：任何網站都能用，複製貼上就搬家 ───── */
const b64 = s => { const b = new TextEncoder().encode(s); let r = ''; for (const x of b) r += String.fromCharCode(x); return btoa(r).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, un64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const sum = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0; return (h % 46656).toString(36).padStart(3, '0'); }; const mask = a => a.reduce((n, v) => n | 1 << v, 0), unmask = n => Array.from({ length: 24 }, (_, i) => i).filter(i => n >> i & 1), n36 = v => Math.floor(v || 0).toString(36), p36 = v => parseInt(v, 36) || 0;
S.code = () => { const q = doc.sel, c = [Object.keys(doc.dev).map(k => [k, ...CNT.map(c => n36(doc.dev[k][c]))].join('*')).join('~'), ...[mask(doc.un), mask(doc.hats), doc.adv, doc.best, doc.tut, q.ch, q.ct, q.hat, q.ht, q.nt].map(n36), b64(q.name), ...[mask(doc.cards), mask(doc.skins), q.bg, q.bt, q.sk, q.kt].map(n36), hbs(q.hb), n36(q.bgt)].join('.'); return 'PUCHU3.' + c + '.' + sum(c); };
S.read = t => { t = String(t || '').slice(0, 9000); let m = null; for (const q of [t, t.replace(/\s+/g, '')]) { const x = /PUCHU[23]\.([\w.*~-]+)\.([0-9a-z]{3})(?![\w.*~-])/.exec(q); if (x && sum(x[1]) === x[2]) { m = x; break; } } if (!m) return null; try { const a = m[1].split('.'); if (a.length !== 12 && a.length !== 20) return null; const dev = {}; for (const r of a[0].split('~').filter(Boolean)) { const v = r.split('*'); dev[v[0]] = Object.fromEntries(CNT.map((c, i) => [c, p36(v[i + 1])])); } const [un, hats, adv, best, tut, ch, ct, hat, ht, nt] = a.slice(1, 11).map(p36); const x = a.length === 20 ? a.slice(12, 18).map(p36) : [1, 1, 0, 0, 0, 0]; return S.clean({ dev, un: unmask(un), hats: unmask(hats), cards: unmask(x[0]), skins: unmask(x[1]), adv, best, tut, sel: { name: un64(a[11]), nt, ch, ct, hat, ht, bg: x[2], bt: x[3], sk: x[4], kt: x[5], hb: a[18], bgt: p36(a[19]) } }); } catch (e) { return null; } };
/* 手動匯入時，角色以匯入的那份為準 */
S.take = d => { const q = Object.assign({}, d.sel); for (const [k, t] of SEL) if (q[t]) q[t] = Math.max(Date.now(), doc.sel[t] + 1); absorb(Object.assign({}, d, { sel: q })); if (S._push) S._push(); };

/* ───── Claude 頁面：跟著帳號自動同步 ───── */
S.cloud = async () => {
  const cl = G.claude; if (!cl || !cl.use) return; const set = s => { if (S.state !== s) { S.state = s; S.onchange('state'); } }; set('wait'); let ready = false; const slow = setTimeout(() => { if (!ready) set('late'); }, 10000), off = () => { clearTimeout(slow); set('local'); }; const use = n => Promise.resolve(cl.use(n)).catch(() => null); const [db, user] = await Promise.all([use('db'), use('user')]); if (!db || !user) return off(); let id = null; try { id = await user.id(); } catch (e) {} if (!id) return off(); let ref; try { ref = db.doc('data/users/' + id + '/save'); } catch (e) { return off(); }
  let busy = false, more = false, tm = 0, remote = null, bad = 0; const plain = () => JSON.parse(JSON.stringify(doc));
  const push = async () => { if (!ready) return; if (busy) { more = true; return; } if (remote && S.same(remote, doc)) return; busy = true; const d = plain(); try { await ref.set(d); remote = S.clean(d); bad = 0; set('on'); } catch (e) { const c = e && e.code; if (c === 'invalid_argument' || c === 'revoked' || c === 'not_granted') { ready = false; set('local'); } else if (++bad < 3) { more = true; await new Promise(r => setTimeout(r, 1500 + Math.random() * 1500)); } else { set('late'); clearTimeout(tm); tm = setTimeout(push, 30000); } } busy = false; if (more) { more = false; push(); } };
  S._push = () => { clearTimeout(tm); tm = setTimeout(push, 700); };
  ref.onSnapshot(s => { const d = s.exists ? S.clean(s.data()) : null, live = !(s.metadata && s.metadata.fromCache); if (d && absorb(d)) S.onchange('data'); if (live) { clearTimeout(slow); ready = true; remote = d; if (S.state !== 'on') set('on'); if (d ? !S.same(d, doc) : !S.same(doc, fresh())) S._push(); } }, () => { clearTimeout(slow); ready = false; set('late'); });
  const now = () => { if (document.visibilityState === 'hidden') { clearTimeout(tm); push(); } }; addEventListener('pagehide', now); document.addEventListener('visibilitychange', now);
};
S._doc = () => doc; if (typeof module !== 'undefined' && module.exports) module.exports = PJ;
})(typeof window !== 'undefined' ? window : globalThis);
