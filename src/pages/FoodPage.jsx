/* 食物分析：每日攝取、三大營養素、運動消耗、飲水、記錄飲食 */
import React, { useState, useEffect } from 'react';
import { rid } from '../lib/storage.js';
import { macroKcal } from '../lib/nutrition.js';
import { FOOD_CATS, FOODS, EXERCISES, MEALS, mealByTime } from '../data/foods.js';
import { dkey, weekStart } from '../lib/date.js';
import { EMPTY_DAY, sumDay, exKcal, r1, pct, waterGoal, MACRO, WD_SHORT, snap, GARMIN_DAY } from '../lib/food.js';
import { Icon, Modal } from '../components/ui.jsx';

export function FoodPage({ user, days, loadDay, saveDay, checkins, prefs, savePrefs, onSettings, onNeedLogin, toast }) {
  const today = dkey(new Date());
  const [date, setDate] = useState(today), [wkOff, setWkOff] = useState(0);
  const [logOpen, setLogOpen] = useState(false), [exOpen, setExOpen] = useState(false);
  useEffect(() => { if (!days[date]) loadDay(date); }, [date, !!days[date]]);
  const ws = weekStart(new Date()); ws.setDate(ws.getDate() + wkOff * 7);
  const strip = Array.from({ length: 7 }, (_, i) => { const x = new Date(ws); x.setDate(ws.getDate() + i); return { k: dkey(x), d: x.getDate(), w: WD_SHORT[i], m: x.getMonth() + 1 }; });
  const d = days[date] || EMPTY_DAY, sum = sumDay(d), ex = exKcal(d);
  const n = user && user.nutrition, countEx = !user || user.countExercise !== false;
  const target = n ? n.kcal + (countEx ? ex : 0) : 0, remain = Math.round(target - sum.kcal);
  const train = !!checkins[date], isToday = date === today;
  const update = patch => saveDay(date, { items: d.items || [], exercise: d.exercise || [], water: d.water || 0, ...patch });
  const addItem = (food, qty, meal) => {
    const it = { id: rid(), foodId: food.id, name: food.name, serving: food.serving, qty, meal,
      kcal: Math.round(food.kcal * qty), protein: r1(food.protein * qty), carbs: r1(food.carbs * qty), fat: r1(food.fat * qty), ts: Date.now() };
    update({ items: [...(d.items || []), it] });
    savePrefs(p => ({ ...p, recent: [snap(food), ...((p.recent || []).filter(f => f.id !== food.id))].slice(0, 20) }));
    toast(`已加入 ${food.name}${qty !== 1 ? ' × ' + qty : ''}（${it.kcal} kcal）`);
  };
  const delItem = id => update({ items: (d.items || []).filter(x => x.id !== id) });
  // Garmin 匯入：同一餐（或全日）重匯會覆蓋舊的，不會重複計算；全日與分餐互斥
  const importGarmin = (meal, v) => {
    const keep = (d.items || []).filter(x => x.src !== 'garmin' || (meal === 'day' ? false : x.meal !== meal && x.meal !== 'day'));
    const it = { id: rid(), src: 'garmin', foodId: 'garmin', name: 'Garmin 匯入', serving: meal === 'day' ? '全日總計' : MEALS.find(x => x.k === meal).l + '總計', qty: 1, meal, ...v, ts: Date.now() };
    update({ items: [...keep, it] });
    toast(`已從 Garmin 匯入${meal === 'day' ? '全日' : MEALS.find(x => x.k === meal).l}（${v.kcal} kcal）`);
  };
  const addEx = e => { update({ exercise: [...(d.exercise || []), { id: rid(), ...e }] }); toast(`已記錄 ${e.name} ${e.minutes} 分鐘（${e.kcal} kcal）`); };
  const delEx = id => update({ exercise: (d.exercise || []).filter(x => x.id !== id) });
  const wg = waterGoal(user), water = d.water || 0;
  const dayLabel = isToday ? '今天' : `${+date.slice(5, 7)}/${+date.slice(8)}`;
  return (
    <div className="grid gap-5">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-d text-acct font-bold tracking-wide">NUTRITION</p>
          <h1 className="font-d text-4xl sm:text-5xl font-extrabold leading-none mt-1">食物分析</h1>
        </div>
        {!n && <button onClick={user ? onSettings : onNeedLogin} className="h-11 px-4 rounded-xl border border-acc/50 text-acct font-semibold flex items-center gap-1.5 hover:bg-acc/10"><Icon n="settings" size={16} />先設定每日營養目標</button>}
      </section>

      <section className="flex items-center gap-1.5" aria-label="選擇日期">
        <button onClick={() => setWkOff(w => w - 1)} className="grid place-items-center w-10 h-16 shrink-0 rounded-xl hover:bg-panel2" aria-label="上一週"><Icon n="left" /></button>
        <ol className="flex-1 grid grid-cols-7 gap-1.5">
          {strip.map(x => {
            const on = x.k === date, has = days[x.k] && (days[x.k].items || []).length > 0, future = x.k > today;
            return (
              <li key={x.k}><button onClick={() => setDate(x.k)} disabled={future} aria-pressed={on}
                className={`w-full h-16 rounded-2xl border flex flex-col items-center justify-center transition ${on ? 'bg-ink text-bg border-ink' : 'bg-panel border-line hover:border-acc/60'} ${x.k === today && !on ? 'ring-2 ring-acc/50' : ''} disabled:opacity-35`}>
                <span className={`text-[11px] font-semibold ${on ? 'opacity-80' : 'text-mute'}`}>{x.w}</span>
                <span className="font-d text-xl font-bold leading-none">{x.d}</span>
                <span className={`mt-1 w-1 h-1 rounded-full ${has ? (on ? 'bg-bg' : 'bg-acc') : 'bg-transparent'}`} />
              </button></li>);
          })}
        </ol>
        <button onClick={() => setWkOff(w => Math.min(0, w + 1))} disabled={wkOff >= 0} className="grid place-items-center w-10 h-16 shrink-0 rounded-xl hover:bg-panel2 disabled:opacity-30" aria-label="下一週"><Icon n="right" /></button>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] items-start">
        <section className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-mute">{dayLabel}攝取</p>
              <p className="mt-1 leading-none"><b className="font-d text-6xl font-extrabold tabular-nums">{Math.round(sum.kcal)}</b>{n && <span className="font-d text-2xl text-mute font-bold"> / {target}</span>}<span className="text-sm text-mute ml-1">kcal</span></p>
            </div>
            {train && <span className="shrink-0 inline-flex items-center gap-1 h-8 px-3 rounded-full bg-acc/15 text-acct text-sm font-semibold"><Icon n="dumbbell" size={14} />訓練日</span>}
          </div>
          {n ? (
            <p className={`mt-3 text-sm font-semibold flex flex-wrap items-baseline gap-x-1.5 ${remain < 0 ? 'text-[#e5484d]' : ''}`}>
              <span className="whitespace-nowrap inline-flex items-baseline gap-1"><Icon n="flame" size={16} className={`self-center ${remain < 0 ? '' : 'text-acct'}`} />
                {remain >= 0 ? <>剩餘可攝取：<b className="font-d text-lg">{remain}</b> 大卡</> : <>已超過目標 <b className="font-d text-lg">{-remain}</b> 大卡</>}</span>
              {countEx && ex > 0 && <span className="whitespace-nowrap text-mute font-normal">（已加運動 +{ex}）</span>}
            </p>
          ) : <p className="mt-3 text-sm text-mute">設定每日營養目標後，這裡會顯示剩餘可攝取的熱量。</p>}
          <div className="mt-5 grid gap-4">
            {MACRO.map(m => {
              const v = sum[m.k], t = n ? n[m.k] : 0;
              return (
                <div key={m.k} className="grid grid-cols-[40px_minmax(0,1fr)] gap-3 items-center">
                  <span className="grid place-items-center w-10 h-10 rounded-xl" style={{ background: m.c + '22', color: m.c }}><span className="w-3 h-3 rounded-full" style={{ background: m.c }} /></span>
                  <div>
                    <div className="flex items-baseline justify-between text-sm"><span className="font-semibold">{m.l}</span><span><b className="font-d text-lg tabular-nums">{r1(v)}</b>{t ? <span className="text-mute"> / {t} g</span> : <span className="text-mute"> g</span>}</span></div>
                    <div className="mt-1 h-2 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full transition-all" style={{ width: pct(v, t) + '%', background: m.c }} /></div>
                  </div>
                </div>);
            })}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2">
            <button onClick={() => setLogOpen(true)} className="h-12 rounded-2xl bg-acc text-onacc font-bold flex items-center justify-center gap-1.5 hover:brightness-110"><Icon n="plus" size={18} />記錄飲食</button>
            <button onClick={() => setExOpen(true)} className="h-12 rounded-2xl border border-line font-bold flex items-center justify-center gap-1.5 hover:border-acc/60"><Icon n="run" size={18} />記錄運動消耗</button>
          </div>
        </section>

        <div className="grid gap-5">
          <section className="rounded-2xl border border-line bg-panel p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold flex items-center gap-2"><Icon n="droplet" className="text-[#3b8fe8]" />飲水紀錄</h2>
              <p className="text-sm"><b className="font-d text-lg tabular-nums">{water}</b><span className="text-mute"> / {wg} ml</span></p>
            </div>
            <div className="mt-2 h-2 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full bg-[#3b8fe8] transition-all" style={{ width: pct(water, wg) + '%' }} /></div>
            <div className="mt-3 flex gap-2">
              <button onClick={() => update({ water: Math.max(0, water - 250) })} disabled={!water} className="h-11 w-12 rounded-xl border border-line grid place-items-center disabled:opacity-40" aria-label="減少 250 毫升"><Icon n="minus" size={16} /></button>
              <button onClick={() => update({ water: water + 250 })} className="flex-1 h-11 rounded-xl bg-[#3b8fe8] text-white font-bold">＋250 ml</button>
              <button onClick={() => update({ water: water + 500 })} className="h-11 px-3 rounded-xl border border-line font-semibold">＋500</button>
            </div>
            <p className="mt-2 text-xs text-mute">目標以體重 × 35 ml 估算{user && user.body && user.body.weight ? '' : '（未填體重時預設 2000 ml）'}。</p>
          </section>

          <section className="rounded-2xl border border-line bg-panel p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold flex items-center gap-2"><Icon n="run" className="text-acct" />運動消耗</h2>
              <span className="text-sm"><b className="font-d text-lg tabular-nums">{ex}</b><span className="text-mute"> kcal</span></span>
            </div>
            {(d.exercise || []).length ? (
              <ul className="mt-2 grid gap-1">
                {d.exercise.map(e => (
                  <li key={e.id} className="flex items-center gap-2 h-10 text-sm">
                    <span className="flex-1 truncate">{e.name}<span className="text-mute">・{e.minutes} 分鐘</span></span>
                    <b className="tabular-nums">{e.kcal}</b><span className="text-xs text-mute">kcal</span>
                    <button onClick={() => delEx(e.id)} className="grid place-items-center w-8 h-8 rounded-lg text-mute hover:text-[#e5484d]" aria-label={`刪除 ${e.name}`}><Icon n="x" size={14} /></button>
                  </li>))}
              </ul>
            ) : <p className="mt-2 text-sm text-mute">還沒有運動紀錄。{n && !countEx && '（目前設定不計入可用熱量）'}</p>}
          </section>
        </div>
      </div>

      <section className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
        <h2 className="text-xl font-bold mb-3">{dayLabel}的飲食</h2>
        {(d.items || []).length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[...MEALS, GARMIN_DAY].map(m => {
              const list = (d.items || []).filter(x => x.meal === m.k);
              if (!list.length) return null;
              const tot = list.reduce((a, x) => a + x.kcal, 0);
              return (
                <div key={m.k} className="rounded-xl border border-line bg-bg p-3">
                  <div className="flex items-baseline justify-between mb-1"><h3 className="font-bold">{m.l}</h3><span className="text-sm text-mute"><b className="text-ink tabular-nums">{tot}</b> kcal</span></div>
                  <ul className="grid">
                    {list.map(x => (
                      <li key={x.id} className="flex items-center gap-2 py-2 border-t border-line first:border-t-0">
                        <span className="flex-1 min-w-0">
                          <span className="block truncate font-semibold text-[15px]">{x.src === 'garmin' && <Icon n="watch" size={14} className="inline -mt-0.5 mr-1 text-acct" />}{x.name}{x.qty !== 1 && <span className="text-mute font-normal"> × {x.qty}</span>}</span>
                          <span className="block text-xs text-mute">{x.serving}・蛋白 {x.protein}・碳水 {x.carbs}・脂肪 {x.fat} g</span>
                        </span>
                        <b className="tabular-nums">{x.kcal}</b>
                        <button onClick={() => delItem(x.id)} className="grid place-items-center w-8 h-8 rounded-lg text-mute hover:text-[#e5484d]" aria-label={`刪除 ${x.name}`}><Icon n="x" size={14} /></button>
                      </li>))}
                  </ul>
                </div>);
            })}
          </div>
        ) : (
          <div className="py-8 text-center">
            <p className="text-mute">{dayLabel}還沒有飲食紀錄。</p>
            <button onClick={() => setLogOpen(true)} className="mt-3 h-11 px-5 rounded-xl bg-acc text-onacc font-bold">＋ 記錄第一餐</button>
          </div>
        )}
        <p className="mt-4 text-xs text-mute">內建食物的營養數值為常見份量的參考值，實際依店家、做法與份量而異。</p>
      </section>

      <LogFoodModal open={logOpen} onClose={() => setLogOpen(false)} onAdd={addItem} onGarmin={importGarmin} garminItems={(d.items || []).filter(x => x.src === 'garmin')} prefs={prefs} savePrefs={savePrefs} isToday={isToday} />
      <ExerciseModal open={exOpen} onClose={() => setExOpen(false)} onAdd={addEx} user={user} />
    </div>
  );
}

