/* 飲食計算小工具 */

export const EMPTY_DAY = { items: [], exercise: [], water: 0 };
export const sumDay = d => ((d && d.items) || []).reduce((a, x) => ({ kcal: a.kcal + (x.kcal || 0), protein: a.protein + (x.protein || 0), carbs: a.carbs + (x.carbs || 0), fat: a.fat + (x.fat || 0) }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
export const exKcal = d => ((d && d.exercise) || []).reduce((a, e) => a + (e.kcal || 0), 0);
export const r1 = v => Math.round(v * 10) / 10;
export const pct = (v, t) => t > 0 ? Math.min(100, v / t * 100) : 0;
export const waterGoal = u => { const w = u && u.body && +u.body.weight; return w ? Math.max(1500, Math.round(w * 35 / 50) * 50) : 2000; };

export const MACRO = [
  { k: 'protein', l: '蛋白質', c: '#2bb5a0' },
  { k: 'carbs', l: '碳水', c: '#e8a634' },
  { k: 'fat', l: '脂肪', c: '#e8743b' },
];
export const WD_SHORT = ['一', '二', '三', '四', '五', '六', '日'];
export const snap = f => ({ id: f.id, cat: f.cat || '自訂', name: f.name, serving: f.serving || '1 份', kcal: +f.kcal || 0, protein: +f.protein || 0, carbs: +f.carbs || 0, fat: +f.fat || 0 });

export const GARMIN_DAY = { k: 'day', l: '全日（Garmin）' };
