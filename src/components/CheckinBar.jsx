/* 每日打卡欄與今日營養 */
import React, { useState, useEffect } from 'react';
import { GROUPS } from '../data.js';
import { dkey, weekStart, DAYK, DAYL, todayIdx, WEEK_DAYS } from '../lib/date.js';
import { GMAP } from '../lib/plan.js';
import { sumDay, exKcal, pct } from '../lib/food.js';
import { Icon, Chip } from './ui.jsx';
import { HeroBoard } from './Board.jsx';

export const MOODS = ['重量突破', '狀態極佳', '泵感十足', '普通', '有點疲勞', '睡眠不足'];
export function CheckinBar({ user, checkins, schedule, onSave, onOpenCal, onNeedLogin, onSettings, board, boardState, onOpenBoard, todayFood, onFood }) {
  const today = new Date(), tk = dkey(today), rec = checkins[tk];
  const [sel, setSel] = useState([]); const [note, setNote] = useState('');
  useEffect(() => { setSel(rec ? rec.muscles : []); setNote(rec ? rec.note : ''); }, [user && user.uid, rec && rec.updatedAt]);
  const ws = weekStart(today);
  const week = DAYK.map((d, i) => { const x = new Date(ws); x.setDate(ws.getDate() + i); const k = dkey(x); return { k, d: x.getDate(), done: !!checkins[k], today: k === tk, plan: (schedule.days[d] || []).length > 0 }; });
  const done = week.filter(w => w.done).length, goal = WEEK_DAYS;
  const plan = schedule.days[DAYK[todayIdx()]] || [];
  const toggle = k => setSel(s => s.includes(k) ? s.filter(x => x !== k) : [...s, k]);
  const submit = () => { if (!user) return onNeedLogin(); if (!sel.length) return; onSave(tk, { muscles: sel, note: note.trim() }); };
  return (
    <section className="border-b border-line bg-gradient-to-b from-panel to-bg">
      <div className="mx-auto max-w-6xl px-4 py-5 grid gap-5 md:grid-cols-2 lg:grid-cols-[minmax(0,250px)_minmax(0,1fr)_minmax(0,260px)]">
        <div className="order-1">
          <p className="text-mute text-sm">今日打卡</p>
          <p className="font-d text-5xl font-extrabold leading-none mt-1">{today.getMonth() + 1}/{today.getDate()}<span className="text-2xl text-mute ml-2">{DAYL[todayIdx()]}</span></p>
          <div className="mt-4 flex items-baseline justify-between text-sm">
            <span>本週已練 <b className="text-acct text-lg">{done}</b> / {goal} 天</span>
            <span className="text-mute">{Math.min(100, Math.round(done / goal * 100))}%</span>
          </div>
          <div className="mt-2 h-2.5 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full bg-acc transition-all duration-500" style={{ width: Math.min(100, done / goal * 100) + '%' }} /></div>
          <ol className="mt-3 grid grid-cols-7 gap-1.5" aria-label="本週打卡狀態">
            {week.map((w, i) => (
              <li key={w.k} className={`h-9 rounded-lg grid place-items-center text-xs font-semibold border ${w.done ? 'bg-acc text-onacc border-acc' : w.plan ? 'border-line text-ink' : 'border-dashed border-line text-mute'} ${w.today ? 'ring-2 ring-acc/50 ring-offset-2 ring-offset-bg' : ''}`}
                title={`${DAYL[i]}${w.done ? '：已打卡' : w.plan ? '：有排課' : '：休息日'}`}>{DAYL[i].slice(1)}</li>
            ))}
          </ol>
          <NutritionMini user={user} day={todayFood} onSettings={onSettings} onNeedLogin={onNeedLogin} onFood={onFood} />
        </div>
        <div className="order-2 md:order-3 md:col-span-2 lg:order-2 lg:col-span-1 rounded-2xl border border-line bg-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-bold flex items-center gap-2"><Icon n="flame" className="text-acct" />今日完成肌群
              {rec && <span className="text-xs font-semibold text-acct border border-acc/40 rounded-full px-2 py-0.5">已打卡</span>}</h2>
            {plan.length > 0 && <button onClick={() => setSel(plan)} className="text-sm text-acct hover:underline">帶入今日課表（{plan.map(k => GMAP[k].l).join('＋')}）</button>}
          </div>
          <div className="flex flex-wrap gap-2">{GROUPS.map(g => <Chip key={g.k} g={g} on={sel.includes(g.k)} onClick={() => toggle(g.k)} small />)}</div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {MOODS.map(m => <button key={m} onClick={() => setNote(n => n.includes(m) ? n : (n ? n + '、' : '') + m)} className="h-8 px-2.5 rounded-md text-[13px] text-mute border border-line hover:text-ink hover:border-mute">＋{m}</button>)}
          </div>
          <div className="mt-3 flex flex-col sm:flex-row gap-2">
            <input value={note} onChange={e => setNote(e.target.value)} maxLength={120} placeholder="備註／今日狀態，例如：臥推 80kg 突破、狀態極佳"
              className="w-full sm:flex-1 h-11 rounded-xl bg-bg border border-line px-3 text-base placeholder:text-mute/70 focus:outline-none focus:border-acc" />
            <div className="flex gap-2">
              <button onClick={submit} disabled={user && !sel.length}
                className="flex-1 sm:flex-none h-11 px-5 rounded-xl bg-acc text-onacc font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 hover:brightness-110">
                <Icon n="check" size={18} />{!user ? '登入後打卡' : rec ? '更新打卡' : '完成打卡'}
              </button>
              <button onClick={user ? onOpenCal : onNeedLogin} className="h-11 px-4 rounded-xl border border-line font-semibold flex items-center gap-1.5 hover:border-acc/60" aria-label="查看歷史痕跡">
                <Icon n="history" size={18} /><span className="hidden md:inline">歷史痕跡</span>
              </button>
            </div>
          </div>
        </div>
        <HeroBoard className="order-3 md:order-2 lg:order-3" user={user} board={board} state={boardState} onOpenAll={onOpenBoard} onNeedLogin={onNeedLogin} />
      </div>
    </section>
  );
}

