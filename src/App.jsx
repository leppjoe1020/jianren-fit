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
import { listDrafts, dropDraft, draftEntry } from './lib/draft.js';
import { guestData, adoptGuest } from './lib/adopt.js';
import { codeIn, decodeTable } from './lib/share.js';
import { fromTemplate, suggestDays as suggest } from './lib/plan.js';
import { EMPTY_DAY } from './lib/food.js';
import { Icon, Modal } from './components/ui.jsx';
import { Navbar } from './components/Navbar.jsx';
import { CheckinBar } from './components/CheckinBar.jsx';
import { TodayCard, TodayWait } from './components/TodayCard.jsx';
import { BoardModal } from './components/Board.jsx';
import { SettingsModal } from './components/SettingsModal.jsx';
import { AuthModal } from './components/AuthModal.jsx';
import { CalendarModal } from './components/CalendarModal.jsx';
import { ImportModal } from './components/TimetableModal.jsx';
import { FoodPage } from './pages/FoodPage.jsx';
import { ClassPage } from './pages/ClassPage.jsx';
import { GroupPage } from './pages/GroupPage.jsx';
import { Overview } from './pages/Overview.jsx';
import { Docs } from './pages/Docs.jsx';

/* 開發者模式：網址含 ?dev=1 或 #dev、以開發者信箱登入，或在頁尾版本號連點 5 下 */
const DEV_EMAILS = ['dev@jianren.fit'];

const readClock = () => { const d = new Date(); return { today: dkey(d), nowMin: d.getHours() * 60 + d.getMinutes() }; };

/* ---------------- App ---------------- */
const TABS = [['overview', '今日處方'], ['food', '食物分析'], ['chest', '胸部'], ['back', '背部'], ['legs', '腿部'], ['shoulders', '肩部'], ['core', '腹部核心'], ['biceps', '二頭肌'], ['triceps', '三頭肌'], ['kettlebell', '壺鈴'], ['cardio', '有氧與恢復'], ['classes', '團課']];
const READY = TABS.map(t => t[0]);
const readHash = () => { const h = (location.hash || '').slice(1); return h.startsWith('tt=') ? 'classes' : h === 'docs' || h === 'dev' ? 'docs' : TABS.some(t => t[0] === h) ? h : 'overview'; };

