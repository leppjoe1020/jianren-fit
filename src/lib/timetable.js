/* =====================================================================
 * 每月課表：貼上文字 → 解析 → 檢查 → 和上個月比較
 * 儲存的資料列：{ studio, day(0=週一), start, end, en, zh, coach, cap, intensity, cat }
 * ===================================================================== */
import { BUILTIN, STUDIOS, toClass } from '../data/classes.js';

const T = /^([01]\d|2[0-3]):[0-5]\d$/;
export const monthOf = d => d.slice(0, 7);
export const monthLabel = m => `${+m.slice(0, 4)} 年 ${+m.slice(5, 7)} 月`;
export const shiftMonth = (m, n) => { const i = +m.slice(0, 4) * 12 + (+m.slice(5, 7) - 1) + n; return `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`; };
const okRow = r => r && typeof r === 'object' && T.test(r.start || '') && T.test(r.end || '') && r.day >= 0 && r.day <= 6 && !!(r.en || r.zh) && STUDIO_KEYS.includes(r.studio);   // 壞掉的列略過，不讓整頁當掉
export const STUDIO_KEYS = STUDIOS.map(x => x.k);
export const studioNames = ks => STUDIOS.filter(x => ks.includes(x.k)).map(x => x.l.replace('教室', '')).join('、');
/* 指定月份的課表；沒有就回傳 null，絕不拿別的月份頂替。
 * 以「教室」為單位合併：自己（或共用）存過的那間優先，其他間用內建的；covered＝這個月有資料的教室、missing＝還沒公布的教室 */
export function tableFor(month, tables = {}) {
  const t = tables[month], mine = t && Array.isArray(t.rows) ? t.rows.filter(okRow) : [], own = new Set(mine.map(r => r.studio));
  const rows = sortRows([...mine, ...(BUILTIN[month] || []).filter(r => !own.has(r.studio))]); if (!rows.length) return null;
  const covered = STUDIO_KEYS.filter(k => rows.some(r => r.studio === k));
  return { month, rows, source: mine.length ? t.source || 'mine' : 'builtin', classes: rows.map(toClass), covered, missing: STUDIO_KEYS.filter(k => !covered.includes(k)) };
}
/* 之前最近一份：每間教室各找最近有資料的月份（有氧可能是 12 月、飛輪是 1 月）；of＝每間教室用的是哪個月 */
export function latestBefore(month, tables = {}) {
  const ms = [...new Set([...Object.keys(BUILTIN), ...Object.keys(tables)])].filter(m => m < month).sort().reverse().map(m => tableFor(m, tables)).filter(Boolean);
  const of = {}, rows = [];
  for (const k of STUDIO_KEYS) { const t = ms.find(x => x.covered.includes(k)); if (t) { of[k] = t.month; rows.push(...t.rows.filter(r => r.studio === k)); } }
  if (!rows.length) return null;
  const sorted = sortRows(rows); return { month: Object.values(of).sort().pop(), of, rows: sorted, source: 'old', classes: sorted.map(toClass) };
}
/* 哪個月、哪幾間教室該更新了：這個月缺的先補；月底最後 7 天開始提醒下個月 */
export function needUpdate(today, tables = {}) {
  const now = monthOf(today), gap = m => { const t = tableFor(m, tables); return t ? t.missing : STUDIO_KEYS; }, cur = gap(now); if (cur.length) return { month: now, missing: cur, late: true };
  const last = new Date(+now.slice(0, 4), +now.slice(5, 7), 0).getDate(), next = shiftMonth(now, 1), nx = gap(next);
  return last - +today.slice(8) <= 7 && nx.length ? { month: next, missing: nx, late: false } : null;
}

