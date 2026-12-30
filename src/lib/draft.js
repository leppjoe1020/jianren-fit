/* 練到一半的組數：每點一下就存在手機。鎖屏被系統關掉、重新整理都能接著做；忘了按存的，隔天自動補到那一天 */
import { LS } from './storage.js';

const KEY = 'fit.draft', all = () => LS.get(KEY, {}) || {}, k = (uid, date, id) => `${uid}|${date}|${id}`;
export const getDraft = (uid, date, id) => all()[k(uid, date, id)] || null;
export const putDraft = (uid, date, id, v) => LS.set(KEY, { ...all(), [k(uid, date, id)]: { ...v, at: Date.now() } });
export const dropDraft = (uid, date, id) => { const a = all(); delete a[k(uid, date, id)]; LS.set(KEY, a); };
export const listDrafts = uid => Object.entries(all()).map(([x, v]) => { const [u, date, id] = x.split('|'); return { uid: u, date, id, ...v }; }).filter(d => d.uid === uid).sort((a, b) => b.at - a.at);
/* 草稿 → 一筆紀錄；一組都沒點完、或重量不對就回傳 null */
export function draftEntry(d) {
  const rl = ((d && d.sets) || []).filter(s => s.done).map(s => s.r), kg = parseFloat(String(d && d.kg).replace(',', '.'));
  if (!rl.length || !(kg >= 0)) return null;
  const e = { kg, reps: Math.max(...rl), sets: rl.length, rl }; if (d.rir != null) e.rir = +d.rir; if (d.light) e.light = true; return e;
}
