/* 更新課表：拿到圖片 → 請 AI 轉文字 → 貼回來 → 只看「和上個月不同的」 → 儲存 → 傳給同事。整個流程手機就能做完，不用後台 */
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { STUDIOS, INTENSITY, CLASS_CATS, OFFICIAL_URL } from '../data/classes.js';
import { aiPrompt, parseTimetable, checkRows, diffRows, cleanRow, sortRows, monthLabel, shiftMonth, tableFor, latestBefore, studioNames, STUDIO_KEYS } from '../lib/timetable.js';
import { encodeTable, decodeTable, shareUrl, codeIn } from '../lib/share.js';
import { DAYL } from '../lib/date.js';
import { Icon, Modal } from './ui.jsx';

const SN = Object.fromEntries(STUDIOS.map(s => [s.k, s.l.replace('教室', '')])), IN = Object.fromEntries(INTENSITY.map(i => [i.k, i]));
const inp = 'mt-1 w-full h-11 rounded-xl bg-panel border border-line px-3 text-base text-ink focus:outline-none focus:border-acc';
const big = 'h-12 px-4 rounded-xl bg-ink text-bg font-semibold inline-flex items-center justify-center gap-1.5';
const blank = (day, studio) => ({ studio, day, start: '19:00', end: '19:50', en: '', zh: '', coach: '', cap: 0, intensity: 'mid', cat: studio === 'aero' ? 'dance' : studio, ask: [] });
const nameOf = r => [r.en, r.zh].filter(Boolean).join(' ') || '（沒有課名）', mon = m => `${+m.slice(5, 7)} 月`;

