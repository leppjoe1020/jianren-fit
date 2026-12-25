/* 虛擬使用者：有自己的真實力量、會累、會進步、會缺席、會記錯，照著處方練好幾個月。
 * 用固定種子的亂數，每次跑出來都一樣。 */
import { plan, alternatives } from '../../src/engine/planner.js';
import { META, parseReps } from '../../src/engine/meta.js';
import { repsAt, e1rm, sanitize, stepper, effKg } from '../../src/engine/progression.js';
import { summarize, MKEYS } from '../../src/engine/history.js';
import { levelOf } from '../../src/engine/planner.js';
import { addDays, dow, diffDays, monday } from '../../src/engine/time.js';
import { EX } from '../../src/data.js';
import { fromTemplate } from '../../src/lib/plan.js';

export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

export const PROFILES = [
  { n: '新手男・3 練全身', gender: 'male', days: 3, str: .85, adhere: .9 },
  { n: '新手女・3 練全身', gender: 'female', days: 3, str: .8, adhere: .9 },
  { n: '新手男・2 練', gender: 'male', days: 2, str: .8, adhere: .85 },
  { n: '新手女・2 練・30 分', gender: 'female', days: 2, str: .75, adhere: .85, minutes: 30 },
  { n: '一般男・5 練', gender: 'male', days: 5, str: 1.4, adhere: .95, level: 'exp' },
  { n: '一般男・4 練', gender: 'male', days: 4, str: 1.35, adhere: .9, level: 'exp' },
  { n: '一般女・4 練', gender: 'female', days: 4, str: 1.3, adhere: .9, level: 'exp' },
  { n: '一般女・5 練', gender: 'female', days: 5, str: 1.35, adhere: .95, level: 'exp' },
  { n: '老手男・5 練 75 分', gender: 'male', days: 5, str: 2, adhere: .98, level: 'exp', minutes: 75, gain: .3 },
  { n: '30 分鐘上班族', gender: 'male', days: 4, str: 1.1, adhere: .8, minutes: 30, level: 'exp' },
  { n: '團課為主女（每週 4 堂）＋2 練', gender: 'female', days: 2, str: 1, adhere: .85, classes: ['combat', 'spin', 'dance', 'yoga'] },
  { n: '團課 BODYPUMP＋飛輪＋4 練', gender: 'female', days: 4, str: 1.1, adhere: .85, classes: ['strengthPump', 'spin'] },
  { n: '三天打魚（出席 45%）', gender: 'male', days: 4, str: 1, adhere: .45 },
  { n: '停練兩週再回來（兩次）', gender: 'male', days: 4, str: 1.2, adhere: .9, level: 'exp', gaps: [[50, 64], [110, 124]] },
  { n: '停練六週再回來', gender: 'female', days: 4, str: 1.2, adhere: .9, level: 'exp', gaps: [[60, 102]] },
  { n: '停練三個月再回來', gender: 'male', days: 3, str: 1.2, adhere: .9, level: 'exp', gaps: [[45, 137]] },
  { n: '只記最佳一組（舊格式）', gender: 'male', days: 5, str: 1.2, adhere: .9, logging: 'old' },
  { n: '只打卡不記重量', gender: 'female', days: 4, str: 1, adhere: .9, logging: 'checkin' },
  { n: '每組都練到力竭', gender: 'male', days: 5, str: 1.2, adhere: .95, style: 'failure', level: 'exp' },
  { n: '無視休息日天天練', gender: 'male', days: 5, str: 1.3, adhere: 1, style: 'everyday', level: 'exp' },
  { n: '常打錯重量', gender: 'male', days: 4, str: 1.2, adhere: .9, typo: .04, level: 'exp' },
  { n: '長期睡不好逐漸退步', gender: 'male', days: 4, str: 1.3, adhere: .9, decline: true, level: 'exp' },
  { n: '常常沒力', gender: 'female', days: 4, str: 1.1, adhere: .9, lowEnergy: .4 },
  { n: '在家徒手', gender: 'female', days: 3, str: 1, adhere: .9, equip: 'bw' },
  { n: '在家啞鈴壺鈴', gender: 'male', days: 3, str: 1, adhere: .9, equip: 'db' },
  { n: '排程只排胸和二頭', gender: 'male', custom: { mon: ['chest'], wed: ['biceps', 'chest'], fri: ['chest'] }, str: 1.2, adhere: .95, level: 'exp' },
  { n: '壺鈴愛好者', gender: 'male', custom: { mon: ['kettlebell'], wed: ['back', 'core'], fri: ['kettlebell'], sat: ['chest', 'shoulders'] }, str: 1.2, adhere: .9, level: 'exp' },
  { n: '68 歲女・2 練', gender: 'female', days: 2, str: .6, adhere: .9, age: 68, gain: .5 },
  { n: '16 歲男・3 練', gender: 'male', days: 3, str: .9, adhere: .9, age: 16 },
  { n: '膝蓋不適（專業人員同意練其他部位）', gender: 'male', days: 4, str: 1.2, adhere: .9, level: 'exp', pain: { regions: { knee: '2026-01-05' }, cleared: true } },
  { n: '換動作愛好者', gender: 'male', days: 4, str: 1.2, adhere: .9, level: 'exp', swapper: .3 },
  { n: '沿用預設 5 練、一週只來兩三天', gender: 'male', days: 5, str: 1.2, adhere: .45, level: 'exp' },
  { n: '沿用預設 4 練、一週只來一兩天', gender: 'female', days: 4, str: 1.1, adhere: .35, level: 'exp' },
  { n: '週末戰士（只有六日）', gender: 'male', custom: { sat: ['legs', 'chest', 'back', 'core'], sun: ['legs', 'shoulders', 'back', 'chest'] }, str: 1.1, adhere: .9 },
];

