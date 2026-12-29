import { describe, it, expect } from 'vitest';
import { parseTimetable, checkRows, diffRows, tableFor, latestBefore, needUpdate, studioNames, shiftMonth, monthLabel, aiPrompt, cleanRow, todayClasses, guessCat } from '../../src/lib/timetable.js';
import { BUILTIN, toClass, CLASS_CATS, classKcal } from '../../src/data/classes.js';

const dec = BUILTIN['2026-12'];
const ZH = ['一', '二', '三', '四', '五', '六', '日'], ST = { aero: '有氧', spin: '飛輪', mma: '格鬥' }, IN = { beg: '入門', low: '低', mid: '中', high: '高' };
const asText = rows => rows.map(r => [ST[r.studio], ZH[r.day], r.start, r.end, r.en, r.zh, r.coach, r.cap || '', IN[r.intensity]].join('|')).join('\n');

describe('月份：舊課表不會被當成新的', () => {
  it('二月沒有資料就是沒有', () => { expect(tableFor('2026-12').rows.length).toBe(dec.length); expect(tableFor('2027-02')).toBeNull(); expect(latestBefore('2027-01').month).toBe('2026-12'); expect(todayClasses({}, '2027-02-04', 0)).toEqual([]); });
  it('一月只公布飛輪格鬥：有的照給，有氧那間要說缺，十二月的有氧一堂都不會混進來', () => {
    const t = tableFor('2027-01'); expect(t.covered).toEqual(['spin', 'mma']); expect(t.missing).toEqual(['aero']); expect(t.rows).toHaveLength(21); expect(t.rows.some(r => r.studio === 'aero')).toBe(false);
    for (let d = 1; d <= 31; d++) { const day = `2027-01-${String(d).padStart(2, '0')}`; expect(todayClasses({}, day, 0).every(c => c.studio !== 'aero')).toBe(true); }
    expect(todayClasses({}, '2027-01-04', 0)).toEqual([]);                                                  // 一月的週一沒有飛輪（十二月有「超級飛輪車」）
    expect(todayClasses({}, '2027-01-06', 0).map(c => `${c.start} ${c.name} ${c.coach}`)).toEqual(['19:00 來騎就瘦 力維', '20:00 享瘦減脂飛輪 小范', '20:00 基礎拳擊 旭寬', '21:00 基礎踢擊 旭寬']);
  });
  it('貼上有氧那一張，就和內建的飛輪格鬥合成完整的一月；自己存過的那間優先', () => {
    const aero = dec.filter(r => r.studio === 'aero').slice(0, 5), t = { '2027-01': { rows: aero, source: 'shared' } }, m = tableFor('2027-01', t); expect(m.missing).toEqual([]); expect(m.classes).toHaveLength(26);
    const spin = [{ ...dec.find(r => r.studio === 'spin'), coach: '改過' }], u = tableFor('2027-01', { '2027-01': { rows: spin } }); expect(u.rows.filter(r => r.studio === 'spin')).toEqual(spin); expect(u.rows.filter(r => r.studio === 'mma')).toHaveLength(9);
  });
  it('「之前最近一份」每間教室各自找：二月要比對時，有氧用十二月、飛輪用一月', () => { const p = latestBefore('2027-02'); expect(p.of).toEqual({ aero: '2026-12', spin: '2027-01', mma: '2027-01' }); expect(p.rows.filter(r => r.studio === 'spin')).toHaveLength(12); expect(p.rows.filter(r => r.studio === 'aero')).toHaveLength(dec.filter(r => r.studio === 'aero').length); });
  it('什麼時候提醒更新：缺哪個月、哪幾間', () => {
    expect(needUpdate('2026-12-20')).toBeNull(); expect(needUpdate('2026-12-29')).toEqual({ month: '2027-01', missing: ['aero'], late: false }); expect(needUpdate('2027-01-01')).toEqual({ month: '2027-01', missing: ['aero'], late: true }); expect(needUpdate('2027-02-01')).toEqual({ month: '2027-02', missing: ['aero', 'spin', 'mma'], late: true });
    const aero = { rows: dec.filter(r => r.studio === 'aero') }; expect(needUpdate('2027-01-05', { '2027-01': aero })).toBeNull(); expect(needUpdate('2027-01-25', { '2027-01': aero }).month).toBe('2027-02'); expect(studioNames(['aero', 'mma'])).toBe('有氧、格鬥');
  });
  it('存檔資料裡有壞掉的列，略過不當機', () => { expect(tableFor('2027-03', { '2027-03': { rows: [null, {}, { studio: 'aero', day: 0, start: '9點', end: '10:00', en: 'A' }, { studio: 'aero', day: 0, start: '09:00', end: '09:50', en: 'A' }] } }).rows).toHaveLength(1); expect(tableFor('2027-03', { '2027-03': { rows: 'x' } })).toBeNull(); });
  it('跨年月份計算', () => { expect(shiftMonth('2026-12', 1)).toBe('2027-01'); expect(shiftMonth('2027-01', -1)).toBe('2026-12'); expect(monthLabel('2027-01')).toBe('2027 年 1 月'); });
});
describe('貼上解析', () => {
  it('把整張十二月課表轉成指令要求的格式再讀回來，一堂不差', () => {
    const { rows, skipped } = parseTimetable(asText(dec), dec); expect(skipped).toEqual([]); expect(rows).toHaveLength(dec.length); const d = diffRows(dec, rows); expect([d.added.length, d.removed.length, d.changed.length]).toEqual([0, 0, 0]);
    for (const r of rows) { const o = dec.find(x => x.studio === r.studio && x.day === r.day && x.start === r.start); expect(r.cat).toBe(o.cat); expect(r.intensity).toBe(o.intensity); expect(r.end).toBe(o.end); expect(r.cap).toBe(o.cap); }
  });
  it('沒有上個月可以對照時，類型也大多猜得對', () => { const ok = dec.filter(r => guessCat(r, []).cat === r.cat).length; expect(ok / dec.length).toBeGreaterThan(.93); });
  it('Markdown 表格、全形標點、標題列、說明文字都吃得下', () => {
    const t = '好的，以下是課表：\n\n| 教室 | 星期 | 開始 | 結束 | 英文課名 | 中文課名 | 教練 | 人數上限 | 強度 |\n|---|---|---|---|---|---|---|---|---|\n| 有氧 | 一 | 19：00 | 19：50 | BODYCOMBAT | 戰鬥有氧 | Rich | 23 | 中 |\n｜飛輪｜週二｜２０：００｜２０：５０｜戰勝體脂肪｜｜Leo｜｜入門｜\n以上共兩堂。';
    const { rows, skipped } = parseTimetable(t, dec); expect(rows).toHaveLength(2); expect(rows[0]).toMatchObject({ studio: 'aero', day: 0, start: '19:00', end: '19:50', coach: 'Rich', cap: 23, cat: 'combat' }); expect(rows[1]).toMatchObject({ studio: 'spin', day: 1, start: '20:00', intensity: 'beg', cat: 'spin' }); expect(skipped).toHaveLength(2);
  });
  it('手機相簿「拷貝文字」那種一行一堂的格式', () => {
    const { rows } = parseTimetable('有氧教室\n星期一\n09:00-09:50 Morning Yoga 晨緩瑜珈 Kelly\n1900~1950 BODYCOMBAT 戰鬥有氧 Rich 中\n飛輪教室\n週五 19:00 活力飆騎 Vicky', dec);
    expect(rows).toHaveLength(3); expect(rows[0]).toMatchObject({ studio: 'aero', day: 0, en: 'Morning Yoga', zh: '晨緩瑜珈', coach: 'Kelly', cat: 'yoga' }); expect(rows[1]).toMatchObject({ start: '19:00', end: '19:50', intensity: 'mid' }); expect(rows[2]).toMatchObject({ studio: 'spin', day: 4, end: '19:50' }); expect(rows[2].ask.join()).toContain('推算');
  });
  it('課名與教練裡的標點、「到」字原樣保留', () => { const { rows } = parseTimetable('有氧|六|13:00|13:50|Suspension|懸吊課｜從頭到腳伸展|J（暫代）|15|低', dec); expect(rows[0].zh).toBe('懸吊課｜從頭到腳伸展'); expect(rows[0].coach).toBe('J（暫代）'); });
  it('看不清楚、缺強度、缺教練都會標出來要人確認', () => { const { rows } = parseTimetable('有氧|三|18:00|18:50|BODY??|戰鬥有氧||23|', dec); expect(rows[0].ask.join()).toMatch(/看不清楚/); expect(rows[0].ask.join()).toMatch(/教練/); expect(rows[0].ask.join()).toMatch(/強度/); });
  it('重複的行只留一份，空的或亂貼不會當掉', () => { expect(parseTimetable('有氧|一|19:00|19:50|A|B|C||中\n有氧|一|19:00|19:50|A|B|C||中').rows).toHaveLength(1); for (const t of ['', null, '你好', '||||||||', '1234567']) expect(parseTimetable(t).rows).toEqual([]); });
  it('指令裡的範例自己就讀得回來', () => { const p = aiPrompt('2027-01'); expect(p).toContain('2027 年 1 月'); expect(parseTimetable(p.split('範例：')[1], dec).rows[0]).toMatchObject({ en: 'BODYCOMBAT', coach: 'Rich', day: 0 }); });
});
describe('校對', () => {
  it('抓得到結束早於開始、時間重疊、少貼一張', () => {
    expect(checkRows([{ studio: 'aero', day: 0, start: '19:00', end: '18:50', en: 'A', zh: '' }]).errors).toHaveLength(1);
    expect(checkRows([{ studio: 'aero', day: 0, start: '19:00', end: '19:50', en: 'A', zh: '' }, { studio: 'aero', day: 0, start: '19:30', end: '20:20', en: 'B', zh: '' }]).warns[0].t).toContain('重疊');
    const w = checkRows(dec.filter(r => r.studio === 'aero'), dec).warns.map(x => x.t).join(); expect(w).toContain('飛輪'); expect(w).toContain('格鬥'); expect(checkRows(dec.slice(0, 20), dec).warns.some(x => x.t.includes('少貼'))).toBe(true);
  });
  it('內建的十二月、一月課表本身沒有錯誤', () => { for (const m of Object.keys(BUILTIN)) { const c = checkRows(BUILTIN[m], []); expect(c.errors).toEqual([]); expect(c.warns).toEqual([]); } });
  it('和上個月的差異', () => { const next = dec.slice(1).map((r, i) => i === 0 ? { ...r, coach: '新教練' } : i === 1 ? { ...r, en: '新課', zh: '' } : r).concat({ ...dec[0], start: '07:00', end: '07:50' }); const d = diffRows(dec, next); expect(d.added).toHaveLength(1); expect(d.removed).toHaveLength(1); expect(d.changed.map(c => c.what).sort()).toEqual(['換教練', '換課'].sort()); });
  it('存檔前清掉多餘欄位', () => { expect(Object.keys(cleanRow({ ...dec[0], ask: ['x'], foo: 1 })).sort()).toEqual(['cap', 'cat', 'coach', 'day', 'en', 'end', 'intensity', 'start', 'studio', 'zh']); });
  it('每堂課都有分類、肌群、合理的消耗', () => { for (const c of dec.map(toClass)) { expect(CLASS_CATS.some(k => k.k === c.cat)).toBe(true); expect(c.muscles.length).toBeGreaterThan(0); const k = classKcal(c.cat, c.intensity, c.minutes, 65); expect(k).toBeGreaterThan(80); expect(k).toBeLessThan(700); } });
});
