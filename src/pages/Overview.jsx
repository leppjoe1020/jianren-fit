/* 總覽與週課表 */
import React, { useState } from 'react';
import { GROUPS, TEMPLATES, FOCUS } from '../data.js';
import { DAYK, DAYL, todayIdx } from '../lib/date.js';
import { GMAP, BIG, fromTemplate } from '../lib/plan.js';
import { Icon, Chip } from '../components/ui.jsx';

export function Overview({ gender, schedule, setSchedule, isTemplate, go }) {
  const F = FOCUS[gender], [n, setN] = useState(5), T = TEMPLATES[gender][n], ti = todayIdx();
  const todayPlan = schedule.days[DAYK[ti]] || [];
  const toggle = (d, k) => setSchedule(s => { const cur = s.days[d] || []; return { ...s, template: null, days: { ...s.days, [d]: cur.includes(k) ? cur.filter(x => x !== k) : [...cur, k] } }; });
  const setNote = (d, v) => setSchedule(s => ({ ...s, notes: { ...s.notes, [d]: v } }));
  const warns = [];
  DAYK.forEach((d, i) => { const nx = DAYK[(i + 1) % 7], both = (schedule.days[d] || []).filter(k => BIG.includes(k) && (schedule.days[nx] || []).includes(k)); if (both.length) warns.push(`${DAYL[i]} → ${DAYL[(i + 1) % 7]}：${both.map(k => GMAP[k].l).join('、')} 連續兩天訓練，建議間隔 48 小時。`); });
  // 壺鈴（髖部爆發）與下肢大重量日排在連續兩天：後側鏈恢復不足
  DAYK.forEach((d, i) => { const nx = DAYK[(i + 1) % 7], A = schedule.days[d] || [], B = schedule.days[nx] || [];
    if ((A.includes('legs') && B.includes('kettlebell')) || (A.includes('kettlebell') && B.includes('legs'))) warns.push(`${DAYL[i]} → ${DAYL[(i + 1) % 7]}：腿部大重量日與壺鈴（擺盪、上搏都靠臀腿後側爆發）連續兩天，建議錯開，或把壺鈴那天改成輕重量技術日（光環繞頭、土耳其起立）。`); });
  const freq = GROUPS.map(g => ({ ...g, c: DAYK.filter(d => (schedule.days[d] || []).includes(g.k)).length }));
  const vmax = 20;
  return (
    <div className="grid gap-6">
      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-line bg-panel p-5 sm:p-7 relative overflow-hidden">
          <p className="font-d text-acct font-bold tracking-wide">WEEKLY OVERVIEW</p>
          <h1 className="font-d text-4xl sm:text-5xl font-extrabold leading-none mt-1">{F.title}</h1>
          <ul className="mt-4 grid gap-1.5 text-ink/85">{F.points.map(p => <li key={p} className="flex gap-2"><Icon n="check" size={16} className="text-acct mt-1 shrink-0" />{p}</li>)}</ul>
          <dl className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {F.stats.map(([a, b]) => <div key={a} className="rounded-xl bg-bg border border-line p-3"><dt className="text-xs text-mute">{a}</dt><dd className="font-d text-2xl font-bold text-acct whitespace-nowrap">{b}</dd></div>)}
          </dl>
        </div>
        <div className="rounded-2xl border border-acc/40 bg-acc/[0.07] p-5 sm:p-7 flex flex-col">
          <p className="text-sm text-mute">今天 {DAYL[ti]} 的課表</p>
          <p className="font-d text-3xl sm:text-4xl font-extrabold mt-1">{todayPlan.length ? (schedule.notes[DAYK[ti]] || todayPlan.map(k => GMAP[k].l).join('＋')) : '休息日'}</p>
          <p className="text-sm text-mute mt-2">{todayPlan.length ? '點下方肌群直接看菜單與動作示範：' : '讓肌肉修復也是訓練的一部分。可以做 20–30 分鐘爬坡走或伸展。'}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {todayPlan.map(k => <button key={k} onClick={() => go(k)} className="h-10 px-4 rounded-full bg-acc text-onacc font-bold flex items-center gap-1.5 hover:brightness-110">{GMAP[k].l}<Icon n="right" size={16} /></button>)}
          </div>
          <div className="mt-auto pt-5 text-sm text-mute leading-relaxed">
            <p><b className="text-ink">RPE</b>：10 = 力竭；9 = 還能做 1 下；8 = 還能做 2 下；7 = 還能做 3 下。</p>
            <p className="mt-1"><b className="text-ink">雙重漸進</b>：每組都做到次數上限後，下次加重 2.5–5%（下肢 5–10%）；每 4–6 週安排一次組數減 40% 的減量週。</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-panel p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h2 className="text-2xl font-bold">建議分化：{T.name}</h2>
            <p className="text-sm text-mute mt-1">依{gender === 'female' ? '女生版（臀腿優先）' : '男生版（上肢優先）'}設計，可一鍵套用到下方排程器再自由調整。</p>
          </div>
          <div className="flex gap-2">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-bg border border-line">
              {[4, 5].map(x => <button key={x} onClick={() => setN(x)} className={`h-9 px-4 rounded-lg text-sm font-semibold ${n === x ? 'bg-panel2 text-ink' : 'text-mute'}`}>每週 {x} 練</button>)}
            </div>
            <button onClick={() => setSchedule(fromTemplate(gender, n))} className="h-11 px-4 rounded-xl bg-acc text-onacc font-bold hover:brightness-110">套用</button>
          </div>
        </div>
        <ol className="grid gap-2 sm:grid-cols-7">
          {T.days.map((ks, i) => (
            <li key={i} className={`rounded-xl border p-3 ${ks.length && !ks.every(k => k === 'cardio') ? 'border-line bg-bg' : 'border-dashed border-line'} ${i === ti ? 'ring-1 ring-acc/60' : ''}`}>
              <p className="text-xs text-mute">{DAYL[i]}</p>
              <p className="font-semibold mt-1 leading-snug">{T.notes[i]}</p>
              <div className="mt-2 flex flex-wrap gap-1">{ks.map(k => <i key={k} className="w-2 h-2 rounded-full" style={{ background: GMAP[k].c }} title={GMAP[k].l} />)}</div>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-2xl border border-line bg-panel p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h2 className="text-2xl font-bold">我的課表排程器</h2>
            <p className="text-sm text-mute mt-1">{isTemplate ? '目前使用建議範本；點選肌群即可改成自己的排程，變更會自動儲存。' : '自訂排程（已自動儲存）。'}</p>
          </div>
          <button onClick={() => setSchedule({ template: null, days: Object.fromEntries(DAYK.map(d => [d, []])), notes: Object.fromEntries(DAYK.map(d => [d, ''])) })}
            className="h-10 px-3 rounded-xl border border-line text-sm flex items-center gap-1.5 hover:border-acc/60"><Icon n="reset" size={15} />清空</button>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {DAYK.map((d, i) => (
            <div key={d} className={`rounded-xl border bg-bg p-3 ${i === ti ? 'border-acc/60' : 'border-line'}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold">{DAYL[i]}{i === ti && <span className="ml-2 text-xs text-acct">今天</span>}</p>
                <span className="text-xs text-mute">{(schedule.days[d] || []).length ? (schedule.days[d] || []).length + ' 個肌群' : '休息'}</span>
              </div>
              <input value={schedule.notes[d] || ''} onChange={e => setNote(d, e.target.value)} placeholder="主題，例如：胸＋三頭" aria-label={`${DAYL[i]}主題`}
                className="mt-2 w-full h-10 rounded-lg bg-panel border border-line px-3 text-base focus:outline-none focus:border-acc" />
              <div className="mt-2 flex flex-wrap gap-1.5">{GROUPS.map(g => <Chip key={g.k} g={g} small on={(schedule.days[d] || []).includes(g.k)} onClick={() => toggle(d, g.k)} />)}</div>
            </div>
          ))}
          <div className="rounded-xl border border-line bg-bg p-3">
            <p className="font-bold mb-2">每週訓練頻率</p>
            <div className="grid gap-1.5">
              {freq.map(g => (
                <div key={g.k} className="grid grid-cols-[64px_minmax(0,1fr)_28px] items-center gap-2 text-sm">
                  <span>{g.l}</span><span className="h-2 rounded-full bg-line overflow-hidden"><span className="block h-full rounded-full" style={{ width: g.c / 3 * 100 + '%', maxWidth: '100%', background: g.c >= 2 ? 'rgb(var(--acc))' : 'rgb(var(--mute))' }} /></span>
                  <span className="text-right font-d font-bold">{g.c}×</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        {warns.length > 0 && <div className="mt-4 rounded-xl border border-[#ffb020]/40 bg-[#ffb020]/10 p-3 text-sm grid gap-1">{warns.map(w => <p key={w} className="flex gap-2"><Icon n="alert" size={16} className="text-[#ffb020] shrink-0 mt-0.5" />{w}</p>)}</div>}
      </section>

      <section className="rounded-2xl border border-line bg-panel p-5 sm:p-7">
        <h2 className="text-2xl font-bold">每週建議訓練量</h2>
        <p className="text-sm text-mute mt-1 mb-4">每個肌群每週的「有效組數」（RPE 7 以上）。新手從下限開始，連續 2 週恢復良好再往上加。</p>
        <div className="grid gap-2.5 max-w-3xl">
          {F.volume.map(([l, a, b]) => (
            <div key={l} className="grid grid-cols-[96px_minmax(0,1fr)_64px] items-center gap-3 text-sm">
              <span>{l}</span>
              <span className="relative h-3 rounded-full bg-line"><span className="absolute inset-y-0 rounded-full bg-acc" style={{ left: a / vmax * 100 + '%', width: (b - a) / vmax * 100 + '%' }} /><span className="absolute inset-y-0 left-0 rounded-l-full bg-acc/25" style={{ width: a / vmax * 100 + '%' }} /></span>
              <span className="text-right font-d font-bold whitespace-nowrap">{a}–{b} 組</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