export function simulate(profile, { days = 182, start = '2026-01-05', seed = 1 } = {}) {
  const r = rng(seed * 7919 + profile.n.length * 131 + profile.str * 1000), g = profile.gender === 'female' ? 'f' : 'm', bw = Math.round((g === 'f' ? 56 : 72) + gauss(r) * 7);
  const K = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const schedule = profile.custom ? { days: Object.fromEntries(K.map(k => [k, profile.custom[k] || []])), notes: {} } : fromTemplate(profile.gender, profile.days);
  const prefs = { minutes: profile.minutes || 60, equip: profile.equip || 'gym', level: profile.level || 'new', pain: profile.pain };
  const logs = {}, checkins = {}, classLog = {}, trace = [], issues = [];
  const indiv = {}, P = Object.fromEntries(MKEYS.map(m => [m, 0])), lastM = {}, fat = Object.fromEntries(MKEYS.map(m => [m, 0]));
  let decl = 0;
  const cap1 = id => {   // 真實 1RM（自體重動作：以「等效 1RM」表示最大次數）
    const M = META[id]; indiv[id] = indiv[id] || Math.exp(gauss(r) * .12);
    const pm = Object.entries(M.m).filter(([, c]) => c >= 1).map(([m]) => m), boost = pm.length ? pm.reduce((a, m) => a + P[m], 0) / pm.length : 0, f = pm.length ? pm.reduce((a, m) => a + fat[m], 0) / pm.length : 0;
    const base = M.load === 'bw' ? 1 : M.load === 'kb' ? M.s[g === 'f' ? 1 : 0] * 1.75 : M.s[g === 'f' ? 1 : 0] * bw * 1.7;
    return base * profile.str * indiv[id] * (1 + boost) * (1 - Math.min(.12, f * .008)) * (1 - decl);
  };
  const maxReps = (id, kg, setNo, noise) => { const M = META[id], c = cap1(id) * (1 + noise) * (1 - .025 * setNo); if (M.load === 'bw' || !(kg > 0)) { const R = parseReps(EX[id].rx[g].reps), full = (R.open ? 14 : R.hi) * .95 * c * (kg > 0 ? Math.max(.3, 1 - kg / bw * 2) : 1); return Math.max(0, Math.round(full)); } return Math.max(0, repsAt(effKg(id, c, bw), effKg(id, kg, bw))); };
  for (let i = 0; i < days; i++) {
    const today = addDays(start, i), away = (profile.gaps || []).some(([a, b]) => i >= a && i < b);
    const low = profile.lowEnergy && r() < profile.lowEnergy, day = { energy: low ? 'low' : 'ok', minutes: prefs.minutes };
    if (profile.style === 'everyday') day.force = 'train';
    const input = { today, gender: profile.gender, body: { weight: bw, age: profile.age || 30 }, logs, checkins, classLog, schedule, prefs, day };
    let p = plan(input);
    if (profile.swapper && p.kind === 'train') { const swaps = {}, used = p.items.map(i => i.id); for (const it of p.items) if (r() < profile.swapper) { const a = alternatives(it.id, input, used)[0]; if (a) { swaps[it.id] = a; used.push(a); } } day.swaps = swaps; p = plan(input); }
    else if (p.kind === 'train' && p.items.some(i => i.change === 'swap')) day.swaps = Object.fromEntries(p.items.filter(i => i.change === 'swap').map(i => [i.id, alternatives(i.id, input, p.items.map(x => x.id))[0]]).filter(x => x[1])), p = plan(input);
    const S = summarize(input);
    const rec = { i, today, kind: p.kind, title: p.title, items: p.items, away, level: levelOf(S, prefs, { logs, bw, g }), deload: !!p.deload, est: p.minutesEst, week7: S.week7, did: false, streak: S.streak, why: p.why, over: p.over, groups: p.groups };
    /* 疲勞消退、力量流失 */
    for (const m of MKEYS) { fat[m] *= .45; if (lastM[m] != null && i - lastM[m] > 21) P[m] = Math.max(-.25, P[m] - .004); }
    if (profile.decline && i > 60 && i < 110) decl = Math.min(.15, decl + .004); else decl = Math.max(0, decl - .004);
    if (profile.classes && !away) { const want = { 0: 0, 2: 1, 4: 2, 5: 3 }[dow(today)]; const c = profile.classes[want]; if (c && r() < profile.adhere) { const pump = c === 'strengthPump'; classLog[today] = { date: today, items: [{ id: 'c' + i, name: pump ? 'BODYPUMP 槓鈴有氧' : c, cat: pump ? 'strength' : c, intensity: 'mid', minutes: 50 }] }; checkins[today] = { date: today, muscles: ['classes', 'cardio'], note: '' }; for (const m of ['quads', 'glutes']) fat[m] += c === 'yoga' ? 0 : 3; rec.cls = c; } }
    if (p.kind === 'train' && !away && r() < (profile.style === 'everyday' ? 1 : profile.adhere)) {
      rec.did = true; const noise = gauss(r) * .025; rec.done = [];
      for (const it of p.items) {
        const M = META[it.id]; if (M.warm) continue;
        let kg = it.kg || 0; const rl = [], R = parseReps(EX[it.id].rx[g].reps); let lastMax = 0;
        if (it.change === 'start' && kg > 0) for (let t = 0; t < 3; t++) { const mr = maxReps(it.id, kg, 0, noise); const st = stepper(M, []); if (mr >= it.reps + 6) kg = st.up(kg); else if (mr < it.reps) kg = st.below(kg); else break; }
        it.trueMax = maxReps(it.id, kg, 0, 0); it.fit = kg > 0 && M.load !== 'bw' && !p.deload && !low && it.change !== 'return' ? effKg(it.id, kg, bw) * (1 + (it.reps + it.rir) / 30) / effKg(it.id, cap1(it.id), bw) : null;   // 處方強度 ÷ 真實能力
        for (let s = 0; s < it.sets; s++) { const mr = maxReps(it.id, kg, s, noise), want = profile.style === 'failure' ? mr : Math.min(mr, it.reps + (r() < .25 ? 1 : 0)); rl.push(Math.max(1, want)); lastMax = mr; }
        const rirTrue = Math.max(0, lastMax - rl[rl.length - 1]);
        const e = { date: today, kg, reps: Math.max(...rl) };
        if (profile.logging !== 'old') { e.rl = rl; e.sets = rl.length; if (r() < .6) e.rir = Math.max(0, Math.min(4, Math.round(rirTrue + gauss(r) * .7))); if (p.deload || low) e.light = true; }
        if (profile.typo && r() < profile.typo && kg > 0) { e.kg = kg * (r() < .7 ? 10 : .1); e.kg = Math.round(e.kg * 10) / 10; rec.typo = true; }
        if (profile.logging !== 'checkin') logs[it.id] = [e, ...(logs[it.id] || []).filter(x => x.date !== today)].slice(0, 60);
        rec.done.push({ id: it.id, kg, rl, rirTrue });
        for (const [m, c] of Object.entries(M.m)) { fat[m] += rl.length * c * (rirTrue === 0 ? 1.4 : 1) * .6; if (c >= 1) lastM[m] = i; const s = rl.length * c; P[m] += (profile.gain ?? 1) * .0011 * s * Math.max(0, 1 - P[m] / .45); }
      }
      if (profile.logging === 'checkin') checkins[today] = { date: today, muscles: p.groups, note: '' };
      else checkins[today] = { date: today, muscles: [...new Set([...(checkins[today] ? checkins[today].muscles : []), ...p.groups])], note: '' };
    }
    trace.push(rec);
  }
  return { profile, trace, logs, checkins, classLog, P, bw, issues, g, schedule, prefs };
}