export function NutritionMini({ user, day, onSettings, onNeedLogin, onFood }) {
  const n = user && user.nutrition;
  if (!n) return (
    <button onClick={user ? onSettings : onNeedLogin} className="mt-4 w-full flex items-center gap-3 p-3 rounded-xl border border-dashed border-line text-left hover:border-acc/60">
      <Icon n="utensils" size={18} className="text-acct shrink-0" />
      <span className="text-sm"><b className="block">設定每日營養目標</b><span className="text-mute text-xs">填寫身體數據，自動算出 TDEE 與三大營養素</span></span>
    </button>
  );
  const sum = sumDay(day), bonus = user.countExercise !== false ? exKcal(day) : 0, target = n.kcal + bonus;
  const items = [['蛋白質', sum.protein, n.protein], ['碳水', sum.carbs, n.carbs], ['脂肪', sum.fat, n.fat]];
  return (
    <div className="mt-4 rounded-xl border border-line bg-panel p-3">
      <div className="flex items-baseline justify-between">
        <p className="text-xs text-mute flex items-center gap-1"><Icon n="utensils" size={13} />今日營養</p>
        <button onClick={onFood} className="text-xs text-acct font-semibold hover:underline">記錄飲食 →</button>
      </div>
      <p className="mt-1 font-d text-2xl font-bold leading-none tabular-nums">{Math.round(sum.kcal)}<span className="text-sm text-mute font-s"> / {target} kcal</span></p>
      <div className="mt-1.5 h-1.5 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full bg-acc" style={{ width: pct(sum.kcal, target) + '%' }} /></div>
      <dl className="mt-2 grid grid-cols-3 gap-1.5 text-center">
        {items.map(([l, v, t]) => <div key={l} className="rounded-lg bg-bg border border-line py-1.5"><dt className="text-[11px] text-mute">{l}</dt><dd className="font-d text-[15px] font-bold tabular-nums leading-tight">{Math.round(v)}<span className="text-[11px] text-mute font-s">/{t}g</span></dd></div>)}
      </dl>
    </div>
  );
}
