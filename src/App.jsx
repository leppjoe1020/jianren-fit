/* =====================================================================
 * 健人就是腳勤｜每週個人化健身課表 — React App
 * 資料層由 services/api.js 依 VITE_DATA_SOURCE 切換：local（LocalStorage）或 firebase。
 * ===================================================================== */
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { EX, PAGES } from './data.js';
import { LS } from './lib/storage.js';
import { api } from './services/api.js';
import { dkey, weekStart } from './lib/date.js';
import { addDays } from './engine/time.js';
import { monthOf, shiftMonth, monthLabel, todayClasses } from './lib/timetable.js';
import { fromTemplate, defaultDays } from './lib/plan.js';
import { EMPTY_DAY } from './lib/food.js';
import { Icon } from './components/ui.jsx';
import { Navbar } from './components/Navbar.jsx';
import { CheckinBar } from './components/CheckinBar.jsx';
import { TodayCard } from './components/TodayCard.jsx';
import { BoardModal } from './components/Board.jsx';
import { SettingsModal } from './components/SettingsModal.jsx';
import { AuthModal } from './components/AuthModal.jsx';
import { CalendarModal } from './components/CalendarModal.jsx';
import { FoodPage } from './pages/FoodPage.jsx';
import { ClassPage } from './pages/ClassPage.jsx';
import { GroupPage } from './pages/GroupPage.jsx';
import { Overview } from './pages/Overview.jsx';
import { Docs } from './pages/Docs.jsx';

/* 開發者模式：網址含 ?dev=1 或 #dev、以開發者信箱登入，或在頁尾版本號連點 5 下 */
const DEV_EMAILS = ['dev@jianren.fit'];

