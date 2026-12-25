/* 肌群對照與週課表範本 */
import { GROUPS, TEMPLATES } from '../data.js';
import { DAYK } from './date.js';

export const GMAP = Object.fromEntries(GROUPS.map(g => [g.k, g]));
export const BIG = ['chest', 'back', 'legs', 'shoulders'];

export const fromTemplate = (gender, n) => {
  const t = TEMPLATES[gender][n];
  return { template: `${gender}-${n}`, days: Object.fromEntries(DAYK.map((d, i) => [d, t.days[i]])), notes: Object.fromEntries(DAYK.map((d, i) => [d, t.notes[i]])) };
};

/* 看最近 4 週平均一週練幾天，選最接近的範本（沒有紀錄就先 3 練全身） */
export function defaultDays(checkins = {}, logs = {}, today) {
  const from = new Date(Date.parse(today) - 28 * 864e5).toISOString().slice(0, 10), ds = new Set();
  Object.entries(checkins).forEach(([d, v]) => { if (d >= from && d < today && (v.muscles || []).some(k => k !== 'cardio' && k !== 'classes')) ds.add(d); });
  Object.values(logs).forEach(l => (l || []).forEach(e => { if (e && e.date >= from && e.date < today) ds.add(e.date); }));
  const first = [...ds].sort()[0]; if (!first) return 3;
  const weeks = Math.max(1, Math.min(4, (Date.parse(today) - Date.parse(first)) / 6048e5));
  return Math.max(2, Math.min(5, Math.round(ds.size / weeks)));
}
/* 要不要建議換範本：至少有兩週的紀錄才開口，資料太少時回傳 0 */
export function suggestDays(checkins = {}, logs = {}, today) {
  const all = [...Object.keys(checkins), ...Object.values(logs).flatMap(l => (l || []).map(e => e && e.date))].filter(d => typeof d === 'string' && d < today).sort();
  return all.length && Date.parse(today) - Date.parse(all[0]) >= 14 * 864e5 ? defaultDays(checkins, logs, today) : 0;
}
