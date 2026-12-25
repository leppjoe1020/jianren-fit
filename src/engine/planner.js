/* =====================================================================
 * 今天練什麼：安全 → 該不該休息 → 練哪些部位 → 排哪些動作（塞進時間內）→ 每個動作幾公斤幾下
 * 全部是純函式：同樣的輸入永遠得到同樣的處方。輸入不含今天的重量紀錄（只看今天以前），
 * 所以練到一半存檔，處方不會變來變去。
 * ===================================================================== */
import { EX, PAGES } from '../data.js';
import { META, MUSCLES, GROUP_MUSCLES, MAJOR, STRENGTH_GROUPS, NOVICE_ORDER, parseReps, parseRest } from './meta.js';
import { summarize, recentWeeklyAvg, hardWeeks, MKEYS } from './history.js';
import { progress, warmupSets, sanitize, e1rm, tooHeavyAtFloor } from './progression.js';
import { addDays, dow } from './time.js';
import { tidy } from './tidy.js';

export const GROUP_L = { chest: '胸', back: '背', legs: '腿', shoulders: '肩', biceps: '二頭', triceps: '三頭', core: '核心', kettlebell: '壺鈴' };
/* 每週目標組數（一般訓練者）；新手減半、停練回來六成、再受「不爆量」上限約束 */
export const WEEK_TARGET = {
  m: { chest: 12, back: 12, delts: 10, quads: 9, hams: 7, glutes: 6, biceps: 7, triceps: 7, core: 6 },
  f: { chest: 6, back: 10, delts: 8, quads: 8, hams: 8, glutes: 12, biceps: 4, triceps: 4, core: 7 },
};
const FULL = ['legs', 'chest', 'back', 'shoulders', 'core'];
const NOT_READY = 4;                 // 殘留疲勞 ≥ 4 組 → 這個部位今天跳過
const MAX_STREAK = 3;                // 連續練 3 天 → 休息
const NEGLECT_DAYS = 10;             // 大肌群 10 天沒練 → 自動補
const DELOAD_WEEKS = 6;
const join = a => a.join('、');

/* 新手或一般訓練者：先看自己填的，再看練了幾次；重量明顯超過新手範圍的也算一般訓練者 */
const STRONG = { bench: [.8, .45], squat: [1.1, .8], rdl: [1.1, .8], 'barbell-row': [.7, .45], pulldown: [.75, .5], 'leg-press': [2, 1.5], 'hip-thrust': [1.3, 1.1] };
export function levelOf(S, prefs = {}, { logs = {}, bw = 70, g = 'm' } = {}) {
  if (prefs.level === 'exp') return 'regular';
  if (S.totalStrength >= (prefs.level === 'new' ? 24 : 12)) return 'regular';
  const strong = Object.entries(STRONG).some(([id, r]) => { const v = sanitize((logs[id] || []).filter(e => e && e.date < S.today), META[id], bw).valid[0]; return v && e1rm(v.kg, v.reps, v.rir) >= r[g === 'f' ? 1 : 0] * bw; });
  return strong ? 'regular' : 'novice';
}
export function groupLast(S, g) {     // 這個肌群幾天沒練；腿要「前側」和「後側」都算到
  const L = S.lastOf, v = m => (L[m] == null ? 99 : L[m]);
  return g === 'legs' ? Math.max(v('quads'), Math.min(v('hams'), v('glutes'))) : Math.min(...GROUP_MUSCLES[g].map(v));
}
export function groupFatigue(S, g, extra = {}) { return Math.max(0, ...GROUP_MUSCLES[g].map(m => (S.fatigue[m] || 0) + (extra[m] || 0))); }

export function weeklyTarget(S, m, { g, level, returning }) {
  let T = WEEK_TARGET[g][m]; const big = ['chest', 'back', 'quads', 'hams', 'glutes'].includes(m), min = big ? 4 : 3;
  if (level === 'novice') T *= .7;
  if (returning) T *= .6;
  const avg = recentWeeklyAvg(S, m);
  if (avg != null) T = Math.min(T, Math.max(min, avg * 1.2 + 2));     // 不爆量：最多比近 4 週平均多兩成再加 2 組
  return Math.max(min, Math.round(T));
}

