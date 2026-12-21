/* =====================================================================
 * 健人就是腳勤｜每週個人化健身課表 — React App
 * 資料層由 services/api.js 依 VITE_DATA_SOURCE 切換：local（LocalStorage）或 firebase。
 * ===================================================================== */
import React, { useState, useEffect, useRef } from 'react';
import { GROUPS, EX, PAGES, TEMPLATES, FOCUS } from './data.js';
import { buildSeq, sampleSeq, drawScene } from './anim.js';
import { LS, rid } from './lib/storage.js';
import { ACTIVITY, GOALS, DEFAULT_BODY, calcTargets, macroKcal } from './lib/nutrition.js';
import { FOOD_CATS, FOODS, EXERCISES, MEALS, mealByTime } from './data/foods.js';
import { CLASS_SOURCE, STUDIOS, INTENSITY, CLASS_CATS, SCHEDULE, classKcal } from './data/classes.js';
import { api } from './services/api.js';
import FIREBASE_SRC from './services/api.firebase.js?raw';
import RULES_SRC from '../firestore.rules?raw';

/* ---------------- Icons（Lucide 路徑） ---------------- */
const IC = {
  dumbbell: '<path d="M14.4 14.4 9.6 9.6"/><path d="M18.66 21.51a2 2 0 1 1-2.83-2.82l-1.77 1.77a2 2 0 1 1-2.83-2.83l6.37-6.37a2 2 0 1 1 2.83 2.83l-1.77 1.77a2 2 0 1 1 2.83 2.83z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.4 12.77a2 2 0 1 1-2.83-2.83l1.77-1.77a2 2 0 1 1-2.83-2.83l2.83-2.83a2 2 0 1 1 2.83 2.83l1.77-1.77a2 2 0 1 1 2.83 2.83z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  timer: '<path d="M10 2h4"/><path d="m12 14 3-3"/><circle cx="12" cy="14" r="8"/>',
  gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>', pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
  list: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8M13 12h8M13 18h8"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  bell: '<path d="M10.27 21a2 2 0 0 0 3.46 0"/><path d="M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"/>',
  trend: '<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>', minus: '<path d="M5 12h14"/>',
  droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  watch: '<circle cx="12" cy="12" r="6"/><polyline points="12 10 12 12 13 13"/><path d="m16.13 7.66-.81-4.05a2 2 0 0 0-2-1.61h-2.68a2 2 0 0 0-2 1.61l-.78 4.05"/><path d="m7.88 16.36.8 4a2 2 0 0 0 2 1.61h2.72a2 2 0 0 0 2-1.61l.81-4.05"/>',
  pencil: '<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/>',
  pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  run: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
};
const Icon = ({ n, size = 18, className = '', fill = 'none' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: IC[n] }} />
);

/* ---------------- 工具 ---------------- */
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const weekStart = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
const DAYK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const DAYL = ['週一', '週二', '週三', '週四', '週五', '週六', '週日'];
const todayIdx = () => (new Date().getDay() + 6) % 7;
const GMAP = Object.fromEntries(GROUPS.map(g => [g.k, g]));
const BIG = ['chest', 'back', 'legs', 'shoulders'];

/* 開發者模式：網址含 ?dev=1 或 #dev、以開發者信箱登入，或在頁尾版本號連點 5 下 */
const DEV_EMAILS = ['dev@jianren.fit'];


const fromTemplate = (gender, n) => {
  const t = TEMPLATES[gender][n];
  return { template: `${gender}-${n}`, days: Object.fromEntries(DAYK.map((d, i) => [d, t.days[i]])), notes: Object.fromEntries(DAYK.map((d, i) => [d, t.notes[i]])) };
};
const WEEK_DAYS = 7;   // 本週進度一律以 7 天為分母（男女版、手機與電腦都相同，不受課表排程影響）

/* ---------------- 共用 UI ---------------- */
function Chip({ g, on, onClick, small, disabled }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on}
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium transition ${small ? 'h-8 px-3 text-[13px]' : 'h-10 px-4 text-sm'}
        ${on ? 'border-acc bg-acc text-onacc' : 'border-line bg-panel2 text-ink hover:border-acc/60'} disabled:opacity-40`}>
      <span className="w-2 h-2 rounded-full" style={{ background: on ? 'currentColor' : g.c }} />{g.l}
    </button>
  );
}
function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const h = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[92vh] overflow-auto rounded-2xl border border-line bg-panel shadow-2xl`}>
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 h-14 border-b border-line bg-panel">
          <h2 className="font-bold text-lg">{title}</h2>
          <button onClick={onClose} className="grid place-items-center w-10 h-10 rounded-lg hover:bg-panel2" aria-label="關閉"><Icon n="x" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ---------------- 導覽列 ---------------- */
