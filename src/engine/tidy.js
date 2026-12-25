/* 進引擎之前先整理一次輸入：型別不對、日期不對的東西直接略過，後面的程式就不用到處防呆。
 * 形狀正確的陣列原樣傳回（同一個參照），整理過的結果才能被快取。 */
import { isDate } from './time.js';
import { STRENGTH_GROUPS } from './meta.js';

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), arr = v => (Array.isArray(v) ? v : []);
const okEntry = e => e && typeof e === 'object' && isDate(e.date);
const byDate = (o, fn) => Object.fromEntries(Object.entries(obj(o)).filter(([d, v]) => isDate(d) && v && typeof v === 'object').map(([d, v]) => [d, fn(v)]));
const one = (v, list, d) => (list.includes(v) ? v : d), KNOWN = [...STRENGTH_GROUPS, 'cardio', 'classes'], strs = v => arr(v).filter(x => typeof x === 'string');
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], REGIONS = ['neck', 'shoulder', 'elbow', 'wrist', 'lowback', 'hip', 'knee', 'ankle'];

export function tidy(input) {
  if (input && input.tidied) return input;
  const i = obj(input), sc = obj(i.schedule), days = obj(sc.days), pr = obj(i.prefs), dy = obj(i.day), pain = pr.pain && typeof pr.pain === 'object' ? pr.pain : null;
  const logs = {}; for (const [id, l] of Object.entries(obj(i.logs))) { const a = arr(l); logs[id] = a.every(okEntry) ? a : a.filter(okEntry); }
  const min = +pr.minutes || 0, dmin = +dy.minutes || 0, clampMin = v => (v >= 15 && v <= 180 ? v : 0);
  return { ...i, tidied: true, gender: i.gender === 'female' ? 'female' : 'male', body: obj(i.body), nutrition: i.nutrition && typeof i.nutrition === 'object' ? i.nutrition : null, logs,
    checkins: byDate(i.checkins, v => ({ ...v, muscles: strs(v.muscles).filter(k => KNOWN.includes(k)), note: typeof v.note === 'string' ? v.note : '' })),
    classLog: byDate(i.classLog, v => ({ ...v, items: arr(v.items).filter(x => x && typeof x === 'object') })),
    meals: byDate(i.meals, v => ({ ...v, items: arr(v.items).filter(x => x && typeof x === 'object'), exercise: arr(v.exercise).filter(x => x && typeof x === 'object') })),
    schedule: { days: Object.fromEntries(DAYS.map(d => [d, strs(days[d]).filter(k => KNOWN.includes(k))])), notes: Object.fromEntries(DAYS.map(d => [d, typeof obj(sc.notes)[d] === 'string' ? obj(sc.notes)[d] : ''])) },
    prefs: { ...pr, minutes: clampMin(min), equip: one(pr.equip, ['gym', 'db', 'bw'], 'gym'), level: one(pr.level, ['new', 'exp'], undefined), pain: pain ? { ...pain, regions: Object.fromEntries(Object.entries(obj(pain.regions)).filter(([k]) => REGIONS.includes(k))) } : null },
    day: { ...dy, minutes: clampMin(dmin), energy: one(dy.energy, ['low', 'ok', 'high'], 'ok'), force: one(dy.force, ['train', 'rest'], undefined), focus: typeof dy.focus === 'string' ? dy.focus : undefined, equip: one(dy.equip, ['gym', 'db', 'bw'], undefined),
      swaps: Object.fromEntries(Object.entries(obj(dy.swaps)).filter(([, v]) => typeof v === 'string')), skip: strs(dy.skip), sore: strs(dy.sore) } };
}
