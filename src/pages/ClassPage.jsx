/* 團課：課表、分類、上課紀錄（可同步打卡與運動消耗） */
import React, { useState, useEffect } from 'react';
import { rid } from '../lib/storage.js';
import { GYM, TABLE_NOTE, OFFICIAL_URL, STUDIOS, INTENSITY, CLASS_CATS, classKcal } from '../data/classes.js';
import { tableFor, latestBefore, monthOf, monthLabel, needUpdate, studioNames, STUDIO_KEYS } from '../lib/timetable.js';
import { TimetableModal } from '../components/TimetableModal.jsx';
import { dkey, weekStart, DAYL, toMin } from '../lib/date.js';
import { GMAP } from '../lib/plan.js';
import { r1 } from '../lib/food.js';
import { Icon, Modal } from '../components/ui.jsx';

export const ICOLOR = Object.fromEntries(INTENSITY.map(i => [i.k, i]));
export const CCAT = Object.fromEntries(CLASS_CATS.map(c => [c.k, c]));
export const SNAME = Object.fromEntries(STUDIOS.map(x => [x.k, x.l]));

const mon = m => `${+m.slice(5, 7)} 月`;

/* 一堂課。old＝舊月份的課表：不標「下一堂／上課中」，免得被當成今天真的有這堂 */
function ClassRow({ c, old, live, next, done, future, onStart }) {
  return (
    <li className={`relative grid grid-cols-[58px_minmax(0,1fr)_auto] gap-3 items-center p-3 pl-4 rounded-xl border bg-bg ${next ? 'border-acc' : 'border-line'} ${old ? 'border-dashed' : ''}`} data-class={c.id} data-old={old || undefined}>
      <span className="absolute left-0 top-2 bottom-2 w-1.5 rounded-r-full" style={{ background: old ? 'rgb(var(--line))' : ICOLOR[c.intensity].c }} aria-hidden="true" />
      <span className={`leading-tight ${old ? 'opacity-60' : ''}`}><b className="font-d text-lg tabular-nums">{c.start}</b><span className="block text-xs text-mute tabular-nums">{c.end}</span></span>
      <span className="min-w-0">
        <span className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 ${old ? 'text-mute' : ''}`}>
          <b className="text-[15px] leading-snug">{c.en}</b>{c.zh && <span className="text-[15px]">{c.zh}</span>}
          {old && <span className="text-[11px] font-bold px-1.5 rounded border border-[#d99a2b] text-[#9a5b00]">{old} 舊課表</span>}
          {live && <span className="text-[11px] font-bold px-1.5 rounded bg-[#e5484d] text-white">上課中</span>}
          {next && !live && <span className="text-[11px] font-bold px-1.5 rounded bg-acc text-onacc">下一堂</span>}
        </span>
        <span className="block text-xs text-mute mt-0.5">{c.coach}・{SNAME[c.studio]}{c.cap ? `・上限 ${c.cap} 人` : ''}・<span style={old ? undefined : { color: ICOLOR[c.intensity].c }} className="font-semibold">{ICOLOR[c.intensity].l}</span>・{CCAT[c.cat].l}</span>
      </span>
      {done ? <span className="h-11 px-3 rounded-xl bg-acc/15 text-acct text-sm font-bold inline-flex items-center gap-1"><Icon n="check" size={15} />已記錄</span>
        : <button onClick={onStart} disabled={future} className={`h-11 px-3 rounded-xl text-sm font-bold whitespace-nowrap disabled:opacity-35 disabled:bg-panel2 disabled:text-mute ${old ? 'border border-line bg-panel' : 'bg-acc text-onacc'}`}>{future ? '未開始' : '我上了'}</button>}
    </li>);
}

export function ClassPage({ user, classLog, onLog, onDelete, onNeedLogin, tables, onSaveTable, isAdmin, isLocal, clock }) {
  const { today, nowMin } = clock, now = new Date(today + 'T12:00:00'), ti = (now.getDay() + 6) % 7, ws = weekStart(now);
  const [day, setDay] = useState(ti), [studio, setStudio] = useState('all'), [cat, setCat] = useState('all');
  const [entry, setEntry] = useState(null), [open, setOpen] = useState(false);
  useEffect(() => { setDay(ti); }, [today]);                        // 放著過夜再打開：跳回「今天」，不停在昨天那一格
  const dateOf = i => { const x = new Date(ws); x.setDate(ws.getDate() + i); return x; };
  const selDate = dkey(dateOf(day));
  /* 每一天用它自己月份的課表，而且一間一間教室看：這個月還沒公布的那間就說沒有，不拿舊的頂替 */
  const [old, setOld] = useState(false), [upd, setUpd] = useState(false);
  const month = monthOf(selDate), table = tableFor(month, tables), missing = table ? table.missing : STUDIO_KEYS, prev = latestBefore(month, tables);
  const dayTable = i => tableFor(monthOf(dkey(dateOf(i))), tables);
  const need = needUpdate(today, tables), nowTable = tableFor(monthOf(today), tables);
  const pass = c => c.day === day && (studio === 'all' || c.studio === studio) && (cat === 'all' || c.cat === cat), byTime = (a, b) => a.start.localeCompare(b.start);
  const list = (table ? table.classes : []).filter(pass).sort(byTime);
  const oldList = old && prev ? prev.classes.filter(c => missing.includes(c.studio) && pass(c)).sort(byTime) : [];
  const oldMonths = prev ? [...new Set(missing.map(k => prev.of[k]).filter(Boolean))].map(mon).join('、') : '';
  const logged = (classLog[selDate] && classLog[selDate].items) || [];
  const ended = day === ti ? list.filter(c => toMin(c.end) <= nowMin).reverse() : [], coming = day === ti ? list.filter(c => toMin(c.end) > nowMin) : list;   // 今天：還沒上的排前面；剛結束的排在後面第一個，方便按「我上了」
  const nextId = day === ti ? (list.find(c => toMin(c.end) > nowMin) || {}).id : null;
  const start1 = c => (user ? start(c) : onNeedLogin()), future = selDate > today, isDone = c => logged.some(x => x.classId === c.id);
  // 統計
  const all = Object.entries(classLog).flatMap(([d, v]) => (v.items || []).map(x => ({ ...x, date: d })));
  const wk = dkey(ws), mo = today.slice(0, 7);
  const thisWeek = all.filter(x => x.date >= wk && x.date <= today), thisMonth = all.filter(x => x.date.startsWith(mo));
  const cnt = {}; thisMonth.forEach(x => { cnt[x.name] = (cnt[x.name] || 0) + 1; });
  const fav = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  const hours = r1(thisMonth.reduce((a, x) => a + (x.minutes || 0), 0) / 60);
  const recent = [...all].sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0)).slice(0, 20);
  const start = c => { setEntry(c ? { ...c, date: selDate } : null); setOpen(true); };
  const w = (user && user.body && +user.body.weight) || 65;
  const chip = (on, label, onClick, dot) => (
    <button key={label} onClick={onClick} className={`shrink-0 h-10 px-3.5 rounded-full text-sm font-semibold border inline-flex items-center gap-1.5 ${on ? 'bg-acc text-onacc border-acc' : 'border-line text-mute hover:text-ink bg-panel'}`}>
      {dot && <i className="w-2 h-2 rounded-full" style={{ background: dot }} />}{label}</button>);
  return (
    <div className="grid gap-5">
      <section>
        <div>
          <h1 className="font-d text-4xl sm:text-5xl font-extrabold leading-none">團課</h1>
          <p className="mt-1.5 text-sm text-mute">{GYM}・{!table ? `${monthLabel(month)}課表尚未更新` : missing.length ? `${monthLabel(month)}課表目前只有${studioNames(table.covered)}（${TABLE_NOTE}）` : `${monthLabel(month)}課表（${TABLE_NOTE}）`}</p>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-panel p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-xl font-bold">本週課表</h2>
          <button onClick={() => setUpd(true)} className="order-last sm:order-none h-10 px-3 rounded-xl border border-line text-sm font-semibold inline-flex items-center gap-1.5 hover:border-acc/60"><Icon n="pencil" size={14} />更新課表</button>
          <div className="hidden sm:flex flex-wrap gap-x-3 gap-y-1 text-xs text-mute">{INTENSITY.map(i => <span key={i.k} className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm" style={{ background: i.c }} />{i.l}</span>)}</div>
        </div>
        <ol className="grid grid-cols-7 gap-1.5" aria-label="選擇星期">
          {DAYL.map((l, i) => { const on = i === day, T = dayTable(i), n = T ? T.classes.filter(c => c.day === i).length : null; return (
            <li key={l}><button onClick={() => setDay(i)} aria-pressed={on} className={`w-full h-16 rounded-2xl border flex flex-col items-center justify-center ${on ? 'bg-ink text-bg border-ink' : 'bg-bg border-line hover:border-acc/60'} ${i === ti && !on ? 'ring-2 ring-acc/50' : ''}`}>
              <span className={`text-[11px] font-semibold whitespace-nowrap ${on ? 'opacity-80' : 'text-mute'}`}>{l.slice(1)}{i === ti && <span className="hidden sm:inline">・今天</span>}</span>
              <span className="font-d text-xl font-bold leading-none">{dateOf(i).getDate()}</span>
              <span className={`text-[10px] ${on ? 'opacity-70' : 'text-mute'}`}>{n == null ? '未更新' : `${n} 堂${T.missing.length ? '＊' : ''}`}</span>
            </button></li>); })}
        </ol>
        <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
          <label className="relative shrink-0"><span className="sr-only">教室</span><select value={studio} onChange={e => setStudio(e.target.value)} className={`h-10 pl-3.5 pr-7 rounded-full text-sm font-semibold border appearance-none ${studio === 'all' ? 'border-line text-mute bg-panel' : 'bg-acc text-onacc border-acc'}`}><option value="all">全部教室</option>{STUDIOS.map(x => <option key={x.k} value={x.k}>{x.l}</option>)}</select><Icon n="down" size={13} className="absolute right-2.5 top-3.5 pointer-events-none" /></label>
          {chip(cat === 'all', '全部類型', () => setCat('all'))}
          {CLASS_CATS.map(c => chip(cat === c.k, c.l, () => setCat(c.k)))}
        </div>
        {missing.length > 0 && (
          <div className="mt-4 rounded-xl border border-dashed border-[#d99a2b] bg-bg p-4 text-sm leading-relaxed" data-missing={missing.join()}>
            <p className="font-bold text-base">{table ? `＊${studioNames(missing)}教室的 ${mon(month)}課表還沒公布` : `${mon(month)}課表尚未更新`}</p>
            <p className="mt-1 text-mute">{table ? `下面只有${studioNames(table.covered)}，不是今天沒有${studioNames(missing)}課。` : '這一天還沒有正式課表，所以不顯示課程。'}時間和教練可能都換了，去之前先看館方公告。</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={OFFICIAL_URL} target="_blank" rel="noreferrer" className="h-11 px-3.5 rounded-xl border border-line bg-panel font-semibold inline-flex items-center">看館方公告</a>
              <button onClick={() => setUpd(true)} className="h-11 px-3.5 rounded-xl bg-acc text-onacc font-bold">更新 {monthLabel(month)}課表</button>
              {oldMonths && <button onClick={() => setOld(o => !o)} aria-expanded={old} className="h-11 px-3.5 rounded-xl border border-line bg-panel font-semibold">{old ? '收起舊課表' : `看 ${oldMonths}的舊課表（僅供參考）`}</button>}
            </div>
          </div>)}
        {list.length ? (<>
          {coming.length > 0 ? <ul className="mt-4 grid gap-2" aria-label="這天的課">
            {coming.map(c => <ClassRow key={c.id} c={c} next={c.id === nextId} live={day === ti && toMin(c.start) <= nowMin && nowMin < toMin(c.end)} done={isDone(c)} future={future} onStart={() => start1(c)} />)}
          </ul> : <p className="mt-4 text-sm text-mute">今天的課都結束了。</p>}
          {ended.length > 0 && <><p className="mt-5 mb-2 text-sm font-bold text-mute">今天已結束的（上過的按「我上了」）</p><ul className="grid gap-2" aria-label="今天已結束的課">{ended.map(c => <ClassRow key={c.id} c={c} done={isDone(c)} onStart={() => start1(c)} />)}</ul></>}
        </>) : table ? <p className="mt-6 py-6 text-center text-sm text-mute">{missing.length ? `${studioNames(table.covered)}這天沒有符合條件的課；${studioNames(missing)}還沒公布。` : '這天沒有符合條件的課程。'}</p> : null}
        <button onClick={() => start(null)} className="mt-3 w-full h-11 rounded-xl border border-dashed border-line text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:border-acc/60"><Icon n="plus" size={15} />上了課表以外的課，手動記一堂</button>
        {old && oldMonths && (
          <div className="mt-5 rounded-xl border border-line bg-panel2/50 p-3">
            <p className="text-sm font-bold text-[#9a5b00]">{oldMonths}的{studioNames(missing)}舊課表，{mon(month)}不一定還有這些課</p>
            {oldList.length ? <ul className="mt-2 grid gap-2" aria-label="舊課表">{oldList.map(c => <ClassRow key={c.id} c={c} old={mon(prev.of[c.studio])} done={isDone(c)} future={future} onStart={() => start1(c)} />)}</ul> : <p className="mt-2 text-sm text-mute">這天沒有符合條件的課。</p>}
          </div>)}
      </section>

      {need && !need.late && <section className={`rounded-2xl border p-4 sm:p-5 border-line bg-panel`} role="status">
        <p className="font-bold">{need.missing.length === STUDIO_KEYS.length ? `${monthLabel(need.month)}課表尚未更新` : `${monthLabel(need.month)}還缺${studioNames(need.missing)}教室的課表`}</p>
        <p className="mt-1 text-sm text-ink/85 leading-relaxed">館方通常在月底最後幾天到 1 號公布。拿到圖片後按「更新」，手機上大約兩分鐘。</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => setUpd(true)} className="h-11 px-4 rounded-xl bg-acc text-onacc font-bold">更新 {monthLabel(need.month)}課表</button>
          <a href={OFFICIAL_URL} target="_blank" rel="noreferrer" className="h-11 px-4 rounded-xl border border-line bg-panel font-semibold inline-flex items-center">看館方公告</a>
        </div>
      </section>}

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[['本週上課', `${thisWeek.length} 堂`], ['本月上課', `${thisMonth.length} 堂`], ['本月時數', `${hours} 小時`], ['本月最常上', fav ? fav[0] : '—']].map(([a, b]) => (
          <div key={a} className="rounded-2xl border border-line bg-panel p-4"><dt className="text-xs text-mute">{a}</dt><dd className="mt-1 font-d text-2xl font-bold leading-tight truncate">{b}</dd></div>))}
      </dl>

      <section className="rounded-2xl border border-line bg-panel p-4 sm:p-6">
        <h2 className="text-xl font-bold mb-3 flex items-center gap-2"><Icon n="history" className="text-acct" />我的團課紀錄</h2>
        {!user ? <button onClick={onNeedLogin} className="w-full py-6 rounded-xl border border-dashed border-line text-sm text-mute hover:border-acc/60">登入後就能記錄上過的團課</button>
          : recent.length ? (
            <ul className="grid gap-1.5">
              {recent.map(x => (
                <li key={x.id} className="flex items-center gap-3 p-2.5 rounded-xl border border-line bg-bg">
                  <span className="font-d font-bold tabular-nums w-12 shrink-0">{x.date.slice(5).replace('-', '/')}</span>
                  <span className="w-1.5 self-stretch rounded-full shrink-0" style={{ background: (ICOLOR[x.intensity] || ICOLOR.mid).c }} />
                  <span className="min-w-0 flex-1"><b className="block truncate text-[15px]">{x.name}</b>
                    <span className="block text-xs text-mute truncate">{[x.time, x.coach, CCAT[x.cat] && CCAT[x.cat].l, `${x.minutes} 分鐘`, x.kcal ? `約 ${x.kcal} kcal` : '', x.note].filter(Boolean).join('・')}</span></span>
                  <button onClick={() => onDelete(x.date, x.id)} className="grid place-items-center w-9 h-9 rounded-lg text-mute hover:text-[#e5484d] shrink-0" aria-label={`刪除 ${x.name}`}><Icon n="x" size={15} /></button>
                </li>))}
            </ul>
          ) : <p className="py-6 text-center text-sm text-mute">還沒有上課紀錄。在課表上按「我上了」就會記在這裡。</p>}
      </section>

      <section className="rounded-2xl border border-line bg-panel p-4 sm:p-6">
        <h2 className="text-xl font-bold">團課分類</h2>
        <p className="text-sm text-mute mt-1 mb-4">消耗為 50 分鐘中強度、體重 {w} kg 的估算，實際依投入程度而異。</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CLASS_CATS.map(c => {
            const T = table || nowTable, n = T ? T.classes.filter(x => x.cat === c.k).length : 0;
            return (
              <button key={c.k} onClick={() => { setCat(c.k); setStudio('all'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="text-left rounded-xl border border-line bg-bg p-4 hover:border-acc/60">
                <div className="flex items-baseline justify-between gap-2"><b className="text-base">{c.l}</b><span className="text-xs text-mute">{T && (n || !T.missing.length) ? `每週 ${n} 堂` : '課表還沒公布'}</span></div>
                <p className="mt-1 text-sm text-ink/85 leading-relaxed">{c.d}</p>
                <p className="mt-2 text-xs text-mute leading-relaxed">{c.eg}</p>
                <p className="mt-2 text-sm"><span className="text-mute">約</span> <b className="font-d text-lg">{classKcal(c.k, 'mid', 50, w)}</b> <span className="text-mute">kcal／50 分鐘</span></p>
              </button>);
          })}
        </div>
      </section>

      <TimetableModal open={upd} onClose={() => setUpd(false)} tables={tables} thisMonth={monthOf(today)} startMonth={table && missing.length ? month : need ? need.month : monthOf(today)} onSave={onSaveTable} user={user} isAdmin={isAdmin} isLocal={isLocal} />
      <LogClassModal open={open} onClose={() => setOpen(false)} entry={entry} user={user} onLog={onLog} />
    </div>
  );
}

export function LogClassModal({ open, onClose, entry, user, onLog }) {
  const today = dkey(new Date());
  const [f, setF] = useState({}), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => {
    if (!open) return;
    setErr(''); setBusy(false);
    setF(entry ? { classId: entry.id, name: entry.name, cat: entry.cat, intensity: entry.intensity, minutes: entry.minutes, date: entry.date || today, coach: entry.coach, studio: entry.studio, time: `${entry.start}–${entry.end}`, muscles: entry.muscles, note: '', syncCk: true, syncEx: true, kcal: null }
      : { classId: null, name: '', cat: 'dance', intensity: 'mid', minutes: 50, date: today, coach: '', studio: '', time: '', muscles: null, note: '', syncCk: true, syncEx: true, kcal: null });
  }, [open]);
  if (!open || !f.date) return null;
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const w = (user && user.body && +user.body.weight) || 65;
  const est = classKcal(f.cat, f.intensity, +f.minutes || 0, w), kcal = f.kcal != null ? f.kcal : String(est);
  const muscles = [...new Set(['classes', ...(f.muscles || CCAT[f.cat].muscles)])];   // 團課一定勾「團課」，再加上課程對應的肌群
  const inp = 'mt-1 w-full h-11 rounded-xl bg-bg border border-line px-3 text-base text-ink focus:outline-none focus:border-acc';
  const save = async () => {
    setErr('');
    if (!f.name.trim()) return setErr('請輸入課程名稱');
    if (!(+f.minutes > 0)) return setErr('請輸入上課時間');
    if (f.date > today) return setErr('不能記錄還沒到的日期');
    setBusy(true);
    try {
      await onLog(f.date, { id: rid(), classId: f.classId, name: f.name.trim().slice(0, 40), cat: f.cat, intensity: f.intensity, minutes: +f.minutes, kcal: Math.max(0, Math.round(+kcal || 0)),
        coach: f.coach, studio: f.studio, time: f.time, note: f.note.trim().slice(0, 80), ts: Date.now() }, { checkin: f.syncCk ? muscles : null, exercise: f.syncEx });
      onClose();
    } catch (x) { setErr('儲存失敗：' + (x && x.message ? x.message : '請稍後再試')); }
    setBusy(false);
  };
  return (
    <Modal open={open} onClose={onClose} title={entry ? '記錄這堂團課' : '手動新增團課'}>
      <div className="grid gap-3">
        {entry ? (
          <div className="rounded-xl bg-bg border border-line p-3">
            <b className="text-lg">{f.name}</b>
            <p className="text-sm text-mute">{f.time}・{f.coach}・{SNAME[f.studio]}・<span style={{ color: ICOLOR[f.intensity].c }} className="font-semibold">{ICOLOR[f.intensity].l}</span></p>
          </div>
        ) : (<>
          <label className="text-xs text-mute">課程名稱<input className={inp} value={f.name} onChange={e => set('name', e.target.value)} placeholder="例如：BODYCOMBAT、其他館的瑜珈" /></label>
          <div><p className="text-xs text-mute mb-1">類型</p>
            <div className="flex flex-wrap gap-1.5">{CLASS_CATS.map(c => <button key={c.k} type="button" onClick={() => set('cat', c.k)} className={`h-9 px-3 rounded-full text-sm font-semibold border ${f.cat === c.k ? 'bg-acc text-onacc border-acc' : 'border-line text-mute'}`}>{c.l}</button>)}</div></div>
          <div><p className="text-xs text-mute mb-1">強度</p>
            <div className="grid grid-cols-4 p-1 rounded-xl bg-bg border border-line">{INTENSITY.map(i => <button key={i.k} type="button" onClick={() => set('intensity', i.k)} className={`h-9 rounded-lg text-[13px] font-semibold ${f.intensity === i.k ? 'bg-acc text-onacc' : 'text-mute'}`}>{i.l.replace('／初階', '')}</button>)}</div></div>
        </>)}
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-mute">日期<input className={inp} type="date" max={today} value={f.date} onChange={e => set('date', e.target.value)} /></label>
          <label className="text-xs text-mute">時間（分鐘）<input className={inp} type="number" inputMode="numeric" min="1" value={f.minutes} onChange={e => { set('minutes', e.target.value); set('kcal', null); }} /></label>
        </div>
        <label className="text-xs text-mute">備註（選填）<input className={inp} value={f.note} maxLength={80} onChange={e => set('note', e.target.value)} placeholder="例如：今天流好多汗、第一次上" /></label>
        <label className="flex items-start gap-3 p-3 rounded-xl border border-line bg-bg cursor-pointer">
          <input type="checkbox" className="mt-0.5 w-5 h-5 accent-[rgb(var(--acc))]" checked={f.syncCk} onChange={e => set('syncCk', e.target.checked)} />
          <span className="text-sm"><b className="block">同時幫這天打卡</b><span className="text-xs text-mute">加入肌群：{muscles.map(k => GMAP[k].l).join('、')}（已打卡的會合併）</span></span>
        </label>
        <label className="flex items-start gap-3 p-3 rounded-xl border border-line bg-bg cursor-pointer">
          <input type="checkbox" className="mt-0.5 w-5 h-5 accent-[rgb(var(--acc))]" checked={f.syncEx} onChange={e => set('syncEx', e.target.checked)} />
          <span className="text-sm flex-1"><b className="block">同時記到食物分析的運動消耗</b>
            <span className="flex items-center gap-2 mt-1 text-xs text-mute">約
              <input className="w-20 h-9 rounded-lg bg-panel border border-line px-2 text-base text-ink tabular-nums" type="number" inputMode="numeric" min="0" value={kcal} onChange={e => set('kcal', e.target.value)} aria-label="消耗熱量" />
              kcal（以體重 {w} kg 估算，可修改）</span></span>
        </label>
        {err && <p role="alert" className="text-sm font-semibold text-[#e5484d]">{err}</p>}
        <button onClick={save} disabled={busy} className="h-12 rounded-2xl bg-acc text-onacc font-bold hover:brightness-110 disabled:opacity-60">{busy ? '儲存中…' : '記錄上課'}</button>
      </div>
    </Modal>
  );
}