export function FoodRow({ f, fav, onPick, onFav }) {
  return (
    <li className="flex items-center gap-1">
      <button onClick={() => onPick(f)} className="flex-1 min-w-0 text-left flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-panel2">
        <span className="min-w-0 flex-1"><b className="block truncate text-[15px]">{f.name}</b>
          <span className="block text-xs text-mute truncate">{f.serving}・蛋白 {f.protein}・碳水 {f.carbs}・脂肪 {f.fat} g</span></span>
        <span className="shrink-0 text-right"><b className="font-d text-lg tabular-nums">{f.kcal}</b><span className="block text-[11px] text-mute -mt-1">kcal</span></span>
      </button>
      <button onClick={() => onFav(f)} className={`grid place-items-center w-10 h-10 rounded-lg shrink-0 ${fav ? 'text-[#f5b301]' : 'text-mute hover:text-ink'}`} aria-label={fav ? `從最愛移除 ${f.name}` : `把 ${f.name} 加入最愛`} aria-pressed={fav}>
        <Icon n="star" size={18} fill={fav ? 'currentColor' : 'none'} />
      </button>
    </li>
  );
}

export function LogFoodModal({ open, onClose, onAdd, onGarmin, garminItems = [], prefs, savePrefs, isToday }) {
  const [view, setView] = useState('home'), [q, setQ] = useState(''), [cat, setCat] = useState('全部');
  const [pick, setPick] = useState(null), [qty, setQty] = useState(1), [meal, setMeal] = useState('lunch');
  const [m, setM] = useState({ name: '', serving: '', kcal: '', protein: '', carbs: '', fat: '', fav: true }), [err, setErr] = useState('');
  useEffect(() => { if (open) { setView('home'); setQ(''); setCat('全部'); setPick(null); setErr(''); setMeal(mealByTime()); setM({ name: '', serving: '', kcal: '', protein: '', carbs: '', fat: '', fav: true }); } }, [open]);
  const favs = prefs.favorites || [], recent = prefs.recent || [];
  const isFav = f => favs.some(x => x.id === f.id);
  const toggleFav = f => savePrefs(p => { const fs = p.favorites || []; return { ...p, favorites: fs.some(x => x.id === f.id) ? fs.filter(x => x.id !== f.id) : [snap(f), ...fs].slice(0, 100) }; });
  const choose = f => { setPick(f); setQty(1); setView('confirm'); };
  const custom = favs.filter(f => !FOODS.some(x => x.id === f.id));
  const all = [...FOODS, ...custom];
  const list = view === 'fav' ? favs : view === 'recent' ? recent : view === 'supp' ? all.filter(f => f.cat === '補充品')
    : all.filter(f => (cat === '全部' || f.cat === cat) && (!q.trim() || f.name.toLowerCase().includes(q.trim().toLowerCase())));
  const [g, setG] = useState({ meal: 'lunch', kcal: '', protein: '', fat: '', carbs: '' });
  const pickG = mk => { const o = garminItems.find(x => x.meal === mk); setErr(''); setG(o ? { meal: mk, kcal: String(o.kcal), protein: String(o.protein), fat: String(o.fat), carbs: String(o.carbs) } : { meal: mk, kcal: '', protein: '', fat: '', carbs: '' }); };
  const saveGarmin = e => {
    e.preventDefault(); setErr('');
    const v = { protein: r1(+g.protein || 0), fat: r1(+g.fat || 0), carbs: r1(+g.carbs || 0) };
    const kcal = g.kcal !== '' ? Math.round(+g.kcal) : macroKcal(v);
    if (!(kcal > 0)) return setErr('請至少輸入熱量（Cal）');
    onGarmin(g.meal, { kcal, ...v }); onClose();
  };
  const titles = { garmin: '從 Garmin 匯入', home: '記錄飲食', search: '搜尋食物', fav: '我的最愛', recent: '最近吃過', supp: '補充品', manual: '手動輸入', confirm: '加入飲食紀錄' };
  const back = <button onClick={() => setView(view === 'confirm' ? (pick && pick._from) || 'search' : 'home')} className="-mt-1 mb-3 inline-flex items-center gap-1 h-9 text-sm text-mute hover:text-ink"><Icon n="left" size={16} />返回</button>;
  const mealSeg = (
    <div className="grid grid-cols-4 p-1 rounded-xl bg-bg border border-line">
      {MEALS.map(x => <button key={x.k} type="button" onClick={() => setMeal(x.k)} className={`h-9 rounded-lg text-sm font-semibold ${meal === x.k ? 'bg-acc text-onacc' : 'text-mute hover:text-ink'}`}>{x.l}</button>)}
    </div>);
  const inp = 'mt-1 w-full h-11 rounded-xl bg-bg border border-line px-3 text-base text-ink focus:outline-none focus:border-acc';
  const go = v => { setView(v); setQ(''); setCat('全部'); if (v === 'garmin') pickG(garminItems.length && garminItems.every(x => x.meal === 'day') ? 'day' : meal); };
  const tiles = [['search', '搜尋食物', 'search', `內建 ${FOODS.length} 種常見食物`], ['fav', '我的最愛', 'heart', `${favs.length} 項`], ['manual', '手動輸入', 'pencil', '自己填營養數值'],
    ['supp', '補充品', 'pill', '乳清、肌酸、魚油…'], ['recent', '最近吃過', 'clock', recent.length ? `${recent.length} 項` : '還沒有紀錄'], ['garmin', '從 Garmin 匯入', 'watch', '照抄 Garmin 的營養總計']];
  const saveManual = e => {
    e.preventDefault(); setErr('');
    if (!m.name.trim()) return setErr('請輸入食物名稱');
    const macros = { protein: +m.protein || 0, carbs: +m.carbs || 0, fat: +m.fat || 0 };
    const kcal = m.kcal !== '' ? +m.kcal : macroKcal(macros);
    if (!(kcal >= 0)) return setErr('請輸入熱量');
    const f = { id: 'c_' + rid(), cat: '自訂', name: m.name.trim().slice(0, 40), serving: m.serving.trim() || '1 份', kcal: Math.round(kcal), ...macros };
    if (m.fav) savePrefs(p => ({ ...p, favorites: [snap(f), ...(p.favorites || [])].slice(0, 100) }));
    onAdd(f, 1, meal); onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={titles[view]} wide>
      {view === 'home' && (
        <div className="grid grid-cols-2 gap-3">
          {tiles.map(([k, l, ic, sub], i) => (
            <button key={k} onClick={() => go(k)} className={`rounded-2xl bg-bg border border-line p-5 flex flex-col items-center justify-center gap-2 text-center hover:border-acc/60 min-h-[132px] ${tiles.length % 2 && i === tiles.length - 1 ? 'col-span-2 min-h-[88px] flex-row gap-3' : ''}`}>
              <Icon n={ic} size={30} className={k === 'fav' ? 'text-[#e5484d]' : 'text-acct'} fill={k === 'fav' ? 'currentColor' : 'none'} />
              <span><b className="block text-base">{l}</b><span className="block text-xs text-mute mt-0.5">{sub}</span></span>
            </button>))}
          {!isToday && <p className="col-span-2 text-xs text-mute text-center">正在補記其他日期的飲食。</p>}
        </div>
      )}
      {['search', 'fav', 'recent', 'supp'].includes(view) && (<>
        {back}
        {view === 'search' && (<>
          <label className="relative block"><span className="sr-only">搜尋食物</span><Icon n="search" size={16} className="absolute left-3.5 top-3.5 text-mute" />
            <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="想吃什麼？例如：雞胸肉、便當、珍奶" className="w-full h-11 rounded-xl bg-bg border border-line pl-10 pr-3 text-base text-ink focus:outline-none focus:border-acc" /></label>
          <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
            {['全部', ...FOOD_CATS, ...(custom.length ? ['自訂'] : [])].map(c => <button key={c} onClick={() => setCat(c)} className={`shrink-0 h-9 px-3.5 rounded-full text-sm font-semibold border ${cat === c ? 'bg-acc text-onacc border-acc' : 'border-line text-mute hover:text-ink'}`}>{c}</button>)}
          </div>
        </>)}
        {list.length ? (
          <ul className="mt-2 grid">{list.map(f => <FoodRow key={f.id} f={f} fav={isFav(f)} onPick={x => choose({ ...x, _from: view })} onFav={toggleFav} />)}</ul>
        ) : (
          <div className="py-8 text-center text-sm text-mute">
            {view === 'fav' ? '還沒有最愛的食物，在清單上點星號就能加入。' : view === 'recent' ? '還沒有紀錄，加入過的食物會出現在這裡。' : '找不到這個食物。'}
            {view !== 'recent' && <button onClick={() => { setM(x => ({ ...x, name: q })); setView('manual'); }} className="block mx-auto mt-3 h-10 px-4 rounded-xl border border-line text-ink font-semibold">改用手動輸入</button>}
          </div>
        )}
      </>)}
      {view === 'confirm' && pick && (<>
        {back}
        <div className="rounded-2xl bg-bg border border-line p-4">
          <div className="flex items-start justify-between gap-3">
            <div><b className="text-lg">{pick.name}</b><p className="text-sm text-mute">每 {pick.serving}：{pick.kcal} kcal</p></div>
            <button onClick={() => toggleFav(pick)} className={`grid place-items-center w-10 h-10 rounded-lg ${isFav(pick) ? 'text-[#f5b301]' : 'text-mute'}`} aria-label="切換最愛"><Icon n="star" size={20} fill={isFav(pick) ? 'currentColor' : 'none'} /></button>
          </div>
          <p className="mt-4 text-xs text-mute mb-1">份量</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setQty(v => Math.max(0.5, r1(v - 0.5)))} className="grid place-items-center w-11 h-11 rounded-xl border border-line" aria-label="減少份量"><Icon n="minus" size={16} /></button>
            <span className="w-16 text-center font-d text-2xl font-bold tabular-nums">{qty}</span>
            <button onClick={() => setQty(v => Math.min(20, r1(v + 0.5)))} className="grid place-items-center w-11 h-11 rounded-xl border border-line" aria-label="增加份量"><Icon n="plus" size={16} /></button>
            <div className="ml-auto flex gap-1">{[0.5, 1, 2].map(v => <button key={v} onClick={() => setQty(v)} className={`h-9 px-3 rounded-lg text-sm border ${qty === v ? 'border-acc text-acct font-bold' : 'border-line text-mute'}`}>{v}</button>)}</div>
          </div>
          <p className="mt-4 text-xs text-mute mb-1">餐別</p>
          {mealSeg}
          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            {[['熱量', Math.round(pick.kcal * qty), 'kcal'], ['蛋白質', r1(pick.protein * qty), 'g'], ['碳水', r1(pick.carbs * qty), 'g'], ['脂肪', r1(pick.fat * qty), 'g']].map(([l, v, u]) => (
              <div key={l} className="rounded-xl bg-panel border border-line py-2"><p className="text-[11px] text-mute">{l}</p><p className="font-d text-lg font-bold tabular-nums">{v}<span className="text-[11px] text-mute font-s">{u}</span></p></div>))}
          </div>
        </div>
        <button onClick={() => { onAdd(pick, qty, meal); onClose(); }} className="mt-4 w-full h-12 rounded-2xl bg-acc text-onacc font-bold hover:brightness-110">加入{MEALS.find(x => x.k === meal).l}</button>
      </>)}
      {view === 'garmin' && (<>
        {back}
        <form onSubmit={saveGarmin} className="grid gap-3">
          <p className="text-sm text-mute">打開 Garmin Connect →「營養」，把那一餐（或全日）的熱量與三大營養素照抄過來。重新匯入同一餐會覆蓋舊數字，不會重複計算。</p>
          <div className="grid grid-cols-5 p-1 rounded-xl bg-bg border border-line">
            {[...MEALS, { k: 'day', l: '全日' }].map(x => {
              const has = garminItems.some(y => y.meal === x.k);
              return <button key={x.k} type="button" onClick={() => pickG(x.k)} className={`relative h-9 rounded-lg text-sm font-semibold ${g.meal === x.k ? 'bg-acc text-onacc' : 'text-mute hover:text-ink'}`}>{x.l}{has && <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-current" aria-label="已匯入" />}</button>;
            })}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[['kcal', '熱量 Cal'], ['protein', '蛋白質 g'], ['fat', '脂肪 g'], ['carbs', '碳水 g']].map(([k, l]) => (
              <label key={k} className="text-xs text-mute">{l}<input className={inp} type="number" inputMode="decimal" min="0" step="0.1" value={g[k]} onChange={e => setG({ ...g, [k]: e.target.value })} /></label>))}
          </div>
          {g.kcal === '' && macroKcal(g) > 0 && <p className="text-xs text-mute">沒填熱量時，會用三大營養素換算：約 {macroKcal(g)} kcal</p>}
          {g.meal === 'day' && garminItems.some(x => x.meal !== 'day') && <p className="text-xs text-[#c2410c]">匯入全日總計會取代今天已匯入的各餐 Garmin 數字。</p>}
          {g.meal !== 'day' && garminItems.some(x => x.meal === 'day') && <p className="text-xs text-[#c2410c]">匯入單餐會取代今天的 Garmin 全日總計。</p>}
          <p className="text-xs text-mute">同一餐如果已經在本站另外記過，記得刪掉那筆，避免重複。</p>
          {err && <p role="alert" className="text-sm font-semibold text-[#e5484d]">{err}</p>}
          <button className="h-12 rounded-2xl bg-acc text-onacc font-bold hover:brightness-110">{garminItems.some(x => x.meal === g.meal) ? '更新' : '匯入'}{g.meal === 'day' ? '全日總計' : MEALS.find(x => x.k === g.meal).l}</button>
        </form>
      </>)}
      {view === 'manual' && (<>
        {back}
        <form onSubmit={saveManual} className="grid gap-3">
          <label className="text-xs text-mute">食物名稱<input className={inp} value={m.name} onChange={e => setM({ ...m, name: e.target.value })} placeholder="例如：媽媽的滷雞腿便當" /></label>
          <label className="text-xs text-mute">份量說明（選填）<input className={inp} value={m.serving} onChange={e => setM({ ...m, serving: e.target.value })} placeholder="例如：1 份、200g" /></label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[['kcal', '熱量 kcal'], ['protein', '蛋白質 g'], ['carbs', '碳水 g'], ['fat', '脂肪 g']].map(([k, l]) => (
              <label key={k} className="text-xs text-mute">{l}<input className={inp} type="number" inputMode="decimal" min="0" step="0.1" value={m[k]} onChange={e => setM({ ...m, [k]: e.target.value })} /></label>))}
          </div>
          {m.kcal === '' && macroKcal(m) > 0 && <p className="text-xs text-mute">沒填熱量時，會用三大營養素換算：約 {macroKcal(m)} kcal</p>}
          <div><p className="text-xs text-mute mb-1">餐別</p>{mealSeg}</div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="w-5 h-5 accent-[rgb(var(--acc))]" checked={m.fav} onChange={e => setM({ ...m, fav: e.target.checked })} />存到我的最愛，下次直接選</label>
          {err && <p role="alert" className="text-sm font-semibold text-[#e5484d]">{err}</p>}
          <button className="h-12 rounded-2xl bg-acc text-onacc font-bold hover:brightness-110">加入{MEALS.find(x => x.k === meal).l}</button>
        </form>
      </>)}
    </Modal>
  );
}

