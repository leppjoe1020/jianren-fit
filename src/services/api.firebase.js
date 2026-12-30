/* =====================================================================
 * 資料層｜Firebase 版（Firebase Auth：Email/密碼＋Cloud Firestore）
 * 介面與 api.local.js 完全相同，App 不需要改任何程式。
 * 設定金鑰放在 .env.local（見 .env.example），不要寫死在程式裡。
 * ===================================================================== */
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInAnonymously, updateProfile as setAuthProfile, signOut as fbSignOut,
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { api as localApi } from './api.local.js';   // 未登入時，訓練紀錄與排程先暫存在本機

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);

/* Firebase 錯誤代碼 → 中文提示 */
const MSG = {
  'auth/email-already-in-use': '此 Email 已註冊，請直接登入',
  'auth/invalid-email': 'Email 格式不正確',
  'auth/weak-password': '密碼至少需要 6 碼',
  'auth/invalid-credential': 'Email 或密碼錯誤',
  'auth/wrong-password': 'Email 或密碼錯誤',
  'auth/user-not-found': 'Email 或密碼錯誤',
  'auth/too-many-requests': '嘗試次數過多，請稍後再試',
  'auth/network-request-failed': '網路連線失敗，請檢查網路後再試',
  'auth/operation-not-allowed': '這個登入方式尚未在 Firebase 啟用',
};
const wrap = fn => async (...a) => { try { return await fn(...a); } catch (e) { throw new Error(MSG[e.code] || e.message); } };

/* 讀取（或第一次建立）users/{uid} 個人資料 */
async function profile(u, extra = {}) {
  const ref = doc(db, 'users', u.uid), snap = await getDoc(ref);
  const base = { displayName: u.displayName || (u.isAnonymous ? '訪客' : '健身夥伴'), email: u.email || '', provider: u.isAnonymous ? 'anonymous' : 'password', ...extra };
  if (!snap.exists()) {
    const gender = (() => { try { return JSON.parse(localStorage.getItem('fit.gender')) || 'male'; } catch (e) { return 'male'; } })();
    await setDoc(ref, { ...base, gender, weeklyGoal: 5, showOnBoard: true, createdAt: serverTimestamp() });
    return { uid: u.uid, ...base, gender, weeklyGoal: 5, body: null, nutrition: null, showOnBoard: true, countExercise: true };
  }
  const d = snap.data();
  return { uid: u.uid, displayName: d.displayName, email: d.email, provider: d.provider, gender: d.gender, weeklyGoal: d.weeklyGoal,
    body: d.body || null, nutrition: d.nutrition || null, showOnBoard: d.showOnBoard !== false, countExercise: d.countExercise !== false };
}
const isLocal = uid => !uid || uid === 'local';
const listLogs = async uid => isLocal(uid) ? localApi.listLogs('local') : Object.fromEntries((await getDocs(collection(db, 'users', uid, 'lifts'))).docs.map(d => [d.id, d.data().entries || []]));
const stamp = v => (v && v.updatedAt) || Date.now();                     // 離線時記的，保留當時的時間，之後才分得出誰比較新
const listCheckins = async uid => Object.fromEntries((await getDocs(collection(db, 'users', uid, 'checkins'))).docs.map(d => [d.id, d.data()]));