/* 排程 → 一週有哪些「訓練日型」 */
export function archetypes(schedule) {
  const K = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], days = K.map(k => ((schedule && schedule.days && schedule.days[k]) || []));
  const map = new Map();
  days.forEach((gs, i) => {
    const s = gs.filter(x => STRENGTH_GROUPS.includes(x)); if (!s.length) return;
    const key = [...s].sort().join('+');
    if (!map.has(key)) map.set(key, { key, groups: s, days: [], name: '', names: {} });
    const a = map.get(key); a.days.push(i); a.names[i] = ((schedule.notes || {})[K[i]] || '').trim(); a.name = a.name || a.names[i];
  });
  return { list: [...map.values()], strengthDays: days.map(gs => gs.some(x => STRENGTH_GROUPS.includes(x))), cardioDays: days.map(gs => gs.length > 0 && !gs.some(x => STRENGTH_GROUPS.includes(x))) };
}

/* ---- 時間估算（分鐘） ---- */
export function exerciseMinutes(exId, sets, g) {
  const ex = EX[exId], rx = ex.rx[g], R = parseReps(rx.reps), M = META[exId], rep = Math.min(6, Math.max(2.5, (rx.tempo || [2, .5, 1, .5]).reduce((a, b) => a + b, 0)));
  const work = Math.min(75, (R.open ? 10 : (R.lo + R.hi) / 2) * rep) * (R.side ? 1.8 : 1), rest = Math.min(150, parseRest(rx.rest));
  return (M.big ? 2 : 1.2) + (sets * work + (sets - 1) * rest) / 60;
}

const beforeDay = (list, today) => { const l = list || []; return l.every(e => e && e.date && e.date < today) ? l : l.filter(e => e && e.date && e.date < today); };
const recentOf = (list, today, n) => (list || []).some(e => e && e.date < today && e.date >= addDays(today, -n));

/* 這個肌群現在能做的動作（器材、疼痛部位、技術門檻、重量下限） */
export function candidatesOf(k, env) {
  const { today, g, bw, equip, novice, cautious, blocked, logs, skip } = env;
  const list = novice ? [...NOVICE_ORDER[k], ...PAGES[k].order[g].filter(id => !NOVICE_ORDER[k].includes(id) && (logs[id] || []).length)] : [...PAGES[k].order[g]];
  if (k === 'back' && equip !== 'gym' && !list.includes('home-pullup')) list.unshift('home-pullup');
  if (k === 'legs' && equip !== 'gym') list.push(...['kb-sl-rdl', 'kb-swing', 'kb-thruster'].filter(id => META[id].at.includes(equip)));
  return list.filter(id => {
    const M = META[id], raw = beforeDay(logs[id], today), has = sanitize(raw, M, bw).valid.length > 0;
    if (!M.at.includes(equip) || M.cardio || M.j.some(j => blocked.has(j)) || skip.includes(id)) return false;
    if (novice && M.tech > 2 && !has && !(k === 'back' && equip === 'bw')) return false;                                    // 徒手在家只有單槓能練背
    if (!has && M.load === 'bar' && M.s[g === 'f' ? 1 : 0] * bw * (novice ? 1 : 1.15) * (cautious ? .75 : 1) < 17.5) return false;   // 空槓就已經太重
    return !tooHeavyAtFloor(id, raw, env);
  });
}
/* 「換一個」：同肌群、動作模式越像越前面 */
export function alternatives(exId, raw, used = []) {
  const input = tidy(raw);
  const { today, gender, body, logs = {}, prefs = {}, day = {} } = input, g = gender === 'female' ? 'f' : 'm', S = summarize(input);
  const bw = Math.min(200, Math.max(35, +((body && body.weight) || 0) || (g === 'f' ? 55 : 70))), age = +((body && body.age) || 0), M = META[exId];
  const env = { today, g, bw, logs, equip: day.equip || prefs.equip || 'gym', novice: levelOf(S, prefs, { logs, bw, g }) === 'novice', cautious: age > 0 && (age < 18 || age >= 65),
    blocked: new Set(Object.keys((prefs.pain || {}).regions || {})), skip: [] };
  const full = { ...env, novice: false }, ids = [...new Set([...candidatesOf(M.g, env), ...candidatesOf(M.g, full)])].filter(id => id !== exId && !used.includes(id) && !META[id].warm);
  const share = id => Object.keys(META[id].m).filter(m => META[id].m[m] >= 1 && M.m[m] >= 1).length;
  return ids.map((id, i) => ({ id, s: (META[id].p === M.p ? 3 : 0) + share(id) * 2 - i * .1 })).sort((a, b) => b.s - a.s).map(x => x.id).slice(0, 5);
}

