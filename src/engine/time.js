/* 日期計算：一律用 'YYYY-MM-DD' 字串，與時區無關 */
export const toN = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5);
export const fromN = n => new Date(n * 864e5).toISOString().slice(0, 10);
export const addDays = (s, n) => fromN(toN(s) + n);
export const diffDays = (a, b) => toN(a) - toN(b);          // a 比 b 晚幾天
export const dow = s => (toN(s) + 3) % 7;                    // 0=週一 … 6=週日（1970-01-01 是週四）
export const monday = s => addDays(s, -dow(s));
export const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
