/* 離線層：假的雲端可以隨時斷線、變慢、拒絕，或被「另一支手機」改掉。每一題都問同一件事：使用者記過的東西有沒有少。 */
import { describe, it, expect, beforeEach } from 'vitest';
const mem = new Map(); let full = false;
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); mem.set(k, String(v)); }, removeItem: k => mem.delete(k) };
const { makeOfflineApi } = await import('../../src/services/api.offline.js');
const { api: local } = await import('../../src/services/api.local.js');
const { adoptGuest, guestData } = await import('../../src/lib/adopt.js');
const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v))), tick = (ms = 0) => new Promise(r => setTimeout(r, ms));
let db, net, me, deny, log;
/* 雲端的行為照 api.firebase.js（quiet 時不回傳清單、保留 updatedAt、saveLog 不蓋掉較新的） */
const go = async (what) => { await tick(); log.push(what); if (!net) { const e = new Error('Failed to get document because the client is offline.'); e.code = 'unavailable'; throw e; } if (deny && deny(what)) { const e = new Error('Missing or insufficient permissions.'); e.code = 'permission-denied'; throw e; } };
const cloud = {
  authUid: async () => me, current: async () => { await go('profile'); return me ? clone(db.profile) : null; }, signOut: async () => { me = null; }, signIn: async () => { await go('signIn'); me = 'U1'; return clone(db.profile); },
  updateProfile: async (u, p) => { await go('w profile'); Object.assign(db.profile, clone(p)); }, listLogs: async () => { await go('r lifts'); return clone(db.lifts); }, listCheckins: async () => { await go('r checkins'); return clone(db.checkins); }, listClassLog: async () => { await go('r classlog'); return clone(db.classlog); },
  getCoach: async () => { await go('r coach'); return clone(db.coach) ?? null; }, saveCoach: async (u, v) => { await go('w coach'); db.coach = clone(v); }, getSchedule: async () => { await go('r schedule'); return clone(db.schedule) ?? null; }, saveSchedule: async (u, v) => { await go('w schedule'); db.schedule = clone(v); },
  saveLog: async (u, ex, e) => { await go('w lift ' + ex); const L = db.lifts[ex] || [], c = L.find(x => x.date === e.date); if (c && c.updatedAt > e.updatedAt) return; db.lifts[ex] = [clone(e), ...L.filter(x => x.date !== e.date)].sort((a, b) => b.date.localeCompare(a.date)); }, deleteLog: async (u, ex, d) => { await go('w dellift'); db.lifts[ex] = (db.lifts[ex] || []).filter(x => x.date !== d); },
  getCheckin: async (u, d) => { await go('r ck'); return clone(db.checkins[d]) ?? null; }, saveCheckin: async (u, d, v) => { await go('w ck'); db.checkins[d] = { ...db.checkins[d], ...clone(v), date: d }; }, deleteCheckin: async (u, d) => { await go('w delck'); delete db.checkins[d]; },
  getDay: async (u, d) => { await go('r meal'); return clone(db.meals[d]) ?? null; }, saveDay: async (u, d, v) => { await go('w meal'); db.meals[d] = { ...clone(v), date: d }; return v; },
  getClassDay: async (u, d) => { await go('r cls'); return clone(db.classlog[d]) ?? null; }, saveClassDay: async (u, d, v) => { await go('w cls'); if (v.items.length) db.classlog[d] = { ...clone(v), date: d }; else delete db.classlog[d]; },
  getFoodPrefs: async () => { await go('r fp'); return null; }, saveFoodPrefs: async () => { await go('w fp'); }, isAdmin: async () => false, getTimetable: async () => { await go('r tt'); return null; }, listBoard: async () => [], syncBoard: async () => {},
};
const fresh = () => makeOfflineApi(async () => cloud, { retry: 30, timeout: 200 });
const settle = async api => { for (let i = 0; i < 60 && api.pending(); i++) { await api.flush(); await tick(5); } };
beforeEach(() => { mem.clear(); full = false; net = true; me = 'U1'; deny = null; log = []; db = { profile: { uid: 'U1', displayName: '老用戶', gender: 'male' }, lifts: { bench: [{ date: '2026-12-20', kg: 60, reps: 8, updatedAt: 1 }] }, checkins: { '2026-12-20': { date: '2026-12-20', muscles: ['chest'], note: '', createdAt: 1, updatedAt: 1 } }, classlog: {}, meals: {}, coach: null, schedule: null }; });
const boot = async api => { await api.current(); await Promise.all([api.listLogs('U1'), api.listCheckins('U1'), api.listClassLog('U1'), api.getCoach('U1'), api.getSchedule('U1')]); };

