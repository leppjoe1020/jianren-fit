/* 首頁第一張卡：今天練什麼、幾公斤、幾下、為什麼 */
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { EX } from '../data.js';
import { coach as runCoach, META, MUSCLES, RULES } from '../engine/index.js';
import { alternatives } from '../engine/planner.js';
import { dkey, DAYL } from '../lib/date.js';
import { GMAP } from '../lib/plan.js';
import { Icon, Modal } from './ui.jsx';
import { SetLogger } from './SetLogger.jsx';
import { listDrafts, dropDraft, draftEntry } from '../lib/draft.js';
import { WhyModal } from './WhyModal.jsx';

const BADGE = { up: ['加重', 'bg-acc text-onacc'], reps: ['加次數', 'bg-acc/20 text-acct'], hold: ['維持', 'bg-panel2 text-ink'], down: ['退一級', 'bg-panel2 text-ink'], deload: ['減量', 'bg-panel2 text-ink'],
  return: ['找回手感', 'bg-panel2 text-ink'], start: ['參考重量', 'border border-dashed border-mute/60 text-mute'], harder: ['放慢做', 'bg-acc/20 text-acct'], swap: ['建議換', 'bg-panel2 text-ink'] };
export const REGIONS = [['neck', '脖子'], ['shoulder', '肩膀'], ['elbow', '手肘'], ['wrist', '手腕'], ['lowback', '下背'], ['hip', '髖部'], ['knee', '膝蓋'], ['ankle', '腳踝']];
const REDFLAGS = ['胸悶、胸痛或壓迫感', '頭暈、快昏倒', '喘不過氣、心跳亂跳', '尿液變成茶色', '肌肉劇痛、腫脹或突然沒力'];
const RL = Object.fromEntries(REGIONS);
const seg = (val, opts, on, label) => (
  <div role="group" aria-label={label} className="grid p-1 rounded-xl bg-bg border border-line" style={{ gridTemplateColumns: `repeat(${opts.length}, minmax(0,1fr))` }}>
    {opts.map(([k, l]) => <button key={k} type="button" onClick={() => on(k)} aria-pressed={val === k} className={`h-10 px-1 rounded-lg text-sm font-semibold whitespace-nowrap ${val === k ? 'bg-acc text-onacc' : 'text-mute hover:text-ink'}`}>{l}</button>)}
  </div>);

export function safeCoach(input) { try { return runCoach(input); } catch (e) { console.warn('coach', e); return null; } }

/* 紀錄還沒讀完或讀失敗時：不拿空白資料開處方 */
export function TodayWait({ failed, onRetry }) {
  return (
    <section className="rounded-2xl border border-line bg-panel p-5 sm:p-7 min-h-[320px]" aria-label="今日處方" aria-busy={!failed}>
      {failed ? (<><h1 className="font-d text-3xl font-extrabold">紀錄沒讀到</h1><p className="mt-2 text-[15px] leading-relaxed">可能是網路不穩。沒有你的紀錄就沒辦法算重量，所以先不開處方；你的資料還在，沒有被改動。</p><button onClick={onRetry} className="mt-4 h-11 px-4 rounded-xl bg-acc text-onacc font-bold">再讀一次</button></>)
        : (<><p className="text-sm text-mute">正在讀取你的紀錄…</p><div className="mt-3 h-11 w-48 rounded-xl bg-panel2" /><div className="mt-6 grid gap-3">{[1, 2, 3].map(i => <div key={i} className="h-16 rounded-xl bg-panel2/70" />)}</div></>)}
    </section>);
}

