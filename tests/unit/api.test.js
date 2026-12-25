/* 兩個資料層（本機／Firebase）跑同一組測試：行為必須一樣，舊資料必須讀得到。Firebase 以記憶體版替身模擬，不會連到正式資料庫。 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const store = new Map(); let deny = () => false;
class Denied extends Error { constructor() { super('Missing or insufficient permissions.'); this.code = 'permission-denied'; } }
const clone = v => JSON.parse(JSON.stringify(v));
vi.mock('firebase/app', () => ({ initializeApp: () => ({}) }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { uid: 'U1' } }), onAuthStateChanged: () => () => {}, createUserWithEmailAndPassword: vi.fn(), signInWithEmailAndPassword: vi.fn(), signInAnonymously: vi.fn(), updateProfile: vi.fn(), signOut: vi.fn() }));
vi.mock('firebase/firestore', () => ({
  getFirestore: () => ({}), doc: (_, ...p) => p.join('/'), collection: (_, ...p) => p.join('/'), query: c => c, orderBy: () => 0, limit: () => 0, serverTimestamp: () => 1,
  getDoc: async p => { if (deny('read', p)) throw new Denied(); return { exists: () => store.has(p), data: () => (store.has(p) ? clone(store.get(p)) : undefined), id: p.split('/').pop() }; },
  setDoc: async (p, v, o) => { if (deny('write', p)) throw new Denied(); for (const [k, x] of Object.entries(v)) if (x === undefined) throw new Error(`undefined field ${k}`); if (Array.isArray(v.rows) && v.rows.some(Array.isArray)) throw new Error('nested array'); store.set(p, clone(o && o.merge ? { ...(store.get(p) || {}), ...v } : v)); },
  deleteDoc: async p => { store.delete(p); }, getDocs: async c => ({ docs: [...store.keys()].filter(k => k.startsWith(c + '/') && k.slice(c.length + 1).indexOf('/') < 0).map(k => ({ id: k.split('/').pop(), data: () => clone(store.get(k)) })) }),
}));
const mem = new Map(); globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { api: local } = await import('../../src/services/api.local.js'), { api: fire } = await import('../../src/services/api.firebase.js');
beforeEach(() => { store.clear(); mem.clear(); deny = () => false; });

describe('兩個資料層介面一致', () => { it('函式名稱完全相同', () => { expect(Object.keys(fire).sort()).toEqual(Object.keys(local).sort()); }); });
for (const [name, api, uid] of [['本機', local, 'u1'], ['Firebase', fire, 'U1'], ['Firebase 未登入', fire, 'local']]) describe(name, () => {
  it('重量紀錄：舊格式與新格式並存、同一天覆寫、可刪除', async () => {
    await api.saveLog(uid, 'bench', { date: '2026-12-01', kg: 60, reps: 8 }); await api.saveLog(uid, 'bench', { date: '2026-12-05', kg: 60, reps: 8, sets: 3, rl: [8, 8, 7], rir: 2 });
    let all = await api.saveLog(uid, 'bench', { date: '2026-12-05', kg: 62.5, reps: 7, sets: 2, rl: [7, 6], light: true }); expect(all.bench).toHaveLength(2); expect(all.bench[0]).toMatchObject({ kg: 62.5, rl: [7, 6], light: true }); expect(all.bench[1]).toMatchObject({ kg: 60, reps: 8 }); expect(all.bench[1].rl).toBeUndefined();
    all = await api.deleteLog(uid, 'bench', '2026-12-05'); expect(all.bench).toHaveLength(1);
  });
  it('教練偏好存得進去、讀得回來', async () => { expect(await api.getCoach(uid)).toBeNull(); const v = { minutes: 45, level: 'exp', pain: { regions: { knee: '2026-12-24' }, red: false, cleared: false }, day: { date: '2026-12-24', energy: 'low', swaps: { bench: 'machine-press' } } }; await api.saveCoach(uid, v); expect(await api.getCoach(uid)).toEqual(v); });
  it('課表：沒存過是空的、存了讀得回來、不同月份互不影響', async () => { expect(await api.getTimetable(uid, '2027-01')).toBeNull(); const rows = [{ studio: 'aero', day: 0, start: '19:00', end: '19:50', en: 'A', zh: '', coach: 'B', cap: 0, intensity: 'mid', cat: 'dance' }]; await api.saveTimetable(uid, '2027-01', rows); expect((await api.getTimetable(uid, '2027-01')).rows).toEqual(rows); expect(await api.getTimetable(uid, '2027-02')).toBeNull(); });
  it('團課、排程、飲食照舊', async () => { await api.saveClassDay(uid, '2026-12-23', { items: [{ id: 1, name: 'X' }] }); expect((await api.listClassLog(uid))['2026-12-23'].items).toHaveLength(1); await api.saveSchedule(uid, { template: null, days: { mon: ['chest'] }, notes: {} }); expect((await api.getSchedule(uid)).days.mon).toEqual(['chest']); await api.saveDay(uid, '2026-12-23', { items: [], exercise: [], water: 250 }); expect((await api.getDay(uid, '2026-12-23')).water).toBe(250); });
});
describe('安全規則還沒更新時（permission-denied）', () => {
  beforeEach(() => { deny = (op, p) => p.startsWith('timetables/') || p.startsWith('admins/'); });
  it('讀不到共用課表也不會壞；存檔自動改存自己的帳號', async () => { expect(await fire.isAdmin('U1')).toBe(false); expect(await fire.getTimetable('U1', '2027-01')).toBeNull(); const r = await fire.saveTimetable('U1', '2027-01', [{ day: 0 }]); expect(r.source).toBe('mine'); expect(store.has('users/U1/prefs/timetable_2027-01')).toBe(true); expect((await fire.getTimetable('U1', '2027-01')).source).toBe('mine'); });
});
describe('管理員', () => { it('存到共用課表，大家都讀得到；比自己舊的個人版新時以共用為準', async () => { store.set('admins/U1', { ok: true }); expect(await fire.isAdmin('U1')).toBe(true); store.set('users/U2/prefs/timetable_2027-01', { month: '2027-01', rows: [{ day: 6 }], updatedAt: 1 }); expect((await fire.saveTimetable('U1', '2027-01', [{ day: 0 }])).source).toBe('shared'); expect((await fire.getTimetable('U2', '2027-01')).rows[0].day).toBe(0); }); });
