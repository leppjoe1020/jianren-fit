import { it, expect } from 'vitest';
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) };
const { getDraft, putDraft, dropDraft, listDrafts, draftEntry } = await import('../../src/lib/draft.js');
it('草稿：各人各天分開、只算點過的組、沒點過或沒重量不成立', () => {
  const d = { kg: '62,5', sets: [{ r: 8, done: true }, { r: 7, done: true }, { r: 8, done: false }], rir: '1' }; putDraft('a', '2027-01-04', 'bench', d); putDraft('b', '2027-01-04', 'bench', { ...d, kg: '40' });
  expect(draftEntry(getDraft('a', '2027-01-04', 'bench'))).toEqual({ kg: 62.5, reps: 8, sets: 2, rl: [8, 7], rir: 1 }); expect(listDrafts('a')).toHaveLength(1); dropDraft('a', '2027-01-04', 'bench'); expect(listDrafts('a')).toEqual([]); expect(listDrafts('b')).toHaveLength(1);
  expect(draftEntry({ kg: '60', sets: [{ r: 8, done: false }] })).toBeNull(); expect(draftEntry({ kg: '', sets: [{ r: 8, done: true }] })).toBeNull(); expect(draftEntry(null)).toBeNull();
});
