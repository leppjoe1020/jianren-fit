import { describe, it, expect } from 'vitest';
import { coach, RULES, SOURCES, foodTips } from '../../src/engine/index.js';
import { plan, alternatives, archetypes } from '../../src/engine/planner.js';
import { progress, sanitize, warmupSets } from '../../src/engine/progression.js';
import { META } from '../../src/engine/meta.js';
import { addDays, dow, monday } from '../../src/engine/time.js';
import { summarize, normEntry, hardWeeks } from '../../src/engine/history.js';
import { fromTemplate, defaultDays, suggestDays } from '../../src/lib/plan.js';
import { EX, PAGES } from '../../src/data.js';

const T = '2026-12-24';                                             // 週四
const ago = n => addDays(T, -n);
const ctx = (o = {}) => ({ today: T, g: 'm', bw: 72, ...o });
const base = (o = {}) => ({ today: T, gender: 'male', body: { weight: 72, age: 32 }, logs: {}, checkins: {}, classLog: {}, schedule: fromTemplate('male', 4), prefs: { level: 'exp' }, ...o });
const e = (n, kg, reps, o = {}) => ({ date: ago(n), kg, reps, ...o });
const sets = (n, kg, rl, rir) => ({ date: ago(n), kg, reps: Math.max(...rl), sets: rl.length, rl, ...(rir == null ? {} : { rir }) });

describe('日期', () => {
  it('週幾與週一不受時區影響', () => { expect(dow('2026-12-24')).toBe(3); expect(monday('2026-12-27')).toBe('2026-12-21'); expect(addDays('2026-12-31', 1)).toBe('2027-01-01'); });
});