export function TodayCard({ input, prefs, setPrefs, logs, checkins, user, onLog, onDelLog, onFinish, onNeedLogin, go, onDays, planDays, classTips = [], owner = 'local' }) {
  const today = input.today, p = useMemo(() => safeCoach(input), [input]);
  const [openId, setOpenId] = useState(() => (listDrafts(owner).find(d => d.date === today) || {}).id || null), [swapFor, setSwapFor] = useState(null), [why, setWhy] = useState(false), [pain, setPain] = useState(false), [more, setMore] = useState(false);
  const listRef = useRef(null);
  const day0 = useRef(today); useEffect(() => { if (day0.current !== today) { day0.current = today; setOpenId(null); } }, [today]);
  if (!p) return <section className="rounded-2xl border border-line bg-panel p-6"><h1 className="text-xl font-bold">今天的處方暫時算不出來</h1><p className="mt-1 text-sm text-mute">打卡、紀錄與各肌群的菜單都照常可用；重新整理後再試一次。</p></section>;
  const day = input.day || {}, setDay = patch => setPrefs(c => ({ ...c, day: { ...(c.day && c.day.date === today ? c.day : {}), date: today, ...patch } }));
  const todayLog = id => (logs[id] || []).find(e => e.date === today);
  const work = p.items.filter(i => !i.warm), nDone = work.filter(i => todayLog(i.id)).length;
  const loggedAny = Object.keys(logs).filter(id => META[id] && todayLog(id)), checked = checkins[today];
  const d = new Date(today + 'T12:00:00'), wd = DAYL[(d.getDay() + 6) % 7];
  const used = [...new Set([...p.why.map(w => w.rule), ...p.items.map(i => i.rule)])];
  const isNew = !prefs.asked && p.S.totalStrength < 3;
  const save = (it, e) => onLog(it.id, { date: today, ...e, ...(p.deload || p.energy === 'low' ? { light: true } : {}) }).then(() => { const rest = work.filter(i => i.id !== it.id && !todayLog(i.id)); setOpenId(rest.length ? rest[0].id : null); });
  const finish = async () => {
    if (!user) return onNeedLogin(); const extra = [];
    try { for (const d of listDrafts(owner)) { const e = d.date === today && META[d.id] && draftEntry(d); if (e) { await onLog(d.id, { date: today, ...e }); dropDraft(owner, today, d.id); extra.push(d.id); } } } catch (e) { return; }   // 點過組數但沒按存的，打卡前一起存；存不進去就先不打卡，草稿還在
    setOpenId(null); const nDone = work.filter(i => todayLog(i.id) || extra.includes(i.id)).length, gs = [...new Set([...loggedAny, ...extra].map(id => META[id].g))]; onFinish(gs.length ? gs : p.groups, `今日處方 ${nDone}/${work.length}`); };
  const nextTxt = p.next && `下次重訓大約是${p.next.in === 1 ? '明天' : `${+p.next.date.slice(5, 7)}/${+p.next.date.slice(8)}（${DAYL[(new Date(p.next.date + 'T12:00:00').getDay() + 6) % 7]}）`}：${p.next.title}`;
  const top = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-mute">今天 {d.getMonth() + 1}/{d.getDate()} {wd}{p.kind === 'train' ? '，練' : ''}</p>
        <h1 className={`font-d ${p.title.length > 6 ? 'text-[28px]' : 'text-4xl'} sm:text-5xl font-extrabold leading-[1.1] mt-1`}>{p.title}</h1>
        {p.kind === 'train' && <p className="mt-1.5 text-sm text-mute">{work.length} 個動作・約 {p.minutesEst} 分鐘{p.deload ? '・減量週' : ''}{nDone ? <b className="text-acct">・已完成 {nDone}</b> : ''}</p>}
      </div>
      {p.kind !== 'stop' && p.kind !== 'pain' && <button onClick={() => setPain(true)} className="shrink-0 h-10 px-3 rounded-full border border-line text-sm font-semibold inline-flex items-center gap-1.5 hover:border-acc/60"><Icon n="shield" size={15} />不舒服</button>}
    </div>);

  if (p.kind === 'stop' || p.kind === 'pain') return (
    <section className="rounded-2xl border-2 border-[#c2343a]/50 bg-panel p-5 sm:p-7" aria-label="今日處方">
      {top}
      {p.kind === 'stop' ? (<div className="mt-3 text-[15px] leading-relaxed grid gap-2">
        <p><b>現在就停下來。</b>胸悶、胸痛、喘不過氣、頭暈或快昏倒，請<b>立刻撥 119</b>，不要自己開車去醫院。</p>
        <p>尿液變成茶色、肌肉劇痛或腫脹，今天就去急診或就醫，並告訴醫師你做了什麼運動。</p>
        <p className="text-mute text-sm">網站不會在這種情況下開處方。醫師確認可以恢復運動後，再按下面的按鈕。</p></div>)
        : (<div className="mt-3 text-[15px] leading-relaxed grid gap-2">
          <p>你標記了：<b>{p.regions.map(r => RL[r] || r).join('、')}</b>。會痛就先不要練，也不要想用輕重量「練開」。</p>
          <p>請讓醫師或物理治療師看過，再決定什麼時候恢復。腫脹、麻、沒力，或休息時也痛，請盡快就醫。</p>
          <p className="text-mute text-sm">疼痛的時候網站不開處方，也不提供復健動作。</p></div>)}
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => setPrefs(c => ({ ...c, pain: null }))} className="h-11 px-4 rounded-xl bg-ink text-bg font-semibold">{p.kind === 'stop' ? '醫師說可以恢復運動了' : '已經不痛了'}</button>
        {p.kind === 'pain' && <button onClick={() => setPrefs(c => ({ ...c, pain: { ...c.pain, cleared: true } }))} className="h-11 px-4 rounded-xl border border-line font-semibold">專業人員說可以練其他部位</button>}
      </div>
      <SourceLine onClick={() => setWhy(true)} /><WhyModal open={why} onClose={() => setWhy(false)} used={['pain']} />
    </section>);

  return (
    <section className="rounded-2xl border border-line bg-panel overflow-hidden" aria-label="今日處方">
      <div className={`p-5 sm:p-7 ${p.kind === 'train' ? 'bg-acc/[0.09]' : 'bg-panel2/60'}`}>
        {top}
        <ul className="mt-3 grid gap-1.5">
          {p.why.slice(0, more ? 9 : 3).map(w => <li key={w.t} className="flex gap-2 text-[15px] leading-relaxed"><span className="mt-[9px] w-1.5 h-1.5 rounded-full bg-acc shrink-0" />{w.t}</li>)}
        </ul>
        {p.why.length > 3 && !more && <button onClick={() => setMore(true)} className="mt-1 h-9 text-sm font-semibold text-acct">還有 {p.why.length - 3} 個原因</button>}
        {checked && nDone === 0 && p.kind === 'train' && <p className="mt-3 text-sm font-semibold text-acct flex items-center gap-1.5"><Icon n="check" size={16} />今天已經打過卡（{checked.muscles.map(k => GMAP[k] ? GMAP[k].l : k).join('、')}）。想補上重量，照下面記就好。</p>}

        {isNew && (
          <div className="mt-4 rounded-xl border border-acc/40 bg-panel p-4 grid gap-3">
            <p className="font-bold">先答 3 題，處方會更合身</p>
            <div><p className="text-xs text-mute mb-1">一週大約能練幾天</p>{seg(planDays, [[2, '2 天'], [3, '3 天'], [4, '4 天'], [5, '5 天']], onDays, '一週練幾天')}</div>
            <div><p className="text-xs text-mute mb-1">重訓經驗</p>{seg(prefs.level || 'new', [['new', '剛開始'], ['exp', '練過半年以上']], v => setPrefs(c => ({ ...c, level: v })), '重訓經驗')}</div>
            <div><p className="text-xs text-mute mb-1">在哪裡練</p>{seg(prefs.equip || 'gym', [['gym', '健身房'], ['db', '在家・有啞鈴'], ['bw', '在家・徒手']], v => setPrefs(c => ({ ...c, equip: v })), '器材')}</div>
            <button onClick={() => setPrefs(c => ({ ...c, level: c.level || 'new', asked: true }))} className="h-11 rounded-xl bg-acc text-onacc font-bold">好了，照這樣排</button>
          </div>)}

        {!isNew && <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div><p className="text-xs text-mute mb-1">今天有多少時間</p>{seg(p.minutes, [[30, '30 分'], [45, '45 分'], [60, '60 分'], [75, '75 分']], v => setPrefs(c => ({ ...c, minutes: v, day: { ...(c.day && c.day.date === today ? c.day : {}), date: today, minutes: v } })), '時間')}</div>
          <div><p className="text-xs text-mute mb-1">今天的狀態</p>{seg(p.energy, [['low', '今天沒力'], ['ok', '普通'], ['high', '很好']], v => setDay({ energy: v }), '狀態')}</div>
        </div>}
      </div>

      {p.kind === 'train' && (<>
        <ol ref={listRef} className="divide-y divide-line border-t border-line">
          {p.items.map((it, i) => {
            const done = todayLog(it.id), open = openId === it.id, b = BADGE[it.change] || BADGE.hold, delta = it.change === 'up' && it.from > 0 ? ` +${Math.round((it.kg - it.from) * 10) / 10}` : '';
            return (
              <li key={it.slot} className={`p-4 sm:px-7 sm:py-5 ${done ? 'bg-acc/[0.06]' : ''}`} data-item={it.id}>
                <div className="grid grid-cols-[28px_minmax(0,1fr)] gap-3">
                  <span className={`mt-0.5 grid place-items-center w-7 h-7 rounded-full text-sm font-bold ${done ? 'bg-acc text-onacc' : 'bg-panel2 border border-line text-mute'}`}>{done ? <Icon n="check" size={15} /> : i + 1}</span>
                  <div className="min-w-0 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-8">
                    <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h3 className="font-bold text-[17px] leading-snug">{it.name}</h3>
                      <span className={`text-[11px] font-bold px-2 h-6 inline-flex items-center rounded-full whitespace-nowrap ${b[1]}`}>{b[0]}{delta}</span>
                      {it.pair && <span className="text-[11px] text-mute">和「{it.pairWith}」交替做</span>}
                    </div>
                    <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 font-d leading-none tabular-nums" data-rx>
                      <b className={it.unit ? 'text-[34px] font-extrabold' : 'text-2xl font-extrabold'}>{it.kgText}</b>{it.unit && <span className="text-base font-semibold">{it.unit}</span>}
                      <span className="text-mute text-lg">×</span><b className="text-[34px] font-extrabold">{it.reps}</b><span className="text-base font-semibold">下{it.side ? '／側' : ''}</span>
                      <span className="text-mute text-lg">×</span><b className="text-[34px] font-extrabold">{it.sets}</b><span className="text-base font-semibold">組</span>
                    </p>
                    <p className="mt-1.5 text-[13px] text-mute">{[it.kgNote, `每組留約 ${it.rir} 下力氣`, `休息 ${it.rest}`].filter(Boolean).join('・')}</p>
                    </div>
                    <div>
                    <p className="mt-1.5 lg:mt-1 text-[15px] leading-relaxed text-ink/85">{done ? <span className="font-semibold text-acct">今天做了 {done.kg > 0 ? `${done.kg} kg` : '自體重'} × {done.rl ? done.rl.join('、') : done.reps} 下</span> : it.warm ? '先把肩膀轉開再開始，重量寧輕勿重。' : it.reason}</p>
                    {it.warmup && it.warmup.length > 0 && !done && <p className="mt-1 text-[13px] text-mute">熱身組：{it.warmup.map(([k, r]) => `${k} kg × ${r}`).join(' → ')}，不算在 {it.sets} 組裡</p>}
                    {(it.notes || []).map(n => <p key={n} className="mt-1 text-[13px] font-semibold text-[#9a5b00]">{n}</p>)}
                    </div>
                    <div className="lg:col-span-2">
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {!it.warm && <button onClick={() => setOpenId(open ? null : it.id)} aria-expanded={open} aria-label={`${open ? '收起' : done ? '修改' : '記錄'} ${it.name}`} className={`h-10 px-4 rounded-xl text-sm font-bold ${open ? 'border border-line bg-panel' : done ? 'border border-line' : 'bg-acc text-onacc'}`}>{open ? '收起' : done ? '修改' : '開始記錄'}</button>}
                      <button onClick={() => go(META[it.id].g === 'back' && it.id === 'home-pullup' ? 'cardio' : META[it.id].g, it.id)} className="h-10 px-3 rounded-xl border border-line text-sm font-semibold inline-flex items-center gap-1"><Icon n="play" size={13} />看動作</button>
                      {!done && !it.warm && <button onClick={() => setSwapFor(it)} className="h-10 px-3 rounded-xl border border-line text-sm font-semibold inline-flex items-center gap-1"><Icon n="swap" size={14} />換一個</button>}
                    </div>
                    {open && <SetLogger key={it.id + (done ? done.updatedAt : '')} item={it} owner={owner} date={today} light={!!(p.deload || p.energy === 'low')} saved={done} onSave={e => save(it, e)} onDelete={() => { onDelLog(it.id, today); setOpenId(null); }} />}
                    </div>
                  </div>
                </div>
              </li>);
          })}
        </ol>
        {p.notes.length > 0 && <ul className="px-5 sm:px-7 py-3 border-t border-line grid gap-1 text-[13px] text-mute leading-relaxed">{p.notes.map(n => <li key={n}>{n}</li>)}</ul>}
        <div className="p-4 sm:px-7 border-t border-line flex flex-col sm:flex-row gap-2">
          <button onClick={finish} disabled={!loggedAny.length && !!user} className="h-12 px-6 rounded-xl bg-acc text-onacc font-bold disabled:opacity-45 flex items-center justify-center gap-1.5"><Icon n="check" size={18} />{!user ? '登入後打卡' : checked && nDone ? '更新今天的打卡' : loggedAny.length ? `練完了，打卡（${nDone}/${work.length}）` : '記錄至少一個動作後打卡'}</button>
          <div className="flex gap-2 sm:ml-auto">
            {p.options.length > 1 && <label className="relative flex-1 sm:flex-none"><span className="sr-only">換練別的部位</span>
              <select value={day.focus || ''} onChange={e => setDay({ focus: e.target.value || null, swaps: {} })} className="w-full h-12 rounded-xl border border-line bg-panel pl-3 pr-8 text-sm font-semibold appearance-none text-ink">
                <option value="">換練別的部位</option>{p.options.map(o => <option key={o.key} value={o.key}>{o.name}</option>)}</select><Icon n="down" size={15} className="absolute right-2.5 top-4 pointer-events-none text-mute" /></label>}
            <button onClick={() => setDay({ force: 'rest', focus: null })} className="h-12 px-4 rounded-xl border border-line text-sm font-semibold inline-flex items-center gap-1.5"><Icon n="bed" size={15} />今天休息</button>
          </div>
        </div>
      </>)}

      {p.kind === 'rest' && (
        <div className="p-5 sm:p-7 border-t border-line grid gap-4">
          {p.cardio && <div><p className="font-bold">{EX['incline-walk'].name}</p><p className="mt-1 font-d leading-none"><b className="text-[34px] font-extrabold">{p.cardio.min}</b><span className="font-semibold"> 分鐘</span><span className="text-mute"> × </span><b className="text-[34px] font-extrabold">{p.cardio.slope}</b><span className="font-semibold">% 坡度</span></p><p className="mt-1.5 text-[15px] text-ink/85">{p.cardio.reason}</p>
            <button onClick={() => go('cardio', 'incline-walk')} className="mt-2 h-10 px-3 rounded-xl border border-line text-sm font-semibold">看動作與記錄</button></div>}
          {!p.cardio && !p.empty && <p className="text-[15px] leading-relaxed">想動的話，散步 20–30 分鐘或做一輪伸展就好，結束時要比開始時更輕鬆。<button onClick={() => go('cardio', 'stretch')} className="ml-1 font-semibold text-acct underline underline-offset-2">看伸展動作</button></p>}
          {classTips.length > 0 && <p className="text-[15px]">今天的團課可以選：{classTips.join('、')}。</p>}
          <div className="flex flex-wrap gap-2">
            {p.chosen ? <button onClick={() => setDay({ force: null })} className="h-11 px-4 rounded-xl bg-acc text-onacc font-bold">改回來，我要練</button>
              : !p.empty && <button onClick={() => setDay({ force: 'train' })} className="h-11 px-4 rounded-xl border border-line font-semibold">還是想練</button>}
          </div>
        </div>)}

      {(day.force === 'train' || day.focus) && p.kind === 'train' && <p className="px-5 sm:px-7 pb-3 text-sm"><button onClick={() => setDay({ force: null, focus: null })} className="font-semibold text-acct underline underline-offset-2">改回系統建議</button></p>}
      {(p.tips || []).length > 0 && <ul className="px-5 sm:px-7 py-3 border-t border-line grid gap-1 text-sm">{p.tips.map(t => <li key={t.k} className="flex gap-2"><Icon n="utensils" size={15} className="mt-0.5 text-acct shrink-0" />{t.t}</li>)}</ul>}
      <Balance p={p} />
      <div className="px-5 sm:px-7 pb-4 flex flex-wrap items-center justify-between gap-2">
        {nextTxt ? <p className="text-sm text-mute">{nextTxt}</p> : <span />}
        <SourceLine onClick={() => setWhy(true)} />
      </div>

      <WhyModal open={why} onClose={() => setWhy(false)} used={used} />
      <PainModal open={pain} onClose={() => setPain(false)} onSave={v => { setPrefs(c => ({ ...c, pain: v })); setPain(false); }} current={prefs.pain} />
      <SwapModal it={swapFor} input={input} items={p.items} onClose={() => setSwapFor(null)} current={(day.swaps || {})} onPick={id => { const s = { ...(day.swaps || {}) }; if (id && id !== swapFor.slot) s[swapFor.slot] = id; else delete s[swapFor.slot]; setDay({ swaps: s }); setSwapFor(null); }} onSkip={() => { setDay({ skip: [...(day.skip || []), swapFor.slot], swaps: {} }); setSwapFor(null); }} />
    </section>
  );
}
function SourceLine({ onClick }) { return <button onClick={onClick} className="mt-1 h-10 text-sm font-semibold text-acct inline-flex items-center gap-1.5"><Icon n="info" size={15} />為什麼這樣排（規則與依據）</button>; }