export const api = {
  mode: 'firebase',
  guestEnabled: import.meta.env.VITE_ALLOW_GUEST === 'true',   // 需先在 Firebase 啟用「匿名」登入
  /* 只問「這支手機登入的是誰」，不連網；沒訊號時也答得出來 */
  authUid: () => new Promise(res => { const off = onAuthStateChanged(auth, u => { off(); res(u ? u.uid : null); }); }),
  current: () => new Promise((res, rej) => { const off = onAuthStateChanged(auth, async u => { off(); try { res(u ? await profile(u) : null); } catch (e) { rej(e); } }); }),
  signUp: wrap(async ({ name, email, password }) => {
    if (!name.trim()) throw new Error('請輸入暱稱');
    const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await setAuthProfile(user, { displayName: name.trim() });
    return profile(user, { displayName: name.trim() });
  }),
  signIn: wrap(async ({ email, password }) => profile((await signInWithEmailAndPassword(auth, email.trim(), password)).user)),
  signInGuest: wrap(async () => profile((await signInAnonymously(auth)).user)),
  signOut: () => fbSignOut(auth),
  updateProfile: (uid, patch) => setDoc(doc(db, 'users', uid), patch, { merge: true }),

  listCheckins,
  /* quiet：離線層用，寫完不必整批重讀一次 */
  async saveCheckin(uid, date, data, quiet) {
    const ref = doc(db, 'users', uid, 'checkins', date), old = await getDoc(ref);
    await setDoc(ref, { ...data, date, updatedAt: stamp(data), ...(old.exists() ? {} : { createdAt: stamp(data) }) }, { merge: true });
    if (!quiet) return listCheckins(uid);
  },
  async getCheckin(uid, date) { const s = await getDoc(doc(db, 'users', uid, 'checkins', date)); return s.exists() ? s.data() : null; },
  async deleteCheckin(uid, date, quiet) { await deleteDoc(doc(db, 'users', uid, 'checkins', date)); if (!quiet) return listCheckins(uid); },

  listLogs,
  async saveLog(uid, exId, entry, quiet) {
    if (isLocal(uid)) return localApi.saveLog('local', exId, entry);
    const ref = doc(db, 'users', uid, 'lifts', exId), cur = (await getDoc(ref)).data()?.entries || [], at = stamp(entry);
    if (quiet && cur.some(e => e.date === entry.date && (e.updatedAt || 0) > at)) return;      // 晚到的補傳，不蓋掉別支手機後來改的
    const entries = [{ ...entry, updatedAt: at }, ...cur.filter(e => e.date !== entry.date)].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60);
    await setDoc(ref, { entries });
    if (!quiet) return listLogs(uid);
  },
  async deleteLog(uid, exId, date, quiet) {
    if (isLocal(uid)) return localApi.deleteLog('local', exId, date);
    const ref = doc(db, 'users', uid, 'lifts', exId), cur = (await getDoc(ref)).data()?.entries || [];
    await setDoc(ref, { entries: cur.filter(e => e.date !== date) });
    if (!quiet) return listLogs(uid);
  },

  // 健人榜：leaderboard/{uid} 只放暱稱與打卡天數，登入的使用者都能讀，只能寫自己那筆
  async listBoard() {
    if (!auth.currentUser) return [];
    const snap = await getDocs(query(collection(db, 'leaderboard'), orderBy('days', 'desc'), limit(50)));
    return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
  },
  async syncBoard(uid, entry) {
    if (isLocal(uid)) return;
    const ref = doc(db, 'leaderboard', uid);
    return entry ? setDoc(ref, { ...entry, updatedAt: Date.now() }) : deleteDoc(ref);
  },

  // 飲食紀錄：users/{uid}/meals/{YYYY-MM-DD}；食物偏好：users/{uid}/prefs/food
  async getDay(uid, date) {
    if (isLocal(uid)) return localApi.getDay('local', date);
    const s = await getDoc(doc(db, 'users', uid, 'meals', date)); return s.exists() ? s.data() : null;
  },
  async saveDay(uid, date, data) {
    if (isLocal(uid)) return localApi.saveDay('local', date, data);
    const v = { ...data, date, updatedAt: stamp(data) };
    await setDoc(doc(db, 'users', uid, 'meals', date), v); return v;
  },
  async getFoodPrefs(uid) {
    if (isLocal(uid)) return localApi.getFoodPrefs('local');
    const s = await getDoc(doc(db, 'users', uid, 'prefs', 'food')); return s.exists() ? s.data() : null;
  },
  saveFoodPrefs: (uid, prefs) => isLocal(uid) ? localApi.saveFoodPrefs('local', prefs) : setDoc(doc(db, 'users', uid, 'prefs', 'food'), prefs),

  // 團課紀錄：users/{uid}/classlog/{YYYY-MM-DD}
  async listClassLog(uid) {
    if (isLocal(uid)) return localApi.listClassLog('local');
    const snap = await getDocs(collection(db, 'users', uid, 'classlog'));
    return Object.fromEntries(snap.docs.map(d => [d.id, d.data()]));
  },
  async getClassDay(uid, date) { if (isLocal(uid)) return (await localApi.listClassLog('local'))[date] || null; const s = await getDoc(doc(db, 'users', uid, 'classlog', date)); return s.exists() ? s.data() : null; },
  async saveClassDay(uid, date, data, quiet) {
    if (isLocal(uid)) return localApi.saveClassDay('local', date, data);
    const ref = doc(db, 'users', uid, 'classlog', date);
    if (data && data.items && data.items.length) await setDoc(ref, { ...data, date, updatedAt: stamp(data) }); else await deleteDoc(ref);
    if (!quiet) return this.listClassLog(uid);
  },

  // 教練偏好：users/{uid}/prefs/coach（現有安全規則就能用）
  async getCoach(uid) {
    if (isLocal(uid)) return localApi.getCoach('local');
    const s = await getDoc(doc(db, 'users', uid, 'prefs', 'coach')); return s.exists() ? s.data() : null;
  },
  saveCoach: (uid, v) => isLocal(uid) ? localApi.saveCoach('local', v) : setDoc(doc(db, 'users', uid, 'prefs', 'coach'), v),

  // 每月團課課表：全站共用 timetables/{YYYY-MM}（只有 admins 裡的帳號能寫）；沒有權限時存成自己的 users/{uid}/prefs/timetable_YYYY-MM
  async isAdmin(uid) { if (isLocal(uid)) return false; try { return (await getDoc(doc(db, 'admins', uid))).exists(); } catch (e) { return false; } },
  async getTimetable(uid, month) {
    const read = async (ref, source) => { try { const s = await getDoc(ref); return s.exists() ? { ...s.data(), source } : null; } catch (e) { if (e.code === 'permission-denied') return null; throw e; } };   // 規則還沒更新時讀不到，不影響其他功能；沒網路就丟出去，由離線層改用手機裡的副本
    const shared = await read(doc(db, 'timetables', month), 'shared');
    const mine = isLocal(uid) ? await localApi.getTimetable('local', month) : await read(doc(db, 'users', uid, 'prefs', 'timetable_' + month), 'mine');
    if (shared && mine) return (mine.updatedAt || 0) > (shared.updatedAt || 0) ? { ...mine, source: 'mine' } : shared;
    return shared || (mine ? { ...mine, source: 'mine' } : null);
  },
  async saveTimetable(uid, month, rows) {
    const v = { month, rows, updatedAt: Date.now() };
    if (isLocal(uid)) return { ...(await localApi.saveTimetable('local', month, rows)), source: 'mine' };
    try { await setDoc(doc(db, 'timetables', month), v); return { ...v, source: 'shared' }; }
    catch (e) { if (e.code !== 'permission-denied') throw new Error(MSG[e.code] || e.message); }
    await setDoc(doc(db, 'users', uid, 'prefs', 'timetable_' + month), v); return { ...v, source: 'mine' };
  },

  async getSchedule(uid) { if (isLocal(uid)) return localApi.getSchedule('local'); const s = await getDoc(doc(db, 'users', uid, 'schedule', 'current')); return s.exists() ? s.data() : null; },
  saveSchedule: (uid, s) => isLocal(uid) ? localApi.saveSchedule('local', s) : setDoc(doc(db, 'users', uid, 'schedule', 'current'), { ...s, updatedAt: Date.now() }),
};
