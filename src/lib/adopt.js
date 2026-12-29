/* 沒登入時記在這支手機的東西，註冊或登入後放進帳號。帳號裡已經有的一律不動，只補「帳號沒有的」。 */
import { LS } from './storage.js';

const G = n => `fit.local.${n}`, obj = v => (v && typeof v === 'object' ? v : {});
export function guestData() {
  const lifts = obj(LS.get(G('lifts'), {})), classlog = obj(LS.get(G('classlog'), {})), meals = obj(LS.get(G('meals'), {}));
  const nLifts = Object.values(lifts).reduce((a, l) => a + (l || []).length, 0), nClass = Object.values(classlog).reduce((a, d) => a + ((d && d.items) || []).length, 0), nMeals = Object.values(meals).filter(d => d && ((d.items || []).length || (d.exercise || []).length || d.water > 0)).length;
  return { lifts, classlog, meals, coach: LS.get(G('coach'), null), schedule: LS.get(G('schedule'), null), nLifts, nClass, nMeals, total: nLifts + nClass + nMeals };
}
export async function adoptGuest(api, uid) {
  const g = guestData(); let n = 0;
  if (!g.total && !g.coach && !g.schedule) return 0;
  const [logs, cls, coach, sched] = await Promise.all([api.listLogs(uid), api.listClassLog(uid), api.getCoach(uid), api.getSchedule(uid)]);   // 任何一項讀不到就整個不做，下次再問
  for (const [ex, list] of Object.entries(g.lifts)) for (const e of list || []) if (e && e.date && !((logs || {})[ex] || []).some(x => x.date === e.date)) { await api.saveLog(uid, ex, e); n++; }
  for (const [d, v] of Object.entries(g.classlog)) { const have = ((cls || {})[d] || {}).items || [], add = ((v && v.items) || []).filter(x => !have.some(y => y.id === x.id)); if (add.length) { await api.saveClassDay(uid, d, { items: [...have, ...add] }); n += add.length; } }
  for (const [d, v] of Object.entries(g.meals)) if (v && ((v.items || []).length || (v.exercise || []).length || v.water > 0) && !(await api.getDay(uid, d))) { await api.saveDay(uid, d, { items: v.items || [], exercise: v.exercise || [], water: v.water || 0 }); n++; }
  if (!sched && g.schedule) await api.saveSchedule(uid, g.schedule);
  if (!coach && g.coach) await api.saveCoach(uid, g.coach);
  const bak = {}; for (const k of ['lifts', 'classlog', 'meals', 'coach', 'schedule', 'foodprefs']) { const v = LS.get(G(k), null); if (v) bak[k] = v; }
  if (LS.set('fit.local.bak', { at: Date.now(), uid, ...bak })) ['lifts', 'classlog', 'meals', 'coach', 'schedule', 'foodprefs'].forEach(k => LS.del(G(k)));   // 留一份備份，正本清掉，才不會再放進另一個帳號
  return n;
}
