/* =====================================================================
 * 課表分享連結：一個人更新好，把連結傳到 LINE，別人點開就能放進自己的課表。不需要任何後台權限。
 * 只傳「和內建 2026-12 不同的部分」，連結才不會長到被截斷；最後帶檢查碼，少一個字就會被發現。
 * 格式：版本.月份.哪些堂和 2026-12 相同（位元）.其他堂（欄位用 \u001f、列用 \u001e 隔開，壓縮後轉 base64url）.檢查碼
 * ===================================================================== */
import { BUILTIN, STUDIOS, INTENSITY, CLASS_CATS } from '../data/classes.js';
import { cleanRow, sortRows, checkRows } from './timetable.js';
import { fnv } from './storage.js';

const BASE = BUILTIN['2026-12'], S = STUDIOS.map(x => x.k), I = INTENSITY.map(x => x.k), C = CLASS_CATS.map(x => x.k);
const F = '\u001f', R = '\u001e', bare = t => String(t || '').replace(/[\u0000-\u001f]/g, ' ');
const pack = r => [S.indexOf(r.studio), r.day, r.start, r.end, bare(r.en), bare(r.zh), bare(r.coach), r.cap || '', I.indexOf(r.intensity), C.indexOf(r.cat)].join(F);
const unpack = t => { const a = t.split(F); return cleanRow({ studio: S[a[0]], day: a[1], start: a[2], end: a[3], en: a[4], zh: a[5], coach: a[6], cap: a[7], intensity: I[a[8]], cat: C[a[9]] }); };
const b64 = u8 => btoa(Array.from(u8, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const pipe = async (u8, T) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(T)).arrayBuffer());
const sum = (month, rows) => fnv(month + sortRows(rows).map(pack).join(R));

export async function encodeTable(month, rows) {
  const list = sortRows(rows.map(cleanRow)), left = new Set(list.map(pack)), bits = new Uint8Array(Math.ceil(BASE.length / 8));
  BASE.forEach((r, i) => { if (left.delete(pack(r))) bits[i >> 3] |= 1 << (i & 7); });
  let body = new TextEncoder().encode([...left].join(R)), kind = '1';
  if (body.length > 60 && typeof CompressionStream === 'function') try { const z = await pipe(body, new CompressionStream('deflate-raw')); if (z.length < body.length) { body = z; kind = '2'; } } catch (e) {}
  return [kind, month, b64(bits), b64(body), sum(month, list)].join('.');
}
/* 回傳 { month, rows }；連結不完整或內容不對就丟出看得懂的錯誤 */
export async function decodeTable(code) {
  const a = String(code || '').trim().split('.'); if (a.length !== 5 || !/^[12]$/.test(a[0]) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(a[1])) throw new Error('連結不完整，請對方重新傳一次。');
  if (a[0] === '2' && typeof DecompressionStream !== 'function') throw new Error('這支手機的瀏覽器太舊，打不開課表連結。請更新系統，或用「更新課表」貼上。');
  let rows, ok = false;
  try {
    const bits = un64(a[2]); let body = un64(a[3]); if (a[0] === '2') body = await pipe(body, new DecompressionStream('deflate-raw'));
    const text = new TextDecoder().decode(body); if (text.length > 60000) throw new Error('too big');
    rows = [...BASE.filter((_, i) => bits[i >> 3] & (1 << (i & 7))), ...(text ? text.split(R).map(unpack) : [])];
    ok = rows.length > 0 && rows.length <= 300 && !checkRows(rows).errors.length && sum(a[1], rows) === a[4];
  } catch (e) {}
  if (!ok) throw new Error('連結不完整，請對方重新傳一次。');
  return { month: a[1], rows: sortRows(rows) };
}
/* LINE 裡點連結預設用 LINE 自己的瀏覽器開，那裡看不到 Safari 的登入狀態和紀錄；openExternalBrowser=1 會改用手機的瀏覽器開（LINE 官方參數） */
export const shareUrl = (code, base = location.origin + location.pathname) => `${base}?openExternalBrowser=1#tt=${code}`;
export const codeIn = text => { const m = String(text || '').match(/#tt=([\w.\-]+)/); return m ? m[1] : null; };
