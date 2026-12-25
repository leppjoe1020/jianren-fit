/* 測試用的 Firebase 替身：文件存在瀏覽器 localStorage['__fs']，並依「目前正式站的規則」或「新規則」決定能不能讀寫。不會連網。 */
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
class Denied extends Error { constructor(op, p) { super('Missing or insufficient permissions.'); this.code = 'permission-denied'; const l = get('__denied', []); l.push(op + ' ' + p); put('__denied', l); } }
const uid = () => (get('__auth', null) || {}).uid || null;
function allow(op, p, data) {
  const s = p.split('/'), rules = get('__rules', 'old');
  if (get('__offline', '') && new RegExp(get('__offline', '')).test(p)) { const e = new Error('Failed to get document because the client is offline.'); e.code = 'unavailable'; throw e; }
  if (s[0] === 'users') return !!uid() && uid() === s[1];
  if (s[0] === 'leaderboard') { if (op === 'read') return !!uid(); if (op === 'delete') return uid() === s[1]; const K = ['displayName', 'days', 'weekDays', 'weekKey', 'lastDate', 'updatedAt'];
    return uid() === s[1] && Object.keys(data).every(k => K.includes(k)) && typeof data.displayName === 'string' && data.displayName.length <= 30 && Number.isInteger(data.days) && data.days >= 0 && Number.isInteger(data.weekDays) && data.weekDays >= 0 && data.weekDays <= 7; }
  if (rules === 'new' && s[0] === 'admins') return op === 'read' && uid() === s[1];
  if (rules === 'new' && s[0] === 'timetables') return op === 'read' || (!!uid() && !!get('__fs', {})['admins/' + uid()] && /^\d{4}-\d{2}$/.test(s[1]) && Object.keys(data || {}).every(k => ['month', 'rows', 'updatedAt'].includes(k)) && Array.isArray(data.rows) && data.rows.length <= 300);
  return false;
}
const need = (op, p, d) => { if (!allow(op, p, d)) throw new Denied(op, p); }, later = () => new Promise(r => setTimeout(r, 5));
export const initializeApp = () => ({});
export const getAuth = () => ({ get currentUser() { return get('__auth', null); } });
export const onAuthStateChanged = (_, cb) => { setTimeout(() => cb(get('__auth', null)), 5); return () => {}; };
const no = async () => { throw new Error('替身不支援註冊'); };
export const createUserWithEmailAndPassword = no, signInAnonymously = no, updateProfile = async () => {};
export const signInWithEmailAndPassword = async (_, email) => { const u = { uid: 'U1', email, displayName: '' }; put('__auth', u); return { user: u }; };
export const signOut = async () => localStorage.removeItem('__auth');
export const getFirestore = () => ({}), doc = (_, ...p) => p.join('/'), collection = (_, ...p) => p.join('/'), query = c => c, orderBy = () => 0, limit = () => 0, serverTimestamp = () => 1;
const snap = p => { const v = get('__fs', {})[p]; return { id: p.split('/').pop(), exists: () => v !== undefined, data: () => v }; };
export const getDoc = async p => { await later(); need('read', p); return snap(p); };
export const getDocs = async c => { await later(); need('read', c + '/x'); return { docs: Object.keys(get('__fs', {})).filter(k => k.startsWith(c + '/') && !k.slice(c.length + 1).includes('/')).map(snap) }; };
const bad = v => v === undefined || (Array.isArray(v) ? v.some(x => Array.isArray(x) || bad(x)) : v && typeof v === 'object' ? Object.values(v).some(bad) : false);   // Firestore 不收 undefined 與巢狀陣列
export const setDoc = async (p, v, o) => { await later(); if (bad(v)) throw new Error('Unsupported field value in ' + p); const fs = get('__fs', {}), next = o && o.merge ? { ...(fs[p] || {}), ...v } : v; need('write', p, next); fs[p] = next; put('__fs', fs); const w = get('__writes', []); w.push(p); put('__writes', w); };
export const deleteDoc = async p => { await later(); need('delete', p); const fs = get('__fs', {}); delete fs[p]; put('__fs', fs); const w = get('__writes', []); w.push('delete ' + p); put('__writes', w); };
