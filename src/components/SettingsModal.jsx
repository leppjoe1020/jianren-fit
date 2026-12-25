/* 設定：個人資料、TDEE 問卷、每日營養目標 */
import React, { useState, useEffect } from 'react';
import { ACTIVITY, GOALS, DEFAULT_BODY, calcTargets, macroKcal } from '../lib/nutrition.js';
import { Modal } from './ui.jsx';

export function SettingsModal({ open, onClose, user, gender, onSave }) {
  const [name, setName] = useState(''), [show, setShow] = useState(true), [cex, setCex] = useState(true);
  const [body, setBody] = useState(DEFAULT_BODY), [nut, setNut] = useState({ kcal: '', protein: '', carbs: '', fat: '' });
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => {
    if (!open || !user) return;
    setErr(''); setName(user.displayName || ''); setShow(user.showOnBoard !== false); setCex(user.countExercise !== false);
    setBody({ ...DEFAULT_BODY, sex: gender === 'female' ? 'female' : 'male', ...(user.body || {}) });
    const n = user.nutrition || {}; setNut({ kcal: n.kcal ?? '', protein: n.protein ?? '', carbs: n.carbs ?? '', fat: n.fat ?? '' });
  }, [open]);
  if (!user) return null;
  const t = calcTargets(body), setB = (k, v) => setBody(b => ({ ...b, [k]: v }));
  const apply = () => t && setNut({ kcal: t.kcal, protein: t.protein, carbs: t.carbs, fat: t.fat });
  const fromMacros = macroKcal(nut);
  const save = async () => {
    setErr('');
    if (!name.trim()) return setErr('請輸入暱稱');
    if (nut.kcal !== '' && +nut.kcal > 0 && +nut.kcal < 1200) return setErr('每日熱量目標不能低於 1200 大卡。需要更低的飲食計畫請由醫師或營養師安排。');
    const num = v => v === '' || v == null ? null : Math.max(0, Math.round(+v));
    const n = { kcal: num(nut.kcal), protein: num(nut.protein), carbs: num(nut.carbs), fat: num(nut.fat) };
    const hasN = Object.values(n).some(v => v != null);
    const patch = { displayName: name.trim().slice(0, 30), showOnBoard: show, countExercise: cex,
      body: { sex: body.sex, age: +body.age || null, height: +body.height || null, weight: +body.weight || null, activity: body.activity, goal: body.goal },
      nutrition: hasN ? { kcal: n.kcal || fromMacros || 0, protein: n.protein || 0, carbs: n.carbs || 0, fat: n.fat || 0 } : null };
    setBusy(true);
    try { await onSave(patch); onClose(); } catch (x) { setErr('儲存失敗：' + (x && x.message ? x.message : '請稍後再試')); }
    setBusy(false);
  };
  const lbl = 'text-xs text-mute', inp = 'mt-1 w-full h-11 rounded-xl bg-bg border border-line px-3 text-base text-ink tabular-nums focus:outline-none focus:border-acc';
  const seg = (val, opts, on) => (
    <div className="grid p-1 rounded-xl bg-bg border border-line" style={{ gridTemplateColumns: `repeat(${opts.length}, minmax(0,1fr))` }}>
      {opts.map(o => <button key={o.k} type="button" onClick={() => on(o.k)} className={`h-9 rounded-lg text-sm font-semibold ${val === o.k ? 'bg-acc text-onacc' : 'text-mute hover:text-ink'}`}>{o.l}</button>)}
    </div>);
  return (
    <Modal open={open} onClose={onClose} title="設定" wide>
      <section className="grid gap-3">
        <h3 className="font-bold">個人資料</h3>
        <label className={lbl}>暱稱（健人榜上顯示的名字）<input className={inp} value={name} maxLength={30} onChange={e => setName(e.target.value)} /></label>
        <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-line bg-bg cursor-pointer">
          <span className="text-sm"><b className="block">在健人榜顯示我</b><span className="text-xs text-mute">只公開暱稱與打卡天數，不會顯示 Email 或身體數據</span></span>
          <input type="checkbox" className="w-5 h-5 accent-[rgb(var(--acc))]" checked={show} onChange={e => setShow(e.target.checked)} />
        </label>
      </section>

      <section className="mt-6 pt-5 border-t border-line grid gap-3">
        <h3 className="font-bold">偏好設定｜計算 TDEE</h3>
        <p className="text-xs text-mute -mt-2">依身體數據與活動量估算每日總消耗熱量（Mifflin-St Jeor 公式）。數據只存在你的帳號，不會公開。</p>
        <div><p className={lbl + ' mb-1'}>生理性別（計算用）</p>{seg(body.sex, [{ k: 'male', l: '男' }, { k: 'female', l: '女' }], v => setB('sex', v))}</div>
        <div className="grid grid-cols-3 gap-2">
          <label className={lbl}>年齡<input className={inp} type="number" inputMode="numeric" min="10" max="100" value={body.age} onChange={e => setB('age', e.target.value)} /></label>
          <label className={lbl}>身高（cm）<input className={inp} type="number" inputMode="decimal" min="100" max="250" value={body.height} onChange={e => setB('height', e.target.value)} /></label>
          <label className={lbl}>體重（kg）<input className={inp} type="number" inputMode="decimal" min="25" max="300" step="0.1" value={body.weight} onChange={e => setB('weight', e.target.value)} /></label>
        </div>
        <div>
          <p className={lbl + ' mb-1'}>活動量</p>
          <div className="grid gap-1.5">
            {ACTIVITY.map(a => (
              <button key={a.k} type="button" onClick={() => setB('activity', a.k)} className={`flex items-center justify-between gap-3 px-3 h-12 rounded-xl border text-left ${body.activity === a.k ? 'border-acc bg-acc/10' : 'border-line bg-bg hover:border-acc/50'}`}>
                <span className="text-sm"><b>{a.l}</b><span className="text-mute ml-2 text-xs">{a.d}</span></span>
                <span className="text-xs text-mute tabular-nums">×{a.f}</span>
              </button>))}
          </div>
        </div>
        <div><p className={lbl + ' mb-1'}>目標</p>{seg(body.goal, GOALS, v => setB('goal', v))}</div>
        {t ? (
          <div className="rounded-xl border border-acc/40 bg-acc/[0.07] p-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div><p className="text-xs text-mute">基礎代謝 BMR</p><p className="font-d text-xl font-bold tabular-nums">{t.bmr}</p></div>
              <div><p className="text-xs text-mute">每日消耗 TDEE</p><p className="font-d text-xl font-bold tabular-nums">{t.tdee}</p></div>
              <div><p className="text-xs text-mute">建議攝取</p><p className="font-d text-xl font-bold text-acct tabular-nums">{t.kcal}</p></div>
            </div>
            <p className="mt-2 text-center text-sm">蛋白質 <b>{t.protein}g</b>・碳水 <b>{t.carbs}g</b>・脂肪 <b>{t.fat}g</b></p>
            {t.note && <p className="mt-2 text-sm font-semibold text-[#9a5b00] leading-relaxed">{t.note}</p>}
            <button type="button" onClick={apply} className="mt-3 w-full h-11 rounded-xl bg-acc text-onacc font-bold hover:brightness-110">套用為每日營養目標</button>
          </div>
        ) : <p className="text-sm text-mute">填入年齡、身高、體重後就會算出建議值。</p>}
      </section>

      <section className="mt-6 pt-5 border-t border-line grid gap-3">
        <h3 className="font-bold">每日營養目標</h3>
        <p className="text-xs text-mute -mt-2">可直接用上方的建議值，也可以自己調整；會顯示在打卡欄，之後的食物分析也會以它為目標。</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[['kcal', '熱量（kcal）'], ['protein', '蛋白質（g）'], ['carbs', '碳水（g）'], ['fat', '脂肪（g）']].map(([k, l]) => (
            <label key={k} className={lbl}>{l}<input className={inp} type="number" inputMode="numeric" min="0" value={nut[k]} onChange={e => setNut(n => ({ ...n, [k]: e.target.value }))} /></label>))}
        </div>
        <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-line bg-bg cursor-pointer">
          <span className="text-sm"><b className="block">將運動消耗計入每日可用熱量</b><span className="text-xs text-mute">關閉後，運動消耗只做紀錄，不會增加剩餘可攝取熱量</span></span>
          <input type="checkbox" className="w-5 h-5 accent-[rgb(var(--acc))]" checked={cex} onChange={e => setCex(e.target.checked)} />
        </label>
        {fromMacros > 0 && <p className="text-xs text-mute">三大營養素合計約 <b className="text-ink">{fromMacros} kcal</b>{nut.kcal && Math.abs(fromMacros - nut.kcal) > 100 ? '，和熱量目標差距較大，可以再調整一下' : ''}。</p>}
      </section>

      {err && <p role="alert" className="mt-4 text-sm font-semibold text-[#e5484d]">{err}</p>}
      <div className="sticky bottom-0 -mx-5 -mb-5 mt-5 px-5 py-3 border-t border-line bg-panel flex gap-2 justify-end">
        <button onClick={onClose} className="h-11 px-4 rounded-xl border border-line font-semibold">取消</button>
        <button onClick={save} disabled={busy} className="h-11 px-6 rounded-xl bg-acc text-onacc font-bold hover:brightness-110 disabled:opacity-60">{busy ? '儲存中…' : '儲存設定'}</button>
      </div>
    </Modal>
  );
}