/* 近 7 天各肌群做了幾組、目標幾組 */
function Balance({ p }) {
  const [open, setOpen] = useState(false), rows = Object.keys(MUSCLES).map(m => ({ m, v: Math.round(p.S.week7[m] * 2) / 2, t: p.target[m] }));
  const behind = rows.filter(r => r.v < r.t * .6).length;
  return (
    <div className="px-5 sm:px-7 py-3 border-t border-line">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} className="w-full min-h-[40px] flex items-center justify-between gap-2 text-sm font-semibold text-left"><span>近 7 天各部位的組數{p.S.totalStrength > 0 && <span className="text-mute font-normal">・{behind ? `${behind} 個部位還不夠` : '都夠了'}</span>}</span><Icon n="down" size={16} className={open ? 'rotate-180' : ''} /></button>
      {open && (<>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2 sm:gap-x-8">{rows.map(r => (
          <li key={r.m} className="grid grid-cols-[52px_minmax(0,1fr)_76px] items-center gap-2 text-sm"><span>{MUSCLES[r.m]}</span>
            <span className="h-2.5 rounded-full bg-line overflow-hidden" role="img" aria-label={`${MUSCLES[r.m]} ${r.v} 組，目標 ${r.t} 組`}><span className="block h-full rounded-full bg-acc" style={{ width: Math.min(100, r.v / r.t * 100) + '%' }} /></span>
            <span className="text-right font-d font-bold tabular-nums">{r.v}<span className="text-mute font-semibold"> / {r.t} 組</span></span></li>))}</ul>
        <p className="mt-2 text-xs text-mute">間接練到的以半組計（例如臥推也算半組三頭）；目標會依你最近的量慢慢調，不會一下子跳很多。</p></>)}
    </div>);
}
function PainModal({ open, onClose, onSave, current }) {
  const [rg, setRg] = useState([]), [red, setRed] = useState([]);
  useEffect(() => { if (open) { setRg(Object.keys((current && current.regions) || {})); setRed([]); } }, [open]);
  const t = (arr, set, k) => set(arr.includes(k) ? arr.filter(x => x !== k) : [...arr, k]), now = dkey(new Date());
  return (
    <Modal open={open} onClose={onClose} title="哪裡不舒服？">
      <p className="text-sm text-mute">有沒有下面這些狀況？有就先停下來。</p>
      <div className="mt-2 grid gap-1.5">{REDFLAGS.map(k => <button key={k} onClick={() => t(red, setRed, k)} aria-pressed={red.includes(k)} className={`min-h-[44px] px-3 rounded-xl border text-left font-semibold ${red.includes(k) ? 'border-[#c2343a] bg-[#c2343a]/10 text-[#a3242a]' : 'border-line bg-bg'}`}>{k}</button>)}</div>
      <p className="mt-4 text-sm text-mute">會痛的部位（一般練完的痠不用選）</p>
      <div className="mt-2 grid grid-cols-4 gap-1.5">{REGIONS.map(([k, l]) => <button key={k} onClick={() => t(rg, setRg, k)} aria-pressed={rg.includes(k)} className={`h-11 rounded-xl border font-semibold text-sm ${rg.includes(k) ? 'border-acc bg-acc text-onacc' : 'border-line bg-bg'}`}>{l}</button>)}</div>
      <button onClick={() => onSave(red.length || rg.length ? { red: red.length > 0, flags: red, regions: Object.fromEntries(rg.map(k => [k, ((current && current.regions) || {})[k] || now])), cleared: false } : null)} className="mt-4 w-full h-12 rounded-xl bg-ink text-bg font-bold">{red.length || rg.length ? '記下來，看怎麼做' : '沒有不舒服'}</button>
    </Modal>);
}
function SwapModal({ it, input, items, onClose, onPick, onSkip, current }) {
  const list = useMemo(() => it ? alternatives(it.id, input, items.map(i => i.id)) : [], [it, input]);
  return (
    <Modal open={!!it} onClose={onClose} title="換一個動作">
      {it && (<>
        <p className="text-sm text-mute">練同一個部位、器材被占用或不順手時用。只影響今天。</p>
        <ul className="mt-3 grid gap-2">
          {current[it.slot] && <li><button onClick={() => onPick(null)} className="w-full min-h-[52px] px-4 rounded-xl border border-acc/60 text-left font-semibold">換回原本的：{EX[it.slot].name}</button></li>}
          {list.map(id => <li key={id}><button onClick={() => onPick(id)} className="w-full min-h-[52px] px-4 py-2 rounded-xl border border-line bg-bg text-left hover:border-acc/60"><b>{EX[id].name}</b><span className="block text-xs text-mute">{EX[id].targets[0]}</span></button></li>)}
          {!list.length && <li className="text-sm text-mute">目前的器材沒有合適的替代動作。</li>}
        </ul>
        <button onClick={onSkip} className="mt-3 w-full h-11 rounded-xl border border-line text-sm font-semibold">今天不做這個</button></>)}
    </Modal>);
}
export { RULES };
