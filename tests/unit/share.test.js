import { describe, it, expect } from 'vitest';
import { encodeTable, decodeTable, shareUrl, codeIn } from '../../src/lib/share.js';
import { BUILTIN } from '../../src/data/classes.js';
import { sortRows } from '../../src/lib/timetable.js';

const dec = BUILTIN['2026-12'], jan = BUILTIN['2027-01'];
/* 假的一月有氧：從 12 月改 9 堂（換老師、換課、取消、新增），模擬真實一個月的變動量 */
const fakeAero = dec.filter(r => r.studio === 'aero').slice(3).map((r, i) => i % 11 === 0 ? { ...r, coach: '測試教練' + i } : r).concat([{ studio: 'aero', day: 5, start: '20:00', end: '20:50', en: 'New Class', zh: '新的課｜第一次', coach: 'J（暫代）', cap: 12, intensity: 'high', cat: 'combat' }]);
const full = sortRows([...fakeAero, ...jan]);

describe('課表分享連結', () => {
  it('來回一堂不差，而且連結短到貼得進 LINE', async () => {
    const code = await encodeTable('2027-01', full), back = await decodeTable(code); expect(back.month).toBe('2027-01'); expect(back.rows).toEqual(full);
    const url = shareUrl(code, 'https://jianren-fit.vercel.app/'); expect(url.length).toBeLessThan(1200); expect(url).toMatch(/^https:\/\/jianren-fit\.vercel\.app\/\?openExternalBrowser=1#tt=[\w.\-]+$/); expect(codeIn(`欸課表在這\n${url}\n記得看`)).toBe(code);
  });
  it('整張和 12 月一樣、或完全不一樣，都解得回來', async () => {
    for (const rows of [dec, jan, dec.map(r => ({ ...r, coach: r.coach + '乙', start: r.start.replace(':00', ':05') }))]) { const s = sortRows(rows); expect((await decodeTable(await encodeTable('2027-02', s))).rows).toEqual(s); }
  });
  it('少一個字、被截斷、改一個字、亂貼 → 一律說不完整，不會收下錯的課表', async () => {
    const code = await encodeTable('2027-01', full); let ok = 0, n = 0;
    for (let i = 0; i < code.length; i += 3) for (const bad of [code.slice(0, i), code.slice(0, i) + code.slice(i + 1), code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1)]) { if (bad === code) continue; n++; try { const r = await decodeTable(bad); if (r.month !== '2027-01' || JSON.stringify(r.rows) !== JSON.stringify(full)) ok++; } catch (e) { expect(e.message).toMatch(/不完整/); } }
    expect(n).toBeGreaterThan(300); expect(ok).toBe(0);
    for (const x of ['', null, 'abc', '1.2027-01...', '1.2027-13.AA.AA.0', '2.2027-01.AAAA.!!!!.0']) await expect(decodeTable(x)).rejects.toThrow(/不完整/);
  });
});
