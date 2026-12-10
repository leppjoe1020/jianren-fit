/* =====================================================================
 * TDEE 與每日營養目標
 * BMR：Mifflin-St Jeor 公式；TDEE = BMR × 活動係數
 * 熱量目標：減脂 −20%／維持／增肌 +10%
 * 蛋白質：依目標 1.6–2.0 g/kg；脂肪：熱量 25%；碳水：剩餘熱量
 * ===================================================================== */
export const ACTIVITY = [
  { k: 'sedentary', l: '久坐', d: '辦公室工作，幾乎不運動', f: 1.2 },
  { k: 'light', l: '輕度活動', d: '每週運動 1–3 天', f: 1.375 },
  { k: 'moderate', l: '中度活動', d: '每週運動 3–5 天', f: 1.55 },
  { k: 'active', l: '高度活動', d: '每週運動 6–7 天', f: 1.725 },
  { k: 'athlete', l: '非常高', d: '每天高強度訓練或勞力工作', f: 1.9 },
];
export const GOALS = [
  { k: 'cut', l: '減脂', d: '熱量 −20%', kcal: 0.8, protein: 2.0 },
  { k: 'maintain', l: '維持', d: '維持目前體重', kcal: 1.0, protein: 1.6 },
  { k: 'bulk', l: '增肌', d: '熱量 +10%', kcal: 1.1, protein: 1.8 },
];
export const DEFAULT_BODY = { sex: 'male', age: 30, height: 170, weight: 70, activity: 'moderate', goal: 'maintain' };

export function calcTargets(body) {
  const b = { ...DEFAULT_BODY, ...body };
  const age = +b.age, h = +b.height, w = +b.weight;
  if (!(age > 0 && h > 0 && w > 0)) return null;
  const act = ACTIVITY.find(a => a.k === b.activity) || ACTIVITY[2];
  const goal = GOALS.find(g => g.k === b.goal) || GOALS[1];
  const bmr = 10 * w + 6.25 * h - 5 * age + (b.sex === 'female' ? -161 : 5);
  const tdee = bmr * act.f;
  const kcal = Math.round(tdee * goal.kcal / 10) * 10;
  const protein = Math.round(w * goal.protein);
  const fat = Math.round(kcal * 0.25 / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, protein, carbs, fat };
}

export const macroKcal = n => Math.round((+n.protein || 0) * 4 + (+n.carbs || 0) * 4 + (+n.fat || 0) * 9);