/* 檢查：不爆量加重、不漏肌群、會休息、時間塞得下、數字合理 */
export function audit(sim) {
  const { trace, logs, profile, g, bw } = sim, bad = [], m = { trainDays: 0, restDays: 0, deloads: 0, maxStreak: 0, maxJump: 0, maxGap: {}, up: 0, down: 0, hold: 0, reps: 0, maxWeek: 0, tooHeavy: 0, items: 0, over: 0 };
  const equipHas = grp => Object.values(META).some(M => M.g === grp && M.at.includes(profile.equip || 'gym') && !M.cardio && !(profile.pain && M.j.some(j => profile.pain.regions[j])));
  const push = (rec, t) => bad.push(`${rec.today} ${t}`);
  let streak = 0;
  trace.forEach((rec, idx) => {
    if (rec.kind === 'train') {
      if (rec.est > (profile.minutes || 60) + 8) push(rec, `預估 ${rec.est} 分超過 ${profile.minutes || 60}`);
      if (!rec.items.length) push(rec, '沒有動作');
      const setsTotal = rec.items.reduce((a, i) => a + i.sets, 0); if (setsTotal > 30) push(rec, `單次 ${setsTotal} 組`);
      for (const it of rec.items) {
        m.items++; m[it.change] = (m[it.change] || 0) + 1;
        const vals = [it.reps, it.sets, it.rir, it.kg ?? 0]; if (vals.some(v => !isFinite(v))) push(rec, `${it.name} 出現非數字 ${JSON.stringify(vals)}`);
        if (it.sets < 1 || it.sets > 6 || it.reps < 1 || it.reps > 40) push(rec, `${it.name} 組數次數異常 ${it.sets}×${it.reps}`);
        if (!it.reason) push(rec, `${it.name} 沒有理由`);
        const M = META[it.id], prev = sanitize((logs[it.id] || []).filter(e => e.date < rec.today), M, bw).valid.filter(e => !e.light);
        if (prev.length && prev[0].kg > 0 && it.kg > 0) {
          const E = k => M.load === 'bw' ? bw + k : effKg(it.id, k, bw), j = E(it.kg) / E(prev[0].kg) - 1; if (!it.bigStep) m.maxJump = Math.max(m.maxJump, j);
          const recentMax = Math.max(...prev.slice(0, 8).map(e => E(e.kg)));
          if (j > .1001 && !it.bigStep) push(rec, `${it.name} ${prev[0].kg}→${it.kg} 加太多`);
          if (it.bigStep && rec.did && it.trueMax < 4) push(rec, `${it.name} 級距跳躍沒把握 ${prev[0].kg}→${it.kg}`);
          if (E(it.kg) > recentMax * 1.1001 && !it.bigStep) push(rec, `${it.name} 超過近期最好 ${recentMax}→${it.kg}`);
        }
        if (rec.did && it.trueMax != null && it.change !== 'start' && it.trueMax < Math.min(it.lo, it.reps) * .6) { m.tooHeavy++; }
      }
      if (profile.pain) for (const it of rec.items) if (META[it.id].j.some(j => profile.pain.regions[j])) push(rec, `${it.name} 用到不適部位`);
    }
    if (rec.did) { m.trainDays++; streak++; m.maxStreak = Math.max(m.maxStreak, streak); } else { if (!rec.cls || rec.cls === 'yoga') streak = 0; else streak++; if (rec.kind === 'rest') m.restDays++; }
    if (rec.deload && (idx === 0 || !trace.slice(Math.max(0, idx - 7), idx).some(x => x.deload))) m.deloads++;
    /* 任 7 天至少一天休息處方 */
    if (idx >= 6 && profile.style !== 'everyday' && trace.slice(idx - 6, idx + 1).every(x => x.kind === 'train' && x.did)) push(rec, '連續 7 天都排訓練');
  });
  if (profile.style !== 'everyday' && m.maxStreak > 3 + (profile.classes ? 1 : 0)) bad.push(`連續訓練 ${m.maxStreak} 天`);
  /* 大肌群最長間隔（扣掉缺席期間） */
  for (const grp of ['chest', 'back', 'legs', 'shoulders']) {
    if (!equipHas(grp)) continue;
    let gap = 0, worst = 0;
    for (const rec of trace) { if (rec.away) { gap = 0; continue; } if (rec.did && rec.items.some(i => META[i.id].g === grp || (grp === 'legs' && META[i.id].low) || (grp === 'shoulders' && META[i.id].m.delts))) gap = 0; else gap++; worst = Math.max(worst, gap); }
    m.maxGap[grp] = worst;
    const lim = profile.adhere < .6 ? 28 : 16; if (worst > lim) bad.push(`${grp} 最長 ${worst} 天沒練`);
  }
  /* 每週組數：不超過目標太多、週增幅不爆量 */
  const wk = {}; for (const rec of trace) if (rec.did) { const w = monday(rec.today); wk[w] = wk[w] || {}; for (const d of rec.done) for (const [mm, c] of Object.entries(META[d.id].m)) wk[w][mm] = (wk[w][mm] || 0) + c * d.rl.length; }
  const ws = Object.keys(wk).sort();
  for (const mm of MKEYS) ws.forEach((w, i) => { const v = wk[w][mm] || 0; m.maxWeek = Math.max(m.maxWeek, v); if (v > 24) bad.push(`${w} ${mm} 一週 ${v} 組`); if (i >= 4) { const avg = ws.slice(i - 4, i).reduce((a, x) => a + (wk[x][mm] || 0), 0) / 4; if (avg >= 4 && v > avg * 2 + 3) bad.push(`${w} ${mm} 從平均 ${avg.toFixed(1)} 暴增到 ${v}`); } });
  /* 主項進步幅度（處方重量：最後一次 / 第一次） */
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const gains = Object.entries(logs).map(([id, l]) => { const v = sanitize(l, META[id], bw).valid.filter(e => e.kg > 0 && !e.light).map(e => e1rm(e.kg, e.reps, 0)); return v.length >= 8 ? mean(v.slice(0, 3)) / mean(v.slice(-3)) - 1 : null; }).filter(v => v != null);
  m.gain = gains.length ? mean(gains) : null;                                          // 紀錄推估的力量變化
  const mt = Object.values(sim.P).filter(v => v !== 0); m.truth = mt.length ? mean(mt) : 0;  // 這位虛擬人真正進步了多少
  m.weeks = ws.length;
  const late = trace.slice(-45).filter(r => r.did).flatMap(r => r.items.filter(i => i.fit != null && i.big && (logs[i.id] || []).length >= 8).map(i => i.fit)).sort((a, b) => a - b);
  m.fit = late.length >= 8 ? late[Math.floor(late.length / 2)] : null;                 // 1 = 剛好；<0.7 = 開太輕；>1.1 = 開太重
  if (m.fit != null && (m.fit < .7 || m.fit > 1.12) && profile.style !== 'everyday') bad.push(`最後 45 天主項處方強度是真實能力的 ${Math.round(m.fit * 100)}%`);
  if (m.tooHeavy > m.items * .02) bad.push(`太重的處方 ${m.tooHeavy}/${m.items}`);
  return { bad, m };
}
