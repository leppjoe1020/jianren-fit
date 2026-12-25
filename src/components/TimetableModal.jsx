/* 更新課表：選月份 → 貼上（或複製上個月）→ 對照照片校對 → 儲存。整個流程手機就能做完 */
import React, { useState, useEffect, useMemo } from 'react';
import { STUDIOS, INTENSITY, CLASS_CATS } from '../data/classes.js';
import { aiPrompt, parseTimetable, checkRows, diffRows, cleanRow, sortRows, monthLabel, shiftMonth, tableFor, latestBefore } from '../lib/timetable.js';
import { DAYL } from '../lib/date.js';
import { Icon, Modal } from './ui.jsx';

const SN = Object.fromEntries(STUDIOS.map(s => [s.k, s.l.replace('教室', '')])), IN = Object.fromEntries(INTENSITY.map(i => [i.k, i]));
const inp = 'mt-1 w-full h-11 rounded-xl bg-panel border border-line px-3 text-base text-ink focus:outline-none focus:border-acc';
const blank = day => ({ studio: 'aero', day, start: '19:00', end: '19:50', en: '', zh: '', coach: '', cap: 0, intensity: 'mid', cat: 'dance', ask: [] });

export function TimetableModal({ open, onClose, tables, thisMonth, startMonth, onSave, user, isAdmin, isLocal }) {
  const [step, setStep] = useState(1), [month, setMonth] = useState(startMonth), [text, setText] = useState(''), [rows, setRows] = useState([]), [skipped, setSkipped] = useState([]);
  const [day, setDay] = useState(0), [edit, setEdit] = useState(null), [only, setOnly] = useState(false), [photos, setPhotos] = useState([]), [zoom, setZoom] = useState(1), [copied, setCopied] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  useEffect(() => { if (open) { setStep(1); setMonth(startMonth); setText(''); setRows([]); setEdit(null); setMsg(''); setOnly(false); setDay(0); } }, [open, startMonth]);
  useEffect(() => () => photos.forEach(p => URL.revokeObjectURL(p)), [photos]);
  const prev = useMemo(() => latestBefore(month, tables), [month, tables]), prevRows = prev ? prev.rows : [], existing = tableFor(month, tables);
  const chk = useMemo(() => checkRows(rows, prevRows), [rows, prevRows]), diff = useMemo(() => diffRows(prevRows, rows), [rows, prevRows]);
  const bad = i => chk.errors.filter(e => e.i === i).map(e => e.t), soft = i => [...(rows[i].ask || []), ...chk.warns.filter(w => w.i === i).map(w => w.t)];
  const nAsk = rows.filter((r, i) => bad(i).length || soft(i).length).length;
  const load = (rs, sk = []) => { setRows(rs); setSkipped(sk); setStep(2); const f = rs.find((r, i) => (r.ask || []).length); setDay(f ? f.day : 0); setOnly(false); };
  const parse = () => { const r = parseTimetable(text, prevRows); if (!r.rows.length) return setMsg('讀不到任何一堂課。每一行需要有星期、時間和課名，格式請參考「複製指令」裡的範例。'); setMsg(''); load(r.rows, r.skipped); };
  const copy = async () => { const t = aiPrompt(month); try { await navigator.clipboard.writeText(t); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (e) { setText(t); setMsg('這個瀏覽器不能自動複製，指令已放進下面的框，請手動全選複製。'); } };
  const set = (k, v) => setRows(rs => rs.map((r, i) => i === edit ? { ...r, [k]: v } : r));
  const save = async () => { setBusy(true); setMsg(''); try { await onSave(month, sortRows(rows).map(cleanRow)); onClose(); } catch (e) { setMsg('儲存失敗：' + (e && e.message ? e.message : '請稍後再試')); } setBusy(false); };
  const months = [thisMonth, shiftMonth(thisMonth, 1)];
  const shown = rows.map((r, i) => ({ r, i })).filter(({ r, i }) => i === edit || (only ? bad(i).length || soft(i).length : r.day === day))   // 正在改的那堂一定留在畫面上.sort((a, b) => a.r.day - b.r.day || String(a.r.start).localeCompare(String(b.r.start)));
  const chip = (on, l, f, k) => <button key={k || l} type="button" onClick={f} aria-pressed={on} className={`shrink-0 h-10 px-3 rounded-full text-sm font-semibold border whitespace-nowrap ${on ? 'bg-acc text-onacc border-acc' : 'border-line bg-panel text-ink'}`}>{l}</button>;
  return (
    <Modal open={open} onClose={onClose} title={step === 1 ? '更新課表' : `校對 ${monthLabel(month)}課表`} wide>
      {step === 1 && (
        <div className="grid gap-4 text-[15px] leading-relaxed">
          <div><p className="text-sm text-mute mb-1.5">要更新哪個月</p><div className="flex flex-wrap gap-2">{months.map(m => chip(month === m, `${monthLabel(m)}${tableFor(m, tables) ? '' : '（還沒有）'}`, () => setMonth(m), m))}</div></div>
          <ol className="grid gap-3">
            <li className="rounded-xl border border-line bg-bg p-4"><b>1. 準備課表照片</b><p className="mt-1 text-mute text-sm">從館方網站、Line 或現場拍照。有氧與飛輪格鬥通常是兩張，兩張都要。</p></li>
            <li className="rounded-xl border border-line bg-bg p-4"><b>2. 請 AI 把照片轉成文字</b><p className="mt-1 text-mute text-sm">按下面的按鈕複製指令，到 Claude、ChatGPT 或 Gemini 的 App 貼上，附上照片送出。</p>
              <button onClick={copy} className="mt-2 h-11 px-4 rounded-xl bg-ink text-bg font-semibold inline-flex items-center gap-1.5"><Icon n={copied ? 'check' : 'copy'} size={16} />{copied ? '已複製，去貼給 AI' : '複製指令'}</button></li>
            <li className="rounded-xl border border-line bg-bg p-4"><b>3. 把 AI 的回答整段貼回來</b>
              <textarea value={text} onChange={e => setText(e.target.value)} rows={6} placeholder={'有氧|一|19:00|19:50|BODYCOMBAT|戰鬥有氧|Rich|23|中\n……'} aria-label="貼上課表文字" className="mt-2 w-full rounded-xl bg-panel border border-line p-3 text-base text-ink focus:outline-none focus:border-acc" />
              <button onClick={parse} disabled={!text.trim()} className="mt-2 w-full h-12 rounded-xl bg-acc text-onacc font-bold disabled:opacity-45">讀取並校對</button></li>
          </ol>
          {msg && <p role="alert" className="text-sm font-semibold text-[#c2343a]">{msg}</p>}
          <div className="border-t border-line pt-4 grid gap-2">
            {existing && <button onClick={() => load(existing.rows.map(r => ({ ...r, ask: [] })))} className="h-11 rounded-xl border border-line font-semibold">直接修改現有的 {monthLabel(month)}課表</button>}
            {prev && <button onClick={() => load(prev.rows.map(r => ({ ...r, ask: [] })))} className="h-11 rounded-xl border border-line font-semibold">不用 AI：從 {monthLabel(prev.month)}複製過來改</button>}
          </div>
        </div>)}

      {step === 2 && (
        <div className="grid gap-4">
          <div className="rounded-xl border border-line bg-bg p-4 text-sm grid gap-1">
            <p className="text-base"><b>讀到 {rows.length} 堂</b>{prev && <span className="text-mute">（{monthLabel(prev.month)}有 {prevRows.length} 堂）</span>}</p>
            {prev && <p className="text-mute">和上個月比：新增 {diff.added.length}、取消 {diff.removed.length}、換課或換教練 {diff.changed.length}、不變 {diff.same}</p>}
            {chk.warns.filter(w => w.i === -1).map(w => <p key={w.t} className="font-semibold text-[#9a5b00]">{w.t}</p>)}
            {skipped.length > 0 && <details className="text-mute"><summary className="font-semibold text-[#9a5b00] min-h-[32px]">有 {skipped.length} 行看不懂，沒有放進來</summary><ul className="mt-1 grid gap-0.5">{skipped.slice(0, 20).map((s, i) => <li key={i} className="truncate">{s}</li>)}</ul></details>}
          </div>
          <div className="rounded-xl border border-line bg-bg p-3">
            <label className="h-11 px-4 rounded-xl border border-line bg-panel font-semibold inline-flex items-center gap-1.5 cursor-pointer"><Icon n="camera" size={16} />{photos.length ? '換照片' : '放上照片，邊看邊對'}<input type="file" accept="image/*" multiple className="sr-only" onChange={e => setPhotos([...e.target.files].slice(0, 4).map(f => URL.createObjectURL(f)))} /></label>
            <span className="ml-2 text-xs text-mute">照片只在這支手機上看，不會上傳</span>
            {photos.length > 0 && (<><div className="mt-2 flex gap-1.5">{[1, 2, 3].map(z => chip(zoom === z, `${z} 倍`, () => setZoom(z)))}</div>
              <div className="mt-2 max-h-[40vh] overflow-auto rounded-lg border border-line">{photos.map(p => <img key={p} src={p} alt="課表照片" style={{ width: zoom * 100 + '%', maxWidth: 'none' }} />)}</div></>)}
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
            {nAsk > 0 && chip(only, `要確認的 ${nAsk}`, () => setOnly(o => !o), 'ask')}
            {DAYL.map((l, i) => chip(!only && day === i, `${l} ${rows.filter(r => r.day === i).length}`, () => { setOnly(false); setDay(i); }, l))}
          </div>
          <ul className="grid gap-2">
            {shown.map(({ r, i }) => edit === i ? (
              <li key={i} className="rounded-xl border-2 border-acc bg-bg p-3 grid gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs text-mute">星期<select className={inp} value={r.day} onChange={e => set('day', +e.target.value)}>{DAYL.map((l, k) => <option key={l} value={k}>{l}</option>)}</select></label>
                  <label className="text-xs text-mute">教室<select className={inp} value={r.studio} onChange={e => set('studio', e.target.value)}>{STUDIOS.map(s => <option key={s.k} value={s.k}>{s.l}</option>)}</select></label>
                  <label className="text-xs text-mute">開始<input className={inp} type="time" value={r.start} onChange={e => set('start', e.target.value)} /></label>
                  <label className="text-xs text-mute">結束<input className={inp} type="time" value={r.end} onChange={e => set('end', e.target.value)} /></label>
                  <label className="text-xs text-mute">英文課名<input className={inp} value={r.en} onChange={e => set('en', e.target.value)} /></label>
                  <label className="text-xs text-mute">中文課名<input className={inp} value={r.zh} onChange={e => set('zh', e.target.value)} /></label>
                  <label className="text-xs text-mute">教練<input className={inp} value={r.coach} onChange={e => set('coach', e.target.value)} /></label>
                  <label className="text-xs text-mute">強度<select className={inp} value={r.intensity} onChange={e => set('intensity', e.target.value)}>{INTENSITY.map(s => <option key={s.k} value={s.k}>{s.l}</option>)}</select></label>
                  <label className="text-xs text-mute">類型<select className={inp} value={r.cat} onChange={e => set('cat', e.target.value)}>{CLASS_CATS.map(s => <option key={s.k} value={s.k}>{s.l}</option>)}</select></label>
                  <label className="text-xs text-mute">人數上限（沒有填 0）<input className={inp} type="number" inputMode="numeric" min="0" value={r.cap} onChange={e => set('cap', +e.target.value || 0)} /></label>
                </div>
                {bad(i).length > 0 && <p className="text-sm font-semibold text-[#c2343a]">{bad(i).join('、')}</p>}
                <div className="flex gap-2"><button onClick={() => { setRows(rs => rs.map((x, k) => k === i ? { ...x, ask: [] } : x)); setEdit(null); }} className="flex-1 h-11 rounded-xl bg-acc text-onacc font-bold">這堂好了</button><button onClick={() => { setRows(rs => rs.filter((_, k) => k !== i)); setEdit(null); }} className="h-11 px-4 rounded-xl border border-line font-semibold">刪掉這堂</button></div>
              </li>) : (
              <li key={i}><button onClick={() => setEdit(i)} className={`w-full text-left rounded-xl border p-3 grid grid-cols-[52px_minmax(0,1fr)_auto] gap-2 items-center bg-bg ${bad(i).length ? 'border-[#c2343a]' : soft(i).length ? 'border-[#d99a2b]' : 'border-line'}`}>
                <span className="leading-tight"><b className="font-d text-lg tabular-nums">{r.start}</b><span className="block text-xs text-mute tabular-nums">{r.end}</span></span>
                <span className="min-w-0"><b className="block text-[15px] leading-snug">{only && `${DAYL[r.day]}・`}{[r.en, r.zh].filter(Boolean).join(' ') || '（沒有課名）'}</b><span className="block text-xs text-mute">{[r.coach || '沒有教練', SN[r.studio], (IN[r.intensity] || {}).l].join('・')}</span>
                  {bad(i).length > 0 && <span className="block text-xs font-semibold text-[#c2343a]">{bad(i).join('、')}</span>}{soft(i).length > 0 && <span className="block text-xs font-semibold text-[#9a5b00]">{soft(i).join('、')}</span>}</span>
                <Icon n="pencil" size={15} className="text-mute" /></button></li>))}
            {!shown.length && <li className="py-4 text-center text-sm text-mute">{only ? '都確認過了。' : '這天沒有課。'}</li>}
          </ul>
          {!only && <button onClick={() => { setRows(rs => [...rs, blank(day)]); setEdit(rows.length); }} className="h-11 rounded-xl border border-dashed border-line font-semibold inline-flex items-center justify-center gap-1.5"><Icon n="plus" size={16} />{DAYL[day]}多加一堂</button>}
          {!isLocal && !isAdmin && user && <details className="rounded-xl border border-line bg-bg p-4 text-sm leading-relaxed"><summary className="font-semibold min-h-[28px]">想讓所有人都看到這份課表？（站長設定一次就好）</summary>
            <p className="mt-2">現在儲存只有你自己看得到。站長到 Firebase 主控台把自己加進 <b>admins</b> 名單後，之後存檔就會直接更新給所有人。步驟寫在專案的 README「每月換課表」。</p><p className="mt-2">你的使用者代碼（UID）：<code className="break-all select-all">{user.uid}</code></p></details>}
          {msg && <p role="alert" className="text-sm font-semibold text-[#c2343a]">{msg}</p>}
          <div className="sticky bottom-0 -mx-5 -mb-5 px-5 py-3 border-t border-line bg-panel flex gap-2">
            <button onClick={() => setStep(1)} className="h-12 px-4 rounded-xl border border-line font-semibold">回上一步</button>
            <button onClick={save} disabled={busy || !rows.length || chk.errors.length > 0} className="flex-1 h-12 rounded-xl bg-acc text-onacc font-bold disabled:opacity-45">{chk.errors.length ? `還有 ${chk.errors.length} 堂要改` : busy ? '儲存中…' : `儲存 ${monthLabel(month)}課表`}</button>
          </div>
        </div>)}
    </Modal>
  );
}
