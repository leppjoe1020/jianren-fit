/* 歷史痕跡月曆 */
import React, { useState } from 'react';
import { GROUPS } from '../data.js';
import { pad, dkey, DAYL } from '../lib/date.js';
import { GMAP } from '../lib/plan.js';
import { Icon, Modal } from './ui.jsx';

export function CalendarModal({ open, onClose, checkins, onDelete }) {
  const [m, setM] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [sel, setSel] = useState(() => dkey(new Date()));
  const y = m.getFullYear(), mo = m.getMonth(), first = (new Date(y, mo, 1).getDay() + 6) % 7, dim = new Date(y, mo + 1, 0).getDate();
  const prefix = `${y}-${pad(mo + 1)}`, monthRecs = Object.values(checkins).filter(r => r.date.startsWith(prefix));
  const cnt = {}; monthRecs.forEach(r => r.muscles.forEach(k => { cnt[k] = (cnt[k] || 0) + 1; }));
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  let streak = 0; { const d = new Date(); if (!checkins[dkey(d)]) d.setDate(d.getDate() - 1); while (checkins[dkey(d)]) { streak++; d.setDate(d.getDate() - 1); } }
  const r = checkins[sel], tk = dkey(new Date());
  const recent = Object.values(checkins).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  const shift = n => setM(new Date(y, mo + n, 1));
  return (
    <Modal open={open} onClose={onClose} title="歷史痕跡" wide>
      <div className="grid grid-cols-3 gap-2 mb-4">
        {[['本月訓練', monthRecs.length + ' 天'], ['連續打卡', streak + ' 天'], ['本月最常練', top ? GMAP[top[0]].l : '—']].map(([a, b]) => (
          <div key={a} className="rounded-xl bg-bg border border-line p-3"><p className="text-xs text-mute">{a}</p><p className="font-d text-2xl font-bold">{b}</p></div>
        ))}
      </div>
      <div className="flex items-center justify-between mb-2">
        <button onClick={() => shift(-1)} className="grid place-items-center w-10 h-10 rounded-lg hover:bg-panel2" aria-label="上個月"><Icon n="left" /></button>
        <p className="font-bold">{y} 年 {mo + 1} 月</p>
        <button onClick={() => shift(1)} className="grid place-items-center w-10 h-10 rounded-lg hover:bg-panel2" aria-label="下個月"><Icon n="right" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-mute mb-1">{DAYL.map(d => <span key={d}>{d.slice(1)}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: first }).map((_, i) => <span key={'b' + i} />)}
        {Array.from({ length: dim }).map((_, i) => {
          const k = `${prefix}-${pad(i + 1)}`, rc = checkins[k];
          return (
            <button key={k} onClick={() => setSel(k)} className={`aspect-square sm:aspect-[5/4] rounded-lg border p-1 flex flex-col items-center justify-between text-sm transition
              ${sel === k ? 'border-acc' : 'border-line'} ${rc ? 'bg-acc/10' : 'bg-bg'} ${k === tk ? 'font-extrabold text-acct' : ''}`}>
              <span>{i + 1}</span>
              <span className="flex gap-0.5 min-h-[6px]">{rc && rc.muscles.slice(0, 4).map(g => <i key={g} className="w-1.5 h-1.5 rounded-full" style={{ background: GMAP[g].c }} />)}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 rounded-xl border border-line bg-bg p-4 min-h-[96px]">
        <p className="text-sm text-mute mb-2">{sel.replace(/-/g, '/')}</p>
        {r ? (<>
          <div className="flex flex-wrap gap-1.5">{r.muscles.map(g => <span key={g} className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[13px] border border-line"><i className="w-2 h-2 rounded-full" style={{ background: GMAP[g].c }} />{GMAP[g].l}</span>)}</div>
          {r.note && <p className="mt-2 text-sm">{r.note}</p>}
          <button onClick={() => onDelete(sel)} className="mt-3 inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm text-mute border border-line hover:text-[#e5484d] hover:border-[#e5484d]/50"><Icon n="trash" size={14} />刪除這筆紀錄</button>
        </>) : <p className="text-sm text-mute">這天沒有訓練紀錄。</p>}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-mute">{GROUPS.map(g => <span key={g.k} className="inline-flex items-center gap-1"><i className="w-2 h-2 rounded-full" style={{ background: g.c }} />{g.l}</span>)}</div>
      <section className="mt-5 pt-4 border-t border-line">
        <h3 className="font-bold mb-2 flex items-center gap-1.5"><Icon n="history" size={16} className="text-acct" />最近的訓練痕跡</h3>
        {recent.length ? (
          <ol className="grid gap-1.5">
            {recent.map(rc => (
              <li key={rc.date}><button onClick={() => { const [yy, mm] = rc.date.split('-').map(Number); setM(new Date(yy, mm - 1, 1)); setSel(rc.date); }}
                className={`w-full text-left flex items-start gap-3 p-2.5 rounded-xl border ${sel === rc.date ? 'border-acc' : 'border-line'} bg-bg hover:border-acc/60`}>
                <span className="font-d font-bold tabular-nums w-12 shrink-0">{rc.date.slice(5).replace('-', '/')}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap gap-1">{rc.muscles.map(g => <span key={g} className="inline-flex items-center gap-1 text-[12px] px-1.5 rounded-full border border-line"><i className="w-1.5 h-1.5 rounded-full" style={{ background: GMAP[g].c }} />{GMAP[g].l}</span>)}</span>
                  {rc.note && <span className="block mt-0.5 text-xs text-mute truncate">{rc.note}</span>}
                </span>
              </button></li>))}
          </ol>
        ) : <p className="text-sm text-mute">還沒有打卡紀錄，今天就留下第一筆吧。</p>}
      </section>
    </Modal>
  );
}