export function plan(raw) {
  const input = tidy(raw);
  const { today, gender = 'male', body = {}, logs = {}, schedule, prefs = {}, day = {} } = input;
  const g = gender === 'female' ? 'f' : 'm', S = summarize(input);
  const age = +((body && body.age) || 0), cautious = age > 0 && (age < 18 || age >= 65), bw = Math.min(200, Math.max(35, +((body && body.weight) || 0) || (g === 'f' ? 55 : 70)));
  const level = levelOf(S, prefs, { logs, bw, g }), novice = level === 'novice';
  const equip = day.equip || prefs.equip || 'gym', minutes = +(day.minutes || prefs.minutes || 60), energy = day.energy || 'ok';
  const A = archetypes(schedule), arcs = A.list.length ? A.list : [{ key: 'full', groups: FULL, days: [], name: '全身' }];
  const planDays = A.list.length ? A.strengthDays.filter(Boolean).length : 3;
  const why = [], notes = [], base = { today, level, cautious, minutes, equip, energy, S, planDays, why, notes, items: [], groups: [], options: arcs.map(a => ({ key: a.key, name: a.name || a.groups.map(x => GROUP_L[x]).join('＋') })) };
  const say = (t, rule) => why.push({ t, rule });

  /* 1. 疼痛與警訊：不開處方 */
  const pain = prefs.pain || {}, regions = Object.keys(pain.regions || {});
  if (pain.red) return { ...base, kind: 'stop', title: '先停止運動', rule: 'pain' };
  if (regions.length && !pain.cleared) return { ...base, kind: 'pain', title: '今天先不要練', regions, rule: 'pain' };
  const blocked = new Set(regions);
  const env = { today, g, bw, equip, novice, cautious, blocked, logs, skip: day.skip || [] }, candidates = k => candidatesOf(k, env);

  /* 2. 今天已經上過的團課／運動，也算進疲勞 */
  const T0 = S.todayDay, extra = T0 ? Object.fromEntries(MKEYS.map(m => [m, Math.max(0, (T0.fat[m] || 0) - liftFat(T0, m))])) : {}, classToday = !!(T0 && T0.classes);
  function liftFat(D, m) { return D.strength ? Infinity : 0; }                         // 今天已經在練重訓 → 不因自己的紀錄改變處方
  const gap = S.gapStrength, returning = gap != null && gap >= 14, fresh = S.totalStrength === 0;
  const isSched = A.list.length ? A.strengthDays[dow(today)] : true, cardioDay = A.cardioDays[dow(today)];
  const dueBefore = A.strengthDays.slice(0, dow(today)).filter(Boolean).length, done = S.doneThisWeek, tiredNotes = S.dates.slice(0, 3).filter(d => S.days[d].tired).length >= 2;
  const active6 = S.activeDates.filter(d => d >= addDays(today, -6)).length;

  /* 3. 該休息嗎 */
  let rest = null;
  if (S.streak >= MAX_STREAK) rest = { t: `已經連續練 ${S.streak} 天，今天讓身體補回來。`, rule: 'rest' };
  else if (active6 >= 6) rest = { t: '最近 6 天天天都有動，今天放輕鬆。', rule: 'rest' };
  else if (energy === 'low' && S.streak >= 2) rest = { t: `連練 ${S.streak} 天又覺得沒力，今天休息比硬撐划算。`, rule: 'energy' };
  else if (!fresh && done >= planDays) rest = { t: `這週排的 ${planDays} 次都完成了，剩下的時間留給恢復。`, rule: 'rest' };
  else if (A.list.length && !isSched && done >= dueBefore && !fresh) rest = { t: cardioDay ? '今天排的是有氧／活動度。' : '今天本來就排休，而且這週進度沒有落後。', rule: cardioDay ? 'classes' : 'rest', planned: true };
  else if (!A.list.length && S.streak >= 1) rest = { t: '昨天練過了，排程是空的，先用隔天練的節奏。', rule: 'rest' };
  const push = !!rest && S.streak >= 6;   // 連練太多天還要練：不再加重
  const wantTrain = day.force === 'train' || !!day.focus;
  if (day.force === 'rest') rest = { t: '你選了今天休息。', rule: 'rest', chosen: true };
  if (rest && !wantTrain) return restPlan(rest);

  /* 4. 減量週 */
  const hw = hardWeeks(S), recentLight = S.dates.some(d => d >= addDays(today, -14) && S.days[d].light);
  const ctx0 = { today, g, bw, novice, cautious, energy, tired: tiredNotes, equip };
  const regress = [];
  if (!recentLight && !returning) for (const id of Object.keys(logs)) {
    const M = META[id]; if (!M || M.cardio || !recentOf(logs[id], today, 14)) continue;
    const p = progress(id, before(logs[id]), { ...ctx0, energy: 'ok', tired: false, muscleGap: 0 }); if (p.regress) regress.push(id);
  }
  const recentEx = Object.keys(logs).filter(id => META[id] && !META[id].cardio && recentOf(logs[id], today, 14)).length;
  /* 每 7 週的第 7 週減量。用餘數判斷：就算紀錄看不出有減量（舊格式沒有組數），下一週也會自動恢復正常，不會一直減下去 */
  const cycle = hw > 0 && hw % (DELOAD_WEEKS + 1) === DELOAD_WEEKS, worn = regress.length >= 2 && regress.length >= recentEx * .34 && new Set(regress.map(id => META[id].g)).size >= 2;
  const deload = !novice && !returning && (cycle || worn);
  if (deload) say(cycle ? `已經連續 ${hw} 週高訓練量，這週減量：組數減半、重量約九成。` : `${join(regress.slice(0, 3).map(id => EX[id].name))}同時退步，通常是累了。這幾天減量：組數減半、重量約九成。`, 'deload');

  /* 5. 練哪些部位 */
  const target = Object.fromEntries(MKEYS.map(m => [m, weeklyTarget(S, m, { g, level, returning })]));
  const info = Object.fromEntries(STRENGTH_GROUPS.map(k => {
    const last = groupLast(S, k), fat = groupFatigue(S, k, extra), ms = GROUP_MUSCLES[k];
    const need = ms.reduce((a, m) => a + Math.max(0, 1 - S.week7[m] / target[m]), 0) / ms.length;
    /* 平常練得少的人突然一週來很多次：近 7 天已經比平常多一大截的部位先停，不讓一週的量暴增 */
    const full = !returning && ms.length > 0 && ms.every(m => { const avg = recentWeeklyAvg(S, m); return S.week7[m] >= Math.max(target[m] * 1.2, (avg == null ? target[m] : avg) * 1.4 + 2); });
    return [k, { last, fat, need, full, ready: fat < NOT_READY && !full && !(day.sore || []).includes(k), left: Math.round(ms.reduce((a, m) => a + Math.max(0, target[m] - S.week7[m]), 0)) }];
  }));
  const W = k => (MAJOR.includes(k) ? 1 : k === 'kettlebell' ? .7 : .35);
  const score = a => {
    const w = a.groups.reduce((s, k) => s + W(k), 0), rw = a.groups.reduce((s, k) => s + (info[k].ready ? W(k) : 0), 0);
    const v = a.groups.reduce((s, k) => s + (info[k].ready ? W(k) * (.55 * info[k].need + .45 * Math.min(1.3, info[k].last / 7)) : 0), 0) / w;
    const stale = a.groups.some(k => MAJOR.includes(k) && info[k].ready && info[k].last >= 8) ? .3 : 0;
    const majors = a.groups.filter(k => MAJOR.includes(k) && info[k].ready).length;                                       // 停練回來先練大肌群多的日型
    return { a, share: rw / w, v: v + stale + (returning ? .25 : .04) * Math.max(0, majors - 1) + (a.days.includes(dow(today)) ? .15 : 0) - .4 * (1 - rw / w) };
  };
  const ranked = arcs.map(score).sort((x, y) => y.v - x.v || arcs.indexOf(x.a) - arcs.indexOf(y.a));
  let pick = day.focus ? ranked.find(r => r.a.key === day.focus) : null;
  if (!pick) pick = ranked.find(r => r.share >= .5) || (isSched ? ranked.find(r => r.a.groups.some(k => MAJOR.includes(k) && info[k].ready)) : null);   // 連兩天都排課時，練還沒累的部位
  if (!pick && wantTrain) pick = [...ranked].sort((x, y) => y.share - x.share)[0];
  if (!pick) return restPlan(arcs.some(a => a.groups.some(k => info[k].full)) ? { t: '近 7 天的量已經比你平常多不少，今天休息，讓身體跟上來。', rule: 'ramp' } : { t: '課表上的部位都還在恢復，今天休息或輕鬆動一動，效果比較好。', rule: 'recover' });
  const arc = pick.a, tiredG = arc.groups.filter(k => !info[k].ready), keep = day.focus && tiredG.length === arc.groups.length ? arc.groups : arc.groups.filter(k => info[k].ready);
  const groups = [...keep];

  if (rest) say(`${rest.t.replace(/。$/, '')}——不過你想練，就挑恢復好的部位、少做一點。`, rest.rule);
  if (returning) say(`上次重訓是 ${gap} 天前，今天重量和組數都先降一點，把手感找回來。`, 'layoff');
  else if (fresh) say(prefs.level === 'exp' ? '還沒有重量紀錄，今天的公斤數只是參考，第一組先抓重量，之後會依你的紀錄調整。' : '第一次先找重量：公斤數是偏輕的參考，做完覺得還能再做 3 下左右剛好。', 'start');
  else {
    const main = groups.filter(k => MAJOR.includes(k) || arc.groups.length <= 2).slice(0, 2);
    if (main.length) say(`${main.map(k => `${GROUP_L[k]}${info[k].last >= 99 ? '還沒練過' : `已休息 ${info[k].last} 天`}`).join('、')}，${main.some(k => info[k].left > 0) ? `近 7 天離目標還差約 ${main.reduce((a, k) => a + info[k].left, 0)} 組` : '近 7 天的量已足夠，今天做基本量'}。`, 'volume');
  }
  if (!isSched && !rest && A.list.length && !fresh) say(`今天原本沒排重訓，但這週少練了 ${dueBefore - done} 次，先補上最該練的。`, 'neglect');
  else if (isSched && A.list.length && !arc.days.includes(dow(today)) && !fresh && !day.focus) say(`排程今天寫的是「${dayName(schedule, dow(today))}」，依最近的紀錄先換成更該練的部位。`, 'recover');
  const fullG = tiredG.filter(k => info[k].full), soreG = tiredG.filter(k => !info[k].full);
  if (fullG.length && keep !== arc.groups) say(`${join(fullG.map(k => GROUP_L[k]))}近 7 天已經做得比平常多不少，今天先跳過。`, 'ramp');
  if (soreG.length && keep !== arc.groups) say(`${join(soreG.map(k => GROUP_L[k]))}${causeOf(S, soreG[0], classToday, day)}，今天先跳過。`, soreG.some(k => classCause(S, k)) || classToday ? 'classes' : 'recover');
  if (energy === 'low') say('今天沒力：不加重、每個動作少一組，做完就算贏。', 'energy');
  else if (tiredNotes) say('最近幾次打卡都寫到疲勞或睡不好，今天先不加重。', 'energy');

  /* 太久沒練的大肌群自動補（課表沒排到也一樣） */
  const catchup = [];
  if (S.span >= NEGLECT_DAYS && !day.focus) for (const k of MAJOR.filter(k => !groups.includes(k) && info[k].ready && info[k].last >= Math.max(NEGLECT_DAYS, (gap || 0) + 7) && candidates(k).length).sort((a, b) => info[b].last - info[a].last).slice(0, minutes <= 30 ? 1 : 2)) {
    catchup.push(k); groups.unshift(k);
    say(`${GROUP_L[k]}${info[k].last >= 99 ? '一直沒有紀錄' : `已經 ${info[k].last} 天沒練`}${arcs.some(a => a.groups.includes(k)) ? '' : '，而且排程裡沒有排到'}，先補一個動作。`, 'neglect');
  }

  /* 6. 挑動作，塞進時間內 */
  const freq = m => Math.max(1, A.list.length ? A.list.filter(a => a.groups.some(k => GROUP_MUSCLES[k].includes(m) && k !== 'kettlebell')).reduce((s, a) => s + a.days.length, 0) : 3);
  const cap = novice || returning ? 5 : 9, want = {};
  for (const k of groups) for (const m of GROUP_MUSCLES[k]) {
    const room = Math.max(2, target[m] * 1.2 - S.week7[m]);
    want[m] = Math.max(want[m] || 0, catchup.includes(k) ? 3 : Math.min(cap, room, Math.max(2, Math.ceil(target[m] / freq(m)))));
  }
  const left = { ...want }, picks = [], warm = minutes <= 30 ? 4 : 7, maxN = Math.max(groups.length > 3 ? 4 : 3, minutes <= 30 ? 4 : minutes <= 45 ? 5 : minutes <= 60 ? 6 : 7) - (novice && minutes > 45 ? 1 : 0);
  const floorSets = returning ? 6 : novice ? 9 : 11;
  let used = warm, trimmed = false;
  const primary = id => Object.entries(META[id].m).filter(([, c]) => c >= 1).map(([m]) => m);
  const recent = id => before(logs[id]).some(e => e.date >= addDays(today, -35));
  const lastDone = id => { const e = before(logs[id]).map(x => x.date).sort().pop(); return e ? Math.min(40, daysTo(e)) : 40; };
  function daysTo(d) { return Math.round((Date.parse(today) - Date.parse(d)) / 864e5); }
  const take = (id, k) => {
    const M = META[id], rxS = Math.min(EX[id].rx[g].sets || 3, novice ? 3 : 5), prim = primary(id), room = prim.length ? Math.max(...prim.map(m => left[m] || 0)) : 2;
    let n = M.warm ? 2 : Math.max(2, Math.min(rxS, Math.round(Math.max(room, M.big ? 2 : 1))));
    if (catchup.includes(k)) n = Math.min(3, Math.max(2, n));
    while (n > 2 && used + exerciseMinutes(id, n, g) > minutes + 3) n--;
    const t = exerciseMinutes(id, n, g);
    if (used + t > minutes + 4 && picks.length >= 1) { trimmed = true; return false; }
    picks.push({ id, k, sets: n, t }); used += t;
    for (const [m, c] of Object.entries(M.m)) left[m] = (left[m] || 0) - n * c;
    return true;
  };
  const chosen = id => picks.some(p => p.id === id), pats = () => picks.map(p => META[p.id].p);
  const value = (id, k, i, n, main) => {
    const M = META[id];
    if (main) return (1 - i / n) * 3 + (recent(id) ? 1.5 : 0) + (primary(id).some(m => (left[m] || 0) >= 2) ? 2 : 0);   // 主項：照課表順序，優先沿用最近在做的
    const gain = Object.entries(M.m).reduce((a, [m, c]) => a + (want[m] ? Math.min(Math.max(0, left[m]), 3 * c) : 0), 0);
    return gain + (1 - i / n) * 1.4 + (recent(id) ? 1.2 : 0) + (M.big ? .8 : 0) - (pats().includes(M.p) ? 1.6 : 0);
  };
  const best = (k, only) => { const c = candidates(k).filter(id => !chosen(id) && (!only || META[id].big || k === 'core')); return c.map((id, i) => ({ id, k, v: value(id, k, i, c.length, only) })).sort((a, b) => b.v - a.v)[0]; };
  if (groups.includes('kettlebell') && candidates('kettlebell').includes('kb-halo')) take('kb-halo', 'kettlebell');
  const majors = groups.filter(k => W(k) >= .7).sort((a, b) => (catchup.includes(b) - catchup.includes(a)) || info[b].last - info[a].last || arc.groups.indexOf(a) - arc.groups.indexOf(b));
  for (const k of majors) { if (picks.length >= maxN) break; const b = best(k, true) || best(k); if (b) take(b.id, k); }
  for (let guard = 0; guard < 20 && picks.length < maxN; guard++) {
    const slack = picks.reduce((a, p) => a + p.sets, 0) < floorSets ? -1.5 : 1;                                       // 還沒到基本份量就再放寬一點
    const cand = groups.filter(k => !catchup.includes(k) || groups.length === catchup.length).map(k => best(k)).filter(b => b && (primary(b.id).some(m => (left[m] || 0) >= slack) || (!primary(b.id).length && b.v > 2))).sort((a, b) => b.v - a.v);
    if (!cand.length) break;
    if (!cand.some(b => take(b.id, b.k))) break;
  }
  if (!picks.length) return restPlan({ t: equip === 'gym' ? '避開目前不適的部位後，沒有合適的動作可以排。' : '目前選的器材沒有適合今天部位的動作，今天先休息或散步，也可以改選其他器材。', rule: 'rest', empty: true });

  /* 7. 每個動作的重量與次數 */
  const order = p => { const M = META[p.id]; return M.warm ? 0 : M.big ? 1 : M.g === 'core' ? 3 : 2; };
  picks.sort((a, b) => order(a) - order(b));
  let first = true;
  const items = picks.map(p => {
    const sw = (day.swaps || {})[p.id], id = sw && META[sw] && !META[sw].cardio && META[sw].at.includes(equip) && !META[sw].j.some(j => blocked.has(j)) ? sw : p.id, M = META[id] || META[p.id], prim = Object.entries(M.m).filter(([, c]) => c >= 1).map(([m]) => m);
    const mg = prim.length ? Math.min(...prim.map(m => S.lastOf[m] ?? 999)) : null;
    const o = progress(id, before(logs[id]), { ...ctx0, deload, tired: tiredNotes || push, easyWhy: push ? `已經連練 ${S.streak} 天` : tiredNotes && energy !== 'low' ? '最近比較累' : undefined, muscleGap: mg == null || mg > 900 ? undefined : mg, sets: p.sets });
    if (rest) o.sets = Math.max(2, Math.min(o.sets, 3));
    const it = { ...o, slot: p.id, group: p.k, name: EX[id].name, en: EX[id].en, big: !!M.big, warm: !!M.warm, rest: EX[id].rx[g].rest, tempo: EX[id].rx[g].tempo, catchup: catchup.includes(p.k) };
    /* 還在找重量的動作本來就從輕的開始，不另外列熱身組 */
    if (first && M.big && o.kg > 0 && o.change !== 'start') { it.warmup = warmupSets(o.kg, M.load); first = false; }
    return it;
  });
  if (minutes <= 45) pairUp(items);
  if (trimmed || (minutes <= 30 && Object.values(left).some(v => v >= 2))) say(`${minutes} 分鐘只留最值得做的 ${items.length} 個動作${items.some(i => i.pair) ? '，小動作兩兩交替省時間' : ''}。`, 'time');
  if (items.some(i => i.change === 'start' && i.kg > 0)) notes.push('「參考」重量怎麼用：第一組做到指定次數後，覺得還能多做 5 下以上就加一級；做不滿就減一級。找到之後記下來，下次就會照你的實力排。');
  if (novice && !fresh) notes.push('剛開始的前幾週以熟悉動作為主，組數刻意排少。');
  if (cautious) notes.push(age < 18 ? '未滿 18 歲：重量從輕、次數不做到力竭，最好有教練或大人在旁。' : '65 歲以上：重量從輕、每組多留幾下；有慢性病請先問過醫師。');
  if (blocked.size) notes.push('已避開你標記不適的部位；練的過程只要會痛就停。');
  const total = Math.round(warm + items.reduce((a, i) => a + exerciseMinutes(i.id, i.sets, g), 0) - items.filter(i => i.pair === 'A' || i.pair === 'C').length * 3);
  return { ...base, kind: 'train', title: (keep.length === arc.groups.length && !catchup.length && ((arc.names || {})[dow(today)] || arc.name)) || groups.map(k => GROUP_L[k]).join('＋'), focus: arc.key, groups, items, minutesEst: total, deload, returning, target, info, over: rest ? rest.t : null, hardWeeks: hw };

  function before(list) { return beforeDay(list, today); }
  function pairUp(list) {     // 超級組：不同肌群的小動作兩兩交替
    const iso = list.filter(i => !i.big && !i.warm); let c = 0;
    for (let i = 0; i + 1 < iso.length; i += 2) { const L = ['A', 'C'][c++]; if (!L) break; iso[i].pair = L; iso[i + 1].pair = L === 'A' ? 'B' : 'D'; iso[i].pairWith = iso[i + 1].name; iso[i + 1].pairWith = iso[i].name; }
  }
  function restPlan(r) {
    say(r.t, r.rule);
    const c = !r.chosen && (cardioDay || r.planned) ? cardioItem() : null;
    return { ...base, kind: 'rest', title: r.planned && cardioDay ? '輕鬆有氧' : '休息日', cardio: c, planned: !!r.planned, chosen: !!r.chosen, empty: !!r.empty, target: Object.fromEntries(MKEYS.map(m => [m, weeklyTarget(S, m, { g, level, returning })])), hardWeeks: hardWeeks(S) };
  }
  function cardioItem() {
    const L = before(logs['incline-walk']).filter(e => e.kg > 0 && e.kg <= 180).sort((a, b) => b.date.localeCompare(a.date)), last = L[0];
    if (blocked.size && META['incline-walk'].j.some(j => blocked.has(j))) return null;
    if (!last) return { id: 'incline-walk', min: 20, slope: novice ? 6 : 8, reason: '第一次先 20 分鐘，強度抓「能講話、唱不了歌」。' };
    const idle = daysTo(last.date), slope = Math.min(15, last.reps);
    if (idle >= 14) return { id: 'incline-walk', min: Math.max(15, Math.round(last.kg * .75)), slope, reason: `${idle} 天沒走了，先走 ${Math.max(15, Math.round(last.kg * .75))} 分鐘。` };
    return { id: 'incline-walk', min: Math.min(Math.max(40, Math.min(60, last.kg)), Math.round(last.kg + Math.min(3, last.kg * .1))), slope, reason: `上次 ${last.kg} 分鐘、坡度 ${last.reps}%，${last.kg >= 40 ? '維持就很好' : '多走一點點'}。` };
  }
}
const dayName = (s, i) => { const k = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'][i]; return ((s.notes || {})[k] || '').trim() || ((s.days || {})[k] || []).filter(x => GROUP_L[x]).map(x => GROUP_L[x]).join('＋'); };
function classCause(S, k) { const D = S.days[addDays(S.today, -1)] || S.days[addDays(S.today, -2)]; return !!(D && (D.classes || D.sport) && GROUP_MUSCLES[k].some(m => D.fat[m] > 0)); }
function causeOf(S, k, classToday, day) {
  if ((day.sore || []).includes(k)) return '還在痠';
  if (classToday) return '今天的團課已經用到';
  const D = S.days[addDays(S.today, -1)];
  if (D && GROUP_MUSCLES[k].some(m => (D.fat[m] || 0) >= 2)) return D.classes && !D.strength ? '昨天的團課用到了' : D.sport && !D.strength ? `昨天${D.sport.replace(/（.*）/, '')}用到了` : '昨天才練過';
  return '還在恢復';
}
