/* =====================================================================
 * 離線層：包在 Firebase 版外面，介面完全相同（多了 peek／onStatus／flush）
 * 健身房地下室常常沒訊號，所以：
 *   寫：先寫進這支手機的副本，再排進「待上傳」；有網路就送，雲端確認收到才劃掉。關掉網頁、換飛航模式都還在。
 *   讀：手機裡有副本就先給（peek，畫面不用等網路），同時去雲端拿最新的，再疊上還沒上傳的。
 *   撞到：同一天在別支手機也改過 → 飲食、團課、打卡取兩邊的聯集，重量紀錄以比較晚改的為準。寧可多一筆，不能少一筆。
 * ===================================================================== */
import { LS, rid } from '../lib/storage.js';
import { api as localApi } from './api.local.js';

const isLocal = uid => !uid || uid === 'local', OUT = 'fit.out', LAST = 'fit.last', K = (uid, n) => `fit.m.${uid}.${n}`;
const NAMES = ['profile', 'lifts', 'checkins', 'classlog', 'coach', 'schedule', 'foodprefs', 'meals', 'tables'];
const byDate = (a, b) => b.date.localeCompare(a.date), uniq = a => [...new Set(a)];
const isNet = e => /unavailable|offline|network|deadline|timeout|逾時|網路|failed to fetch|load failed|dynamically imported|importing a module/i.test(`${(e && e.code) || ''} ${(e && e.message) || e}`);
const within = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('連線逾時')), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); });
const byId = (a = [], b = []) => { const m = new Map(); [...a, ...b].forEach(x => m.set(x.id ?? JSON.stringify(x), x)); return [...m.values()]; };

/* 每一種寫入：on＝改到哪一份副本、key＝同一件事只留最後一次、apply＝套到副本、send＝送上雲端（內容相同，重送也不會壞） */
/* 雲端那份是不是「別人」改過的：和我動手前看到的、我自己送過的都不同，才算撞到 */
const foreign = (c, v, op) => !!c && ![op.base || 0, (v && v.updatedAt) || -1, ...(op.seen || [])].includes(c.updatedAt || 0);
const drop = (o, k) => { const x = { ...o }; delete x[k]; return x; };
export const OPS = {
  saveLog: { on: 'lifts', key: ([ex, e]) => `log/${ex}/${e.date}`, apply: (s, [ex, e]) => { const L = (s && s[ex]) || [], c = L.find(x => x.date === e.date); return c && (c.updatedAt || 0) > (e.updatedAt || 0) ? s : { ...s, [ex]: [e, ...L.filter(x => x.date !== e.date)].sort(byDate).slice(0, 60) }; }, send: (r, u, [ex, e]) => r.saveLog(u, ex, e, true) },
  deleteLog: { on: 'lifts', key: ([ex, d]) => `log/${ex}/${d}`, apply: (s, [ex, d]) => ({ ...s, [ex]: ((s && s[ex]) || []).filter(x => x.date !== d) }), send: (r, u, [ex, d]) => r.deleteLog(u, ex, d, true) },
  saveCheckin: { on: 'checkins', key: ([d]) => `ck/${d}`, apply: (s, [d, v]) => ({ ...s, [d]: { ...((s || {})[d] || { createdAt: v.updatedAt }), ...v, date: d } }),
    send: async (r, u, [d, v], op) => { const c = await r.getCheckin(u, d), other = foreign(c, v, op); await r.saveCheckin(u, d, other ? { ...v, muscles: uniq([...(c.muscles || []), ...(v.muscles || [])]), note: uniq([c.note, v.note].filter(Boolean)).join('、').slice(0, 120) } : v, true); } },
  deleteCheckin: { on: 'checkins', key: ([d]) => `ck/${d}`, apply: (s, [d]) => drop(s || {}, d), send: (r, u, [d]) => r.deleteCheckin(u, d, true) },
  saveDay: { on: 'meals', key: ([d]) => `meal/${d}`, apply: (s, [d, v]) => ({ ...s, [d]: { ...v, date: d } }),
    send: async (r, u, [d, v], op) => { const c = await r.getDay(u, d), other = foreign(c, v, op); await r.saveDay(u, d, other ? { ...v, items: byId(c.items, v.items), exercise: byId(c.exercise, v.exercise), water: Math.max(+c.water || 0, +v.water || 0) } : v); } },
  saveClassDay: { on: 'classlog', key: ([d]) => `cls/${d}`, apply: (s, [d, v]) => (v && v.items && v.items.length ? { ...s, [d]: { ...v, date: d } } : drop(s || {}, d)),
    send: async (r, u, [d, v], op) => { const c = await r.getClassDay(u, d), other = foreign(c, v, op); await r.saveClassDay(u, d, other ? { ...v, items: byId(c.items, (v && v.items) || []) } : v, true); } },
  saveCoach: { on: 'coach', key: () => 'coach', apply: (s, [v]) => v, send: (r, u, [v]) => r.saveCoach(u, v) },
  saveSchedule: { on: 'schedule', key: () => 'schedule', apply: (s, [v]) => v, send: (r, u, [v]) => r.saveSchedule(u, v) },
  saveFoodPrefs: { on: 'foodprefs', key: () => 'foodprefs', apply: (s, [v]) => v, send: (r, u, [v]) => r.saveFoodPrefs(u, v) },
  updateProfile: { on: 'profile', key: () => 'profile', apply: (s, [v]) => ({ ...s, ...v }), send: (r, u, [v]) => r.updateProfile(u, v), join: (a, b) => [{ ...a[0], ...b[0] }] },
};