export const aiPrompt = (month, studios = STUDIO_KEYS) => `這是成吉思汗健身俱樂部林口館 ${monthLabel(month)} 的團課課表照片（${studioNames(studios)}教室）。請把每一堂課轉成一行，用「|」分隔，依序是：
教室|星期|開始|結束|英文課名|中文課名|教練|人數上限|強度

規則：
1. 教室只寫「有氧」「飛輪」「格鬥」；星期只寫一、二、三、四、五、六、日；時間用 24 小時制，例如 19:00。
2. 強度看圖例的顏色，只寫「入門」「低」「中」「高」；照片上沒有的欄位留空白，但「|」要保留。
3. 看不清楚的字寫「?」，不要猜。
4. 第一行先寫圖片標題上的月份，格式是「月份|數字」。
5. 每一堂都要列出來，不要省略；只輸出資料，不要加任何說明。

範例：
月份|${+month.slice(5, 7)}
有氧|一|19:00|19:50|BODYCOMBAT|戰鬥有氧|Rich|23|中`;

/* ---- 解析 ---- */
const half = t => t.replace(/[０-９Ａ-Ｚａ-ｚ：？－．＆]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\u3000/g, ' ').replace(/[｜│┃]/g, '|')
  .replace(/(\d)\s*[-–—−～〜~至到]\s*(?=\d)/g, '$1-');                      // 只動數字、英文、冒號和時間中間的連字號；課名、教練裡的標點原樣保留