/* ---------------- App ---------------- */
const TABS = [['overview', '今日處方'], ['food', '食物分析'], ['chest', '胸部'], ['back', '背部'], ['legs', '腿部'], ['shoulders', '肩部'], ['core', '腹部核心'], ['biceps', '二頭肌'], ['triceps', '三頭肌'], ['kettlebell', '壺鈴'], ['cardio', '有氧與恢復'], ['classes', '團課']];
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
  const [today, setToday] = useState(() => dkey(new Date()));
  const [coach, setCoach] = useState({});                       // 教練偏好與當天狀態
  const planDays = defaultDays(checkins, logs, today);          // 沒存過排程的人：依最近 4 週實際練的天數選範本
  const schedule = useMemo(() => saved || fromTemplate(gender, planDays), [saved, gender, planDays]);

  useEffect(() => { api.current().then(u => { if (u) { setUser(u); if (u.gender) setGenderS(u.gender); } }); }, []);
  useEffect(() => {
    api.getSchedule(owner).then(s => setSaved(s));
    api.listLogs(owner).then(setLogs);
    setCkUid(null);
    if (user) { const id = user.uid; api.listCheckins(id).then(c => { setCheckins(c); setCkUid(id); }).catch(() => setCheckins({})); } else setCheckins({});
  }, [owner]);
  useEffect(() => { let on = true; setCoach({}); api.getCoach(owner).then(c => { if (on) setCoach(c || {}); }).catch(() => {}); return () => { on = false; }; }, [owner]);
  useEffect(() => {                                              // 放著過夜、隔天再打開：日期要跟著換
    const f = () => setToday(dkey(new Date())), t = setInterval(f, 60000);
    document.addEventListener('visibilitychange', f); return () => { clearInterval(t); document.removeEventListener('visibilitychange', f); };
  }, []);
  const [tables, setTables] = useState({}), [isAdmin, setIsAdmin] = useState(false);   // 每月團課課表：{ 'YYYY-MM': { rows, source } }
  useEffect(() => {
    let on = true; const m = monthOf(today);
    Promise.all([shiftMonth(m, -1), m, shiftMonth(m, 1)].map(x => api.getTimetable(owner, x).then(t => [x, t]).catch(() => [x, null]))).then(r => { if (on) setTables(Object.fromEntries(r.filter(([, t]) => t))); });
    api.isAdmin(owner).then(v => { if (on) setIsAdmin(!!v); }).catch(() => {});
    return () => { on = false; };
  }, [owner, monthOf(today)]);
  const onSaveTable = async (month, rows) => {
    const t = await api.saveTimetable(owner, month, rows); setTables(x => ({ ...x, [month]: t }));
    setToast(t.source === 'shared' ? `${monthLabel(month)}課表已更新` : `${monthLabel(month)}課表已存到你的帳號（只有你看得到）`);
  };
  const classTips = useMemo(() => { const n = new Date(); return todayClasses(tables, today, n.getHours() * 60 + n.getMinutes(), ['yoga']).slice(0, 2).map(c => `${c.start} ${c.zh || c.en}`); }, [tables, today, tab]);
  const coachRef = useRef(coach); coachRef.current = coach;
  const setPrefs = fn => { const next = typeof fn === 'function' ? fn(coachRef.current || {}) : fn; coachRef.current = next; setCoach(next); Promise.resolve(api.saveCoach(owner, JSON.parse(JSON.stringify(next)))).catch(() => setToast('設定沒存成功，請檢查網路')); };
  const coachInput = useMemo(() => ({ today, gender, body: (user && user.body) || {}, nutrition: (user && user.nutrition) || null, logs, checkins, classLog, meals: days, schedule, prefs: coach, day: coach.day && coach.day.date === today ? coach.day : {} }), [today, gender, user, logs, checkins, classLog, days, schedule, coach]);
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
    setDays({}); for (let i = 0; i <= 7; i++) loadDay(addDays(dkey(new Date()), -i));   // 近 7 天的飲食與運動消耗也會影響處方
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
  const go = (id, exId) => {
    setTab(id); try { history.replaceState(null, '', '#' + id); } catch (e) {}
    const jump = () => { const el = exId && document.getElementById('ex-' + exId); window.scrollTo({ top: el ? el.getBoundingClientRect().top + window.scrollY - 124 : 0, behavior: 'auto' }); };
    if (exId) setTimeout(jump, 60); else jump();
  };
  const onDays = n => { setSchedule(fromTemplate(gender, n)); };
  const onFinish = async (groups, note) => {                     // 把今天練過的部位併進打卡，不會蓋掉原本的備註
    const rec = checkins[today], muscles = [...new Set([...((rec && rec.muscles) || []), ...groups])];
    const old = (rec && rec.note) || '', keep = old.split('、').filter(x => x && !x.startsWith('今日處方')).join('、');
    await onSave(today, { muscles, note: [keep, note].filter(Boolean).join('、').slice(0, 120) });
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
        {tab === 'overview' && (
          <div className="grid gap-6">
            <TodayCard classTips={classTips} input={coachInput} prefs={coach} setPrefs={setPrefs} logs={logs} checkins={checkins} user={user} onLog={onLog} onDelLog={onDelLog} onFinish={onFinish} onNeedLogin={() => setAuthOpen(true)} go={go} onDays={onDays} planDays={Object.values(schedule.days).filter(d => d.some(k => k !== 'cardio' && k !== 'classes')).length} />
            <CheckinBar user={user} checkins={checkins} schedule={schedule} onSave={onSave} onOpenCal={() => setCalOpen(true)} onNeedLogin={() => setAuthOpen(true)}
              onSettings={() => setSetOpen(true)} board={board} boardState={boardState} onOpenBoard={() => setBoardOpen(true)}
              todayFood={days[dkey(new Date())]} onFood={() => go('food')} />
            <Overview key={schedule.template || 'custom'} gender={gender} schedule={schedule} setSchedule={setSchedule} isTemplate={!saved || !!schedule.template} planDays={+String(schedule.template || '').split('-')[1] || 0} />
          </div>)}
        {tab === 'food' && <FoodPage user={user} days={days} loadDay={loadDay} saveDay={saveDay} checkins={checkins} prefs={foodPrefs} savePrefs={savePrefs}
          onSettings={() => setSetOpen(true)} onNeedLogin={() => setAuthOpen(true)} toast={setToast} />}
        {tab === 'classes' && <ClassPage user={user} classLog={classLog} onLog={onLogClass} onDelete={onDelClass} onNeedLogin={() => setAuthOpen(true)} tables={tables} onSaveTable={onSaveTable} isAdmin={isAdmin} isLocal={api.mode === 'local'} />}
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
