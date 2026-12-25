/* 亂數輸入：奇怪、殘缺、極端的紀錄都不能讓首頁壞掉，也不能開出離譜的處方 */
import { describe, it, expect } from 'vitest';
import { coach, META } from '../../src/engine/index.js';
import { sanitize } from '../../src/engine/progression.js';
import { addDays } from '../../src/engine/time.js';
import { fromTemplate } from '../../src/lib/plan.js';
import { EX } from '../../src/data.js';
import { tidy } from '../../src/engine/tidy.js';
import { rng } from '../sim/virtual.js';

const IDS = Object.keys(EX), GROUPS = ['chest', 'back', 'legs', 'shoulders', 'biceps', 'triceps', 'core', 'kettlebell', 'cardio', 'classes', '不存在'], T = '2026-12-24';
function randomInput(r) {
  const pick = a => a[Math.floor(r() * a.length)], int = (a, b) => a + Math.floor(r() * (b - a + 1)), odd = v => (r() < .04 ? pick([null, undefined, '', 'abc', -5, 1e9, NaN, {}, []]) : v), date = () => odd(addDays(T, -int(-3, 200)));
  const logs = {}, checkins = {}, classLog = {}, meals = {};
  for (let i = int(0, 14); i > 0; i--) logs[r() < .03 ? 'gone' : pick(IDS)] = odd(Array.from({ length: int(0, 12) }, () => odd({ date: date(), kg: odd(r() < .15 ? 0 : int(1, 240) / 2), reps: odd(int(1, 25)), ...(r() < .5 ? { rl: odd(Array.from({ length: int(0, 6) }, () => odd(int(1, 20)))), rir: odd(int(0, 4)), sets: odd(int(1, 6)) } : {}), ...(r() < .1 ? { light: true } : {}) })));
  for (let i = int(0, 40); i > 0; i--) checkins[String(date())] = odd({ date: T, muscles: odd(Array.from({ length: int(0, 4) }, () => pick(GROUPS))), note: odd(pick(['', '有點疲勞', '睡眠不足、普通'])) });
  for (let i = int(0, 10); i > 0; i--) classLog[String(date())] = odd({ items: odd([odd({ id: 1, name: odd(pick(['BODYPUMP 槓鈴有氧', 'X55'])), cat: odd(pick(['dance', 'spin', 'yoga', 'x'])), intensity: odd(pick(['low', 'high'])), minutes: odd(50) })]) });
  for (let i = 1; i <= 7; i++) meals[addDays(T, -i)] = odd({ items: odd([odd({ kcal: odd(500), protein: odd(20) })]), exercise: odd([odd({ id: odd('e'), name: odd('慢跑（約 8 km/h）'), minutes: odd(40) })]) });
  const g = pick(['male', 'female']);
  return { today: T, gender: g, body: odd({ sex: g, age: odd(int(12, 90)), weight: odd(int(35, 130)) }), nutrition: odd({ kcal: 2000, protein: 120 }), logs: logs, checkins, classLog, meals,
    schedule: odd(r() < .6 ? fromTemplate(g, int(2, 5)) : { days: { mon: [pick(GROUPS)], thu: [pick(GROUPS), pick(GROUPS)] }, notes: odd({}) }),
    prefs: odd({ minutes: odd(pick([30, 45, 60, 75])), equip: odd(pick(['gym', 'db', 'bw'])), level: odd(pick(['new', 'exp'])), pain: r() < .15 ? { regions: { [pick(['knee', 'shoulder', 'lowback'])]: T }, cleared: r() < .7 } : odd(null) }) || {}, day: odd({ energy: odd(pick(['low', 'ok', 'high'])), force: odd(pick([undefined, 'train', 'rest'])), swaps: odd({ bench: pick(IDS) }), skip: odd([pick(IDS)]) }) || {} };
}
describe('亂數輸入 3000 組', () => {
  it('不會當掉、數字合理、不會爆量加重、不碰不適部位', () => {
    const r = rng(20261225), kinds = {};
    for (let n = 0; n < 3000; n++) {
      const input = randomInput(r); let p; try { p = coach(input); } catch (e) { throw new Error(`第 ${n} 組當掉：${e.stack.split('\n').slice(0, 4).join(' ')}`); }
      kinds[p.kind] = (kinds[p.kind] || 0) + 1; expect(['train', 'rest', 'pain', 'stop']).toContain(p.kind); expect(p.title).toBeTruthy(); if (p.kind !== 'train') { expect(p.items).toEqual([]); continue; }
      const bw = Math.min(200, Math.max(35, +((input.body || {}).weight) || (input.gender === 'female' ? 55 : 70)));
      for (const i of p.items) {
        for (const k of ['reps', 'sets', 'rir']) expect(Number.isFinite(i[k]), `第 ${n} 組 ${i.id} ${k}=${i[k]}`).toBe(true); expect(i.sets).toBeGreaterThanOrEqual(1); expect(i.sets).toBeLessThanOrEqual(6); expect(i.reps).toBeGreaterThanOrEqual(1); expect(i.reps).toBeLessThanOrEqual(35); expect(i.kg == null || (i.kg >= 0 && i.kg < 700)).toBe(true); expect(i.reason).toBeTruthy(); expect(i.reason).not.toMatch(/NaN|undefined|null|Infinity/); expect(i.kgText).not.toMatch(/NaN|undefined/);
        const v = sanitize((tidy(input).logs[i.id] || []).filter(e => e.date < T), META[i.id], bw).valid.filter(e => !e.light); if (v.length && v[0].kg > 0 && i.kg > 0 && !i.bigStep && META[i.id].load !== 'bw' && !['bulgarian', 'kb-sl-rdl'].includes(i.id)) expect(i.kg, `第 ${n} 組 ${i.id} ${v[0].kg}→${i.kg} ${i.reason}`).toBeLessThanOrEqual(v[0].kg * 1.1 + .01);
        const pain = tidy(input).prefs.pain; if (pain && pain.cleared) for (const j of Object.keys(pain.regions)) expect(META[i.id].j).not.toContain(j);
      }
      for (const w of p.why) expect(w.t).not.toMatch(/NaN|undefined|null|Infinity/);
    }
    expect(kinds.train).toBeGreaterThan(300); expect(kinds.rest).toBeGreaterThan(100);
  }, 60000);
});