describe('漸進：幾公斤、幾下', () => {
  it('每組都到上限且有餘力 → 加一級、不超過 10%', () => {
    const p = progress('bench', [sets(3, 60, [8, 8, 8, 8], 2)], ctx());
    expect(p.change).toBe('up'); expect(p.kg).toBe(62.5); expect(p.reps).toBe(6); expect(p.reason).toContain('60 kg');
  });
  it('到上限但沒餘力 → 同重量再一次', () => { const p = progress('bench', [sets(3, 60, [8, 8, 8, 8], 0)], ctx()); expect(p.kg).toBe(60); expect(p.change).toBe('hold'); });
  it('區間內 → 重量不變、多 1 下', () => { const p = progress('bench', [sets(3, 60, [7, 6, 6, 6], 2)], ctx()); expect(p.kg).toBe(60); expect(p.reps).toBe(7); });
  it('舊格式（只有最佳一組）要連兩次達標才加重', () => {
    expect(progress('bench', [e(3, 60, 8)], ctx()).change).toBe('hold');
    expect(progress('bench', [e(3, 60, 8), e(7, 60, 8)], ctx()).kg).toBe(62.5);
  });
  it('連續 3 次退步 → 降約 10%、少一組', () => {
    const p = progress('bench', [e(3, 70, 6), e(7, 70, 7), e(10, 70, 9)], ctx({ sets: 4 }));
    expect(p.change).toBe('down'); expect(p.regress).toBe(true); expect(p.kg).toBeLessThanOrEqual(65); expect(p.kg).toBeGreaterThanOrEqual(60); expect(p.sets).toBe(3);
  });
  it('一兩下的起伏不算退步', () => { expect(progress('leg-press', [e(3, 100, 11), e(7, 100, 12), e(10, 100, 12)], ctx()).change).not.toBe('down'); });
  it('停練：14 天 95%、21 天九折、42 天八折、84 天 65%，而且少做幾組', () => {
    for (const [d, f] of [[14, .95], [21, .9], [42, .8], [84, .65]]) { const p = progress('squat', [sets(d, 100, [8, 8, 8, 8], 2)], ctx({ sets: 4 })); expect(p.change).toBe('return'); expect(p.kg).toBeLessThanOrEqual(100 * f); expect(p.kg).toBeGreaterThanOrEqual(100 * f - 2.5); expect(p.sets).toBeLessThan(4); }
  });
  it('停練前練到一半的進步不會在回來第一天就加重', () => { expect(progress('squat', [sets(20, 100, [8, 8, 8, 8], 3)], ctx()).kg).toBeLessThan(100); });
  it('打錯的重量（600、6）不採用並提醒', () => {
    const p = progress('bench', [e(3, 600, 8), e(6, 60, 7), e(10, 60, 7)], ctx()); expect(p.kg).toBeLessThanOrEqual(62.5); expect(p.notes.join()).toContain('600');
    expect(progress('bench', [e(3, 6, 8), e(6, 60, 7), e(10, 60, 7)], ctx()).kg).toBeGreaterThanOrEqual(57.5);
    expect(sanitize([e(3, 40, 12)], META.lateral, 72).valid).toHaveLength(0);          // 側平舉 4 打成 40，第一筆也擋得住
  });
  it('槓鈴記成 0 kg＝沒填重量 → 給參考值並提醒，不會出現無限大', () => { const p = progress('bench', [e(3, 0, 14), e(7, 0, 14)], ctx()); expect(p.change).toBe('start'); expect(p.kg).toBeGreaterThan(0); expect(p.notes.join()).toContain('沒有填重量'); expect(progress('bench', [e(3, 0, 8), e(7, 60, 7)], ctx()).kg).toBe(60); });
  it('輕啞鈴下一級跳太多 → 先加次數', () => { const p = progress('lateral', [sets(3, 5, [15, 15, 15, 15], 2)], ctx()); expect(p.kg).toBe(5); expect(p.change).toBe('reps'); expect(p.reps).toBeGreaterThan(15); expect(p.reason).toContain('6 kg'); });
  it('空槓還是太重 → 建議換動作，不會叫人「改用 20 kg」', () => { const p = progress('rdl', [sets(3, 20, [3, 3], 0)], ctx({ g: 'f', bw: 46 })); expect(p.change).toBe('swap'); });
  it('像在測最大重量（100×2）→ 回到訓練區間', () => { const p = progress('bench', [e(3, 100, 2)], ctx()); expect(p.kg).toBeLessThan(95); expect(p.kg).toBeGreaterThanOrEqual(70); });
  it('沒力的日子不加重', () => { const p = progress('bench', [sets(3, 60, [8, 8, 8, 8], 3)], ctx({ energy: 'low', sets: 4 })); expect(p.kg).toBe(60); expect(p.sets).toBe(3); });
  it('減量週：約九成、組數減半', () => { const p = progress('squat', [sets(3, 100, [7, 7, 7, 7], 2)], ctx({ deload: true, sets: 4 })); expect(p.kg).toBe(90); expect(p.sets).toBe(2); });
  it('減量週用舊格式連續記錄，也不會每次再打九折', () => { let l = [e(3, 60, 7), e(7, 60, 7)]; for (const d of [2, 1]) l = [{ date: ago(d), kg: progress('bench', l, ctx({ deload: true, today: ago(d) })).kg, reps: 7 }, ...l]; expect(progress('bench', l, ctx({ deload: true })).kg).toBeGreaterThanOrEqual(52.5); });
  it('自體重：做滿再加負重；在家徒手改成放慢', () => {
    expect(progress('dips', [sets(3, 0, [12, 12, 12], 2)], ctx()).kg).toBe(2.5);
    expect(progress('bulgarian', [sets(3, 0, [10, 10, 10], 2)], ctx({ equip: 'bw' })).change).toBe('harder');
  });
  it('熱身組不會超過正式組', () => { for (const [k] of warmupSets(62.5, 'bar')) expect(k).toBeLessThan(62.5); expect(warmupSets(0, 'bar')).toEqual([]); });
  it('壞資料不會當掉', () => { for (const bad of [[null], [{}], [{ date: 'x', kg: 1, reps: 1 }], [{ date: T, kg: 'abc', reps: 5 }], [{ date: ago(1), kg: 50, reps: 0 }]]) expect(isFinite(progress('bench', bad, ctx()).kg)).toBe(true); expect(normEntry({ date: ago(1), kg: '62.5', reps: '8' }).kg).toBe(62.5); });
});