export function ExerciseModal({ open, onClose, onAdd, user }) {
  const [k, setK] = useState('weights'), [min, setMin] = useState('60'), [over, setOver] = useState(null);   // over = 使用者自己改的消耗值
  const w = (user && user.body && +user.body.weight) || 65, e = EXERCISES.find(x => x.k === k);
  const est = Math.round(e.met * w * ((+min || 0) / 60)), kcal = over != null ? over : String(est);
  useEffect(() => { if (open) setOver(null); }, [open]);
  const inp = 'mt-1 w-full h-11 rounded-xl bg-bg border border-line px-3 text-base text-ink tabular-nums focus:outline-none focus:border-acc';
  return (
    <Modal open={open} onClose={onClose} title="記錄運動消耗">
      <p className="text-xs text-mute mb-1">運動種類</p>
      <div className="grid gap-1.5 max-h-[38vh] overflow-auto pr-1">
        {EXERCISES.map(x => <button key={x.k} onClick={() => { setK(x.k); setOver(null); }} className={`flex items-center justify-between px-3 h-11 rounded-xl border text-left text-sm ${k === x.k ? 'border-acc bg-acc/10 font-semibold' : 'border-line bg-bg hover:border-acc/50'}`}>{x.l}<span className="text-xs text-mute">MET {x.met}</span></button>)}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <label className="text-xs text-mute">時間（分鐘）<input className={inp} type="number" inputMode="numeric" min="1" value={min} onChange={x => { setMin(x.target.value); setOver(null); }} /></label>
        <label className="text-xs text-mute">消耗（kcal，可修改）<input className={inp} type="number" inputMode="numeric" min="0" value={kcal} onChange={x => setOver(x.target.value)} /></label>
      </div>
      <p className="mt-2 text-xs text-mute">以體重 {w} kg 估算{user && user.body && user.body.weight ? '' : '（未填體重，先用 65 kg，可到設定填寫）'}：MET × 體重 × 時間。手錶或器材有顯示消耗的話，直接改成那個數字。</p>
      <button onClick={() => { const v = Math.round(+kcal); if (!(v >= 0) || !(+min > 0)) return; onAdd({ name: e.l, minutes: +min, kcal: v }); onClose(); }} className="mt-4 w-full h-12 rounded-2xl bg-acc text-onacc font-bold hover:brightness-110">加入運動紀錄</button>
    </Modal>
  );
}