function GenderSwitch({ gender, onChange }) {
  const f = gender === 'female';
  return (
    <button role="switch" aria-checked={f} aria-label="切換男生版或女生版課表" onClick={() => onChange(f ? 'male' : 'female')}
      className="relative flex items-center h-10 w-[112px] sm:w-[188px] rounded-full border border-line bg-panel p-1 text-sm font-semibold select-none">
      <span className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-acc transition-transform duration-300 ${f ? 'translate-x-full' : ''}`} />
      <span className={`relative z-10 flex-1 text-center transition-colors ${!f ? 'text-onacc' : 'text-mute'}`}>男<span className="hidden sm:inline">生版</span></span>
      <span className={`relative z-10 flex-1 text-center transition-colors ${f ? 'text-onacc' : 'text-mute'}`}>女<span className="hidden sm:inline">生版</span></span>
    </button>
  );
}
function Navbar({ user, gender, setGender, onLogin, onLogout, onSettings, dev }) {
  const [menu, setMenu] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center gap-2 sm:gap-3">
        <a href="#overview" className="flex items-center gap-2 mr-auto min-w-0">
          <span className="grid place-items-center w-9 h-9 shrink-0 rounded-lg bg-acc text-onacc"><Icon n="dumbbell" size={20} /></span>
          <span className="hidden min-[380px]:inline font-d text-[22px] sm:text-2xl font-extrabold leading-none truncate">健人就是<span className="text-acct">腳勤</span></span>
          {dev && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-acc text-onacc">DEV</span>}
        </a>
        <GenderSwitch gender={gender} onChange={setGender} />
        {user ? (
          <div className="relative">
            <button onClick={() => setMenu(m => !m)} className="flex items-center gap-2 h-10 pl-1 pr-1 sm:pr-3 rounded-full border border-line bg-panel hover:border-acc/60" aria-expanded={menu}>
              <span className="grid place-items-center w-8 h-8 rounded-full bg-acc text-onacc font-bold">{(user.displayName || '?').slice(0, 1)}</span>
              <span className="hidden sm:block text-sm max-w-[96px] truncate">{user.displayName}</span>
            </button>
            {menu && (
              <div className="absolute right-0 mt-2 w-60 rounded-xl border border-line bg-panel shadow-2xl p-2" onMouseLeave={() => setMenu(false)}>
                <div className="px-3 py-2">
                  <p className="font-semibold truncate">{user.displayName}</p>
                  <p className="text-xs text-mute truncate">{user.email}</p>
                  <p className="text-xs text-mute mt-1">登入方式：{user.provider === 'anonymous' ? '訪客' : 'Email／密碼'}</p>
                </div>
                <button onClick={() => { setMenu(false); onSettings(); }} className="w-full flex items-center gap-2 h-11 px-3 rounded-lg hover:bg-panel2 text-sm"><Icon n="settings" size={16} />設定（TDEE／營養目標）</button>
                {dev && <a href="#docs" onClick={() => setMenu(false)} className="w-full flex items-center gap-2 h-11 px-3 rounded-lg hover:bg-panel2 text-sm"><Icon n="database" size={16} />開發文件</a>}
                <button onClick={() => { setMenu(false); onLogout(); }} className="w-full flex items-center gap-2 h-11 px-3 rounded-lg hover:bg-panel2 text-sm"><Icon n="logout" size={16} />登出</button>
              </div>
            )}
          </div>
        ) : (
          <button onClick={onLogin} className="flex items-center gap-1.5 h-10 px-3 sm:px-4 rounded-full bg-ink text-bg font-semibold text-sm hover:opacity-90">
            <Icon n="login" size={16} /><span className="hidden sm:inline">登入／註冊</span><span className="sm:hidden">登入</span>
          </button>
        )}
      </div>
    </header>
  );
}

/* ---------------- 每日打卡欄 ---------------- */
const MOODS = ['重量突破', '狀態極佳', '泵感十足', '普通', '有點疲勞', '睡眠不足'];
function CheckinBar({ user, checkins, schedule, onSave, onOpenCal, onNeedLogin, onSettings, board, boardState, onOpenBoard, todayFood, onFood }) {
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

/* ---------------- 今日營養（打卡欄左側）：已攝取／目標 ---------------- */
const EMPTY_DAY = { items: [], exercise: [], water: 0 };
const sumDay = d => ((d && d.items) || []).reduce((a, x) => ({ kcal: a.kcal + (x.kcal || 0), protein: a.protein + (x.protein || 0), carbs: a.carbs + (x.carbs || 0), fat: a.fat + (x.fat || 0) }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
const exKcal = d => ((d && d.exercise) || []).reduce((a, e) => a + (e.kcal || 0), 0);
const r1 = v => Math.round(v * 10) / 10;
const pct = (v, t) => t > 0 ? Math.min(100, v / t * 100) : 0;
const waterGoal = u => { const w = u && u.body && +u.body.weight; return w ? Math.max(1500, Math.round(w * 35 / 50) * 50) : 2000; };
function NutritionMini({ user, day, onSettings, onNeedLogin, onFood }) {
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

/* ---------------- 健人榜 ---------------- */
const rankBoard = (list, wk) => [...list]
  .map(e => ({ ...e, week: e.weekKey === wk ? (e.weekDays || 0) : 0 }))
  .sort((a, b) => (b.days || 0) - (a.days || 0) || b.week - a.week || String(b.lastDate || '').localeCompare(String(a.lastDate || '')));
const MEDAL = ['#f5c542', '#c0c7cf', '#d08a4c'];
function BoardRows({ rows, me, max }) {
  return (
    <ol className="grid gap-1">
      {rows.slice(0, max).map((e, i) => (
        <li key={e.uid} className={`flex items-center gap-2.5 px-2 h-11 rounded-lg ${e.uid === me ? 'bg-acc/10 border border-acc/40' : ''}`}>
          <span className="grid place-items-center w-6 h-6 rounded-full text-xs font-bold shrink-0" style={i < 3 ? { background: MEDAL[i], color: '#1a1a1a' } : { border: '1px solid rgb(var(--line))' }}>{i + 1}</span>
          <span className="flex-1 min-w-0 truncate text-sm font-semibold">{e.displayName || '健身夥伴'}{e.uid === me && <span className="text-acct font-normal">（我）</span>}</span>
          <span className="text-right shrink-0 leading-tight"><b className="font-d text-lg tabular-nums">{e.days || 0}</b><span className="text-[11px] text-mute"> 天</span>
            <span className="block text-[11px] text-mute">本週 {e.week}</span></span>
        </li>))}
    </ol>
  );
}
function HeroBoard({ user, board, state, onOpenAll, onNeedLogin, className = '' }) {
  const wk = dkey(weekStart(new Date())), rows = rankBoard(board, wk), me = user && user.uid;
  const myRank = rows.findIndex(e => e.uid === me);
  const narrow = typeof window !== 'undefined' && window.innerWidth < 768;
  const max = narrow ? 3 : 5;
  return (
    <aside className={`rounded-2xl border border-line bg-panel p-4 flex flex-col ${className}`} aria-label="健人榜">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-bold flex items-center gap-2"><Icon n="trophy" className="text-acct" />健人榜</h2>
        <span className="text-[11px] text-mute">累計打卡天數</span>
      </div>
      {!user ? (
        <button onClick={onNeedLogin} className="flex-1 min-h-[96px] grid place-items-center text-sm text-mute rounded-xl border border-dashed border-line hover:border-acc/60">登入後查看夥伴們的打卡排行</button>
      ) : state === 'loading' && !rows.length ? (
        <p className="py-6 text-center text-sm text-mute">載入中…</p>
      ) : state === 'error' ? (
        <p className="py-6 text-center text-sm text-mute">健人榜暫時無法載入</p>
      ) : !rows.length ? (
        <p className="py-6 text-center text-sm text-mute">還沒有人上榜，打卡成為第一位上榜的健人！</p>
      ) : (<>
        <BoardRows rows={rows} me={me} max={max} />
        <div className="mt-auto pt-2 flex items-center justify-between text-xs text-mute">
          <span>{myRank >= 0 ? `我的名次：第 ${myRank + 1} 名` : user.showOnBoard === false ? '你已設定不顯示在健人榜' : '打卡後就會上榜'}</span>
          {rows.length > max && <button onClick={onOpenAll} className="text-acct font-semibold hover:underline">查看全部 {rows.length} 人</button>}
        </div>
      </>)}
    </aside>
  );
}
function BoardModal({ open, onClose, user, board }) {
  const rows = rankBoard(board, dkey(weekStart(new Date())));
  return (
    <Modal open={open} onClose={onClose} title="健人榜">
      <p className="text-sm text-mute mb-3">依累計打卡天數排名，同天數時比本週天數。只會顯示暱稱與天數。</p>
      <BoardRows rows={rows} me={user && user.uid} max={50} />
    </Modal>
  );
}

/* ---------------- 設定：個人資料、TDEE 問卷、每日營養目標 ---------------- */
function SettingsModal({ open, onClose, user, gender, onSave }) {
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

/* =====================================================================
 * 食物分析：每日攝取、三大營養素、運動消耗、飲水、記錄飲食
 * ===================================================================== */
const MACRO = [
  { k: 'protein', l: '蛋白質', c: '#2bb5a0' },
  { k: 'carbs', l: '碳水', c: '#e8a634' },
  { k: 'fat', l: '脂肪', c: '#e8743b' },
];
const WD_SHORT = ['一', '二', '三', '四', '五', '六', '日'];
const snap = f => ({ id: f.id, cat: f.cat || '自訂', name: f.name, serving: f.serving || '1 份', kcal: +f.kcal || 0, protein: +f.protein || 0, carbs: +f.carbs || 0, fat: +f.fat || 0 });

function FoodPage({ user, days, loadDay, saveDay, checkins, prefs, savePrefs, onSettings, onNeedLogin, toast }) {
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

const GARMIN_DAY = { k: 'day', l: '全日（Garmin）' };

function FoodRow({ f, fav, onPick, onFav }) {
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

function LogFoodModal({ open, onClose, onAdd, onGarmin, garminItems = [], prefs, savePrefs, isToday }) {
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

function ExerciseModal({ open, onClose, onAdd, user }) {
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

/* =====================================================================
 * 團課：課表、分類、上課紀錄（可同步打卡與運動消耗）
 * ===================================================================== */
const ICOLOR = Object.fromEntries(INTENSITY.map(i => [i.k, i]));
const CCAT = Object.fromEntries(CLASS_CATS.map(c => [c.k, c]));
const SNAME = Object.fromEntries(STUDIOS.map(x => [x.k, x.l]));
const hm = d => d.getHours() * 60 + d.getMinutes();
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

function ClassPage({ user, classLog, onLog, onDelete, onNeedLogin }) {
  const now = new Date(), today = dkey(now), ti = todayIdx(), ws = weekStart(now);
  const [day, setDay] = useState(ti), [studio, setStudio] = useState('all'), [cat, setCat] = useState('all');
  const [entry, setEntry] = useState(null), [open, setOpen] = useState(false);
  const dateOf = i => { const x = new Date(ws); x.setDate(ws.getDate() + i); return x; };
  const selDate = dkey(dateOf(day));
  const list = SCHEDULE.filter(c => c.day === day && (studio === 'all' || c.studio === studio) && (cat === 'all' || c.cat === cat)).sort((a, b) => a.start.localeCompare(b.start));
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
          <p className="mt-2 text-sm text-mute">{CLASS_SOURCE.gym}・{CLASS_SOURCE.month}課表（{CLASS_SOURCE.note}）</p>
        </div>
        <button onClick={() => start(null)} className="h-11 px-4 rounded-xl border border-line font-semibold flex items-center gap-1.5 hover:border-acc/60"><Icon n="plus" size={16} />手動新增上課紀錄</button>
      </section>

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
          {DAYL.map((l, i) => { const on = i === day, n = SCHEDULE.filter(c => c.day === i).length; return (
            <li key={l}><button onClick={() => setDay(i)} aria-pressed={on} className={`w-full h-16 rounded-2xl border flex flex-col items-center justify-center ${on ? 'bg-ink text-bg border-ink' : 'bg-bg border-line hover:border-acc/60'} ${i === ti && !on ? 'ring-2 ring-acc/50' : ''}`}>
              <span className={`text-[11px] font-semibold whitespace-nowrap ${on ? 'opacity-80' : 'text-mute'}`}>{l.slice(1)}{i === ti && <span className="hidden sm:inline">・今天</span>}</span>
              <span className="font-d text-xl font-bold leading-none">{dateOf(i).getDate()}</span>
              <span className={`text-[10px] ${on ? 'opacity-70' : 'text-mute'}`}>{n} 堂</span>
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
        {list.length ? (
          <ul className="mt-4 grid gap-2">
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
        ) : <p className="mt-6 py-6 text-center text-sm text-mute">這天沒有符合條件的課程。</p>}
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
            const n = SCHEDULE.filter(x => x.cat === c.k).length;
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

      <LogClassModal open={open} onClose={() => setOpen(false)} entry={entry} user={user} onLog={onLog} />
    </div>
  );
}

function LogClassModal({ open, onClose, entry, user, onLog }) {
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

/* ---------------- 登入／註冊 ---------------- */
function AuthModal({ open, onClose, onAuthed }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setErr(''); setF(x => ({ ...x, password: '' })); } }, [open]);
  const run = async fn => { setBusy(true); setErr(''); try { onAuthed(await fn()); } catch (x) { setErr(x.message); } setBusy(false); };
  const submit = e => { e.preventDefault(); run(() => mode === 'login' ? api.signIn(f) : api.signUp(f)); };
  const inp = 'w-full h-11 rounded-xl bg-bg border border-line pl-10 pr-3 text-base focus:outline-none focus:border-acc';
  return (
    <Modal open={open} onClose={onClose} title={mode === 'login' ? '登入帳號' : '建立帳號'}>
      <div className="grid grid-cols-2 p-1 rounded-xl bg-bg border border-line mb-4">
        {[['login', '登入'], ['signup', '註冊']].map(([k, l]) => (
          <button key={k} onClick={() => { setMode(k); setErr(''); }} className={`h-9 rounded-lg text-sm font-semibold ${mode === k ? 'bg-panel2 text-ink' : 'text-mute'}`}>{l}</button>
        ))}
      </div>
      <form onSubmit={submit} className="grid gap-3">
        {mode === 'signup' && <label className="relative block"><span className="sr-only">暱稱</span><Icon n="user" size={16} className="absolute left-3.5 top-3.5 text-mute" />
          <input className={inp} placeholder="暱稱" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} autoComplete="nickname" /></label>}
        <label className="relative block"><span className="sr-only">Email</span><Icon n="mail" size={16} className="absolute left-3.5 top-3.5 text-mute" />
          <input className={inp} type="email" placeholder="Email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} autoComplete="email" required /></label>
        <label className="relative block"><span className="sr-only">密碼</span><Icon n="lock" size={16} className="absolute left-3.5 top-3.5 text-mute" />
          <input className={inp} type="password" placeholder="密碼（至少 6 碼）" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /></label>
        {err && <p className="text-sm text-[#e5484d] flex items-center gap-1.5"><Icon n="alert" size={15} />{err}</p>}
        <button disabled={busy} className="h-11 rounded-xl bg-acc text-onacc font-bold hover:brightness-110 disabled:opacity-50">{mode === 'login' ? '登入' : '建立帳號並登入'}</button>
      </form>
      {mode === 'login' && <p className="mt-3 text-sm text-mute text-center">還沒有帳號？<button onClick={() => { setMode('signup'); setErr(''); }} className="text-acct font-semibold hover:underline">免費註冊</button></p>}
      {api.guestEnabled && <button onClick={() => run(api.signInGuest)} disabled={busy} className="mt-2 w-full h-10 text-sm text-mute hover:text-ink">先以訪客身分試用</button>}
      {api.mode === 'local' && <p className="mt-3 text-xs text-mute leading-relaxed border-t border-line pt-3">預覽模式：帳號與紀錄只存在這台裝置的瀏覽器。正式上線改接 Firebase 後即可跨裝置同步。</p>}
    </Modal>
  );
}

/* ---------------- 歷史打卡月曆 ---------------- */
function CalendarModal({ open, onClose, checkins, onDelete }) {
  const [m, setM] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [sel, setSel] = useState(() => dkey(new Date()));
  const y = m.getFullYear(), mo = m.getMonth(), first = (new Date(y, mo, 1).getDay() + 6) % 7, dim = new Date(y, mo + 1, 0).getDate();
  const prefix = `${y}-${pad(mo + 1)}`, monthRecs = Object.values(checkins).filter(r => r.date.startsWith(prefix));
  const cnt = {}; monthRecs.forEach(r => r.muscles.forEach(k => { cnt[k] = (cnt[k] || 0) + 1; }));
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  let streak = 0; { const d = new Date(); if (!checkins[dkey(d)]) d.setDate(d.getDate() - 1); while (checkins[dkey(d)]) { streak++; d.setDate(d.getDate() - 1); } }
  const r = checkins[sel], tk = dkey(new Date());
  const recent = Object.values(checkins).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  const shift = n => setM(new Date(y, mo + n, 1));
  return (
    <Modal open={open} onClose={onClose} title="歷史痕跡" wide>
      <div className="grid grid-cols-3 gap-2 mb-4">
        {[['本月訓練', monthRecs.length + ' 天'], ['連續打卡', streak + ' 天'], ['本月最常練', top ? GMAP[top[0]].l : '—']].map(([a, b]) => (
          <div key={a} className="rounded-xl bg-bg border border-line p-3"><p className="text-xs text-mute">{a}</p><p className="font-d text-2xl font-bold">{b}</p></div>
        ))}
      </div>
      <div className="flex items-center justify-between mb-2">
        <button onClick={() => shift(-1)} className="grid place-items-center w-10 h-10 rounded-lg hover:bg-panel2" aria-label="上個月"><Icon n="left" /></button>
        <p className="font-bold">{y} 年 {mo + 1} 月</p>
        <button onClick={() => shift(1)} className="grid place-items-center w-10 h-10 rounded-lg hover:bg-panel2" aria-label="下個月"><Icon n="right" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-mute mb-1">{DAYL.map(d => <span key={d}>{d.slice(1)}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: first }).map((_, i) => <span key={'b' + i} />)}
        {Array.from({ length: dim }).map((_, i) => {
          const k = `${prefix}-${pad(i + 1)}`, rc = checkins[k];
          return (
            <button key={k} onClick={() => setSel(k)} className={`aspect-square sm:aspect-[5/4] rounded-lg border p-1 flex flex-col items-center justify-between text-sm transition
              ${sel === k ? 'border-acc' : 'border-line'} ${rc ? 'bg-acc/10' : 'bg-bg'} ${k === tk ? 'font-extrabold text-acct' : ''}`}>
              <span>{i + 1}</span>
              <span className="flex gap-0.5 min-h-[6px]">{rc && rc.muscles.slice(0, 4).map(g => <i key={g} className="w-1.5 h-1.5 rounded-full" style={{ background: GMAP[g].c }} />)}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 rounded-xl border border-line bg-bg p-4 min-h-[96px]">
        <p className="text-sm text-mute mb-2">{sel.replace(/-/g, '/')}</p>
        {r ? (<>
          <div className="flex flex-wrap gap-1.5">{r.muscles.map(g => <span key={g} className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[13px] border border-line"><i className="w-2 h-2 rounded-full" style={{ background: GMAP[g].c }} />{GMAP[g].l}</span>)}</div>
          {r.note && <p className="mt-2 text-sm">{r.note}</p>}
          <button onClick={() => onDelete(sel)} className="mt-3 inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm text-mute border border-line hover:text-[#e5484d] hover:border-[#e5484d]/50"><Icon n="trash" size={14} />刪除這筆紀錄</button>
        </>) : <p className="text-sm text-mute">這天沒有訓練紀錄。</p>}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-mute">{GROUPS.map(g => <span key={g.k} className="inline-flex items-center gap-1"><i className="w-2 h-2 rounded-full" style={{ background: g.c }} />{g.l}</span>)}</div>
      <section className="mt-5 pt-4 border-t border-line">
        <h3 className="font-bold mb-2 flex items-center gap-1.5"><Icon n="history" size={16} className="text-acct" />最近的訓練痕跡</h3>
        {recent.length ? (
          <ol className="grid gap-1.5">
            {recent.map(rc => (
              <li key={rc.date}><button onClick={() => { const [yy, mm] = rc.date.split('-').map(Number); setM(new Date(yy, mm - 1, 1)); setSel(rc.date); }}
                className={`w-full text-left flex items-start gap-3 p-2.5 rounded-xl border ${sel === rc.date ? 'border-acc' : 'border-line'} bg-bg hover:border-acc/60`}>
                <span className="font-d font-bold tabular-nums w-12 shrink-0">{rc.date.slice(5).replace('-', '/')}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap gap-1">{rc.muscles.map(g => <span key={g} className="inline-flex items-center gap-1 text-[12px] px-1.5 rounded-full border border-line"><i className="w-1.5 h-1.5 rounded-full" style={{ background: GMAP[g].c }} />{GMAP[g].l}</span>)}</span>
                  {rc.note && <span className="block mt-0.5 text-xs text-mute truncate">{rc.note}</span>}
                </span>
              </button></li>))}
          </ol>
        ) : <p className="text-sm text-mute">還沒有打卡紀錄，今天就留下第一筆吧。</p>}
      </section>
    </Modal>
  );
}

/* ---------------- 動作動畫 ---------------- */
function Figure({ ex, rx }) {
  const gRef = useRef(null), labRef = useRef(null), barRef = useRef(null), boxRef = useRef(null), pos = useRef(null);
  const [play, setPlay] = useState(() => !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches));
  const tk = rx.tempo.join(',');
  useEffect(() => {
    const seq = ex.cycle ? null : buildSeq(ex.first, rx.tempo, ex.labels);
    const total = ex.cycle ? rx.tempo.reduce((a, b) => a + b, 0) : seq.reduce((s, x) => s + x.d, 0);
    if (pos.current == null) pos.current = ex.cycle ? 0 : seq[0].d;
    const render = el => {
      if (ex.cycle) { const u = el / total; gRef.current.innerHTML = drawScene(ex, 0, .85, u); labRef.current.textContent = play ? ex.cycleLabel(u) : '已暫停'; }
      else { const st = sampleSeq(seq, el); gRef.current.innerHTML = drawScene(ex, st.k, st.i); labRef.current.textContent = play ? st.lab : '已暫停'; }
      barRef.current.style.width = (el / total * 100).toFixed(1) + '%';
    };
    pos.current = Math.min(pos.current, total);
    render(pos.current);
    if (!play) return;
    let raf = 0, vis = true, last = performance.now();
    const io = window.IntersectionObserver ? new IntersectionObserver(es => { vis = es[0].isIntersecting; }) : null;
    if (io) io.observe(boxRef.current);
    const tick = now => { raf = requestAnimationFrame(tick); const dt = Math.min((now - last) / 1000, .1); last = now; if (!vis) return; pos.current = (pos.current + dt) % total; render(pos.current); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); if (io) io.disconnect(); };
  }, [play, tk, ex.id]);
  return (
    <div className="bg-figbg border-b md:border-b-0 md:border-r border-line">
    <div ref={boxRef} className="fig md:sticky md:top-[124px]">
      <svg viewBox="0 0 240 180" className="block w-full h-auto" role="img" aria-label={`${ex.name} 動作示範動畫`}><g ref={gRef} /></svg>
      <div className="flex items-center gap-3 px-4 pb-4">
        <button onClick={() => setPlay(p => !p)} className="grid place-items-center w-10 h-10 shrink-0 rounded-full border border-line hover:border-acc text-ink" aria-label={play ? '暫停動畫' : '播放動畫'}>
          <Icon n={play ? 'pause' : 'play'} size={16} />
        </button>
        <div className="flex-1">
          <div className="flex justify-between text-xs"><span ref={labRef} className="font-semibold text-acct" /><span className="text-mute">{ex.cycle || ex.noLog ? '動作示意' : `節奏 ${rx.tempo.join('-')} 秒`}</span></div>
          <div className="mt-1.5 h-1 rounded-full bg-line overflow-hidden"><div ref={barRef} className="h-full bg-acc/70" /></div>
        </div>
      </div>
    </div>
    </div>
  );
}

/* ---------------- 組間休息計時器 ---------------- */
const restSeconds = t => { const n = parseFloat(t) || 60; return /分/.test(t) ? n * 60 : n; };
function beep() {
  try {
    const ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
    [0, .35, .7].forEach(t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(.25, ctx.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + t + .25);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + .3); });
  } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
}
function RestTimer({ label, title = '組間休息' }) {
  const total = restSeconds(label);
  const [end, setEnd] = useState(null), [left, setLeft] = useState(total), [done, setDone] = useState(false), [paused, setPaused] = useState(null);
  useEffect(() => { setEnd(null); setPaused(null); setDone(false); setLeft(total); }, [total]);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => { const l = (end - Date.now()) / 1000; if (l <= 0) { setLeft(0); setEnd(null); setDone(true); beep(); } else setLeft(l); }, 200);
    return () => clearInterval(id);
  }, [end]);
  const running = !!end;
  const press = () => {
    if (done) { setDone(false); setLeft(total); return; }
    if (running) { setPaused(left); setEnd(null); return; }
    try { if (!beep.ctx) { beep.ctx = new (window.AudioContext || window.webkitAudioContext)(); } beep.ctx.resume && beep.ctx.resume(); } catch (e) {}
    setEnd(Date.now() + (paused != null ? paused : total) * 1000); setPaused(null);
  };
  const reset = e => { e.stopPropagation(); setEnd(null); setPaused(null); setDone(false); setLeft(total); };
  const active = running || paused != null || done;
  const shown = Math.ceil(left);
  return (
    <div className={`relative rounded-xl border px-3 py-2.5 transition-colors ${done ? 'flash border-acc' : running ? 'bg-acc/10 border-acc' : 'bg-bg border-line'}`}>
      <button onClick={press} className="w-full text-left" aria-label={done ? '計時結束，點擊關閉提示' : running ? '暫停計時' : `開始 ${label} ${title}倒數`}>
        <span className="text-xs flex items-center gap-1 text-mute whitespace-nowrap"><Icon n={done ? 'bell' : 'timer'} size={13} />{done ? '時間到！' : running ? '倒數中・點擊暫停' : paused != null ? '已暫停・點擊繼續' : <>{title}<span className="ml-auto pr-0.5 text-acct font-semibold">▶ 計時</span></>}</span>
        <span className="block font-d text-xl font-bold leading-tight mt-0.5 tabular-nums">{active ? `${Math.floor(shown / 60)}:${pad(shown % 60)}` : label}</span>
      </button>
      {running && <span className="absolute left-0 bottom-0 h-[3px] rounded-b-xl bg-acc" style={{ width: (left / total * 100) + '%' }} />}
      {active && <button onClick={reset} className="absolute top-1.5 right-1.5 grid place-items-center w-8 h-8 rounded-lg hover:bg-panel2" aria-label="重置計時器"><Icon n="reset" size={14} /></button>}
    </div>
  );
}

/* ---------------- 個人負重紀錄 ---------------- */
const topReps = r => { if (/力竭/.test(r)) return null; const m = (r.match(/\d+/g) || []).map(Number); return m.length ? Math.max(...m) : null; };
function LogBox({ ex, rx, entries, onSave, onDelete }) {
  const L = ex.log || { l1: '今日重量（kg）', l2: '次數（最佳一組）', u1: 'kg', u2: '' };
  const tk = dkey(new Date()), todayE = entries.find(e => e.date === tk), last = entries.find(e => e.date !== tk);
  const [kg, setKg] = useState(''), [reps, setReps] = useState('');
  useEffect(() => { setKg(todayE ? String(todayE.kg) : last ? String(last.kg) : ''); setReps(todayE ? String(todayE.reps) : ''); }, [ex.id, todayE && todayE.updatedAt]);
  const best = entries.reduce((b, e) => (!b || e.kg > b.kg || (e.kg === b.kg && e.reps > b.reps)) ? e : b, null);
  const ref = todayE || last, top = ex.log ? null : topReps(rx.reps || '');
  const ready = ref && top && ref.reps >= top;
  const delta = todayE && last ? Math.round((todayE.kg - last.kg) * 10) / 10 : null;
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const save = async e => {
    e.preventDefault(); setErr('');
    const k = parseFloat(String(kg).replace(',', '.')), r = parseInt(reps, 10);
    if (!(k >= 0)) return setErr(`請輸入${L.l1.replace(/（.*）/, '')}`);
    if (!(r > 0)) return setErr(`請輸入${L.l2.replace(/（.*）/, '')}`);
    setBusy(true);
    try { await onSave(ex.id, { date: tk, kg: k, reps: r }); } catch (x) { setErr('儲存失敗：' + (x && x.message ? x.message : '請稍後再試')); }
    setBusy(false);
  };
  const fmt = e => ex.log ? `${e.kg} ${L.u1}・${e.reps}${L.u2}` : `${e.kg > 0 ? e.kg + ' kg' : '自體重'} × ${e.reps}`;
  const inp = 'w-full h-11 rounded-xl bg-bg border border-line px-3 text-ink placeholder:text-mute/50 font-d text-lg font-bold tabular-nums focus:outline-none focus:border-acc';
  return (
    <section className="rounded-xl border border-line bg-panel2/60 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mb-3">
        <h4 className="font-bold flex items-center gap-1.5"><Icon n="trend" size={16} className="text-acct" />{ex.log ? '訓練紀錄' : '負重紀錄'}</h4>
        <p className="text-[13px] text-mute">
          {last ? <>上次 {last.date.slice(5).replace('-', '/')}：<b className="text-ink">{fmt(last)}</b></> : todayE ? <>今日：<b className="text-ink">{fmt(todayE)}</b></> : '還沒有紀錄'}
          {best && entries.length > 1 && <span className="ml-2">最佳 <b className="text-ink">{fmt(best)}</b></span>}
        </p>
      </div>
      <form onSubmit={save} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 items-end">
        <label className="text-xs text-mute">{L.l1}
          <input className={inp + ' mt-1'} type="number" inputMode="decimal" step="0.5" min="0" placeholder="0" value={kg} onChange={e => setKg(e.target.value)} /></label>
        <label className="text-xs text-mute">{L.l2}
          <input className={inp + ' mt-1'} type="number" inputMode="numeric" step="1" min="1" placeholder={top ? String(top) : '10'} value={reps} onChange={e => setReps(e.target.value)} /></label>
        <button disabled={busy} className="h-11 px-4 rounded-xl bg-acc text-onacc font-bold hover:brightness-110 whitespace-nowrap disabled:opacity-60">{busy ? '儲存中…' : todayE ? '更新' : '儲存'}</button>
      </form>
      {err && <p role="alert" className="mt-2 text-[13px] font-semibold text-[#e5484d] flex items-start gap-1.5"><Icon n="alert" size={14} className="mt-0.5 shrink-0" />{err}</p>}
      {(ready || delta) ? (
        <p className="mt-2 text-[13px] text-acct font-semibold">
          {delta ? `比上次 ${delta > 0 ? '+' : ''}${delta} ${L.u1}。` : ''}{ready ? `已做到 ${top} 下的次數上限，下次可加重 2.5–5%。` : ''}
        </p>) : null}
      {entries.length > 0 && (
        <ol className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar" aria-label="最近紀錄">
          {entries.slice(0, 6).map(e => (
            <li key={e.date} className="shrink-0 inline-flex items-center gap-1 h-8 pl-2.5 pr-1 rounded-full border border-line text-[13px] bg-panel">
              <span className="text-mute">{e.date.slice(5).replace('-', '/')}</span><b className="tabular-nums">{ex.log ? `${e.kg}${L.u1}・${e.reps}${L.u2}` : `${e.kg > 0 ? e.kg : 'BW'}×${e.reps}`}</b>
              <button onClick={() => onDelete(ex.id, e.date)} className="grid place-items-center w-6 h-6 rounded-full text-mute hover:text-[#e5484d]" aria-label={`刪除 ${e.date} 紀錄`}><Icon n="x" size={12} /></button>
            </li>))}
        </ol>)}
    </section>
  );
}

function ExerciseCard({ ex, gender, main, entries, onLog, onDelLog }) {
  const rx = ex.rx[gender === 'female' ? 'f' : 'm'];
  const stats = [rx.plan ? ['配置', rx.plan, 'list'] : ['組數 × 次數', `${rx.sets} × ${rx.reps}`, 'list'], ['rest'], ['RPE', rx.rpe, 'gauge'], rx.alt ? [rx.alt[0], rx.alt[1], 'zap'] : ['離心', `${rx.tempo[0]} 秒`, 'zap']];
  return (
    <article id={'ex-' + ex.id} className="rounded-2xl border border-line bg-panel overflow-hidden grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Figure ex={ex} rx={rx} />
      <div className="p-5 sm:p-6 flex flex-col gap-5">
        <header>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className={`text-xs font-bold px-2 py-1 rounded-md ${main ? 'bg-acc text-onacc' : 'bg-panel2 text-mute border border-line'}`}>{main ? '主菜單' : '選配／替換'}</span>
            {rx.tag && <span className="text-xs font-semibold text-acct">{rx.tag}</span>}
          </div>
          <h3 className="text-xl sm:text-2xl font-bold leading-tight">{ex.name}</h3>
          <p className="text-sm text-mute">{ex.en}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ex.targets.map((t, i) => <span key={t} className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[13px] ${i === 0 ? 'bg-acc/15 text-acct border border-acc/30' : 'border border-line text-mute'}`}>{i === 0 && <Icon n="target" size={13} />}{t}</span>)}
          </div>
        </header>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {stats.map(([a, b, ic]) => a === 'rest' ? <RestTimer key="rest" label={rx.rest} title={ex.timerTitle} /> : (
            <div key={a} className="rounded-xl bg-bg border border-line px-3 py-2.5">
              <dt className="text-xs text-mute flex items-center gap-1"><Icon n={ic} size={13} />{a}</dt>
              <dd className="font-d text-lg sm:text-xl font-bold leading-tight mt-0.5">{b}</dd>
            </div>
          ))}
        </dl>
        {rx.note && <p className="text-sm text-acct/90 -mt-2">{rx.note}</p>}
        <section>
          <h4 className="font-bold mb-2">動作要領</h4>
          <ol className="grid gap-2.5">
            {ex.steps.map(([k, v], i) => (
              <li key={k} className="grid grid-cols-[28px_minmax(0,1fr)] gap-2 text-[15px] leading-relaxed">
                <span className="grid place-items-center w-6 h-6 mt-0.5 rounded-full bg-panel2 border border-line text-xs font-bold text-mute">{i + 1}</span>
                <p><b className="text-ink">{k}｜</b><span className="text-ink/85">{v}</span></p>
              </li>
            ))}
          </ol>
        </section>
        <section className="rounded-xl border border-acc/25 bg-acc/[0.06] p-4">
          <h4 className="font-bold mb-2 flex items-center gap-1.5 text-acct"><Icon n="alert" size={16} />教練小細節・常見錯誤</h4>
          <ul className="grid gap-1.5 text-[15px] leading-relaxed">
            {ex.tips.map(t => <li key={t} className="pl-4 relative before:content-[''] before:absolute before:left-0 before:top-[0.7em] before:w-1.5 before:h-1.5 before:rounded-full before:bg-acc">{t}</li>)}
          </ul>
        </section>
        {!ex.noLog && <LogBox ex={ex} rx={rx} entries={entries || []} onSave={onLog} onDelete={onDelLog} />}
      </div>
    </article>
  );
}

