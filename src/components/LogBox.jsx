/* 個人負重紀錄 */
import React, { useState, useEffect } from 'react';
import { dkey } from '../lib/date.js';
import { Icon } from './ui.jsx';

export const topReps = r => { if (/力竭/.test(r)) return null; const m = (r.match(/\d+/g) || []).map(Number); return m.length ? Math.max(...m) : null; };
export function LogBox({ ex, rx, entries, onSave, onDelete }) {
  const L = ex.log || { l1: '今日重量（kg）', l2: '次數（最佳一組）', u1: 'kg', u2: '' };
  const tk = dkey(new Date()), todayE = entries.find(e => e.date === tk), last = entries.find(e => e.date !== tk);
  const [kg, setKg] = useState(''), [reps, setReps] = useState('');
  useEffect(() => { setKg(todayE ? String(todayE.kg) : last ? String(last.kg) : ''); setReps(todayE ? String(todayE.reps) : ''); }, [ex.id, todayE && todayE.updatedAt]);
  const best = entries.reduce((b, e) => (!b || e.kg > b.kg || (e.kg === b.kg && e.reps > b.reps)) ? e : b, null);
  const ref = todayE || last, top = ex.log ? null : topReps(rx.reps || '');
  const ready = ref && top && ref.reps >= top;
  const delta = todayE && last ? Math.round((todayE.kg - last.kg) * 10) / 10 : null;
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const save = async e => {
    e.preventDefault(); setErr('');
    const k = parseFloat(String(kg).replace(',', '.')), r = parseInt(reps, 10);
    if (!(k >= 0)) return setErr(`請輸入${L.l1.replace(/（.*）/, '')}`);
    if (!(r > 0)) return setErr(`請輸入${L.l2.replace(/（.*）/, '')}`);
    setBusy(true);
    try { await onSave(ex.id, { date: tk, kg: k, reps: r }); } catch (x) { setErr('儲存失敗：' + (x && x.message ? x.message : '請稍後再試')); }
    setBusy(false);
  };
  const fmt = e => ex.log ? `${e.kg} ${L.u1}・${e.reps}${L.u2}` : `${e.kg > 0 ? e.kg + ' kg' : '自體重'} × ${e.reps}`;
  const inp = 'w-full h-11 rounded-xl bg-bg border border-line px-3 text-ink placeholder:text-mute/50 font-d text-lg font-bold tabular-nums focus:outline-none focus:border-acc';
  return (
    <section className="rounded-xl border border-line bg-panel2/60 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mb-3">
        <h4 className="font-bold flex items-center gap-1.5"><Icon n="trend" size={16} className="text-acct" />{ex.log ? '訓練紀錄' : '負重紀錄'}</h4>
        <p className="text-[13px] text-mute">
          {last ? <>上次 {last.date.slice(5).replace('-', '/')}：<b className="text-ink">{fmt(last)}</b></> : todayE ? <>今日：<b className="text-ink">{fmt(todayE)}</b></> : '還沒有紀錄'}
          {best && entries.length > 1 && <span className="ml-2">最佳 <b className="text-ink">{fmt(best)}</b></span>}
        </p>
      </div>
      <form onSubmit={save} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 items-end">
        <label className="text-xs text-mute">{L.l1}
          <input className={inp + ' mt-1'} type="number" inputMode="decimal" step="0.5" min="0" placeholder="0" value={kg} onChange={e => setKg(e.target.value)} /></label>
        <label className="text-xs text-mute">{L.l2}
          <input className={inp + ' mt-1'} type="number" inputMode="numeric" step="1" min="1" placeholder={top ? String(top) : '10'} value={reps} onChange={e => setReps(e.target.value)} /></label>
        <button disabled={busy} className="h-11 px-4 rounded-xl bg-acc text-onacc font-bold hover:brightness-110 whitespace-nowrap disabled:opacity-60">{busy ? '儲存中…' : todayE ? '更新' : '儲存'}</button>
      </form>
      {err && <p role="alert" className="mt-2 text-[13px] font-semibold text-[#e5484d] flex items-start gap-1.5"><Icon n="alert" size={14} className="mt-0.5 shrink-0" />{err}</p>}
      {(ready || delta) ? (
        <p className="mt-2 text-[13px] text-acct font-semibold">
          {delta ? `比上次 ${delta > 0 ? '+' : ''}${delta} ${L.u1}。` : ''}{ready ? `已做到 ${top} 下的次數上限，下次可加重 2.5–5%。` : ''}
        </p>) : null}
      {entries.length > 0 && (
        <ol className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar" aria-label="最近紀錄">
          {entries.slice(0, 6).map(e => (
            <li key={e.date} className="shrink-0 inline-flex items-center gap-1 h-8 pl-2.5 pr-1 rounded-full border border-line text-[13px] bg-panel">
              <span className="text-mute">{e.date.slice(5).replace('-', '/')}</span><b className="tabular-nums">{ex.log ? `${e.kg}${L.u1}・${e.reps}${L.u2}` : `${e.kg > 0 ? e.kg : 'BW'}×${e.reps}`}</b>
              <button onClick={() => onDelete(ex.id, e.date)} className="grid place-items-center w-6 h-6 rounded-full text-mute hover:text-[#e5484d]" aria-label={`刪除 ${e.date} 紀錄`}><Icon n="x" size={12} /></button>
            </li>))}
        </ol>)}
    </section>
  );
}