const DAYS = [/^(週|星期|禮拜)?\s*一$|^mon/i, /^(週|星期|禮拜)?\s*二$|^tue/i, /^(週|星期|禮拜)?\s*三$|^wed/i, /^(週|星期|禮拜)?\s*四$|^thu/i, /^(週|星期|禮拜)?\s*五$|^fri/i, /^(週|星期|禮拜)?\s*六$|^sat/i, /^(週|星期|禮拜)?\s*(日|天)$|^sun/i];
const dayOf = t => { const x = (t || '').trim().replace(/\(.*?\)/g, '').trim(); const i = DAYS.findIndex(r => r.test(x)); return i < 0 ? null : i; };
const studioOf = t => /飛輪|spin|cycl/i.test(t || '') ? 'spin' : /格鬥|拳|mma|combat room/i.test(t || '') ? 'mma' : /有氧|aero|瑜珈教室/i.test(t || '') ? 'aero' : null;
const timeOf = t => { const m = String(t || '').trim().match(/^(\d{1,2})\s*[:.時]?\s*(\d{2})$/); if (!m) return null; const h = +m[1], n = +m[2]; return h < 24 && n < 60 ? `${String(h).padStart(2, '0')}:${String(n).padStart(2, '0')}` : null; };
const intOf = t => /入門|初|黃|beg/i.test(t || '') ? 'beg' : /低|綠|low/i.test(t || '') ? 'low' : /高|紅|high/i.test(t || '') ? 'high' : /中|藍|mid/i.test(t || '') ? 'mid' : null;
const plus = (t, n) => { const [h, m] = t.split(':').map(Number), x = Math.min(23 * 60 + 59, h * 60 + m + n); return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
const key = r => (r.en + r.zh).toLowerCase().replace(/[\s\-_|｜・.]/g, '');

export function guessCat(r, prev = []) {
  const k = key(r), hit = prev.find(p => key(p) === k) || prev.find(p => p.en && r.en && p.en.toLowerCase() === r.en.toLowerCase()); if (hit) return { cat: hit.cat, sure: true };
  const t = `${r.en} ${r.zh}`;
  if (r.studio === 'spin') return { cat: 'spin', sure: true };
  if (/壺鈴|kettle/i.test(t)) return { cat: 'kb', sure: true };
  if (/yoga|瑜珈|瑜伽|空瑜|伸展|皮拉提斯|pilates/i.test(t)) return { cat: 'yoga', sure: true };
  if (/combat|x55|jump|ubound|躍|戰鬥|hiit|tabata|間歇/i.test(t)) return { cat: 'combat', sure: true };
  if (/pump|steel training|suspension|懸吊|m\.?a\.?t|核心|core|肌力|槓鈴|雕塑|strength/i.test(t)) return { cat: 'strength', sure: true };
  if (/zumba|dance|hip.?hop|jazz|jam|舞|有氧|階梯|step|mv/i.test(t)) return { cat: 'dance', sure: true };
  if (r.studio === 'mma') return { cat: 'mma', sure: true };
  return { cat: 'dance', sure: false };
}
function finish(r, prev) {
  const ask = []; const same = prev.find(p => key(p) === key(r));
  const g = guessCat(r, prev); if (!g.sure) ask.push('類型是猜的');
  if (!r.intensity) { r.intensity = same ? same.intensity : 'mid'; ask.push('強度沒寫'); }
  if (!r.coach) ask.push('沒有教練'); if (/\?|？/.test(r.en + r.zh + r.coach)) ask.push('有看不清楚的字');
  if (!r.en && r.zh) { r.en = r.zh; r.zh = ''; }
  return { ...r, cat: g.cat, cap: r.cap || (same ? same.cap : 0) || 0, ask };
}

/* 吃兩種格式：①「|」、Tab 或逗號分欄（AI 轉出來的）②一行一堂的一般文字（前面有「週一」「有氧教室」這種標題行） */
export function parseTimetable(text, prev = []) {
  const rows = [], skipped = []; let day = null, studio = null, monthNo = null;
  for (const raw0 of String(text || '').split(/\r?\n/)) {
    const raw = raw0.includes('|') ? half(raw0.replace(/｜/g, '\u0001')).replace(/\u0001/g, '｜') : half(raw0);   // 課名本身可能有全形「｜」（例：懸吊課｜炸裂肥油），已用半形分欄時要保留
    const line = raw.replace(/^[\s*•>-]+(?=\S)/, '').replace(/^```.*$/, '').trim(); if (!line) continue;
    const mo = line.replace(/^\||\|$/g, '').trim().match(/^(?:圖片)?月份\s*[|:]?\s*(?:20\d\d\s*[年./-]\s*)?(\d{1,2})\s*月?份?$/); if (mo && +mo[1] >= 1 && +mo[1] <= 12) { monthNo = +mo[1]; continue; }
    const cells = (line.includes('|') ? line.replace(/^\||\|$/g, '').split('|') : line.includes('\t') ? line.split('\t') : line.split(',')).map(c => c.trim());
    if (cells.length >= 5 && /教室|星期|開始/.test(line) && !/\d{1,2}[:.]?\d{2}/.test(line)) continue;                 // 標題列
    if (/^[|\s:-]+$/.test(line)) continue;                                                                                   // Markdown 分隔線
    if (cells.length >= 5) {
      const s = studioOf(cells[0]), d = dayOf(cells[1]), a = timeOf(cells[2]), b = timeOf(cells[3]);
      if (d == null || !a) { skipped.push(raw.trim()); continue; }
      const [, , , , en = '', zh = '', coach = '', cap = '', inten = ''] = cells;
      const r = finish({ studio: s || 'aero', day: d, start: a, end: b || plus(a, 50), en, zh, coach, cap: +String(cap).replace(/\D/g, '') || 0, intensity: intOf(inten) }, prev);
      if (!s) r.ask.push('教室沒寫清楚'); if (!b) r.ask.push('結束時間是推算的');
      rows.push(r); continue;
    }
    const t = line.match(/(\d{1,2}[:.]\d{2}|\b\d{4}\b)\s*(?:-\s*(\d{1,2}[:.]\d{2}|\d{4}))?/);
    if (!t) { const d = dayOf(line.replace(/[:：]$/, '')), s = studioOf(line); if (d != null) day = d; else if (s) studio = s; else skipped.push(raw.trim()); continue; }
    const head = line.slice(0, t.index).trim(); if (head) { const d = dayOf(head.split(/\s+/)[0]); if (d != null) day = d; const s = studioOf(head); if (s) studio = s; }
    const a = timeOf(t[1]), b = t[2] ? timeOf(t[2]) : null, rest = line.slice(t.index + t[0].length).replace(/^[\s:,-]+/, '').trim();
    if (!a || day == null || !rest) { skipped.push(raw.trim()); continue; }
    const words = rest.split(/\s+/), inten = words.length > 1 && /^(入門|初階|低|中|高)(強度|階)?$/.test(words[words.length - 1]) ? words.pop() : '';
    const coach = words.length > 1 ? words.pop() : '', en = words.filter(w => /^[\x20-\x7e]+$/.test(w)).join(' '), zh = words.filter(w => !/^[\x20-\x7e]+$/.test(w)).join('');
    const r = finish({ studio: studio || 'aero', day, start: a, end: b || plus(a, 50), en, zh, coach, cap: 0, intensity: intOf(inten) }, prev);
    if (!studio) r.ask.push('教室沒寫清楚'); if (!b) r.ask.push('結束時間是推算的');
    rows.push(r);
  }
  const seen = new Set(), out = [];
  for (const r of rows) { const k = [r.studio, r.day, r.start, key(r)].join(); if (!seen.has(k)) { seen.add(k); out.push(r); } }
  return { rows: sortRows(out), skipped, monthNo };
}
const ORDER = { aero: 0, spin: 1, mma: 2 };
export const sortRows = rs => [...rs].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start) || ORDER[a.studio] - ORDER[b.studio]);

/* ---- 檢查 ---- */
const min = t => +t.slice(0, 2) * 60 + +t.slice(3);
export function checkRows(rows, prev = []) {
  const errors = [], warns = [];
  rows.forEach((r, i) => {
    const e = []; if (!T.test(r.start || '') || !T.test(r.end || '')) e.push('時間格式不對'); else { const d = min(r.end) - min(r.start); if (d <= 0) e.push('結束早於開始'); else if (d < 20 || d > 150) e.push(`一堂 ${d} 分鐘，請確認`); }
    if (!(r.day >= 0 && r.day <= 6)) e.push('星期不對'); if (!(r.en || r.zh)) e.push('沒有課名');
    if (e.length) errors.push({ i, t: e.join('、') });
  });
  rows.forEach((r, i) => rows.forEach((q, j) => { if (j > i && q.studio === r.studio && q.day === r.day && q.start < r.end && r.start < q.end) warns.push({ i: j, t: '和同教室另一堂時間重疊' }); }));
  if (prev.length >= 20 && rows.length < prev.length * .6) warns.push({ i: -1, t: `只有 ${rows.length} 堂，上個月有 ${prev.length} 堂，可能少貼了一部分` });
  for (const [k, l] of [['aero', '有氧'], ['spin', '飛輪'], ['mma', '格鬥']]) if (rows.length >= 10 && prev.some(r => r.studio === k) && !rows.some(r => r.studio === k)) warns.push({ i: -1, t: `沒有${l}教室的課（館方的有氧與飛輪格鬥是分開兩張）` });
  return { errors, warns };
}
export function diffRows(prev, next) {
  const id = r => [r.studio, r.day, r.start].join(), P = new Map(prev.map(r => [id(r), r])), N = new Map(next.map(r => [id(r), r])), out = { added: [], removed: [], changed: [], same: 0 };
  for (const [k, r] of N) { const o = P.get(k); if (!o) out.added.push(r); else if (key(o) !== key(r)) out.changed.push({ from: o, to: r, what: '換課' }); else if ((o.coach || '') !== (r.coach || '')) out.changed.push({ from: o, to: r, what: '換教練' }); else out.same++; }
  for (const [k, r] of P) if (!N.has(k)) out.removed.push(r);
  return out;
}
export const cleanRow = r => ({ studio: r.studio, day: +r.day, start: r.start, end: r.end, en: (r.en || '').trim().slice(0, 40), zh: (r.zh || '').trim().slice(0, 40), coach: (r.coach || '').trim().slice(0, 20), cap: +r.cap || 0, intensity: r.intensity || 'mid', cat: r.cat || 'dance' });

/* 今天還沒開始的課；休息日用來推薦伸展類 */
export function todayClasses(tables, date, nowMin, cats) {
  const t = tableFor(monthOf(date), tables); if (!t) return [];
  const d = (new Date(date + 'T12:00:00').getDay() + 6) % 7;
  return t.classes.filter(c => c.day === d && min(c.start) > nowMin && (!cats || cats.includes(c.cat))).sort((a, b) => a.start.localeCompare(b.start));
}