function App() {
  /* 上次登入的人和紀錄先從這支手機拿，畫面不用等網路；雲端的回來再換上 */
  const [boot] = useState(() => (api.peek && api.peek()) || {}), D0 = boot.data || {};
  const [user, setUser] = useState(boot.user || null);
  const [gender, setGenderS] = useState(() => (boot.user && boot.user.gender) || LS.get('fit.gender', 'male'));
  const [tab, setTab] = useState(readHash);
  const [checkins, setCheckins] = useState(D0.checkins || {});
  const [saved, setSaved] = useState(D0.saved || null);
  const [authOpen, setAuthOpen] = useState(false), [calOpen, setCalOpen] = useState(false);
  const [setOpen, setSetOpen] = useState(false), [boardOpen, setBoardOpen] = useState(false);
  const [board, setBoard] = useState([]), [boardState, setBoardState] = useState('idle');
  const [ckUid, setCkUid] = useState(null);   // 打卡資料已載入的帳號（避免還沒載入就用 0 天覆蓋健人榜）
  const boardSig = useRef('');
  const [days, setDays] = useState({}), [foodPrefs, setFoodPrefs] = useState({ favorites: [], recent: [] });
  const [classLog, setClassLog] = useState(D0.classLog || {});
  const [toast, setToast] = useState('');
  const [logs, setLogs] = useState(D0.logs || {});
  const [devFlag, setDevFlag] = useState(() => { try { if (/[?&]dev=1/.test(location.search) || location.hash === '#dev') LS.set('fit.dev', true); } catch (e) {} return LS.get('fit.dev', false); });
  const dev = devFlag || !!(user && DEV_EMAILS.includes(user.email));
  const taps = useRef([]);
  const tabsRef = useRef(null), stripRef = useRef(null);
  const owner = user ? user.uid : 'local';
  const [clock, setClock] = useState(readClock), today = clock.today;      // 日期與「幾點幾分」一起走，課表的「下一堂」才不會停在剛打開的時候
  const [coach, setCoach] = useState(D0.coach || {});                       // 教練偏好與當天狀態
  /* 沒存過排程時顯示哪個範本：原本就有紀錄的人維持原來的預設（男 5 練、女 4 練），不因改版而變；全新使用者從 3 練全身開始 */
  const hasHistory = Object.keys(checkins).length > 0 || Object.values(logs).some(l => (l || []).length > 0);
  const tplDays = coach.tpl || (hasHistory ? (gender === 'female' ? 4 : 5) : 3);
  const schedule = useMemo(() => saved || fromTemplate(gender, tplDays), [saved, gender, tplDays]);
  const suggestDays = suggest(checkins, logs, today);            // 依最近 4 週實際頻率，只當建議
  const [authReady, setAuthReady] = useState(!!boot.user), [ready, setReady] = useState(boot.data ? boot.user.uid : null), [loadErr, setLoadErr] = useState(false), [tryN, setTryN] = useState(0);

  useEffect(() => { api.current().then(u => { if (u) { setUser(u); if (u.gender) setGenderS(u.gender); } else if (boot.user) setUser(null); }).catch(() => setToast('帳號資料讀取失敗，請檢查網路後重新整理')).finally(() => setAuthReady(true)); }, []);
  const [net, setNet] = useState({ pending: 0, offline: false, err: '' });
  useEffect(() => (api.onStatus ? api.onStatus(setNet) : undefined), []);
  /* 一次讀齊處方要用的紀錄。任何一項讀失敗就標記 loadErr：不開處方、也不允許會覆蓋舊資料的動作 */
  useEffect(() => {
    if (!authReady) return;
    let on = true; if (ready !== owner) setReady(null); setLoadErr(false); setCkUid(null);   // 已經有手機副本就不清畫面，背後更新
    Promise.allSettled([api.getSchedule(owner), api.listLogs(owner), user ? api.listCheckins(owner) : {}, api.listClassLog(owner), api.getCoach(owner)]).then(([sc, lg, ck, cl, co]) => {
      if (!on) return;
      setSaved(sc.value || null); setLogs(lg.value || {}); setCheckins(ck.value || {}); setClassLog(cl.value || {}); setCoach(co.value || {});
      if (user && ck.status === 'fulfilled' && (!api.isFresh || api.isFresh(owner, 'checkins'))) setCkUid(owner);   // 副本可能不是最新的天數，不拿去更新健人榜
      setLoadErr([sc, lg, ck, cl, co].some(x => x.status === 'rejected')); setReady(owner);
    });
    return () => { on = false; };
  }, [owner, authReady, tryN]);
  /* 前幾天點了組數卻沒按存的：補到當天。那天已經有紀錄就不動它 */
  useEffect(() => {
    if (ready !== owner || loadErr) return;
    (async () => { const done = []; let all = null;
      for (const d of listDrafts(owner)) { if (d.date >= today) continue; const e = EX[d.id] && !(logs[d.id] || []).some(x => x.date === d.date) && draftEntry(d); if (e) { all = await api.saveLog(owner, d.id, { date: d.date, ...e }); done.push(d); } dropDraft(owner, d.date, d.id); }
      if (all) { setLogs(all); setToast(`${+done[0].date.slice(5, 7)}/${+done[0].date.slice(8)} 忘了存的 ${done.length} 個動作，已幫你補上`); } })().catch(() => {});
  }, [ready, owner, loadErr, today]);
  const okToWrite = () => { if (ready === owner && !loadErr) return true; setToast('紀錄還沒讀完，先別修改，請重新整理再試'); return false; };
  useEffect(() => {                                              // 放著過夜、隔天再打開：日期要跟著換
    const f = () => setClock(c => { const n = readClock(); return n.today === c.today && n.nowMin === c.nowMin ? c : n; }), t = setInterval(f, 20000), E = ['visibilitychange', 'pageshow', 'focus'];
    E.forEach(e => (e === 'visibilitychange' ? document : window).addEventListener(e, f)); return () => { clearInterval(t); E.forEach(e => (e === 'visibilitychange' ? document : window).removeEventListener(e, f)); };
  }, []);
  const [tables, setTables] = useState({}), [isAdmin, setIsAdmin] = useState(false);   // 每月團課課表：{ 'YYYY-MM': { rows, source } }
  useEffect(() => {
    if (!authReady) return;
    let on = true; const m = monthOf(today);
    Promise.all([shiftMonth(m, -1), m, shiftMonth(m, 1)].map(x => api.getTimetable(owner, x).then(t => [x, t]).catch(() => [x, null]))).then(r => { if (on) setTables(Object.fromEntries(r.filter(([, t]) => t))); });
    api.isAdmin(owner).then(v => { if (on) setIsAdmin(!!v); }).catch(() => {});
    return () => { on = false; };
  }, [owner, authReady, monthOf(today)]);
  const onSaveTable = async (month, rows) => {
    const t = await api.saveTimetable(owner, month, rows); setTables(x => ({ ...x, [month]: t }));
    setToast(t.source === 'shared' ? `${monthLabel(month)}課表已更新` : `${monthLabel(month)}課表已存到${user && t.source !== 'device' ? '你的帳號（只有你看得到）' : '這支手機'}`);
    return t;
  };
  /* 同事傳來的課表連結（#tt=…）：解開、給人看過再存；網址馬上換掉，重新整理才不會一直跳出來 */
  const [incoming, setIncoming] = useState(null);
  useEffect(() => {
    const f = () => { const c = codeIn(location.hash); if (!c) return; try { history.replaceState(null, '', location.pathname + '#classes'); } catch (e) {} decodeTable(c).then(setIncoming).catch(e => setIncoming({ error: e.message })); };
    f(); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f);
  }, []);
  const classTips = useMemo(() => { return todayClasses(tables, today, clock.nowMin, ['yoga']).slice(0, 2).map(c => `${c.start} ${c.zh || c.en}`); }, [tables, clock]);
  const coachRef = useRef(coach); coachRef.current = coach;
  const setPrefs = fn => { if (!okToWrite()) return; const next = typeof fn === 'function' ? fn(coachRef.current || {}) : fn; coachRef.current = next; setCoach(next); Promise.resolve(api.saveCoach(owner, JSON.parse(JSON.stringify(next)))).catch(() => setToast('設定沒存成功，請檢查網路')); };
  const coachInput = useMemo(() => ({ today, gender, body: (user && user.body) || {}, nutrition: (user && user.nutrition) || null, logs, checkins, classLog, meals: days, schedule, prefs: coach, day: coach.day && coach.day.date === today ? coach.day : {} }), [today, gender, user, logs, checkins, classLog, days, schedule, coach]);
  useEffect(() => { document.documentElement.dataset.g = gender === 'female' ? 'f' : 'm'; }, [gender]);
  useEffect(() => { // 手機版：把目前分頁捲到可見位置
    const strip = stripRef.current, el = strip && strip.querySelector('[aria-current="page"]');
    if (el && strip.scrollTo) strip.scrollTo({ left: el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
  }, [tab]);
  useEffect(() => { const h = () => setTab(readHash()); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t); }, [toast]);

  const loadDay = async date => {
    let d = null; try { d = await api.getDay(owner, date); } catch (e) { d = { ...EMPTY_DAY, failed: true }; }
    setDays(m => ({ ...m, [date]: d || EMPTY_DAY }));
  };
  const saveDay = async (date, data) => {
    if (days[date] && days[date].failed) { setToast('這天的紀錄還沒讀到，請稍後再試'); loadDay(date); return; }   // 沒讀到就存會把舊的蓋掉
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
    if (!authReady) return;                                      // 先確定是誰登入，避免多讀一輪
    setDays({}); for (let i = 0; i <= 7; i++) loadDay(addDays(dkey(new Date()), -i));   // 近 7 天的飲食與運動消耗也會影響處方
    api.getFoodPrefs(owner).then(p => setFoodPrefs({ favorites: [], recent: [], ...(p || {}) })).catch(() => {});
  }, [owner, authReady]);
  const dayData = async date => { if (days[date] && !days[date].failed) return days[date]; return (await api.getDay(owner, date)) || EMPTY_DAY; };
  const onLogClass = async (date, item, sync) => {
    if (ready !== owner || loadErr) throw new Error('紀錄還沒讀完，請重新整理再試');
    keepTpl();
    const cur = (classLog[date] && classLog[date].items) || [];
    setClassLog(await api.saveClassDay(owner, date, { items: [...cur, item] }));
    const msgs = [`已記錄 ${item.name}`];
    if (sync.checkin && user) {   // 合併到這天的打卡
      const rec = checkins[date], muscles = [...new Set([...((rec && rec.muscles) || []), ...sync.checkin])];
      const note = [rec && rec.note, `團課：${item.name}`].filter(Boolean).join('、').slice(0, 120);
      try { setCheckins(await api.saveCheckin(user.uid, date, { muscles, note })); msgs.push('已打卡'); } catch (e) { msgs.push('打卡失敗'); }
    }
    if (sync.exercise && item.kcal > 0) try {
      const d = await dayData(date);
      await saveDay(date, { items: d.items || [], water: d.water || 0, exercise: [...(d.exercise || []), { id: 'cls_' + item.id, name: `團課｜${item.name}`, minutes: item.minutes, kcal: item.kcal }] });
      msgs.push(`運動消耗 +${item.kcal} kcal`);
    } catch (e) { msgs.push('運動消耗沒同步到'); }
    setToast(msgs.join('・'));
  };
  const onDelClass = async (date, id) => {
    if (!okToWrite()) return;
    const cur = (classLog[date] && classLog[date].items) || [];
    try { setClassLog(await api.saveClassDay(owner, date, { items: cur.filter(x => x.id !== id) })); } catch (x) { setToast('刪除失敗：' + x.message); return; }
    const d = await dayData(date).catch(() => EMPTY_DAY);   // 一併移除同步過去的運動消耗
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
  const setSchedule = fn => { if (!okToWrite()) return; const next = typeof fn === 'function' ? fn(schedule) : fn; setSaved(next); Promise.resolve(api.saveSchedule(owner, next)).catch(() => setToast('排程沒存成功，請檢查網路')); };
  const keepTpl = () => { if (!saved && !coachRef.current.tpl && !hasHistory) setPrefs(c => ({ ...c, tpl: 3 })); };   // 新使用者第一次記錄時把範本固定下來
  const go = (id, exId) => {
    setTab(id); try { history.replaceState(null, '', '#' + id); } catch (e) {}
    const jump = () => { const el = exId && document.getElementById('ex-' + exId); window.scrollTo({ top: el ? el.getBoundingClientRect().top + window.scrollY - 124 : 0, behavior: 'auto' }); };
    if (exId) setTimeout(jump, 60); else jump();
  };
  const onDays = n => { setSchedule(fromTemplate(gender, n)); };
  const onFinish = async (groups, note) => {
    if (!okToWrite()) return;                     // 把今天練過的部位併進打卡，不會蓋掉原本的備註
    const rec = checkins[today], muscles = [...new Set([...((rec && rec.muscles) || []), ...groups])];
    const old = (rec && rec.note) || '', keep = old.split('、').filter(x => x && !x.startsWith('今日處方')).join('、');
    await onSave(today, { muscles, note: [keep, note].filter(Boolean).join('、').slice(0, 120) });
  };
  const onSave = async (date, data) => {
    keepTpl();
    try {
      const all = await api.saveCheckin(user.uid, date, data); setCheckins(all);
      const ws = weekStart(new Date()), n = Object.keys(all).filter(k => k >= dkey(ws)).length;
      setToast(`打卡完成！本週第 ${n} 天，繼續保持`);
    } catch (x) { setToast('打卡失敗：' + (x && x.message ? x.message : '請稍後再試')); }
  };
  const onLog = async (exId, entry) => {
    keepTpl();
    const all = await api.saveLog(owner, exId, entry);   // 失敗時丟出錯誤，由紀錄欄顯示原因
    setLogs(all);
    setToast(`已記錄 ${EX[exId].name}：${EX[exId].log ? entry.kg + ' ' + EX[exId].log.u1 : entry.kg > 0 ? entry.kg + ' kg' : '自體重'} × ${entry.reps}`);
  };
  const onDelLog = async (exId, date) => { try { setLogs(await api.deleteLog(owner, exId, date)); } catch (x) { setToast('刪除失敗：' + x.message); } };
  const tapVersion = () => {
    const now = Date.now(); taps.current = [...taps.current.filter(t => now - t < 3000), now];
    if (taps.current.length >= 5) { taps.current = []; const v = !devFlag; setDevFlag(v); LS.set('fit.dev', v); setToast(v ? '開發者模式已開啟' : '開發者模式已關閉'); if (!v && tab === 'docs') go('overview'); }
  };
  /* 沒登入時記的東西：新註冊直接帶進去；登入舊帳號先問，因為手機可能是別人借用的 */
  const [guest, setGuest] = useState(null);
  const adopt = async uid => {
    try { const n = await adoptGuest(api, uid); setGuest(null); setTryN(x => x + 1); if (n) setToast(`剛才記的 ${n} 筆已放進你的帳號`); return true; }
    catch (e) { if (guestData().total) setGuest(g => ({ uid, ...guestData(), ...(g || {}), err: '現在讀不到帳號，紀錄還在這支手機，等有網路再放。' })); return false; }
  };
  const onAuthed = async (u, isNew) => {
    const g = guestData();
    if (isNew && (g.total || g.schedule || g.coach)) await adopt(u.uid); else if (g.total) setGuest({ uid: u.uid, ...g });
    setUser(u); setAuthOpen(false); if (u.gender) setGenderS(u.gender); if (!g.total) setToast(`歡迎，${u.displayName}`);
  };

  return (
    <div className="min-h-screen">
      <Navbar user={user} gender={gender} setGender={setGender} dev={dev} onLogin={() => setAuthOpen(true)} onSettings={() => setSetOpen(true)}
        onLogout={async () => { const left = await api.signOut(); setUser(null); setToast(left ? `已登出。還有 ${left} 筆沒上傳，同帳號在這支手機登入會補傳` : '已登出'); }} />
      {user && (net.pending > 0 || net.offline) && <p role="status" data-sync className="border-b border-line bg-[#ffb020]/10 px-4 py-2 text-center text-[13px] font-semibold text-[#9a5b00]">{net.err && !net.offline ? `${net.pending} 筆上傳失敗，紀錄還在這支手機（${net.err}）` : net.pending ? `${net.pending} 筆已存在這支手機，有網路就會上傳` : '目前沒網路，照樣可以記，會先存在這支手機'}</p>}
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
            {ready !== owner ? <TodayWait /> : loadErr ? <TodayWait failed onRetry={() => setTryN(n => n + 1)} /> : <TodayCard key={owner} owner={owner} classTips={classTips} input={coachInput} prefs={coach} setPrefs={setPrefs} logs={logs} checkins={checkins} user={user} onLog={onLog} onDelLog={onDelLog} onFinish={onFinish} onNeedLogin={() => setAuthOpen(true)} go={go} onDays={onDays} planDays={Object.values(schedule.days).filter(d => d.some(k => k !== 'cardio' && k !== 'classes')).length} />}
            <CheckinBar user={user} checkins={checkins} schedule={schedule} onSave={onSave} onOpenCal={() => setCalOpen(true)} onNeedLogin={() => setAuthOpen(true)}
              onSettings={() => setSetOpen(true)} board={board} boardState={boardState} onOpenBoard={() => setBoardOpen(true)}
              todayFood={days[dkey(new Date())]} onFood={() => go('food')} />
            <Overview key={schedule.template || 'custom'} gender={gender} schedule={schedule} setSchedule={setSchedule} isTemplate={!saved || !!schedule.template} suggestDays={suggestDays} planDays={+String(schedule.template || '').split('-')[1] || 0} />
          </div>)}
        {tab === 'food' && <FoodPage user={user} days={days} loadDay={loadDay} saveDay={saveDay} checkins={checkins} prefs={foodPrefs} savePrefs={savePrefs}
          onSettings={() => setSetOpen(true)} onNeedLogin={() => setAuthOpen(true)} toast={setToast} />}
        {tab === 'classes' && <ClassPage user={user} classLog={classLog} onLog={onLogClass} onDelete={onDelClass} onNeedLogin={() => setAuthOpen(true)} tables={tables} onSaveTable={onSaveTable} isAdmin={isAdmin} isLocal={api.mode === 'local'} clock={clock} />}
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
      {guest && user && <Modal open onClose={() => setGuest(null)} title="要把剛才記的放進帳號嗎？">
        <p className="text-[15px] leading-relaxed">這支手機有沒登入時記的{[guest.nLifts && `重量 ${guest.nLifts} 筆`, guest.nClass && `團課 ${guest.nClass} 堂`, guest.nMeals && `飲食 ${guest.nMeals} 天`].filter(Boolean).join('、')}。放進「{user.displayName}」後就不會不見，帳號裡原本的紀錄不會被改。</p>
        {guest.err && <p role="alert" className="mt-2 text-sm font-semibold text-[#c2343a]">{guest.err}</p>}
        <div className="mt-4 grid gap-2"><button onClick={() => adopt(guest.uid)} className="h-12 rounded-xl bg-acc text-onacc font-bold">放進我的帳號</button><button onClick={() => setGuest(null)} className="h-12 rounded-xl border border-line font-semibold">先不要（留在這支手機）</button></div>
      </Modal>}
      {incoming && authReady && <ImportModal data={incoming} tables={tables} onSave={onSaveTable} onClose={() => { setIncoming(null); go('classes'); }} />}
      {toast && <div role="status" className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] px-5 h-12 rounded-full bg-acc text-onacc font-bold flex items-center gap-2 shadow-2xl whitespace-nowrap"><Icon n="check" size={18} />{toast}</div>}
    </div>
  );
}

export default App;
