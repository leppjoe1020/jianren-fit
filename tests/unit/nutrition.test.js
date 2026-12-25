import { describe, it, expect } from 'vitest';
import { calcTargets, ACTIVITY } from '../../src/lib/nutrition.js';
describe('營養目標不會太極端', () => {
  it('任何體型的減脂目標都不低於 1200 大卡與基礎代謝', () => { for (const sex of ['male', 'female']) for (const age of [18, 40, 80]) for (const height of [145, 165, 190]) for (const weight of [40, 45, 60, 90, 140]) for (const a of ACTIVITY) { const t = calcTargets({ sex, age, height, weight, activity: a.k, goal: 'cut' }); expect(t.kcal).toBeGreaterThanOrEqual(1200); expect(t.kcal).toBeGreaterThanOrEqual(Math.floor(t.bmr / 10) * 10 - 10); } });
  it('45 kg 久坐女性（舊版會算出不到 900 大卡）', () => { const t = calcTargets({ sex: 'female', age: 60, height: 150, weight: 45, activity: 'sedentary', goal: 'cut' }); expect(t.kcal).toBe(1200); expect(t.note).toContain('安全下限'); });
  it('過輕或未成年不給減脂目標', () => { const a = calcTargets({ sex: 'female', age: 25, height: 165, weight: 48, activity: 'light', goal: 'cut' }); expect(Math.abs(a.kcal - a.tdee)).toBeLessThanOrEqual(6); expect(a.note).toContain('18.5'); expect(calcTargets({ sex: 'male', age: 16, height: 170, weight: 80, activity: 'light', goal: 'cut' }).note).toContain('18 歲'); });
  it('一般情況與原本相同', () => { const t = calcTargets({ sex: 'male', age: 32, height: 174, weight: 74, activity: 'moderate', goal: 'cut' }); expect(Math.abs(t.kcal - t.tdee * .8)).toBeLessThanOrEqual(6); expect(t.note).toBe(''); expect(t.protein).toBe(148); });
});