describe('今天練什麼', () => {
  it('新手沒有資料 → 有完整處方、重量偏輕、挑好上手的動作', () => {
    const p = coach(base({ prefs: {}, schedule: fromTemplate('male', 3) })); expect(p.kind).toBe('train'); expect(p.items.length).toBeGreaterThanOrEqual(4);
    for (const i of p.items) { expect(i.change).toBe('start'); expect(META[i.id].tech).toBeLessThanOrEqual(2); expect(i.reason).toBeTruthy(); }
    expect(p.items.some(i => i.id === 'squat' || i.id === 'bench')).toBe(false);
  });
  it('連練 3 天 → 休息；自己堅持還是有處方', () => {
    const c = Object.fromEntries([1, 2, 3].map(d => [ago(d), { date: ago(d), muscles: [['chest'], ['back'], ['shoulders']][d - 1], note: '' }]));
    const p = coach(base({ checkins: c })); expect(p.kind).toBe('rest'); expect(p.why[0].t).toContain('3 天');
    expect(coach(base({ checkins: c, day: { force: 'train' } })).kind).toBe('train');
  });
  it('昨天飛輪 → 今天跳過腿', () => {
    const classLog = { [ago(1)]: { items: [{ id: 1, name: '活力飆騎', cat: 'spin', intensity: 'mid', minutes: 50 }] } };
    const p = plan(base({ classLog, checkins: { [ago(5)]: { muscles: ['back'] }, [ago(4)]: { muscles: ['chest'] } }, schedule: { days: { mon: ['legs', 'core'], thu: ['legs', 'chest', 'core'], fri: ['chest', 'back'] }, notes: {} } }));
    expect(p.kind).toBe('train'); expect(p.groups).not.toContain('legs'); expect(p.items.every(i => !META[i.id].low)).toBe(true);
  });
  it('BODYPUMP 後全身都用到了 → 休息或避開', () => { const p = plan(base({ classLog: { [ago(1)]: { items: [{ id: 1, name: 'BODYPUMP 槓鈴有氧', cat: 'strength', intensity: 'mid', minutes: 50 }] } }, checkins: { [ago(6)]: { muscles: ['chest'] } } })); if (p.kind === 'train') for (const g of ['chest', 'back', 'legs']) expect(p.groups).not.toContain(g); });
  it('只有 30 分鐘 → 塞得下，而且留多關節動作', () => { for (const g of ['male', 'female']) for (const n of [2, 3, 4, 5]) { const p = plan(base({ gender: g, schedule: fromTemplate(g, n), day: { minutes: 30, force: 'train' } })); expect(p.minutesEst).toBeLessThanOrEqual(36); expect(p.items.some(i => i.big)).toBe(true); } });
  it('停練 17 天回來 → 有說明、重量下降', () => { const p = plan(base({ logs: { bench: [sets(17, 60, [8, 8, 8, 8], 2)], pulldown: [sets(17, 50, [10, 10, 10], 2)], squat: [sets(18, 80, [8, 8, 8], 2)] } })); expect(p.returning).toBe(true); expect(p.why.map(w => w.t).join()).toContain('17 天'); for (const i of p.items) if (i.from) expect(i.kg).toBeLessThan(i.from); });
  it('平常一週只練一次的人，這週突然來四次 → 做很多的部位會停', () => {
    const one = [4, 5, 6, 7].flatMap(w => [w * 7]), logs = { bench: [], pulldown: [] }; for (const d of one) { logs.bench.push(sets(d, 60, [7, 7, 7], 2)); logs.pulldown.push(sets(d, 50, [9, 9, 9], 2)); }
    logs.bench.unshift(sets(3, 60, [7, 7, 7, 7], 2)); logs['incline-db'] = [sets(3, 20, [9, 9, 9, 9], 2), sets(5, 20, [9, 9, 9, 9], 2)]; const p = plan(base({ logs, schedule: { days: { mon: ['chest'], tue: ['back'], thu: ['chest'], fri: ['back'] }, notes: {} } }));
    expect(p.kind === 'rest' || !p.groups.includes('chest')).toBe(true); });
  it('排程沒有腿，10 天以上會自動補', () => {
    const logs = { bench: [3, 7, 10, 14].map(d => sets(d, 60, [7, 7, 7], 2)), 'barbell-curl': [3, 7, 10, 14].map(d => sets(d, 25, [9, 9], 2)) };
    const p = plan(base({ logs, schedule: { days: { mon: ['chest'], thu: ['chest', 'biceps'] }, notes: {} } })); expect(p.groups).toContain('legs'); expect(p.why.map(w => w.t).join()).toMatch(/腿/);
  });
  it('疼痛 → 不開處方；專業人員同意後避開該部位；胸痛一律停', () => {
    const pain = { regions: { knee: ago(1) } }; const p = coach(base({ prefs: { level: 'exp', pain } })); expect(p.kind).toBe('pain'); expect(p.items).toHaveLength(0);
    const q = plan(base({ prefs: { level: 'exp', pain: { ...pain, cleared: true } }, day: { force: 'train' } })); expect(q.kind).toBe('train'); for (const i of q.items) expect(META[i.id].j).not.toContain('knee');
    expect(coach(base({ prefs: { pain: { red: true, regions: {}, cleared: true } } })).kind).toBe('stop');
  });
  it('在家徒手只給做得到的動作', () => { for (const g of ['male', 'female']) { const p = plan(base({ gender: g, schedule: fromTemplate(g, 3), prefs: { equip: 'bw' }, day: { force: 'train' } })); for (const i of p.items) { expect(META[i.id].at).toContain('bw'); expect(i.kg || 0).toBe(0); } } });
  it('今天記到一半，處方不會變', () => {
    const a = plan(base({ day: { force: 'train' } })), one = a.items[0];
    const b = plan(base({ day: { force: 'train' }, logs: { [one.id]: [{ date: T, kg: 99, reps: 5 }] } })); expect(b.items.map(i => [i.id, i.kg, i.reps, i.sets])).toEqual(a.items.map(i => [i.id, i.kg, i.reps, i.sets]));
  });
  it('連續 6 週高訓練量 → 第 7 週減量，第 8 週恢復', () => {
    const logs = {}, ids = { 0: ['bench', 'incline-db', 'pushdown'], 1: ['pulldown', 'barbell-row', 'barbell-curl'], 3: ['squat', 'rdl', 'leg-press'], 4: ['db-press', 'lateral', 'hammer'] };
    const start = monday(addDays(T, -42)); for (let w = 0; w < 6; w++) for (const [d, xs] of Object.entries(ids)) for (const x of xs) (logs[x] = logs[x] || []).unshift({ date: addDays(start, w * 7 + +d), kg: 40, reps: 8, sets: 4, rl: [8, 8, 8, 8], rir: 2 });
    const mon = monday(T); expect(hardWeeks(summarize(base({ logs, today: mon })))).toBe(6); const p = plan(base({ logs, today: mon })); expect(p.deload).toBe(true); expect(p.items.every(i => i.sets <= 2)).toBe(true);
    for (const [d, xs] of Object.entries(ids)) for (const x of xs) logs[x].unshift({ date: addDays(mon, +d), kg: 36, reps: 8, sets: 2, rl: [8, 8], light: true }); expect(plan(base({ logs, today: addDays(mon, 7) })).deload).toBe(false);
  });
  it('空排程、只有有氧的排程、沒有任何欄位都不會當掉', () => { for (const s of [null, {}, { days: {} }, { days: { mon: ['cardio'], thu: ['cardio'] } }]) expect(['train', 'rest']).toContain(coach(base({ schedule: s })).kind); expect(coach({ today: T }).kind).toBe('train'); });
  it('換動作：同部位、不重複、器材符合', () => { const a = alternatives('bench', base({}), ['incline-db']); expect(a.length).toBeGreaterThan(0); expect(a).not.toContain('bench'); expect(a).not.toContain('incline-db'); for (const id of a) expect(META[id].m.chest).toBeGreaterThan(0); });
  it('每條用到的規則都有說明與出處連結', () => { for (const r of Object.values(RULES)) { expect(r.d.length).toBeGreaterThan(10); for (const s of r.src) expect(SOURCES[s].u).toMatch(/^https:/); if (r.level !== 'rule') expect(r.src.length).toBeGreaterThan(0); } });
});

