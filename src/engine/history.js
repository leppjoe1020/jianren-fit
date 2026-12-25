/* =====================================================================
 * 把打卡、重量、團課、運動消耗整理成「每天每個肌群做了幾組、多累」
 * 舊資料（只有 kg、reps 的最佳一組）照樣能讀：組數以該動作處方的組數估計。
 * ===================================================================== */
import { EX } from '../data.js';
import { META, MUSCLES, GROUP_MUSCLES, STRENGTH_GROUPS, CLASS_LOAD, INTENSITY_F, EXERCISE_LOAD, isPump } from './meta.js';
import { diffDays, addDays, monday, isDate } from './time.js';

export const MKEYS = Object.keys(MUSCLES);
const num = v => (typeof v === 'number' && isFinite(v) ? v : v != null && v !== '' && isFinite(+v) ? +v : null);

/* 單筆紀錄：{ date, kg, reps, sets, rl:[每組次數], rir, light } */
export function normEntry(e) {
  if (!e || !isDate(e.date)) return null;
  const rl = Array.isArray(e.rl) ? e.rl.map(num).filter(n => n > 0 && n < 200) : null;
  const reps = num(e.reps) ?? (rl && rl.length ? Math.max(...rl) : null), kg = num(e.kg);
  if (!(reps > 0) || reps > 500 || kg == null || kg < 0) return null;
  const sets = rl && rl.length ? rl.length : num(e.sets) > 0 ? Math.min(12, Math.round(num(e.sets))) : null;
  const rir = num(e.rir);
  return { date: e.date, kg, reps, sets, rl: rl && rl.length ? rl : null, rir: rir == null ? null : Math.max(0, Math.min(5, rir)), light: !!e.light };
}
export const defaultSets = (exId, g) => (EX[exId] && EX[exId].rx[g] && EX[exId].rx[g].sets) || 3;

/* 每一天：{ sets:{肌群:組數}, fat:{肌群:疲勞組數}, sys, strength:bool, classes:n, groups:Set, exs:[id], tired:bool } */
export function buildDays({ logs = {}, checkins = {}, classLog = {}, meals = {}, gender = 'male', today }) {
  const g = gender === 'female' ? 'f' : 'm', days = {};
  const day = d => days[d] || (days[d] = { date: d, sets: {}, fat: {}, sys: 0, strength: false, classes: 0, groups: new Set(), exs: [], nSets: 0, light: false, tired: false });
  const add = (o, k, v) => { o[k] = (o[k] || 0) + v; };
  for (const [exId, list] of Object.entries(logs || {})) {
    const M = META[exId]; if (!M || !Array.isArray(list)) continue;
    for (const raw of list) {
      const e = normEntry(raw); if (!e || e.date > today) continue;
      const D = day(e.date);
      if (D.exs.includes(exId)) continue;
      D.exs.push(exId);
      if (M.cardio) { D.sys = Math.max(D.sys, .4); D.groups.add('cardio'); continue; }
      const n = Math.min(10, e.sets || defaultSets(exId, g)), hard = e.light ? .5 : e.rir === 0 ? 1.25 : 1;
      D.strength = true; D.nSets += n; D.groups.add(M.g); if (e.light) D.light = true;
      for (const [m, c] of Object.entries(M.m)) { add(D.sets, m, n * c * (e.light ? .5 : 1)); add(D.fat, m, n * c * hard); }
    }
  }
  for (const [d, v] of Object.entries(classLog || {})) {
    if (!isDate(d) || d > today) continue;
    for (const it of (v && v.items) || []) {
      const L = isPump(it.name) ? CLASS_LOAD._pump : CLASS_LOAD[it.cat] || CLASS_LOAD.dance;
      const f = (INTENSITY_F[it.intensity] || 1) * Math.min(2, (num(it.minutes) || 50) / 50), D = day(d);
      D.classes++; D.groups.add('classes'); D.sys += L.sys * f;
      for (const [m, c] of Object.entries(L.vol)) add(D.sets, m, c * Math.min(1.3, f));
      for (const [m, c] of Object.entries(L.fat)) add(D.fat, m, c * f);
    }
  }
  for (const [d, v] of Object.entries(checkins || {})) {
    if (!isDate(d) || d > today || !v || !Array.isArray(v.muscles)) continue;
    const D = day(d), hadClass = D.classes > 0;
    D.tired = /疲勞|睡眠不足|沒力|很累/.test(v.note || '');
    for (const k of v.muscles) {
      if (k === 'classes') { if (!hadClass) { D.classes++; D.sys += 1; add(D.fat, 'quads', 2); } D.groups.add('classes'); continue; }
      if (k === 'cardio') { D.sys = Math.max(D.sys, .4); D.groups.add('cardio'); continue; }
      if (!STRENGTH_GROUPS.includes(k)) continue;
      if (D.groups.has(k)) continue;               // 已有重量紀錄
      if (hadClass) continue;                       // 團課同步打卡的肌群已由團課計算
      D.groups.add(k); D.strength = true;
      const ms = GROUP_MUSCLES[k], per = ['biceps', 'triceps', 'core', 'legs', 'kettlebell'].includes(k) ? 3 : 6;   // 只打卡沒寫重量：以一般份量估
      D.nSets += per * (k === 'legs' ? 2 : 1);
      for (const m of ms) { add(D.sets, m, per); add(D.fat, m, per); }
    }
  }
  for (const [d, v] of Object.entries(meals || {})) {
    if (!isDate(d) || d > today) continue;
    for (const e of (v && v.exercise) || []) {
      if (String(e.id || '').startsWith('cls_') || !(num(e.minutes) >= 15)) continue;
      const hit = EXERCISE_LOAD.find(([re]) => re.test(e.name || '')); if (!hit) continue;
      const f = Math.min(2, num(e.minutes) / 45), D = day(d);
      D.sys += hit[1].sys * f; D.groups.add('cardio'); D.sport = e.name;
      for (const [m, c] of Object.entries(hit[1].fat)) add(D.fat, m, c * f);
    }
  }
  for (const D of Object.values(days)) if (D.strength) D.sys += Math.min(1.5, .5 + D.nSets / 16);
  return days;
}

