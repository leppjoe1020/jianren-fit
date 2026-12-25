import { describe, it, expect } from 'vitest';
import { PROFILES, simulate, audit } from './virtual.js';
/* 每位虛擬使用者跑 26 週；完整報表用 npm run sim */
describe('虛擬使用者 26 週', () => {
  for (const p of PROFILES) it(p.n, () => { const { bad, m } = audit(simulate(p, { days: 182, seed: 1 })); expect(bad).toEqual([]); expect(m.trainDays).toBeGreaterThan(20); }, 60000);
});