/* 把課表變成連結傳出去：手機跳出分享選單（LINE 在裡面），不支援時改成複製。連結先算好，按下去才能馬上叫出分享選單（iPhone 規定要緊接在點擊之後） */
export function ShareButton({ month, rows, className = '' }) {
  const [msg, setMsg] = useState(''), [url, setUrl] = useState('');
  useEffect(() => { let on = true; encodeTable(month, rows).then(c => on && setUrl(shareUrl(c))).catch(() => {}); return () => { on = false; }; }, [month, rows]);
  const text = `成吉思汗林口館 ${monthLabel(month)}團課課表，點開後按「放進我的課表」`;
  const go = async () => {
    setMsg('');
    if (navigator.share) try { await navigator.share({ title: `${monthLabel(month)}團課課表`, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); setMsg('連結已複製，到 LINE 貼上就好'); } catch (e) { setMsg('這個瀏覽器不能分享，請改用手機的 Safari 或 Chrome'); }
  };
  return <div className={className}><button type="button" onClick={go} disabled={!url} className="w-full h-12 px-4 rounded-xl bg-acc text-onacc font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"><Icon n="share" size={17} />把課表傳給同事（LINE）</button>{msg && <p role="status" className="mt-1.5 text-sm font-semibold text-acct">{msg}</p>}</div>;
}

export function TimetableModal({ open, onClose, tables, thisMonth, startMonth, onSave, user, isAdmin, isLocal }) {
  const [step, setStep] = useState(1), [month, setMonth] = useState(startMonth), [text, setText] = useState(''), [rows, setRows] = useState([]), [skipped, setSkipped] = useState([]), [got, setGot] = useState(STUDIO_KEYS);
  const [day, setDay] = useState(0), [edit, setEdit] = useState(null), [mode, setMode] = useState('day'), [photos, setPhotos] = useState([]), [zoom, setZoom] = useState(1), [copied, setCopied] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [saved, setSaved] = useState(null), [copyOf, setCopyOf] = useState(null);
  const topRef = useRef(null);
  useEffect(() => { if (open) { setStep(1); setMonth(startMonth); setText(''); setRows([]); setEdit(null); setMsg(''); setMode('day'); setDay(0); setSaved(null); setCopyOf(null); } }, [open]);
  useEffect(() => { const d = topRef.current && topRef.current.closest('[role=dialog]'); if (d) d.scrollTop = 0; }, [step]);
  useEffect(() => () => photos.forEach(p => URL.revokeObjectURL(p)), [photos]);
  const prev = useMemo(() => latestBefore(month, tables), [month, tables]), prevRows = prev ? prev.rows : [], existing = tableFor(month, tables), lack = existing ? existing.missing : STUDIO_KEYS;
  const oldRows = useMemo(() => prevRows.filter(r => got.includes(r.studio)), [prevRows, got]), mine = rows.filter(r => got.includes(r.studio)), oldLabel = prev ? [...new Set(got.map(k => prev.of[k]).filter(Boolean))].map(mon).join('、') : '';
  const chk = useMemo(() => checkRows(rows, []), [rows]), few = useMemo(() => checkRows(mine, oldRows).warns.filter(w => w.i === -1), [rows, oldRows]), diff = useMemo(() => diffRows(oldRows, mine), [rows, oldRows]);
  const isNew = new Map([...diff.added.map(r => [r, '新增']), ...diff.changed.map(c => [c.to, `${c.what}（${oldLabel}：${c.what === '換教練' ? c.from.coach || '沒寫' : nameOf(c.from)}）`])]);
  const bad = i => chk.errors.filter(e => e.i === i).map(e => e.t), soft = i => [...(rows[i].ask || []), ...chk.warns.filter(w => w.i === i).map(w => w.t)], ask = i => bad(i).length || soft(i).length;
  const nAsk = rows.filter((r, i) => ask(i)).length, nDiff = isNew.size;
  const load = (rs, { skipped: sk = [], studios = STUDIO_KEYS, by = 'diff', copy = null } = {}) => { const s = sortRows(rs); setRows(s); setSkipped(sk); setGot(studios); setEdit(null); setCopyOf(copy); setStep(2); const f = s.find(r => (r.ask || []).length); setDay(f ? f.day : 0); setMode(by === 'diff' && prevRows.some(r => studios.includes(r.studio)) ? 'diff' : 'day'); };
  /* 貼上來的可能是 AI 轉的文字，也可能是同事傳的課表連結；只貼了一間教室時，其他間沿用這個月已經有的 */
  const parse = async (t = text) => {
    setMsg('');
    const code = codeIn(t); if (code) { try { const r = await decodeTable(code); setMonth(r.month); load(r.rows.map(x => ({ ...x, ask: [] }))); } catch (e) { setMsg(e.message); } return; }
    const r = parseTimetable(t, prevRows); if (r.monthNo && r.monthNo !== +month.slice(5)) return setMsg(`AI 說圖片上寫的是 ${r.monthNo} 月，你要更新的是 ${mon(month)}，先不放進來。請換成 ${mon(month)}的圖片；如果是 AI 看錯，把框裡的第一行刪掉再讀一次。`);
    if (!r.rows.length) return setMsg('讀不到任何一堂課。每一行需要有星期、時間和課名，格式請參考「複製指令」裡的範例。');
    const has = STUDIO_KEYS.filter(k => r.rows.some(x => x.studio === k)); load([...r.rows, ...(existing ? existing.rows.filter(x => !has.includes(x.studio)).map(x => ({ ...x, ask: [] })) : [])], { skipped: r.skipped, studios: has });
  };
  const paste = async () => { try { const t = await navigator.clipboard.readText(); if (!t.trim()) return setMsg('剪貼簿是空的。先到 AI 那邊按「複製」。'); setText(t); parse(t); } catch (e) { setMsg('這個瀏覽器不讓網頁直接貼上，請在下面的框長按 →「貼上」。'); } };
  const copy = async () => { const t = aiPrompt(month, lack.length ? lack : STUDIO_KEYS); try { await navigator.clipboard.writeText(t); setCopied(true); setTimeout(() => setCopied(false), 4000); } catch (e) { setText(t); setMsg('這個瀏覽器不能自動複製，指令已放進下面的框，請手動全選複製。'); } };
  const set = (k, v) => setRows(rs => rs.map((r, i) => i === edit ? { ...r, [k]: v } : r));
  const doneEdit = (i, drop) => { setRows(rs => sortRows(drop ? rs.filter((_, k) => k !== i) : rs.map((x, k) => k === i ? { ...x, ask: [], seen: true } : x))); setEdit(null); };
  const save = async () => {
    if (copyOf && !nDiff && !diff.removed.length) { setCopyOf(null); return setMsg(`和${copyOf}一模一樣，一堂都沒改。確定館方真的沒有換課嗎？確定的話再按一次儲存。`); }   // 避免把舊課表原封不動存成新的
    setBusy(true); setMsg(''); try { const t = await onSave(month, sortRows(rows).map(cleanRow)); setSaved(t || { source: 'mine' }); setStep(3); } catch (e) { setMsg('儲存失敗：' + (e && e.message ? e.message : '請稍後再試')); }
    setBusy(false);
  };
  const months = [thisMonth, shiftMonth(thisMonth, 1)];
  const shown = rows.map((r, i) => ({ r, i })).filter(({ r, i }) => i === edit || (mode === 'ask' ? ask(i) : mode === 'diff' ? isNew.has(r) || ask(i) : r.day === day));   // 正在改的那堂一定留在畫面上
  const chip = (on, l, f, k) => <button key={k || l} type="button" onClick={f} aria-pressed={on} className={`shrink-0 h-11 px-3 rounded-full text-sm font-semibold border whitespace-nowrap ${on ? 'bg-acc text-onacc border-acc' : 'border-line bg-panel text-ink'}`}>{l}</button>;
  const state = m => { const t = tableFor(m, tables); return !t ? '（還沒有）' : t.missing.length ? `（缺${studioNames(t.missing)}）` : ''; };
  return (
    <Modal open={open} onClose={onClose} title={step === 1 ? '更新課表' : step === 2 ? `校對 ${monthLabel(month)}課表` : '課表更新好了'} wide>
      <span ref={topRef} />
      {step === 1 && (
        <div className="grid gap-4 text-[15px] leading-relaxed">
          <div><p className="text-sm text-mute mb-1.5">要更新哪個月</p><div className="flex flex-wrap gap-2">{months.map(m => chip(month === m, `${monthLabel(m)}${state(m)}`, () => setMonth(m), m))}</div>
            {existing && lack.length > 0 && <p className="mt-2 text-sm font-semibold text-acct">{studioNames(existing.covered)}已經有了，只差{studioNames(lack)}教室這一張。</p>}</div>
          <ol className="grid gap-3">
            <li className="rounded-xl border border-line bg-bg p-4"><b>1. 把課表圖片存進手機</b><p className="mt-1 text-mute text-sm">到館方課表頁長按圖片 →「加入照片」。官網還沒有，就用櫃檯或 LINE 拿到的照片。</p>
              <a href={OFFICIAL_URL} target="_blank" rel="noreferrer" className="mt-2 h-12 px-4 rounded-xl border border-line bg-panel font-semibold inline-flex items-center gap-1.5">打開館方課表頁</a></li>
            <li className="rounded-xl border border-line bg-bg p-4"><b>2. 請 AI 把圖片轉成文字</b><p className="mt-1 text-mute text-sm">複製指令，到 Claude、ChatGPT 或 Gemini 的 App 貼上、附上圖片送出，再把它的回答複製起來。</p>
              <button onClick={copy} className={`mt-2 ${big}`}><Icon n={copied ? 'check' : 'copy'} size={16} />{copied ? '已複製，去貼給 AI' : '複製指令'}</button></li>
            <li className="rounded-xl border border-line bg-bg p-4"><b>3. 貼回來</b><p className="mt-1 text-mute text-sm">同事傳來的課表連結也可以貼在這裡。</p>
              <button onClick={paste} className={`mt-2 w-full ${big}`}>貼上並讀取</button>
              <textarea value={text} onChange={e => setText(e.target.value)} rows={4} placeholder={'或手動貼在這裡\n有氧|一|19:00|19:50|BODYCOMBAT|戰鬥有氧|Rich|23|中'} aria-label="貼上課表文字" className="mt-2 w-full rounded-xl bg-panel border border-line p-3 text-base text-ink focus:outline-none focus:border-acc" />
              {text.trim() && <button onClick={() => parse()} className="mt-2 w-full h-12 rounded-xl bg-acc text-onacc font-bold">讀取並校對</button>}
              {msg && <p role="alert" className="mt-2 text-sm font-semibold text-[#c2343a]">{msg}</p>}</li>
          </ol>
          <div className="border-t border-line pt-4 grid gap-2">
            {existing && <button onClick={() => load(existing.rows.map(r => ({ ...r, ask: [] })), { by: 'day', studios: existing.covered })} className="h-12 rounded-xl border border-line font-semibold">直接修改現有的 {monthLabel(month)}課表</button>}
            {prev && lack.length > 0 && <button onClick={() => load([...(existing ? existing.rows : []), ...prevRows.filter(r => lack.includes(r.studio))].map(r => ({ ...r, ask: [] })), { by: 'day', studios: lack, copy: [...new Set(lack.map(k => prev.of[k]).filter(Boolean))].map(mon).join('、') })} className="min-h-[48px] py-2 rounded-xl border border-line font-semibold">不用 AI：{studioNames(lack)}從{[...new Set(lack.map(k => prev.of[k]).filter(Boolean))].map(mon).join('、')}複製過來，再改不同的幾堂</button>}
            {existing && !lack.length && <ShareButton month={month} rows={existing.rows} />}
          </div>
        </div>)}

      {step === 2 && (
        <div className="grid gap-4">
          <div className="rounded-xl border border-line bg-bg p-4 text-sm grid gap-1">
            <p className="text-base"><b>{studioNames(got)}讀到 {mine.length} 堂</b>{oldRows.length > 0 && <span className="text-mute">（{oldLabel}有 {oldRows.length} 堂）</span>}</p>
            {oldRows.length > 0 && <p className="text-mute">和{oldLabel}比：新增 {diff.added.length}、取消 {diff.removed.length}、換課或換教練 {diff.changed.length}、一樣 {diff.same}</p>}
            {rows.length > mine.length && <p className="text-mute">{studioNames(STUDIO_KEYS.filter(k => !got.includes(k) && rows.some(r => r.studio === k)))}沿用已經有的 {rows.length - mine.length} 堂。</p>}
            {few.map(w => <p key={w.t} className="font-semibold text-[#9a5b00]">{w.t}</p>)}
            {diff.removed.length > 0 && <details open={diff.removed.length <= 6}><summary className="font-semibold min-h-[28px]">{oldLabel}有、這次沒有的 {diff.removed.length} 堂（真的取消了嗎？）</summary><ul className="mt-1 grid gap-0.5 text-mute">{diff.removed.map((r, i) => <li key={i}>{DAYL[r.day]} {r.start} {nameOf(r)}・{r.coach || SN[r.studio]}</li>)}</ul></details>}
            {!copyOf && oldRows.length > 0 && !nDiff && !diff.removed.length && <p className="font-semibold text-[#9a5b00]">和{oldLabel}一模一樣。請再看一眼圖片上寫的是「{+month.slice(5)} 月份」，不是舊的那張。</p>}
            {skipped.length > 0 && <details className="text-mute"><summary className="font-semibold text-[#9a5b00] min-h-[32px]">有 {skipped.length} 行看不懂，沒有放進來</summary><ul className="mt-1 grid gap-0.5">{skipped.slice(0, 20).map((s, i) => <li key={i} className="truncate">{s}</li>)}</ul></details>}
          </div>
          <div className="rounded-xl border border-line bg-bg p-3">
            <label className="h-11 px-4 rounded-xl border border-line bg-panel font-semibold inline-flex items-center gap-1.5 cursor-pointer"><Icon n="camera" size={16} />{photos.length ? '換照片' : '放上照片，邊看邊對'}<input type="file" accept="image/*" multiple className="sr-only" onChange={e => setPhotos([...e.target.files].slice(0, 4).map(f => URL.createObjectURL(f)))} /></label>
            <span className="ml-2 text-xs text-mute">照片只在這支手機上看，不會上傳</span>
            {photos.length > 0 && (<><div className="mt-2 flex gap-1.5">{[1, 2, 3].map(z => chip(zoom === z, `${z} 倍`, () => setZoom(z)))}</div>
              <div className="mt-2 max-h-[40vh] overflow-auto rounded-lg border border-line">{photos.map(p => <img key={p} src={p} alt="課表照片" style={{ width: zoom * 100 + '%', maxWidth: 'none' }} />)}</div></>)}
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
            {oldRows.length > 0 && chip(mode === 'diff', `有變動的 ${nDiff}`, () => setMode('diff'), 'diff')}
            {nAsk > 0 && chip(mode === 'ask', `要確認的 ${nAsk}`, () => setMode(mode === 'ask' ? 'day' : 'ask'), 'ask')}
            {DAYL.map((l, i) => chip(mode === 'day' && day === i, `${l} ${rows.filter(r => r.day === i).length}`, () => { setMode('day'); setDay(i); }, l))}
          </div>
          {mode === 'diff' && nDiff > 0 && <p className="-mt-1 text-sm text-mute">只要對這幾堂就好；其他 {diff.same} 堂和{oldLabel}一模一樣。</p>}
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
                <div className="flex gap-2"><button onClick={() => doneEdit(i)} className="flex-1 h-12 rounded-xl bg-acc text-onacc font-bold">這堂好了</button><button onClick={() => doneEdit(i, true)} className="h-12 px-4 rounded-xl border border-line font-semibold">刪掉這堂</button></div>
              </li>) : (
              <li key={i}><button onClick={() => setEdit(i)} className={`w-full text-left rounded-xl border p-3 grid grid-cols-[52px_minmax(0,1fr)_auto] gap-2 items-center bg-bg ${bad(i).length ? 'border-[#c2343a]' : soft(i).length ? 'border-[#d99a2b]' : 'border-line'}`}>
                <span className="leading-tight"><b className="font-d text-lg tabular-nums">{r.start}</b><span className="block text-xs text-mute tabular-nums">{r.end}</span></span>
                <span className="min-w-0"><b className="block text-[15px] leading-snug">{mode !== 'day' && `${DAYL[r.day]}・`}{nameOf(r)}</b><span className="block text-xs text-mute">{[r.coach || '沒有教練', SN[r.studio], (IN[r.intensity] || {}).l].join('・')}</span>
                  {isNew.has(r) && <span className="block text-xs font-semibold text-acct">{isNew.get(r)}</span>}
                  {bad(i).length > 0 && <span className="block text-xs font-semibold text-[#c2343a]">{bad(i).join('、')}</span>}{soft(i).length > 0 && <span className="block text-xs font-semibold text-[#9a5b00]">{soft(i).join('、')}</span>}</span>
                <Icon n="pencil" size={15} className="text-mute" /></button></li>))}
            {!shown.length && <li className="py-4 text-center text-sm text-mute">{mode === 'ask' ? '都確認過了。' : mode === 'diff' ? `和${oldLabel}完全一樣，沒有要對的。` : '這天沒有課。'}</li>}
          </ul>
          {mode === 'day' && <button onClick={() => { setRows(rs => [...rs, blank(day, got[0] || 'aero')]); setEdit(rows.length); }} className="h-12 rounded-xl border border-dashed border-line font-semibold inline-flex items-center justify-center gap-1.5"><Icon n="plus" size={16} />{DAYL[day]}多加一堂</button>}
          {msg && <p role="alert" className="text-sm font-semibold text-[#c2343a]">{msg}</p>}
          <div className="sticky bottom-0 -mx-5 -mb-5 px-5 py-3 border-t border-line bg-panel flex gap-2">
            <button onClick={() => setStep(1)} className="h-12 px-4 rounded-xl border border-line font-semibold">回上一步</button>
            <button onClick={save} disabled={busy || !rows.length || chk.errors.length > 0} className="flex-1 h-12 rounded-xl bg-acc text-onacc font-bold disabled:opacity-45">{chk.errors.length ? `還有 ${chk.errors.length} 堂要改` : busy ? '儲存中…' : `儲存 ${monthLabel(month)}課表`}</button>
          </div>
        </div>)}

      {step === 3 && saved && (
        <div className="grid gap-4 text-[15px] leading-relaxed">
          <p className="flex gap-2"><Icon n="check" size={20} className="text-acct shrink-0 mt-0.5" /><span><b>{monthLabel(month)}課表存好了，共 {rows.length} 堂。</b><br />{saved.source === 'shared' && !isLocal ? '所有人打開網站都會看到這一份。' : user ? '目前只有你看得到（換手機登入也在）。' : '目前存在這支手機。'}</span></p>
          {(saved.source !== 'shared' || isLocal) && <p className="text-mute text-sm">要讓同事也看得到，把連結傳給對方，點開按「放進我的課表」就好。</p>}
          <ShareButton month={month} rows={rows} />
          <button onClick={onClose} className="h-12 rounded-xl border border-line font-semibold">完成</button>
          {!isLocal && !isAdmin && user && <details className="rounded-xl border border-line bg-bg p-4 text-sm leading-relaxed"><summary className="font-semibold min-h-[28px]">想要存一次、所有人自動看到？（站長設定一次就好）</summary>
            <p className="mt-2">站長到 Firebase 主控台把自己加進 <b>admins</b> 名單後，之後存檔就會直接更新給所有人。步驟寫在專案的 README「每月換課表」。</p><p className="mt-2">你的使用者代碼（UID）：<code className="break-all select-all">{user.uid}</code></p></details>}
        </div>)}
    </Modal>
  );
}

