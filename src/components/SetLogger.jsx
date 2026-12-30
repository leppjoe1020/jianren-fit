/* 處方卡裡的記錄區：點一下＝做完一組（自動開始休息計時），次數不同再用＋－調整 */
import React, { useState, useEffect, useRef } from 'react';
import { Icon } from './ui.jsx';
import { RestTimer } from './RestTimer.jsx';
import { getDraft, putDraft, dropDraft } from '../lib/draft.js';

const RIR = [['0', '沒力了'], ['1', '1 下'], ['2', '2 下'], ['3', '3 下以上']];
export function SetLogger({ item, saved, onSave, onDelete, owner, date, light }) {
  const [d0] = useState(() => getDraft(owner, date, item.id));                 // 上次做到一半的
  const bw = item.kgText.startsWith('自體重');
  const [kg, setKg] = useState(d0 ? String(d0.kg) : String(saved ? saved.kg : item.kg ?? ''));
  const [sets, setSets] = useState(() => d0 ? d0.sets : saved && saved.rl ? saved.rl.map(r => ({ r, done: true })) : saved ? [{ r: saved.reps, done: true }] : Array.from({ length: item.sets }, () => ({ r: item.reps, done: false })));
  const [cur, setCur] = useState(d0 ? Math.min(d0.cur || 0, d0.sets.length - 1) : 0), [rir, setRir] = useState(d0 ? d0.rir ?? null : saved && saved.rir != null ? String(Math.min(3, saved.rir)) : null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [kick, setKick] = useState(0);
  const nDone = sets.filter(s => s.done).length;
  const [end, setEnd] = useState(d0 ? d0.end || null : null), touched = useRef(!!d0), gone = useRef(false), mounted = useRef(false);
  useEffect(() => { if (!mounted.current) { mounted.current = true; return; } touched.current = true; }, [kg, sets, rir]);
  useEffect(() => { if (touched.current && !gone.current) putDraft(owner, date, item.id, { kg, sets, cur, rir, end, light }); }, [kg, sets, cur, rir, end]);
  const tap = i => {
    const on = !sets[i].done;
    setSets(a => a.map((s, j) => j === i ? { ...s, done: on } : s)); setCur(i);
    if (on && i < sets.length - 1) setKick(k => k + 1);
  };
  const adj = d => setSets(a => a.map((s, j) => j === cur ? { ...s, r: Math.max(1, Math.min(100, s.r + d)), done: true } : s));
  const save = async () => {
    setErr('');
    const k = parseFloat(String(kg).replace(',', '.')), rl = (nDone ? sets.filter(s => s.done) : sets).map(s => s.r);
    if (!(k >= 0)) return setErr(bw ? '沒有外加重量請填 0' : '請填重量');
    setBusy(true);
    const e = { kg: k, reps: Math.max(...rl), sets: rl.length, rl }; if (rir != null) e.rir = +rir;
    try { gone.current = true; await onSave(e); dropDraft(owner, date, item.id); } catch (x) { gone.current = false; setErr('儲存失敗：' + (x && x.message ? x.message : '請稍後再試')); setBusy(false); }
  };
  return (
    <div className="mt-3 rounded-xl border border-line bg-bg p-3 sm:p-4 grid gap-3" data-logger={item.id}>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
        <label className="text-xs text-mute">{bw ? '外加重量（沒有填 0）' : item.load === 'db' ? '單手重量 kg' : item.kgNote === '含槓' ? '總重 kg（含槓）' : '重量 kg'}
          <input className="mt-1 w-full h-12 rounded-xl bg-panel border border-line px-3 font-d text-xl font-bold text-ink tabular-nums focus:outline-none focus:border-acc" type="number" inputMode="decimal" step="0.5" min="0" value={kg} onChange={e => setKg(e.target.value)} aria-label={`${item.name} 重量`} />
        </label>
        <div className="self-end"><RestTimer label={item.rest} kick={kick} resume={end} onEnd={setEnd} /></div>
      </div>
      <div>
        <p className="text-xs text-mute mb-1.5">做完一組就點一下{item.side ? '（次數為每側）' : ''}</p>
        <div className="flex flex-wrap gap-2">
          {sets.map((s, i) => (
            <button key={i} type="button" onClick={() => tap(i)} aria-pressed={s.done} aria-label={`第 ${i + 1} 組 ${s.r} 下${s.done ? '，已完成' : ''}`}
              className={`relative h-12 min-w-[52px] px-3 rounded-xl border-2 font-d text-xl font-bold tabular-nums ${s.done ? 'bg-acc border-acc text-onacc' : 'bg-panel border-line text-ink'} ${cur === i ? 'ring-2 ring-acc/40 ring-offset-1 ring-offset-bg' : ''}`}>{s.r}</button>))}
          <button type="button" onClick={() => { setSets(a => [...a, { r: a.length ? a[a.length - 1].r : item.reps, done: false }]); setCur(sets.length); }} disabled={sets.length >= 8} className="h-12 w-12 rounded-xl border border-dashed border-line grid place-items-center text-mute disabled:opacity-40" aria-label="多一組"><Icon n="plus" size={16} /></button>
        </div>
        <div className="mt-2 flex items-center gap-2 text-sm">
          <span className="text-mute">第 {cur + 1} 組</span>
          <button type="button" onClick={() => adj(-1)} className="grid place-items-center w-11 h-11 rounded-xl border border-line bg-panel" aria-label="少一下"><Icon n="minus" size={16} /></button>
          <b className="font-d text-xl tabular-nums w-8 text-center">{sets[cur] ? sets[cur].r : 0}</b>
          <button type="button" onClick={() => adj(1)} className="grid place-items-center w-11 h-11 rounded-xl border border-line bg-panel" aria-label="多一下"><Icon n="plus" size={16} /></button>
          <span className="text-mute">下</span>
        </div>
      </div>
      <div>
        <p className="text-xs text-mute mb-1.5">最後一組做完，覺得還能再做幾下？（選填，下次調重量會更準）</p>
        <div className="grid grid-cols-4 gap-1.5">{RIR.map(([k, l]) => <button key={k} type="button" onClick={() => setRir(rir === k ? null : k)} aria-pressed={rir === k} className={`h-11 rounded-xl border text-[13px] font-semibold ${rir === k ? 'bg-acc border-acc text-onacc' : 'border-line bg-panel text-ink'}`}>{l}</button>)}</div>
      </div>
      {err && <p role="alert" className="text-sm font-semibold text-[#c2343a]">{err}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={busy} className="flex-1 h-12 rounded-xl bg-acc text-onacc font-bold hover:brightness-110 disabled:opacity-60">{busy ? '儲存中…' : saved ? '更新紀錄' : nDone && nDone < sets.length ? `存下 ${nDone} 組` : '全部做完，存起來'}</button>
        {saved && <button type="button" onClick={() => { gone.current = true; dropDraft(owner, date, item.id); onDelete(); }} className="h-12 px-3 rounded-xl border border-line text-mute" aria-label="刪除今天的紀錄"><Icon n="trash" size={16} /></button>}
      </div>
    </div>
  );
}