/* ---------------- 肌群分頁 ---------------- */
function GroupPage({ id, gender, logs, onLog, onDelLog }) {
  const P = PAGES[id], g = gender === 'female' ? 'f' : 'm', order = P.order[g];
  return (
    <div className="grid gap-6">
      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start">
        <div>
          <p className="font-d text-acct font-bold tracking-wide">{P.en} · {gender === 'female' ? '女生版' : '男生版'}</p>
          <h1 className="font-d text-4xl sm:text-5xl font-extrabold leading-none mt-1">{P.title}</h1>
          <p className="mt-3 text-ink/85 leading-relaxed max-w-[60ch]">{P.focus[g]}</p>
          <p className="mt-3 text-sm text-mute">建議一次訓練：從「主菜單」的前 {P.main[g]} 個動作開始，依序執行；選配動作可替換或在狀態好時加做。</p>
        </div>
        <div className="rounded-2xl border border-line bg-panel p-5">
          <h2 className="font-bold mb-3 text-sm text-mute">重點肌群訓練量比例</h2>
          <div className="grid gap-2.5">
            {P.ratio[g].map(([l, v], i) => (
              <div key={l} className="grid grid-cols-[88px_minmax(0,1fr)_40px] items-center gap-2 text-sm">
                <span>{l}</span>
                <span className="h-2.5 rounded-full bg-line overflow-hidden"><span className="block h-full rounded-full bg-acc transition-all duration-500" style={{ width: v * 2 + '%', opacity: 1 - i * .18 }} /></span>
                <span className="text-right font-d font-bold">{v}%</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="grid gap-5">{order.map((eid, i) => <ExerciseCard key={eid} ex={EX[eid]} gender={gender} main={i < P.main[g]} entries={logs[eid]} onLog={onLog} onDelLog={onDelLog} />)}</div>
    </div>
  );
}

/* ---------------- 總覽與週課表 ---------------- */
function Overview({ gender, schedule, setSchedule, isTemplate, go }) {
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

/* ---------------- 開發文件 ---------------- */
const DOCS = [
  ['網站架構', `/ (SPA，hash 路由)
├─ Navbar：Logo｜男生版/女生版切換｜登入/頭像選單
├─ CheckinBar：今日日期、本週進度（/7 天）、今日營養目標｜肌群多選、備註、完成打卡、歷史痕跡｜健人榜
├─ Tabs（手機版橫向滑動）
│  ├─ #overview   總覽與週課表（建議分化、排程器、訓練量）
│  ├─ #classes    團課（本週課表、分類、上課紀錄）
│  ├─ #food       食物分析（攝取／目標、三大營養素、飲水、運動消耗、記錄飲食）
│  ├─ #chest      胸部訓練        ✅
│  ├─ #back       背部訓練        ✅
│  ├─ #legs       腿部訓練        ✅
│  ├─ #shoulders  肩部訓練        ✅
│  ├─ #core       腹部與核心      ✅
│  ├─ #biceps     二頭肌          ✅
│  ├─ #triceps    三頭肌          ✅
│  ├─ #kettlebell 壺鈴訓練（全身協調與爆發）✅
│  ├─ #cardio     有氧與恢復      ✅
│  └─ #docs       開發文件（僅開發者模式可見）
├─ ExerciseCard：動畫｜處方（休息時間＝倒數計時器）｜要領｜教練提醒｜負重紀錄
└─ Modals：AuthModal（Email／密碼登入與註冊、訪客試用）、CalendarModal（歷史痕跡）、
           SettingsModal（個人資料、TDEE 問卷、每日營養目標）、BoardModal（健人榜全部名次）

開發者模式（顯示 DEV 標籤與開發文件）：
  1. 網址加上 ?dev=1 或 #dev
  2. 以 dev@jianren.fit 登入（DEV_EMAILS 可增減）
  3. 頁尾「v1.0」3 秒內連點 5 下（再點 5 下關閉）`],
  ['動作庫統計（自動計算）', `動作總數：${Object.keys(EX).length} 個（src/data.js 的 EX）
${Object.entries(PAGES).map(([k, P]) => `  ${(P.title + '　　　　').slice(0, 6)} #${k.padEnd(11)} ${String(P.order.m.length).padStart(2)} 個動作`).join('\n')}
每個動作：SVG 關節動畫＋男女版處方（組數／次數／休息／RPE／節奏）＋4 步驟要領＋教練提醒＋組間計時器＋負重紀錄`],
  ['專案檔案結構（Vite + React + Tailwind）', `src/
  main.jsx  App.jsx
  services/api.local.js      // 目前預覽：LocalStorage 模擬
  services/api.firebase.js   // 正式版：換掉 import 即可
  data/groups.js  data/templates.js
  data/exercises/chest.js  legs.js  back.js ...
  anim/figure.js             // 關節角度動畫引擎（FK + IK）
  components/Navbar.jsx GenderSwitch.jsx CheckinBar.jsx
             AuthModal.jsx CalendarModal.jsx Figure.jsx ExerciseCard.jsx
  pages/Overview.jsx GroupPage.jsx`],
  ['Firestore Schema', `users/{uid}
  displayName: string
  email: string
  photoURL: string | null
  provider: "password" | "anonymous"
  gender: "male" | "female"        // 男生版/女生版偏好
  weeklyGoal: number               // 每週目標天數
  showOnBoard: boolean             // 是否顯示在健人榜
  countExercise: boolean           // 運動消耗是否計入每日可用熱量
  body: { sex, age, height, weight, activity, goal }      // TDEE 問卷（只有本人可讀）
  nutrition: { kcal, protein, carbs, fat }                // 每日營養目標
  createdAt: Timestamp

users/{uid}/checkins/{YYYY-MM-DD}  // 以日期當文件 ID：一天一筆、可覆寫
  date: "2026-12-10"
  muscles: ["chest","triceps"]     // chest|back|legs|shoulders|biceps|triceps|core|kettlebell|cardio|classes
  note: "臥推 80kg 突破、狀態極佳"
  createdAt, updatedAt: Timestamp

users/{uid}/lifts/{exerciseId}     // 每個動作一份文件，保留最近 60 筆
  entries: [{ date: "2026-12-10", kg: 60, reps: 8, updatedAt: number }]   // 新到舊、同一天覆寫
  // 有氧類沿用同欄位：kg = 分鐘、reps = 坡度% 或距離 m（顯示單位寫在 exercises.log）

users/{uid}/meals/{YYYY-MM-DD}     // 食物分析：每天一份
  items: [{ id, foodId, name, serving, qty, meal(breakfast|lunch|dinner|snack), kcal, protein, carbs, fat, ts }]
  exercise: [{ id, name, minutes, kcal }]
  water: number（ml）

users/{uid}/classlog/{YYYY-MM-DD}  // 團課上課紀錄
  items: [{ id, classId, name, cat, studio, intensity, minutes, kcal, coach, time, note, ts }]

users/{uid}/prefs/food             // 我的最愛與最近吃過（食物快照）
  favorites: [{ id, cat, name, serving, kcal, protein, carbs, fat }]
  recent:    [ 同上，最多 20 筆 ]

users/{uid}/schedule/current       // Firestore 不支援巢狀陣列，所以用 map
  template: "male-5" | "female-4" | null
  days:  { mon: ["chest","triceps"], tue: [...], ..., sun: [] }
  notes: { mon: "胸＋三頭", ... }
  updatedAt: Timestamp

leaderboard/{uid}                  // 健人榜：登入者可讀、每人只能寫自己那筆
  displayName, days（累計打卡天數）, weekDays, weekKey（本週一日期）, lastDate, updatedAt

exercises/{exerciseId}             // 靜態內容；也可直接打包成 JSON
  group, name, en, targets[], steps[[標題,內容]], tips[]
  rx: { m: {sets,reps,rest,rpe,tempo[4]}, f: {...} }
  anim: { view, root, first, a:{關節角度}, b:{...}, gear[], props }`],
  ['Firestore 安全規則（firestore.rules）', RULES_SRC],
  ['資料層 Firebase 版（src/services/api.firebase.js）', FIREBASE_SRC],
  ['部署與 Firebase 啟用', `1. npm install
2. 複製 .env.example 為 .env.local
   - 先用本機模式：VITE_DATA_SOURCE=local
   - 正式上線：VITE_DATA_SOURCE=firebase，填入 Firebase 網頁應用程式設定值
3. Firebase Console：建立專案 → Authentication 啟用「電子郵件/密碼」
   →（選用）啟用「匿名」並設 VITE_ALLOW_GUEST=true → 建立 Firestore（asia-east1）
   → 規則貼上 firestore.rules 後發布
4. npm run build → 上傳 dist/（Vercel / Netlify / GitHub Pages / Firebase Hosting）
   部署平台的環境變數要填同一組 VITE_ 開頭的值`],
];
function Docs() {
  const [copied, setCopied] = useState('');
  const copy = async (k, t) => { try { await navigator.clipboard.writeText(t); setCopied(k); setTimeout(() => setCopied(''), 1600); } catch (e) {} };
  return (
    <div className="grid gap-5 max-w-4xl">
      <div>
        <p className="font-d text-acct font-bold tracking-wide">DEVELOPER NOTES</p>
        <h1 className="font-d text-4xl sm:text-5xl font-extrabold leading-none mt-1">網站架構與資料庫</h1>
        <p className="mt-3 text-ink/85 leading-relaxed">男生版為深色＋螢光綠、女生版為淺米白＋活力橘，透過 <code className="text-acct">html[data-g]</code> 切換整組 CSS 變數（含動畫筆畫色）。資料層 <code className="text-acct">api</code> 有本機（LocalStorage）與 Firebase 兩個版本，介面完全相同，由環境變數 <code className="text-acct">VITE_DATA_SOURCE</code> 切換，UI 不需要改。目前使用：<b>{api.mode === 'firebase' ? 'Firebase' : '本機 LocalStorage'}</b>。動作動畫以「關節角度關鍵影格」描述，依各版本的 Tempo（離心-停頓-向心-停頓）即時補間。</p>
      </div>
      {DOCS.map(([t, code]) => (
        <section key={t} className="rounded-2xl border border-line bg-panel overflow-hidden">
          <div className="flex items-center justify-between px-4 h-12 border-b border-line">
            <h2 className="font-bold flex items-center gap-2"><Icon n="database" size={16} className="text-acct" />{t}</h2>
            <button onClick={() => copy(t, code)} className="h-9 px-3 rounded-lg text-sm border border-line flex items-center gap-1.5 hover:border-acc/60"><Icon n={copied === t ? 'check' : 'copy'} size={14} />{copied === t ? '已複製' : '複製'}</button>
          </div>
          <pre className="p-4 text-[13px] leading-relaxed overflow-x-auto text-ink/90"><code>{code}</code></pre>
        </section>
      ))}
    </div>
  );
}

/* ---------------- App ---------------- */
const TABS = [['overview', '總覽與週課表'], ['food', '食物分析'], ['chest', '胸部'], ['back', '背部'], ['legs', '腿部'], ['shoulders', '肩部'], ['core', '腹部核心'], ['biceps', '二頭肌'], ['triceps', '三頭肌'], ['kettlebell', '壺鈴'], ['cardio', '有氧與恢復'], ['classes', '團課']];
const READY = TABS.map(t => t[0]);
const readHash = () => { const h = (location.hash || '').slice(1); return h === 'docs' || h === 'dev' ? 'docs' : TABS.some(t => t[0] === h) ? h : 'overview'; };

function App() {
  const [user, setUser] = useState(null);
  const [gender, setGenderS] = useState(() => LS.get('fit.gender', 'male'));
  const [tab, setTab] = useState(readHash);
  const [checkins, setCheckins] = useState({});
  const [saved, setSaved] = useState(null);
  const [authOpen, setAuthOpen] = useState(false), [calOpen, setCalOpen] = useState(false);
  const [setOpen, setSetOpen] = useState(false), [boardOpen, setBoardOpen] = useState(false);
  const [board, setBoard] = useState([]), [boardState, setBoardState] = useState('idle');
  const [ckUid, setCkUid] = useState(null);   // 打卡資料已載入的帳號（避免還沒載入就用 0 天覆蓋健人榜）
  const boardSig = useRef('');
  const [days, setDays] = useState({}), [foodPrefs, setFoodPrefs] = useState({ favorites: [], recent: [] });
  const [classLog, setClassLog] = useState({});
  const [toast, setToast] = useState('');
  const [logs, setLogs] = useState({});
  const [devFlag, setDevFlag] = useState(() => { try { if (/[?&]dev=1/.test(location.search) || location.hash === '#dev') LS.set('fit.dev', true); } catch (e) {} return LS.get('fit.dev', false); });
  const dev = devFlag || !!(user && DEV_EMAILS.includes(user.email));
  const taps = useRef([]);
  const tabsRef = useRef(null), stripRef = useRef(null);
  const owner = user ? user.uid : 'local';
  const schedule = saved || fromTemplate(gender, gender === 'female' ? 4 : 5);

  useEffect(() => { api.current().then(u => { if (u) { setUser(u); if (u.gender) setGenderS(u.gender); } }); }, []);
  useEffect(() => {
    api.getSchedule(owner).then(s => setSaved(s));
    api.listLogs(owner).then(setLogs);
    setCkUid(null);
    if (user) { const id = user.uid; api.listCheckins(id).then(c => { setCheckins(c); setCkUid(id); }).catch(() => setCheckins({})); } else setCheckins({});
  }, [owner]);
  useEffect(() => { document.documentElement.dataset.g = gender === 'female' ? 'f' : 'm'; }, [gender]);
  useEffect(() => { // 手機版：把目前分頁捲到可見位置
    const strip = stripRef.current, el = strip && strip.querySelector('[aria-current="page"]');
    if (el && strip.scrollTo) strip.scrollTo({ left: el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
  }, [tab]);
  useEffect(() => { const h = () => setTab(readHash()); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t); }, [toast]);

  const loadDay = async date => {
    let d = null; try { d = await api.getDay(owner, date); } catch (e) {}
    setDays(m => ({ ...m, [date]: d || EMPTY_DAY }));
  };
  const saveDay = async (date, data) => {
    setDays(m => ({ ...m, [date]: data }));
    try { await api.saveDay(owner, date, data); } catch (x) { setToast('儲存失敗：' + (x && x.message ? x.message : '請稍後再試')); loadDay(date); }
  };
  const prefsRef = useRef(foodPrefs); prefsRef.current = foodPrefs;
  const savePrefs = upd => {   // 可傳入函式：以最新的偏好計算，連續兩次儲存也不會互相覆蓋
    const next = typeof upd === 'function' ? upd(prefsRef.current) : upd;
    prefsRef.current = next; setFoodPrefs(next);
    api.saveFoodPrefs(owner, next).catch(() => {});
  };
  useEffect(() => {
    setDays({}); loadDay(dkey(new Date()));
    api.getFoodPrefs(owner).then(p => setFoodPrefs({ favorites: [], recent: [], ...(p || {}) })).catch(() => {});
  }, [owner]);
  useEffect(() => { setClassLog({}); api.listClassLog(owner).then(c => setClassLog(c || {})).catch(() => {}); }, [owner]);
  const dayData = async date => days[date] || (await api.getDay(owner, date).catch(() => null)) || EMPTY_DAY;
  const onLogClass = async (date, item, sync) => {
    const cur = (classLog[date] && classLog[date].items) || [];
    setClassLog(await api.saveClassDay(owner, date, { items: [...cur, item] }));
    const msgs = [`已記錄 ${item.name}`];
    if (sync.checkin && user) {   // 合併到這天的打卡
      const rec = checkins[date], muscles = [...new Set([...((rec && rec.muscles) || []), ...sync.checkin])];
      const note = [rec && rec.note, `團課：${item.name}`].filter(Boolean).join('、').slice(0, 120);
      try { setCheckins(await api.saveCheckin(user.uid, date, { muscles, note })); msgs.push('已打卡'); } catch (e) { msgs.push('打卡失敗'); }
    }
    if (sync.exercise && item.kcal > 0) {
      const d = await dayData(date);
      await saveDay(date, { items: d.items || [], water: d.water || 0, exercise: [...(d.exercise || []), { id: 'cls_' + item.id, name: `團課｜${item.name}`, minutes: item.minutes, kcal: item.kcal }] });
      msgs.push(`運動消耗 +${item.kcal} kcal`);
    }
    setToast(msgs.join('・'));
  };
  const onDelClass = async (date, id) => {
    const cur = (classLog[date] && classLog[date].items) || [];
    try { setClassLog(await api.saveClassDay(owner, date, { items: cur.filter(x => x.id !== id) })); } catch (x) { setToast('刪除失敗：' + x.message); return; }
    const d = await dayData(date);   // 一併移除同步過去的運動消耗
    if ((d.exercise || []).some(e => e.id === 'cls_' + id)) saveDay(date, { items: d.items || [], water: d.water || 0, exercise: d.exercise.filter(e => e.id !== 'cls_' + id) });
  };
  const loadBoard = () => {
    if (!user) { setBoard([]); return; }
    setBoardState('loading');
    api.listBoard().then(b => { setBoard(b); setBoardState('ok'); }).catch(() => setBoardState('error'));
  };
  useEffect(() => { boardSig.current = ''; loadBoard(); }, [user && user.uid]);
  useEffect(() => {   // 打卡天數有變動就更新自己在健人榜的那一筆
    if (!user || user.provider === 'anonymous' || ckUid !== user.uid) return;
    const keys = Object.keys(checkins).sort(), wk = dkey(weekStart(new Date()));
    const entry = user.showOnBoard === false ? null : {
      displayName: (user.displayName || '健身夥伴').slice(0, 30), days: keys.length,
      weekDays: Math.min(7, keys.filter(k => k >= wk).length), weekKey: wk, lastDate: keys[keys.length - 1] || '' };
    const sig = JSON.stringify(entry);
    if (boardSig.current === sig) return;
    boardSig.current = sig;
    api.syncBoard(user.uid, entry).then(loadBoard).catch(() => { boardSig.current = ''; });
  }, [user, checkins, ckUid]);
  const onSaveSettings = async patch => {
    await api.updateProfile(user.uid, patch);
    setUser(u => ({ ...u, ...patch }));
    setToast('設定已儲存');
  };
  const setGender = g => { setGenderS(g); LS.set('fit.gender', g); if (user) api.updateProfile(user.uid, { gender: g }); };
  const setSchedule = fn => { const next = typeof fn === 'function' ? fn(schedule) : fn; setSaved(next); api.saveSchedule(owner, next); };
  const go = id => {
    setTab(id); try { history.replaceState(null, '', '#' + id); } catch (e) {}
    const el = tabsRef.current; if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior: 'smooth' });
  };
  const onSave = async (date, data) => {
    try {
      const all = await api.saveCheckin(user.uid, date, data); setCheckins(all);
      const ws = weekStart(new Date()), n = Object.keys(all).filter(k => k >= dkey(ws)).length;
      setToast(`打卡完成！本週第 ${n} 天，繼續保持`);
    } catch (x) { setToast('打卡失敗：' + (x && x.message ? x.message : '請稍後再試')); }
  };
  const onLog = async (exId, entry) => {
    const all = await api.saveLog(owner, exId, entry);   // 失敗時丟出錯誤，由紀錄欄顯示原因
    setLogs(all);
    setToast(`已記錄 ${EX[exId].name}：${EX[exId].log ? entry.kg + ' ' + EX[exId].log.u1 : entry.kg > 0 ? entry.kg + ' kg' : '自體重'} × ${entry.reps}`);
  };
  const onDelLog = async (exId, date) => { try { setLogs(await api.deleteLog(owner, exId, date)); } catch (x) { setToast('刪除失敗：' + x.message); } };
  const tapVersion = () => {
    const now = Date.now(); taps.current = [...taps.current.filter(t => now - t < 3000), now];
    if (taps.current.length >= 5) { taps.current = []; const v = !devFlag; setDevFlag(v); LS.set('fit.dev', v); setToast(v ? '開發者模式已開啟' : '開發者模式已關閉'); if (!v && tab === 'docs') go('overview'); }
  };
  const onAuthed = u => { setUser(u); setAuthOpen(false); if (u.gender) setGenderS(u.gender); setToast(`歡迎，${u.displayName}`); };

  return (
    <div className="min-h-screen">
      <Navbar user={user} gender={gender} setGender={setGender} dev={dev} onLogin={() => setAuthOpen(true)} onSettings={() => setSetOpen(true)}
        onLogout={async () => { await api.signOut(); setUser(null); setToast('已登出'); }} />
      <CheckinBar user={user} checkins={checkins} schedule={schedule} onSave={onSave} onOpenCal={() => setCalOpen(true)} onNeedLogin={() => setAuthOpen(true)}
        onSettings={() => setSetOpen(true)} board={board} boardState={boardState} onOpenBoard={() => setBoardOpen(true)}
        todayFood={days[dkey(new Date())]} onFood={() => go('food')} />
      <nav ref={tabsRef} className="sticky top-16 z-30 border-b border-line bg-bg/95 backdrop-blur" aria-label="肌群分頁">
        <div ref={stripRef} className="tabfade lg:[mask-image:none] lg:[-webkit-mask-image:none] mx-auto max-w-6xl px-2 sm:px-4 flex gap-0.5 overflow-x-auto overscroll-x-contain snap-x scroll-px-4 no-scrollbar touch-pan-x">
          {TABS.map(([id, l]) => (
            <button key={id} onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined}
              className={`relative shrink-0 snap-start h-12 px-3 sm:px-4 text-[15px] font-semibold whitespace-nowrap transition-colors ${tab === id ? 'text-ink' : 'text-mute hover:text-ink'}`}>
              {l}{!READY.includes(id) && <span className="ml-1 text-[11px] font-normal text-mute/70">待補</span>}
              {tab === id && <span className="absolute left-2 right-2 bottom-0 h-[3px] rounded-full bg-acc" />}
            </button>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
        {tab === 'overview' && <Overview gender={gender} schedule={schedule} setSchedule={setSchedule} isTemplate={!saved || !!schedule.template} go={go} />}
        {tab === 'food' && <FoodPage user={user} days={days} loadDay={loadDay} saveDay={saveDay} checkins={checkins} prefs={foodPrefs} savePrefs={savePrefs}
          onSettings={() => setSetOpen(true)} onNeedLogin={() => setAuthOpen(true)} toast={setToast} />}
        {tab === 'classes' && <ClassPage user={user} classLog={classLog} onLog={onLogClass} onDelete={onDelClass} onNeedLogin={() => setAuthOpen(true)} />}
        {PAGES[tab] && <GroupPage id={tab} gender={gender} logs={logs} onLog={onLog} onDelLog={onDelLog} />}
        {tab === 'docs' && (dev ? <Docs /> : <div className="rounded-2xl border border-line bg-panel p-8 max-w-xl"><h1 className="text-2xl font-bold">找不到這個頁面</h1><button onClick={() => go('overview')} className="mt-4 h-11 px-4 rounded-xl bg-acc text-onacc font-bold">回到總覽</button></div>)}
      </main>
      <footer className="border-t border-line text-xs text-mute">
        <div className="mx-auto max-w-6xl px-4 py-5 flex flex-wrap gap-x-4 gap-y-2 justify-between"><span>{api.mode === 'local' ? '預覽模式：帳號、打卡、訓練紀錄與排程存在這台裝置的瀏覽器。' : ''}課表內容為一般健身指引，有傷病請先諮詢醫師或物理治療師。</span>
          <span className="flex items-center gap-3">{dev && <a href="#docs" className="underline hover:text-ink">開發文件</a>}<span onClick={tapVersion} className="select-none cursor-default">v1.0</span></span></div>
      </footer>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthed={onAuthed} />
      <SettingsModal open={setOpen} onClose={() => setSetOpen(false)} user={user} gender={gender} onSave={onSaveSettings} />
      <BoardModal open={boardOpen} onClose={() => setBoardOpen(false)} user={user} board={board} />
      <CalendarModal open={calOpen} onClose={() => setCalOpen(false)} checkins={checkins} onDelete={async d => setCheckins(await api.deleteCheckin(user.uid, d))} />
      {toast && <div role="status" className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] px-5 h-12 rounded-full bg-acc text-onacc font-bold flex items-center gap-2 shadow-2xl whitespace-nowrap"><Icon n="check" size={18} />{toast}</div>}
    </div>
  );
}

export default App;