describe('離線層', () => {
  it('有網路：寫進去馬上看得到，雲端也收到，待上傳歸零', async () => { const a = fresh(); await boot(a); const l = await a.saveLog('U1', 'bench', { date: '2026-12-29', kg: 62.5, reps: 8 }); expect(l.bench).toHaveLength(2); await settle(a); expect(a.pending()).toBe(0); expect(db.lifts.bench.map(e => e.kg)).toEqual([62.5, 60]); });
  it('沒網路：照樣記得進去；整個網頁關掉重開還在；一有網路就補上去', async () => {
    const a = fresh(); await boot(a); net = false; await a.saveLog('U1', 'bench', { date: '2026-12-29', kg: 62.5, reps: 8 }); await a.saveLog('U1', 'squat', { date: '2026-12-29', kg: 80, reps: 5 }); await a.saveCheckin('U1', '2026-12-29', { muscles: ['chest', 'legs'], note: '' }); expect(db.lifts.squat).toBeUndefined();
    const b = fresh(), p = b.peek(); expect(p.user.displayName).toBe('老用戶'); expect(p.data.logs.squat[0].kg).toBe(80); expect(p.data.checkins['2026-12-29'].muscles).toEqual(['chest', 'legs']); expect((await b.listLogs('U1')).bench).toHaveLength(2); expect((await b.current()).uid).toBe('U1'); expect(b.pending()).toBe(3);
    net = true; await settle(b); expect(db.lifts.bench).toHaveLength(2); expect(db.lifts.squat[0].kg).toBe(80); expect(db.checkins['2026-12-29'].muscles).toEqual(['chest', 'legs']); expect(b.pending()).toBe(0);
  });
  it('第一次用這支手機又沒網路（連副本都沒有）：要報錯，不能拿空白當作沒有紀錄', async () => { net = false; const a = fresh(); await expect(a.listLogs('U1')).rejects.toThrow(); expect(a.peek()).toBeNull(); });
  it('讀到一半剛好存檔：慢回來的舊資料不會把剛存的蓋掉', async () => { const a = fresh(); await boot(a); const slow = a.listLogs('U1'); await a.saveLog('U1', 'bench', { date: '2026-12-29', kg: 70, reps: 5 }); await settle(a); const v = await slow; expect(v.bench[0].kg).toBe(70); expect((await a.listLogs('U1')).bench[0].kg).toBe(70); });
  it('離線時記的比較舊、別支手機後來改過同一天 → 重量以較晚的為準', async () => { const a = fresh(); await boot(a); net = false; await a.saveLog('U1', 'bench', { date: '2026-12-29', kg: 62.5, reps: 8 }); db.lifts.bench.unshift({ date: '2026-12-29', kg: 65, reps: 6, updatedAt: Date.now() + 5000 }); net = true; await settle(a); expect(db.lifts.bench.filter(e => e.date === '2026-12-29').map(e => e.kg)).toEqual([65]); });
  it('同一天的飲食、團課、打卡兩支手機都改過 → 兩邊都留著', async () => {
    const a = fresh(); await boot(a); await a.getDay('U1', '2026-12-29'); net = false; const F = id => ({ id, name: id, kcal: 100 });
    await a.saveDay('U1', '2026-12-29', { items: [F('手機的早餐')], exercise: [], water: 500 }); await a.saveClassDay('U1', '2026-12-29', { items: [{ id: 'c1', name: 'A' }] }); await a.saveCheckin('U1', '2026-12-29', { muscles: ['chest'], note: '狀態極佳' });
    db.meals['2026-12-29'] = { date: '2026-12-29', items: [F('電腦的午餐')], exercise: [], water: 750, updatedAt: 777 }; db.classlog['2026-12-29'] = { date: '2026-12-29', items: [{ id: 'c2', name: 'B' }], updatedAt: 777 }; db.checkins['2026-12-29'] = { date: '2026-12-29', muscles: ['core'], note: '', updatedAt: 777 };
    net = true; await settle(a); expect(db.meals['2026-12-29'].items.map(x => x.id).sort()).toEqual(['手機的早餐', '電腦的午餐'].sort()); expect(db.meals['2026-12-29'].water).toBe(750); expect(db.classlog['2026-12-29'].items).toHaveLength(2); expect(db.checkins['2026-12-29'].muscles.sort()).toEqual(['chest', 'core']); expect(db.checkins['2026-12-29'].note).toBe('狀態極佳');
  });
  it('自己連續改同一天不算撞到：刪掉的東西不會自己跑回來', async () => { const a = fresh(); await boot(a); await a.getDay('U1', '2026-12-29'); const F = id => ({ id, name: id }); for (const items of [[F('a')], [F('a'), F('b')], [F('b')], []]) { a.saveDay('U1', '2026-12-29', { items, exercise: [], water: 0 }); await tick(1); } await settle(a); expect(db.meals['2026-12-29'].items).toEqual([]); const c = fresh(); await c.saveDay('U1', '2026-12-29', { items: [F('c')], exercise: [], water: 0 }); await c.saveDay('U1', '2026-12-29', { items: [], exercise: [], water: 0 }); await settle(c); expect(db.meals['2026-12-29'].items).toEqual([]); });
  it('送到一半斷線（雲端其實收到了）→ 重送不會變兩筆', async () => { const a = fresh(); await boot(a); const real = cloud.saveClassDay; let first = true; cloud.saveClassDay = async (...x) => { await real(...x); if (first) { first = false; const e = new Error('network'); throw e; } }; await a.saveClassDay('U1', '2026-12-29', { items: [{ id: 'c1' }] }); await settle(a); cloud.saveClassDay = real; expect(db.classlog['2026-12-29'].items).toHaveLength(1); });
  it('某一筆被規則擋下：後面的照送，那筆留著不丟，並說得出原因', async () => { const a = fresh(); await boot(a); let s; a.onStatus(x => { s = x; }); deny = w => w === 'w coach'; await a.saveCoach('U1', { level: 'exp' }); await a.saveLog('U1', 'bench', { date: '2026-12-29', kg: 60, reps: 9 }); await tick(80); expect(db.lifts.bench).toHaveLength(2); expect(a.pending()).toBe(1); expect(s.err).toMatch(/permission/i); });
  it('手機容量滿了：直接寫雲端，不會假裝存好', async () => { const a = fresh(); await boot(a); full = true; await a.saveLog('U1', 'bench', { date: '2026-12-29', kg: 60, reps: 9 }); expect(db.lifts.bench).toHaveLength(2); net = false; await expect(a.saveLog('U1', 'bench', { date: '2026-12-30', kg: 60, reps: 9 })).rejects.toThrow(); });
  it('登出：先送完再清副本；沒網路就留著，下次同一個人登入補傳，換人登入不會誤傳', async () => {
    const a = fresh(); await boot(a); await a.saveLog('U1', 'bench', { date: '2026-12-29', kg: 60, reps: 9 }); expect(await a.signOut()).toBe(0); expect(db.lifts.bench).toHaveLength(2); expect([...mem.keys()].filter(k => k.startsWith('fit.m.'))).toEqual([]);
    me = 'U1'; const b = fresh(); await boot(b); net = false; await b.saveLog('U1', 'squat', { date: '2026-12-29', kg: 80, reps: 5 }); expect(await b.signOut()).toBe(1); net = true; me = 'U2'; const c = fresh(); await c.flush(); await tick(60); expect(db.lifts.squat).toBeUndefined(); expect(c.pending('U1')).toBe(1); me = 'U1'; await settle(c); expect(db.lifts.squat).toHaveLength(1);
  }, 15000);
  it('亂數折騰 200 步（斷線、恢復、重開網頁、存、刪）：最後雲端和手機完全一致，而且等於最後一次的結果', async () => {
    let seed = 7; const rnd = n => { seed = (seed * 48271) % 2147483647; return seed % n; }; let a = fresh(); await boot(a); const want = {};
    for (let i = 0; i < 200; i++) { const ex = ['bench', 'squat', 'rdl'][rnd(3)], d = `2026-12-${20 + rnd(9)}`, k = ex + d;
      const r = rnd(10); if (r < 5) { const kg = 20 + i; await a.saveLog('U1', ex, { date: d, kg, reps: 8 }); want[k] = kg; await tick(1); } else if (r < 6) { await a.deleteLog('U1', ex, d); want[k] = null; } else if (r < 7) net = !net; else if (r < 8) a = fresh(); else await tick(rnd(4)); }
    net = true; await settle(a); await tick(50); await settle(a); const got = (await fresh().listLogs('U1')); for (const [k, kg] of Object.entries(want)) { const ex = k.slice(0, -10), d = k.slice(-10), f = s => ((s[ex] || []).find(e => e.date === d) || { kg: null }).kg; expect([k, f(db.lifts)]).toEqual([k, kg]); expect(f(got)).toBe(kg); }
  }, 20000);
});
describe('訪客資料帶進帳號', () => {
  const put = async () => { await local.saveLog('local', 'bench', { date: '2027-01-04', kg: 40, reps: 8 }); await local.saveLog('local', 'bench', { date: '2026-12-20', kg: 99, reps: 9 }); await local.saveClassDay('local', '2027-01-04', { items: [{ id: 'z', name: 'Zumba' }] }); await local.saveSchedule('local', { template: 'male-3', days: {}, notes: {} }); await local.saveCoach('local', { asked: true }); };
  it('只補帳號沒有的；同一天帳號已經有就不動；做完不會再放進第二個帳號', async () => { await put(); expect(guestData().total).toBe(3); const a = fresh(); await boot(a); expect(await adoptGuest(a, 'U1')).toBe(2); await settle(a); expect(db.lifts.bench.find(e => e.date === '2026-12-20').kg).toBe(60); expect(db.lifts.bench.find(e => e.date === '2027-01-04').kg).toBe(40); expect(db.classlog['2027-01-04'].items).toHaveLength(1); expect(db.coach.asked).toBe(true); expect(guestData().total).toBe(0); expect(await adoptGuest(a, 'U1')).toBe(0); expect(JSON.parse(mem.get('fit.local.bak')).lifts.bench).toHaveLength(2); });
  it('帳號讀不到（沒網路）時整個不做，訪客資料原封不動', async () => { await put(); net = false; const a = fresh(); await expect(adoptGuest(a, 'U1')).rejects.toThrow(); expect(guestData().total).toBe(3); });
});