const stampOf = o => (o.args[1] && o.args[1].updatedAt) || 0;

export function makeOfflineApi(load, opt = {}) {
  let me = null, real = null, offline = false, err = '', flushing = null, retry = null;
  const recent = [], subs = new Set(), stuck = new Set(), fresh = new Set();         // recent：剛送成功的，避免「讀到一半的舊資料」蓋掉剛存的
  const remote = () => real || (real = load().catch(e => { real = null; throw e; }));
  const M = { get: (u, n) => LS.get(K(u, n), undefined), set: (u, n, v) => LS.set(K(u, n), v === undefined ? null : v) };
  const box = () => LS.get(OUT, []) || [], pending = u => box().filter(o => !u || o.uid === u).length;
  const online = () => typeof navigator === 'undefined' || navigator.onLine !== false;
  const tell = () => { const s = { pending: box().length, offline: offline || !online(), err }; subs.forEach(f => f(s)); };

  function put(uid, op, args) {
    const D = OPS[op], key = D.key(args), all = box(), old = all.find(o => o.uid === uid && o.key === key), before = M.get(uid, D.on);
    const slot = { saveDay: 'meals', saveClassDay: 'classlog', saveCheckin: 'checkins' }[op], base = old ? old.base : slot ? ((before || {})[args[0]] || {}).updatedAt || 0 : 0;
    const next = { id: rid(), uid, op, key, args: old && old.op === op && D.join ? D.join(old.args, args) : args, base, seen: old ? [...(old.seen || []), stampOf(old)].filter(Boolean) : [], at: Date.now() };
    if (!LS.set(OUT, [...all.filter(o => o !== old), next])) return false;
    M.set(uid, D.on, D.apply(before === undefined ? undefined : before, args)); tell(); flush(); return true;
  }
  const overlay = (uid, name, v, since) => [...recent.filter(o => o.doneAt >= since), ...box()].filter(o => o.uid === uid && OPS[o.op].on === name).reduce((s, o) => OPS[o.op].apply(s, o.args), v);

  function flush() {
    if (flushing) return flushing; if (!box().length) { return Promise.resolve(); }
    if (!online()) { offline = true; tell(); return Promise.resolve(); }
    flushing = (async () => {
      try {
        const r = await within(remote(), 15000); me = await within(r.authUid(), 8000);
        for (let guard = 0; guard < 500; guard++) {
          const o = box().find(x => x.uid === me && !stuck.has(x.id)); if (!o) break;
          try { await within(OPS[o.op].send(r, o.uid, o.args, o), opt.timeout || 12000); LS.set(OUT, box().filter(x => x.id !== o.id).map(x => (x.uid === o.uid && x.key === o.key ? { ...x, base: stampOf(o) } : x))); recent.push({ ...o, doneAt: Date.now() }); if (recent.length > 60) recent.shift(); offline = false; if (!stuck.size) err = ''; }
          catch (e) { if (isNet(e)) { offline = true; break; } stuck.add(o.id); err = e.message || '上傳失敗'; }   // 不是網路問題（例如規則不允許）：先放著，不擋後面的，也不丟掉
        }
      } catch (e) { offline = true; }
    })().finally(() => { flushing = null; tell(); if (box().some(o => o.uid === me && !stuck.has(o.id))) { clearTimeout(retry); retry = setTimeout(flush, offline ? opt.retry || 20000 : 50); } });
    return flushing;
  }
  /* 讀：雲端讀得到就更新副本；讀不到就用副本；連副本都沒有才算失敗 */
  async function pull(uid, name, get, ms = 8000) {
    const have = M.get(uid, name), t0 = Date.now();
    try { const v = overlay(uid, name, await within(remote().then(get), have === undefined ? 20000 : ms), t0); M.set(uid, name, v); fresh.add(uid + name); if (offline) { offline = false; tell(); } return v ?? null; }
    catch (e) { if (have === undefined || !isNet(e)) throw e; offline = true; tell(); return M.get(uid, name) ?? null; }
  }
  /* 寫：存得進手機就算完成；手機存不下（容量滿）才退回直接寫雲端 */
  const write = (op, name, direct) => async (uid, ...args) => { if (isLocal(uid)) return localApi[op]('local', ...args); if (put(uid, op, args)) return M.get(uid, name); return direct(await remote(), uid, ...args); };
  const now = v => ({ ...v, updatedAt: Date.now() });
  const signed = async u => { if (u) { LS.set(LAST, u.uid); M.set(u.uid, 'profile', overlay(u.uid, 'profile', u, 0)); } return u; };

  if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('online', () => { offline = false; tell(); flush(); }); window.addEventListener('offline', () => { offline = true; tell(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) flush(); }); setTimeout(flush, 1500); }

  return {
    mode: 'firebase', guestEnabled: !!opt.guestEnabled,
    /* 打開網頁的第一瞬間：上次登入的人和紀錄，不用等網路 */
    peek() {
      const uid = LS.get(LAST, null), user = uid && M.get(uid, 'profile'); if (!user) return null;
      const g = n => M.get(uid, n), ok = ['lifts', 'checkins', 'classlog', 'coach', 'schedule'].every(n => g(n) !== undefined);
      return { user, data: ok ? { saved: g('schedule'), logs: g('lifts') || {}, checkins: g('checkins') || {}, classLog: g('classlog') || {}, coach: g('coach') || {} } : null };
    },
    onStatus(f) { subs.add(f); tell(); return () => subs.delete(f); }, flush, pending, isFresh: (uid, name) => fresh.has(uid + name),
    async authUid() { return (await remote()).authUid(); },
    async current() {
      let uid; try { const r = await within(remote(), 20000); uid = await within(r.authUid(), 8000); if (!uid) { LS.del(LAST); return null; } }
      catch (e) { const u = M.get(LS.get(LAST, null), 'profile'); if (u) { offline = true; tell(); return u; } throw e; }
      try { return signed(await within((await remote()).current(), 8000)); }
      catch (e) { const u = M.get(uid, 'profile'); if (u && isNet(e)) { offline = true; tell(); LS.set(LAST, uid); return u; } throw e; }
    },
    signUp: async a => signed(await (await remote()).signUp(a)), signIn: async a => signed(await (await remote()).signIn(a)), signInGuest: async () => signed(await (await remote()).signInGuest()),
    /* 登出：先把還沒上傳的送完，再清掉手機裡的副本；送不完就留著（同一個帳號再登入會補傳） */
    async signOut() {
      const uid = LS.get(LAST, null); await within(flush(), 6000).catch(() => {}); const left = uid ? pending(uid) : 0;
      if (uid && !left) NAMES.forEach(n => LS.del(K(uid, n))); LS.del(LAST); await (await remote()).signOut(); return left;
    },
    updateProfile: (uid, patch) => write('updateProfile', 'profile', (r, u, v) => r.updateProfile(u, v))(uid, patch),
    listCheckins: uid => pull(uid, 'checkins', r => r.listCheckins(uid)).then(v => v || {}),
    getCheckin: async (uid, d) => ((M.get(uid, 'checkins') || {})[d]) || null,
    saveCheckin: (uid, d, v) => write('saveCheckin', 'checkins', (r, u, a, b) => r.saveCheckin(u, a, b))(uid, d, now(v)),
    deleteCheckin: (uid, d) => write('deleteCheckin', 'checkins', (r, u, a) => r.deleteCheckin(u, a))(uid, d),
    listLogs: uid => (isLocal(uid) ? localApi.listLogs('local') : pull(uid, 'lifts', r => r.listLogs(uid)).then(v => v || {})),
    saveLog: (uid, ex, e) => write('saveLog', 'lifts', (r, u, a, b) => r.saveLog(u, a, b))(uid, ex, now(e)),
    deleteLog: (uid, ex, d) => write('deleteLog', 'lifts', (r, u, a, b) => r.deleteLog(u, a, b))(uid, ex, d),
    listBoard: async () => within((await remote()).listBoard(), 10000), syncBoard: async (uid, e) => within((await remote()).syncBoard(uid, e), 10000),
    async getDay(uid, d) {
      if (isLocal(uid)) return localApi.getDay('local', d); const have = M.get(uid, 'meals') || {}, t0 = Date.now();
      try { const v = await within(remote().then(r => r.getDay(uid, d)), d in have ? 8000 : 20000), all = M.get(uid, 'meals') || {}, one = overlay(uid, 'meals', { ...all, [d]: v }, t0); Object.keys(one).sort().reverse().slice(40).forEach(k => delete one[k]); M.set(uid, 'meals', one); return one[d] || null; }
      catch (e) { if (!(d in have) || !isNet(e)) throw e; return (M.get(uid, 'meals') || {})[d] || null; }
    },
    async saveDay(uid, d, v) { if (isLocal(uid)) return localApi.saveDay('local', d, v); const x = now(v); if (put(uid, 'saveDay', [d, x])) return x; return (await remote()).saveDay(uid, d, x); },
    getFoodPrefs: uid => (isLocal(uid) ? localApi.getFoodPrefs('local') : pull(uid, 'foodprefs', r => r.getFoodPrefs(uid))), saveFoodPrefs: (uid, v) => write('saveFoodPrefs', 'foodprefs', (r, u, a) => r.saveFoodPrefs(u, a))(uid, v),
    listClassLog: uid => (isLocal(uid) ? localApi.listClassLog('local') : pull(uid, 'classlog', r => r.listClassLog(uid)).then(v => v || {})),
    getClassDay: async (uid, d) => (isLocal(uid) ? localApi.getClassDay('local', d) : ((M.get(uid, 'classlog') || {})[d]) || null),
    saveClassDay: (uid, d, v) => write('saveClassDay', 'classlog', (r, u, a, b) => r.saveClassDay(u, a, b))(uid, d, now(v)),
    getCoach: uid => (isLocal(uid) ? localApi.getCoach('local') : pull(uid, 'coach', r => r.getCoach(uid))), saveCoach: (uid, v) => write('saveCoach', 'coach', (r, u, a) => r.saveCoach(u, a))(uid, v),
    getSchedule: uid => (isLocal(uid) ? localApi.getSchedule('local') : pull(uid, 'schedule', r => r.getSchedule(uid))), saveSchedule: (uid, v) => write('saveSchedule', 'schedule', (r, u, a) => r.saveSchedule(u, a))(uid, v),
    isAdmin: async uid => { try { return isLocal(uid) ? false : await within((await remote()).isAdmin(uid), 10000); } catch (e) { return false; } },
    /* 課表：雲端（共用或自己的）→ 讀不到就用上次的副本 → 都沒有再看這支手機裡存過的 */
    async getTimetable(uid, m) {
      const who = isLocal(uid) ? 'local' : uid, dev = async () => { const t = await localApi.getTimetable('local', m); return t ? { ...t, source: 'device' } : null; }, newer = (a, b) => (!a ? b : !b ? a : (b.updatedAt || 0) > (a.updatedAt || 0) ? b : a);
      try { const t = await within(remote().then(r => r.getTimetable(uid, m)), 10000); M.set(who, 'tables', { ...(M.get(who, 'tables') || {}), [m]: t }); return newer(t, await dev()); }
      catch (e) { return newer((M.get(who, 'tables') || {})[m], await dev()); }
    },
    async saveTimetable(uid, m, rows) {
      const who = isLocal(uid) ? 'local' : uid, keep = t => { M.set(who, 'tables', { ...(M.get(who, 'tables') || {}), [m]: t }); return t; };
      try { return keep(await within(remote().then(r => r.saveTimetable(uid, m, rows)), 12000)); }
      catch (e) { if (!isNet(e)) throw e; return keep({ ...(await localApi.saveTimetable('local', m, rows)), source: 'device' }); }   // 沒網路：先存這支手機
    },
  };
}