/* 摘要：引擎只看「今天以前」的資料；今天已做的另外回報 */
export function summarize(input) {
  const { today } = input, all = buildDays(input), todayDay = all[today] || null, days = { ...all };
  delete days[today];
  const dates = Object.keys(days).sort().reverse();                                   // 新 → 舊
  const strengthDates = dates.filter(d => days[d].strength), activeDates = dates.filter(d => days[d].sys >= .7);
  const ago = d => diffDays(today, d);
  const lastOf = {}, bigOf = {};
  for (const m of MKEYS) { lastOf[m] = null; bigOf[m] = null; }
  for (const d of dates) for (const m of MKEYS) {
    if (lastOf[m] == null && (days[d].sets[m] || 0) >= 1.5) lastOf[m] = ago(d);        // 上次練到（含間接、團課）
    if (bigOf[m] == null && (days[d].sets[m] || 0) >= 2.5 && days[d].strength) bigOf[m] = ago(d);
  }
  const fatigue = {};                                                                   // 近 4 天殘留疲勞（組），每天約剩四成
  for (const m of MKEYS) { fatigue[m] = 0; for (const d of dates) { const a = ago(d); if (a > 4) break; fatigue[m] += (days[d].fat[m] || 0) * Math.pow(.4, a - 1); } }
  const week7 = {}, weeks = {};
  for (const m of MKEYS) week7[m] = 0;
  for (const d of dates) { if (ago(d) > 6) break; for (const m of MKEYS) week7[m] += days[d].sets[m] || 0; }   // 含今天共 7 天
  for (const d of dates) {
    const w = monday(d), W = weeks[w] || (weeks[w] = { sets: {}, days: 0, nSets: 0, sys: 0, strengthDays: 0 }), D = days[d];
    if (D.sys >= .7) W.days++;
    if (D.strength) W.strengthDays++;
    W.nSets += D.light ? D.nSets * .5 : D.nSets; W.sys += D.sys;
    for (const m of MKEYS) W.sets[m] = (W.sets[m] || 0) + (D.sets[m] || 0);
  }
  let streak = 0;
  for (let i = 1; i <= 30; i++) { const D = days[addDays(today, -i)]; if (D && D.sys >= .7) streak++; else break; }
  const thisMon = monday(today);
  return { today, days, dates, todayDay, strengthDates, activeDates, lastOf, bigOf, fatigue, week7, weeks, streak,
    doneThisWeek: dates.filter(d => d >= thisMon && days[d].strength).length, activeThisWeek: dates.filter(d => d >= thisMon && days[d].sys >= .7).length,
    last28: strengthDates.filter(d => ago(d) <= 28).length,
    gapStrength: strengthDates.length ? ago(strengthDates[0]) : null, gapAny: activeDates.length ? ago(activeDates[0]) : null, totalStrength: strengthDates.length,
    span: strengthDates.length ? ago(strengthDates[strengthDates.length - 1]) : 0 };
}
/* 最近 4 個「有練」的完整週，每週平均組數（沒有資料回傳 null） */
export function recentWeeklyAvg(S, m, n = 4) {
  const ws = Object.keys(S.weeks).filter(w => w < monday(S.today) && diffDays(S.today, w) <= 7 * 8 && S.weeks[w].strengthDays > 0).sort().reverse().slice(0, n);
  return ws.length ? ws.reduce((a, w) => a + (S.weeks[w].sets[m] || 0), 0) / ws.length : null;
}
/* 連續高訓練量的週數（不含本週） */
export function hardWeeks(S) {
  const ws = Object.entries(S.weeks).filter(([w, W]) => W.strengthDays > 0 && w < monday(S.today) && diffDays(S.today, w) <= 7 * 26).map(([, W]) => W.nSets).sort((a, b) => a - b);
  if (ws.length < 4) return 0;
  const typical = ws[Math.floor(ws.length * .6)];
  if (typical < 36) return 0;                          // 每週總組數不高（例如 2–3 練的新手），不需要固定減量
  let n = 0;
  for (let i = 1; i <= 26; i++) { const W = S.weeks[addDays(monday(S.today), -7 * i)]; if (W && W.strengthDays >= 2 && W.nSets >= typical * .65) n++; else break; }
  return n;
}