/* 點開同事傳來的連結：先看清楚是哪個月、幾堂，再決定要不要放進來 */
export function ImportModal({ data, onClose, onSave, tables }) {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  if (!data) return null;
  if (data.error) return <Modal open onClose={onClose} title="課表連結打不開"><p className="text-[15px] leading-relaxed">{data.error}</p><button onClick={onClose} className="mt-4 w-full h-12 rounded-xl bg-ink text-bg font-semibold">知道了</button></Modal>;
  const { month, rows } = data, have = STUDIO_KEYS.filter(k => rows.some(r => r.studio === k)), own = tables[month];
  const save = async () => { setBusy(true); setMsg(''); try { await onSave(month, rows); onClose(true); } catch (e) { setMsg('儲存失敗：' + (e && e.message ? e.message : '請稍後再試')); setBusy(false); } };
  return (
    <Modal open onClose={onClose} title="收到一份課表">
      <p className="font-d text-3xl font-extrabold">{monthLabel(month)}</p>
      <p className="mt-1 text-[15px]">成吉思汗 林口館・共 {rows.length} 堂（{have.map(k => `${SN[k]} ${rows.filter(r => r.studio === k).length}`).join('、')}）</p>
      <p className="mt-2 text-sm text-mute leading-relaxed">這是別人整理後傳給你的，臨時異動以館方公告為準。{own && (own.rows || []).length ? `你原本存的 ${monthLabel(month)}課表會換成這一份。` : ''}</p>
      {msg && <p role="alert" className="mt-2 text-sm font-semibold text-[#c2343a]">{msg}</p>}
      <div className="mt-4 grid gap-2"><button onClick={save} disabled={busy} className="h-12 rounded-xl bg-acc text-onacc font-bold disabled:opacity-60">{busy ? '儲存中…' : '放進我的課表'}</button><button onClick={() => onClose()} className="h-12 rounded-xl border border-line font-semibold">先不要</button></div>
    </Modal>);
}