describe('資料完整性', () => {
  it('每個動作都有訓練屬性，且分組與頁面一致', () => { expect(Object.keys(META).sort()).toEqual(Object.keys(EX).sort()); for (const [k, P] of Object.entries(PAGES)) for (const id of P.order.m) if (id !== 'home-pullup') expect(META[id].g).toBe(k); });
  it('範本：每種天數每週都練到四大肌群', () => { for (const g of ['male', 'female']) for (const n of [2, 3, 4, 5]) { const a = archetypes(fromTemplate(g, n)), all = new Set(a.list.flatMap(x => x.groups)); expect(a.strengthDays.filter(Boolean).length).toBe(g === 'female' && n === 4 ? 4 : n); for (const k of ['chest', 'back', 'legs', 'shoulders']) expect(all.has(k)).toBe(true); } });
  it('沒存過排程的人依實際頻率選範本', () => { expect(defaultDays({}, {}, T)).toBe(3); const c = {}; for (let i = 1; i <= 28; i++) if (i % 7 < 5) c[ago(i)] = { muscles: ['chest'] }; expect(defaultDays(c, {}, T)).toBe(5); });
  it('紀錄不到兩週就不建議換範本', () => { expect(suggestDays({ [ago(3)]: { muscles: ['chest'] } }, {}, T)).toBe(0); expect(suggestDays({}, {}, T)).toBe(0); const c = {}; for (let i = 1; i <= 21; i += 3) c[ago(i)] = { muscles: ['back'] }; expect(suggestDays(c, {}, T)).toBeGreaterThanOrEqual(2); });
  it('飲食提醒只提醒吃不夠，紀錄不足就不說話', () => {
    const meals = Object.fromEntries([1, 2, 3].map(d => [ago(d), { items: [{ kcal: 900, protein: 40 }] }])), nutrition = { kcal: 2200, protein: 130 };
    expect(foodTips({ today: T, meals, nutrition }).map(t => t.k)).toEqual(['protein', 'kcal']); expect(foodTips({ today: T, meals: { [ago(1)]: meals[ago(1)] }, nutrition })).toEqual([]);
    const over = Object.fromEntries([1, 2, 3].map(d => [ago(d), { items: [{ kcal: 4000, protein: 200 }] }])); expect(foodTips({ today: T, meals: over, nutrition })).toEqual([]);
  });
});
