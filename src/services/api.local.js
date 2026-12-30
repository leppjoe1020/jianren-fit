/* =====================================================================
 * 資料層｜本機版（LocalStorage）
 * 不需任何後端即可完整使用；介面與 api.firebase.js 完全相同。
 * 注意：密碼只做簡單雜湊，僅供預覽與單機使用，正式上線請改用 Firebase。
 * ===================================================================== */
import { LS, fnv, rid } from '../lib/storage.js';

const pub = u => ({ uid: u.uid, displayName: u.displayName, email: u.email, provider: u.provider, gender: u.gender, weeklyGoal: u.weeklyGoal,
  body: u.body || null, nutrition: u.nutrition || null, showOnBoard: u.showOnBoard !== false, countExercise: u.countExercise !== false });
const EMAIL_RE = /^\S+@\S+\.\S+$/;

export const api = {
  mode: 'local',
  guestEnabled: true,
  async authUid() { return LS.get('fit.session', null); },
  async current() { const id = LS.get('fit.session', null), us = LS.get('fit.users', {}); return id && us[id] ? pub(us[id]) : null; },
  async signUp({ name, email, password }) {
    email = email.trim().toLowerCase();
    if (!name.trim()) throw new Error('請輸入暱稱');
    if (!EMAIL_RE.test(email)) throw new Error('Email 格式不正確');
    if (password.length < 6) throw new Error('密碼至少需要 6 碼');
    const us = LS.get('fit.users', {});
    if (Object.values(us).some(u => u.email === email && u.provider === 'password')) throw new Error('此 Email 已註冊，請直接登入');
    const u = { uid: 'u_' + rid(), displayName: name.trim(), email, provider: 'password', pw: fnv(email + ':' + password), gender: LS.get('fit.gender', 'male'), weeklyGoal: 5, createdAt: Date.now() };
    us[u.uid] = u; LS.set('fit.users', us); LS.set('fit.session', u.uid); return pub(u);
  },
  async signIn({ email, password }) {
    email = email.trim().toLowerCase();
    const u = Object.values(LS.get('fit.users', {})).find(x => x.email === email && x.provider === 'password');
    if (!u || u.pw !== fnv(email + ':' + password)) throw new Error('Email 或密碼錯誤');
    LS.set('fit.session', u.uid); return pub(u);
  },
  async signInGuest() {
    const us = LS.get('fit.users', {});
    let u = Object.values(us).find(x => x.provider === 'anonymous');
    if (!u) { u = { uid: 'u_' + rid(), displayName: '訪客', email: '', provider: 'anonymous', gender: LS.get('fit.gender', 'male'), weeklyGoal: 5, createdAt: Date.now() }; us[u.uid] = u; LS.set('fit.users', us); }
    LS.set('fit.session', u.uid); return pub(u);
  },
  async signOut() { LS.del('fit.session'); },
  async updateProfile(uid, patch) { const us = LS.get('fit.users', {}); if (us[uid]) { Object.assign(us[uid], patch); LS.set('fit.users', us); } },

  async listCheckins(uid) { return LS.get(`fit.${uid}.checkins`, {}); },
  async saveCheckin(uid, date, data) {
    const all = LS.get(`fit.${uid}.checkins`, {}), now = Date.now();
    all[date] = { ...all[date], ...data, date, createdAt: (all[date] && all[date].createdAt) || now, updatedAt: now };
    LS.set(`fit.${uid}.checkins`, all); return { ...all };
  },
  async getCheckin(uid, date) { return LS.get(`fit.${uid}.checkins`, {})[date] || null; },
  async deleteCheckin(uid, date) { const all = LS.get(`fit.${uid}.checkins`, {}); delete all[date]; LS.set(`fit.${uid}.checkins`, all); return { ...all }; },

  // 訓練紀錄：每個動作一串 [{ date, kg, reps, updatedAt }]，新到舊、同一天覆寫
  async listLogs(uid) { return LS.get(`fit.${uid}.lifts`, {}); },
  async saveLog(uid, exId, entry) {
    const all = LS.get(`fit.${uid}.lifts`, {}), list = (all[exId] || []).filter(e => e.date !== entry.date);
    all[exId] = [{ ...entry, updatedAt: Date.now() }, ...list].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60);
    LS.set(`fit.${uid}.lifts`, all); return { ...all };
  },
  async deleteLog(uid, exId, date) { const all = LS.get(`fit.${uid}.lifts`, {}); all[exId] = (all[exId] || []).filter(e => e.date !== date); LS.set(`fit.${uid}.lifts`, all); return { ...all }; },

  // 健人榜：每位使用者一筆 { displayName, days, weekDays, weekKey, lastDate }（本機模式＝這台瀏覽器上的帳號）
  async listBoard() { return Object.entries(LS.get('fit.board', {})).map(([uid, e]) => ({ uid, ...e })); },
  async syncBoard(uid, entry) {
    const all = LS.get('fit.board', {});
    if (entry) all[uid] = { ...entry, updatedAt: Date.now() }; else delete all[uid];
    LS.set('fit.board', all);
  },

  // 飲食紀錄：每天一筆 { items: [...], exercise: [...], water }；食物偏好：{ favorites, recent }
  async getDay(uid, date) { return LS.get(`fit.${uid}.meals`, {})[date] || null; },
  async saveDay(uid, date, data) { const all = LS.get(`fit.${uid}.meals`, {}); all[date] = { ...data, date, updatedAt: Date.now() }; LS.set(`fit.${uid}.meals`, all); return all[date]; },
  async getFoodPrefs(uid) { return LS.get(`fit.${uid}.foodprefs`, null); },
  async saveFoodPrefs(uid, prefs) { LS.set(`fit.${uid}.foodprefs`, prefs); },

  // 團課紀錄：每天一筆 { items: [{ id, classId, name, cat, studio, intensity, minutes, kcal, coach, time, note, ts }] }
  async listClassLog(uid) { return LS.get(`fit.${uid}.classlog`, {}); },
  async getClassDay(uid, date) { return LS.get(`fit.${uid}.classlog`, {})[date] || null; },
  async saveClassDay(uid, date, data) {
    const all = LS.get(`fit.${uid}.classlog`, {});
    if (data && data.items && data.items.length) all[date] = { ...data, date, updatedAt: Date.now() }; else delete all[date];
    LS.set(`fit.${uid}.classlog`, all); return { ...all };
  },

  // 教練偏好：{ minutes, equip, level, days, pain, day:{ date, energy, swaps… } }
  async getCoach(uid) { return LS.get(`fit.${uid}.coach`, null); },
  async saveCoach(uid, v) { LS.set(`fit.${uid}.coach`, v); },

  // 每月團課課表：{ rows, updatedAt }；本機版只存在這台瀏覽器
  async isAdmin() { return true; },
  async getTimetable(uid, month) { const t = LS.get('fit.timetables', {})[month]; return t ? { ...t, source: 'shared' } : null; },
  async saveTimetable(uid, month, rows) { const all = LS.get('fit.timetables', {}); all[month] = { month, rows, updatedAt: Date.now() }; LS.set('fit.timetables', all); return { ...all[month], source: 'shared' }; },

  async getSchedule(uid) { return LS.get(`fit.${uid}.schedule`, null); },
  async saveSchedule(uid, s) { LS.set(`fit.${uid}.schedule`, { ...s, updatedAt: Date.now() }); },
};
