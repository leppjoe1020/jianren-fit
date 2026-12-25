/* 建議引擎入口 */
import { plan } from './planner.js';
import { META } from './meta.js';
import { addDays } from './time.js';
import { tidy } from './tidy.js';
import { RULES, SOURCES, LEVELS } from './rules.js';
export { RULES, SOURCES, LEVELS, META, plan };
export { progress, sanitize, warmupSets } from './progression.js';
export { summarize } from './history.js';
export { MUSCLES } from './meta.js';

/* 今天的處方＋下一次大概練什麼 */
export function coach(raw) {
  const input = tidy(raw), p = plan(input);
  return { ...p, next: p.kind === 'train' || p.kind === 'rest' ? peek(input, p) : null, tips: foodTips(input) };
}
/* 假設今天照做，往後推最近一次重訓 */
export function peek(input, p) {
  const logs = { ...input.logs };
  if (p.kind === 'train') for (const i of p.items) logs[i.id] = [{ date: input.today, kg: i.kg || 0, reps: i.reps, sets: i.sets, light: p.deload }, ...(logs[i.id] || []).filter(e => e.date !== input.today)];
  for (let k = 1; k <= 6; k++) {
    const today = addDays(input.today, k), q = plan({ ...input, today, logs, day: { minutes: (input.day || {}).minutes } });
    if (q.kind === 'train') return { date: today, in: k, title: q.title };
    if (q.kind !== 'rest') return null;
  }
  return null;
}
/* 飲食提醒：只在「紀錄夠」時提醒吃不夠，永遠不建議吃更少 */
export function foodTips({ meals = {}, nutrition, today }) {
  if (!nutrition) return [];
  const ds = [1, 2, 3, 4, 5, 6, 7].map(i => meals[addDays(today, -i)]).filter(d => d && (d.items || []).length);
  if (ds.length < 3) return [];
  const avg = k => ds.reduce((a, d) => a + d.items.reduce((s, x) => s + (+x[k] || 0), 0), 0) / ds.length, out = [];
  if (nutrition.protein > 0 && avg('protein') < nutrition.protein * .75) out.push({ k: 'protein', t: `近 7 天有記錄的 ${ds.length} 天，蛋白質平均 ${Math.round(avg('protein'))} g，目標 ${nutrition.protein} g。練得動、長得出來，這個先補。` });
  if (nutrition.kcal > 0 && avg('kcal') < nutrition.kcal * .7) out.push({ k: 'kcal', t: `近 7 天有記錄的 ${ds.length} 天，平均只吃 ${Math.round(avg('kcal'))} kcal，比目標少很多。吃太少會拖慢恢復，也可能是漏記。` });
  return out;
}
