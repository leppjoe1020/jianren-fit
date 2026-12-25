/* 團課：課表、分類、上課紀錄（可同步打卡與運動消耗） */
import React, { useState, useEffect } from 'react';
import { rid } from '../lib/storage.js';
import { GYM, TABLE_NOTE, STUDIOS, INTENSITY, CLASS_CATS, classKcal } from '../data/classes.js';
import { tableFor, latestBefore, monthOf, monthLabel, shiftMonth } from '../lib/timetable.js';
import { TimetableModal } from '../components/TimetableModal.jsx';
import { dkey, weekStart, DAYL, todayIdx, hm, toMin } from '../lib/date.js';
import { GMAP } from '../lib/plan.js';
import { r1 } from '../lib/food.js';
import { Icon, Modal } from '../components/ui.jsx';

export const ICOLOR = Object.fromEntries(INTENSITY.map(i => [i.k, i]));
export const CCAT = Object.fromEntries(CLASS_CATS.map(c => [c.k, c]));
export const SNAME = Object.fromEntries(STUDIOS.map(x => [x.k, x.l]));

export function ClassPage({ user, classLog, onLog, onDelete, onNeedLogin, tables, onSaveTable, isAdmin, isLocal }) {
  const now = new Date(), today = dkey(now), ti = todayIdx(), ws = weekStart(now);
  const [day, setDay] = useState(ti), [studio, setStudio] = useState('all'), [cat, setCat] = useState('all');
  const [entry, setEntry] = useState(null), [open, setOpen] = useState(false);
  const dateOf = i => { const x = new Date(ws); x.setDate(ws.getDate() + i); return x; };
  const selDate = dkey(dateOf(day));
  /* 每一天用它自己月份的課表：跨月的那一週，1 號以後就看新的月份；沒有就說沒有，不拿舊的頂替 */
  const [old, setOld] = useState(false), [upd, setUpd] = useState(false);
  const month = monthOf(selDate), table = tableFor(month, tables), prev = latestBefore(month, tables), using = table || (old ? prev : null);
  const classesOn = i => { const t = tableFor(monthOf(dkey(dateOf(i))), tables) || (old ? latestBefore(monthOf(dkey(dateOf(i))), tables) : null); return t ? t.classes.filter(c => c.day === i) : null; };
  const nowMonth = monthOf(today), nextMonth = shiftMonth(nowMonth, 1), left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
  const needMonth = !tableFor(nowMonth, tables) ? nowMonth : left <= 7 && !tableFor(nextMonth, tables) ? nextMonth : null;
  const list = (using ? using.classes : []).filter(c => c.day === day && (studio === 'all' || c.studio === studio) && (cat === 'all' || c.cat === cat)).sort((a, b) => a.start.localeCompare(b.start));
  const logged = (classLog[selDate] && classLog[selDate].items) || [];
  const nowMin = hm(now), nextId = day === ti ? (list.find(c => toMin(c.end) > nowMin) || {}).id : null;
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
    <button key={label} onClick={onClick} className={`shrink-0 h-9 px-3.5 rounded-full text-sm font-semibold border inline-flex items-center gap-1.5 ${on ? 'bg-acc text-onacc border-acc' : 'border-line text-mute hover:text-ink bg-panel'}`}>
      {dot && <i className="w-2 h-2 rounded-full" style={{ background: dot }} />}{label}</button>);
  return (
    <div className="grid gap-5">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-d text-acct font-bold tracking-wide">GROUP CLASS</p>
          <h1 className="font-d text-4xl sm:text-5xl font-extrabold leading-none mt-1">團課</h1>
          <p className="mt-2 text-sm text-mute">{GYM}・{table ? `${monthLabel(month)}課表（${TABLE_NOTE}）` : `${monthLabel(month)}課表尚未更新`}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => start(null)} className="h-11 px-4 rounded-xl border border-line font-semibold flex items-center gap-1.5 hover:border-acc/60"><Icon n="plus" size={16} />手動新增上課紀錄</button>
          <button onClick={() => setUpd(true)} className="h-11 px-4 rounded-xl border border-line font-semibold flex items-center gap-1.5 hover:border-acc/60"><Icon n="pencil" size={15} />更新課表</button>
        </div>
      </section>

      {needMonth && <section className={`rounded-2xl border p-4 sm:p-5 ${needMonth === nowMonth ? 'border-[#d99a2b] bg-[#ffb020]/10' : 'border-line bg-panel'}`} role="status">
        <p className="font-bold">{needMonth === nowMonth ? `${monthLabel(needMonth)}課表尚未更新` : `還沒有 ${monthLabel(needMonth)}的課表`}</p>
        <p className="mt-1 text-sm text-ink/85 leading-relaxed">{needMonth === nowMonth ? `目前最新的是${prev ? ` ${monthLabel(prev.month)}` : '更早的月份'}，時間和教練可能已經換了，去之前請先看館方公告。` : '館方通常在月底最後幾天到 1 號公布。拿到之後按「更新課表」貼上就好。'}</p>
        <button onClick={() => setUpd(true)} className="mt-3 h-11 px-4 rounded-xl bg-acc text-onacc font-bold">更新 {monthLabel(needMonth)}課表</button>
      </section>}

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[['本週上課', `${thisWeek.length} 堂`], ['本月上課', `${thisMonth.length} 堂`], ['本月時數', `${hours} 小時`], ['本月最常上', fav ? fav[0] : '—']].map(([a, b]) => (
          <div key={a} className="rounded-2xl border border-line bg-panel p-4"><dt className="text-xs text-mute">{a}</dt><dd className="mt-1 font-d text-2xl font-bold leading-tight truncate">{b}</dd></div>))}
      </dl>

      <section className="rounded-2xl border border-line bg-panel p-4 sm:p-6">
        <div className="flex items-baseline justify-between gap-3 mb-3">
          <h2 className="text-xl font-bold">本週課表</h2>
          <div className="hidden sm:flex flex-wrap gap-x-3 gap-y-1 text-xs text-mute">{INTENSITY.map(i => <span key={i.k} className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm" style={{ background: i.c }} />{i.l}</span>)}</div>
        </div>
        <ol className="grid grid-cols-7 gap-1.5" aria-label="選擇星期">
          {DAYL.map((l, i) => { const on = i === day, cs = classesOn(i), n = cs ? cs.length : null; return (
            <li key={l}><button onClick={() => setDay(i)} aria-pressed={on} className={`w-full h-16 rounded-2xl border flex flex-col items-center justify-center ${on ? 'bg-ink text-bg border-ink' : 'bg-bg border-line hover:border-acc/60'} ${i === ti && !on ? 'ring-2 ring-acc/50' : ''}`}>
              <span className={`text-[11px] font-semibold whitespace-nowrap ${on ? 'opacity-80' : 'text-mute'}`}>{l.slice(1)}{i === ti && <span className="hidden sm:inline">・今天</span>}</span>
              <span className="font-d text-xl font-bold leading-none">{dateOf(i).getDate()}</span>
              <span className={`text-[10px] ${on ? 'opacity-70' : 'text-mute'}`}>{n == null ? '未更新' : `${n} 堂`}</span>
            </button></li>); })}
        </ol>
        <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
          {chip(studio === 'all', '全部教室', () => setStudio('all'))}
          {STUDIOS.map(x => chip(studio === x.k, x.l, () => setStudio(x.k)))}
        </div>
        <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
          {chip(cat === 'all', '全部類型', () => setCat('all'))}
          {CLASS_CATS.map(c => chip(cat === c.k, c.l, () => setCat(c.k)))}
        </div>
        {!table && (
          <div className="mt-4 rounded-xl border border-dashed border-[#d99a2b] bg-bg p-4 text-sm leading-relaxed">
            <p className="font-bold text-base">{+month.slice(5)} 月課表尚未更新</p>
            <p className="mt-1 text-mute">這一天還沒有正式課表，所以不顯示課程。{old && prev ? `下面是 ${monthLabel(prev.month)}的舊課表，只供參考。` : ''}上過的課仍然可以用「手動新增上課紀錄」記下來。</p>
            {prev && <button onClick={() => setOld(o => !o)} className="mt-2 h-10 px-3 rounded-xl border border-line bg-panel font-semibold">{old ? '收起舊課表' : `看 ${+prev.month.slice(5)} 月的舊課表（僅供參考）`}</button>}
          </div>)}
        {list.length ? (
          <ul className={`mt-4 grid gap-2 ${table ? '' : 'opacity-75'}`}>
            {list.map(c => {
              const done = logged.some(x => x.classId === c.id), future = selDate > today, isNext = c.id === nextId;
              const live = day === ti && toMin(c.start) <= nowMin && nowMin < toMin(c.end);
              return (
                <li key={c.id} className={`relative grid grid-cols-[58px_minmax(0,1fr)_auto] gap-3 items-center p-3 pl-4 rounded-xl border bg-bg ${isNext ? 'border-acc' : 'border-line'}`}>
                  <span className="absolute left-0 top-2 bottom-2 w-1.5 rounded-r-full" style={{ background: ICOLOR[c.intensity].c }} aria-hidden="true" />
                  <span className="leading-tight"><b className="font-d text-lg tabular-nums">{c.start}</b><span className="block text-xs text-mute tabular-nums">{c.end}</span></span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <b className="text-[15px] leading-snug">{c.en}</b>{c.zh && <span className="text-[15px]">{c.zh}</span>}
                      {!table && <span className="text-[11px] font-bold px-1.5 rounded border border-[#d99a2b] text-[#9a5b00]">{+using.month.slice(5)} 月舊課表</span>}
                      {live && <span className="text-[11px] font-bold px-1.5 rounded bg-[#e5484d] text-white">上課中</span>}
                      {isNext && !live && <span className="text-[11px] font-bold px-1.5 rounded bg-acc text-onacc">下一堂</span>}
                    </span>
                    <span className="block text-xs text-mute mt-0.5">{c.coach}・{SNAME[c.studio]}{c.cap ? `・上限 ${c.cap} 人` : ''}・<span style={{ color: ICOLOR[c.intensity].c }} className="font-semibold">{ICOLOR[c.intensity].l}</span>・{CCAT[c.cat].l}</span>
                  </span>
                  {done ? <span className="h-10 px-3 rounded-xl bg-acc/15 text-acct text-sm font-bold inline-flex items-center gap-1"><Icon n="check" size={15} />已記錄</span>
                    : <button onClick={() => (user ? start(c) : onNeedLogin())} disabled={future} className="h-10 px-3 rounded-xl bg-acc text-onacc text-sm font-bold whitespace-nowrap disabled:opacity-35 disabled:bg-panel2 disabled:text-mute">{future ? '未開始' : '我上了'}</button>}
                </li>);
            })}
          </ul>
        ) : using ? <p className="mt-6 py-6 text-center text-sm text-mute">這天沒有符合條件的課程。</p> : null}
      </section>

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
            const n = ((table || tableFor(nowMonth, tables) || prev || { classes: [] }).classes).filter(x => x.cat === c.k).length;
            return (
              <button key={c.k} onClick={() => { setCat(c.k); setStudio('all'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="text-left rounded-xl border border-line bg-bg p-4 hover:border-acc/60">
                <div className="flex items-baseline justify-between gap-2"><b className="text-base">{c.l}</b><span className="text-xs text-mute">每週 {n} 堂</span></div>
                <p className="mt-1 text-sm text-ink/85 leading-relaxed">{c.d}</p>
                <p className="mt-2 text-xs text-mute leading-relaxed">{c.eg}</p>
                <p className="mt-2 text-sm"><span className="text-mute">約</span> <b className="font-d text-lg">{classKcal(c.k, 'mid', 50, w)}</b> <span className="text-mute">kcal／50 分鐘</span></p>
              </button>);
          })}
        </div>
      </section>

      <TimetableModal open={upd} onClose={() => setUpd(false)} tables={tables} thisMonth={nowMonth} startMonth={needMonth || nowMonth} onSave={onSaveTable} user={user} isAdmin={isAdmin} isLocal={isLocal} />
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
