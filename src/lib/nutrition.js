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
  const bmi = w / Math.pow(h / 100, 2);
  /* 安全下限：減脂也不低於基礎代謝與每日 1200 大卡；體重過輕（BMI < 18.5）或未滿 18 歲不提供減脂目標 */
  const noCut = goal.k === 'cut' && (bmi < 18.5 || age < 18), floor = Math.max(1200, bmr);
  const raw = tdee * (noCut ? 1 : goal.kcal), low = !noCut && goal.k === 'cut' && raw < floor;
  const kcal = Math.round((low ? floor : noCut ? Math.max(1200, raw) : raw) / 10) * 10;
  const note = noCut ? (age < 18 ? '未滿 18 歲不提供減脂目標，先以維持體重計算；想調整體重請和醫師或營養師討論。' : `BMI ${bmi.toFixed(1)} 已經低於 18.5，不提供減脂目標，先以維持體重計算。`)
    : low ? `減 20% 會低於安全下限，已改用 ${kcal} 大卡（不低於基礎代謝與每日 1200 大卡）。想減更多請找營養師，不要自己再往下扣。` : '';
  const protein = Math.round(w * (noCut ? 1.6 : goal.protein));
  const fat = Math.round(kcal * 0.25 / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, protein, carbs, fat, note };
}

export const macroKcal = n => Math.round((+n.protein || 0) * 4 + (+n.carbs || 0) * 4 + (+n.fat || 0) * 9);
