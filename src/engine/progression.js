/* =====================================================================
 * 單一動作的下一次處方：幾公斤、幾下、幾組、為什麼
 * 判斷順序：打錯字 → 減量週 → 停練回來 → 太重 → 連續退步 → 連兩次沒達標 → 達標加重 → 多做 1 下 → 維持
 * ===================================================================== */
import { EX } from '../data.js';
import { META, parseReps, parseRpe } from './meta.js';
import { normEntry } from './history.js';
import { diffDays } from './time.js';

export const BELLS = [4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48];
export const MAX_JUMP = .10;                       // 一次最多加 10%（ACSM 2009：2–10%）
const LOADABLE = ['dips', 'home-pullup', 'push-up', 'close-pushup', 'bench-dip', 'back-ext', 'leg-raise'];   // 自體重動作裡可以外加負重的
const eps = 1e-6, r1 = v => Math.round(v * 10) / 10, md = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;

const worse = (a, b) => a.kg <= b.kg + eps && a.reps < b.reps;   // 同重量（或更輕）卻做得更少
const slid = h => h.length >= 3 && worse(h[0], h[1]) && worse(h[1], h[2]) && (1 + h[0].reps / 30) / (1 + h[2].reps / 30) * (h[0].kg > 0 && h[2].kg > 0 ? h[0].kg / h[2].kg : 1) <= .951;   // 連三次、合計掉 5% 以上才算退步，一兩下的起伏不算
export const e1rm = (kg, reps, rir) => kg * (1 + Math.min(14, reps + Math.min(rir ?? 0, 4)) / 30);   // Epley；次數太高時誤差大，最多用 14 下計
export const repsAt = (max, kg) => Math.floor(30 * (max / kg - 1) + eps);

/* ---- 器材的最小級距 ---- */
const dbStep = (kg, half) => half ? 2.5 : kg < 10 ? 1 : 2;
export function stepper(M, entries = []) {
  const half = entries.some(e => e.kg % 5 === 2.5), min0 = Math.min(...entries.map(e => e.kg).filter(k => k > 0), Infinity);
  const T = M.load;
  const floor = T === 'bar' ? Math.min(20, min0) : T === 'ez' ? Math.min(10, min0) : T === 'mach' ? Math.min(5, min0) : T === 'cable' ? Math.min(2.5, min0) : T === 'kb' ? 4 : 1;
  const stepUp = kg => T === 'bar' ? (M.low && kg >= 80 ? 5 : 2.5) : T === 'db' ? dbStep(kg, half) : T === 'kb' ? (BELLS.find(b => b > kg + eps) || kg + 4) - kg : (T === 'mach' || T === 'cable') && kg >= 50 ? 5 : 2.5;
  const grid = kg => T === 'db' ? (half ? 2.5 : kg <= 10 ? 1 : 2) : 2.5;
  const down = kg => { if (T === 'kb') return [...BELLS].reverse().find(b => b <= kg + eps) || 4; const s = grid(kg); return Math.max(floor, r1(Math.floor(kg / s + eps) * s)); };
  const near = kg => { if (T === 'kb') return BELLS.reduce((a, b) => Math.abs(b - kg) < Math.abs(a - kg) ? b : a, 4); const s = grid(kg); return Math.max(floor, r1(Math.round(kg / s) * s)); };
  return { up: kg => r1(kg + stepUp(kg)), down, floor, near, below: kg => { const s = T === 'kb' ? 1 : grid(kg); return down(kg - s * .5 > floor ? kg - s * .5 : floor); } };
}

/* 連身體一起搬的動作（保加利亞分腿蹲、單腿 RDL）：加幅要把體重算進去，不然 2 → 3 kg 會被當成 +50% */
const LIFT_BODY = { bulgarian: [2, .75], 'kb-sl-rdl': [1, .55] };
export const effKg = (id, kg, bw) => { const L = LIFT_BODY[id]; return L ? kg * L[0] + bw * L[1] : kg; };

/* ---- 明顯打錯的重量（60 打成 600、或漏打一位數）不拿來算處方 ---- */
const cache = new WeakMap();                     // 同一份紀錄陣列只整理一次（紀錄更新時會換成新陣列）
export function sanitize(raw, M, bw) {
  if (!raw || !raw.length) return { valid: [], typos: [] };
  const hit = cache.get(raw); if (hit && hit.M === M && hit.bw === bw) return hit.v;
  const v = clean(raw, M, bw); cache.set(raw, { M, bw, v }); return v;
}
function clean(raw, M, bw) {
  const list = (raw || []).map(normEntry).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date));
  const cap = M.load === 'kb' ? 60 : M.load === 'bw' ? bw * 1.2 : Math.max(M.s[0], M.s[1] * 1.25) * bw * 7;   // 參考重量的 7 倍：比該體重的頂尖選手還重，一定是打錯
  const bad = new Set();
  const needKg = M.load !== 'bw' && !M.bwOk;                      // 槓鈴、機械、滑輪記成 0 kg＝沒填重量，沒辦法拿來算
  list.forEach(e => { if (e.kg > cap || (needKg && e.kg === 0)) bad.add(e); });
  list.forEach((e, i) => {
    if (bad.has(e)) return;
    const near = list.filter((x, j) => j !== i && !bad.has(x) && Math.abs(diffDays(e.date, x.date)) <= 120).slice(0, 8).map(x => x.kg).sort((a, b) => a - b);
    if (!near.length) return;
    const med = near[Math.floor((near.length - 1) / 2)], like = near.some(k => Math.abs(k - e.kg) <= .15 * e.kg);
    if (like || med <= 0) return;
    if ((e.kg > med * 1.7 && e.kg - med >= 8) || (e.kg < med * .35 && med >= 15 && e.kg > 0)) bad.add(e);
  });
  return { valid: list.filter(e => !bad.has(e)), typos: list.filter(e => bad.has(e)) };
}

/* 已經用到器材最輕（空槓、最小壺鈴），還是離次數下限很遠 → 這個動作現在太重，該換一個 */
export function tooHeavyAtFloor(exId, raw, { g, bw, today, novice, cautious }) {
  const M = META[exId]; if (M.load === 'bw') return false;
  const { valid } = sanitize(raw, M, bw), e = valid[0]; if (!e || e.kg <= 0 || diffDays(today, e.date) > 120) return false;
  return e.kg <= stepper(M, valid).floor + eps && e.reps < repRange(exId, g, { novice, cautious }).lo - 2;
}
export function repRange(exId, g, { novice, cautious } = {}) {
  const R = parseReps(EX[exId].rx[g].reps), M = META[exId];
  if ((novice || cautious) && M.big && !R.open && M.load !== 'kb' && M.load !== 'bw' && R.lo < 8) return { ...R, lo: 8, hi: 12 };
  return R;
}
export const targetRir = (exId, g, { novice, cautious } = {}) => { const r = Math.max(1, Math.min(4, 10 - parseRpe(EX[exId].rx[g].rpe))); return novice || cautious ? Math.max(3, r) : r; };

const LAYOFF = [[84, .65, .5], [42, .8, .5], [21, .9, .5], [14, .95, .67]];   // [停幾天以上, 重量倍率, 組數倍率]

/* ctx：{ today, g, bw, novice, cautious, muscleGap（這個部位幾天沒練）, energy:'low'|'ok'|'high', deload, tired, sets（計畫組數） } */
export function progress(exId, raw, ctx) {
  const M = META[exId], ex = EX[exId], rx = ex.rx[ctx.g], R = repRange(exId, ctx.g, ctx), bw = ctx.bw || (ctx.g === 'f' ? 55 : 70);
  const low = e => (e.rl ? Math.min(...e.rl) : e.reps);
  const { valid, typos } = sanitize(raw, M, bw), st = stepper(M, valid), rirT = targetRir(exId, ctx.g, ctx);
  const sets0 = Math.max(1, ctx.sets || rx.sets || 3), out = { id: exId, lo: R.lo, hi: R.hi, side: R.side, sets: sets0, rir: rirT, change: 'hold', rule: 'addReps', notes: [], last: valid[0] || null };
  const fewer = f => Math.max(Math.min(2, sets0), Math.round(sets0 * f));
  if (typos.length && (!valid.length || typos[0].date >= valid[0].date)) out.notes.push(typos[0].kg === 0 ? `${md(typos[0].date)} 沒有填重量（0 kg），沒辦法拿來算；這次請把重量記下來。` : `${md(typos[0].date)} 記的 ${typos[0].kg} kg 看起來像打錯，這次先不採用；可以在動作頁刪掉重記。`);
  /* 這個重量和前一級差超過 10% 的話（輕啞鈴、機械前幾片），剛換上來次數一定會掉，下限跟著放寬，免得一直來回 */
  const E = k => effKg(exId, k, bw), pct = (a, b) => E(a) / E(b) - 1;
  const loAt = k => { const b = st.below(k); if (!(k > 0) || b >= k) return R.lo; const d = pct(k, b); return d > .25 ? Math.max(4, Math.round(R.lo * .6)) : d > MAX_JUMP + eps ? Math.max(4, Math.round(R.lo * .8)) : R.lo; };
  const fin = (o, reason) => { Object.assign(out, o, { reason }); out.kg = out.kg == null ? null : r1(out.kg); out.reps = Math.max(1, Math.round(out.reps ?? R.lo)); return decorate(out, M, ctx); };
  const isBw = M.load === 'bw' || (M.bwOk && (!valid.length ? ctx.equip === 'bw' : valid[0].kg === 0));

  /* ---- 沒有紀錄：給偏輕的參考值，用「還能做幾下」校正 ---- */
  if (!valid.length) {
    if (isBw) return fin({ kg: 0, reps: R.open ? null : R.lo, change: 'start', rule: 'start', sets: fewer(ctx.novice ? .75 : 1), rir: Math.max(2, rirT) }, `第一次記錄這個動作。做到還剩 ${Math.max(2, rirT)} 下力氣就停，記下次數。`);
    const ratio = M.s[ctx.g === 'f' ? 1 : 0], ref = M.load === 'kb' ? ratio : ratio * bw * (ctx.novice ? 1 : 1.15) * (ctx.cautious ? .75 : 1);
    const kg = M.load === 'kb' && ctx.cautious ? st.below(ref) : st.down(Math.max(ref, st.floor));
    return fin({ kg, reps: R.lo, change: 'start', rule: 'start', sets: fewer(ctx.novice ? .75 : 1), rir: 3 }, `還沒有這個動作的紀錄，${kg} kg 是依體重抓的偏輕參考，第一組先試、再調整。`);
  }

  const base = valid.find(e => !e.light) || valid[0], prev = valid.filter(e => !e.light && e !== base), kg0 = base.kg, L0 = low(base), lo0 = loAt(kg0);
  const gapEx = diffDays(ctx.today, valid[0].date), idle = Math.min(gapEx, ctx.muscleGap ?? gapEx);
  const did = `${md(base.date)} ${kg0 > 0 ? kg0 + ' kg' : '自體重'} × ${base.rl ? base.rl.join('、') : base.reps} 下`;
  const easy = ctx.energy === 'low' || ctx.tired;

  /* ---- 減量週 ---- */
  if (ctx.deload) return fin({ kg: isBw ? kg0 : Math.min(kg0, st.near(.9 * Math.max(kg0, ...valid.filter(e => diffDays(ctx.today, e.date) <= 14 && low(e) >= R.lo - 1).map(e => e.kg)))), reps: Math.min(R.hi, Math.max(R.lo, Math.min(L0, R.lo + 1))), sets: fewer(.5), rir: 4, change: 'deload', rule: 'deload' },
    `減量週：上次 ${did}。這週重量約九成、組數減半，每組都留 4 下力氣。`);

  /* ---- 停練回來 ---- */
  const lay = LAYOFF.find(([d]) => idle >= d);
  if (lay) {
    const kg = isBw ? kg0 : Math.min(kg0, st.down(kg0 * lay[1])), reps = isBw ? Math.max(1, Math.round(L0 * lay[1] * .85)) : R.lo;
    return fin({ kg, reps, sets: fewer(lay[2]), rir: Math.max(3, rirT), change: 'return', rule: 'layoff', from: kg0 },
      `這個部位 ${idle} 天沒練了。上次 ${did}，今天先用${kg < kg0 ? ` ${kg} kg（約 ${Math.round(kg / kg0 * 100)}%）` : '同樣重量'}、少做幾組找回手感；順的話一兩週就會追回來。`);
  }

  /* ---- 自體重動作：先加次數，做滿再加負重或放慢 ---- */
  if (isBw) return bodyweight();

  if (gapEx >= 28) return fin({ kg: Math.min(kg0, st.down(kg0 * .95)), reps: R.lo, change: 'return', rule: 'layoff', from: kg0 }, `這個動作 ${gapEx} 天沒做了（這個部位有練）。上次 ${did}，先降一級找回軌跡。`);

  /* ---- 太重：次數離下限很遠（像在測最大重量） ---- */
  const max0 = e1rm(kg0, base.reps, base.rir);
  if (base.reps < lo0 - 2) {
    const kg = Math.min(kg0, st.down(Math.max(kg0 * .7, max0 / (1 + (R.lo + Math.min(rirT, 2)) / 30))));
    if (kg >= kg0 - eps) return fin({ kg, reps: L0, change: 'swap', rule: 'progress' }, `上次 ${did}。${kg} kg 已經是最輕的，還是太重；先換成啞鈴或機械的類似動作（按「換一個」），變強再回來。`);
    return fin({ kg, reps: R.lo, change: 'down', rule: 'progress', from: kg0 }, `上次 ${did}，離 ${R.lo}–${R.hi} 下的區間太遠。改用 ${kg} kg，先把次數做到位。`);
  }
  /* ---- 連續退步：三次紀錄，同重量或更輕、次數卻一路變少 ---- */
  const hist = [base, ...prev].filter(e => diffDays(ctx.today, e.date) <= 45);
  if (slid(hist) && L0 < R.hi) {
    const kg = Math.min(st.near(kg0 * .9), st.below(kg0));
    return fin({ kg, reps: Math.min(R.hi, R.lo + 1), sets: Math.max(2, sets0 - 1), rir: Math.max(3, rirT), change: 'down', rule: 'regress', from: kg0, regress: true },
      `連續 3 次變少（${hist.slice(0, 3).reverse().map(e => `${e.kg}×${e.reps}`).join(' → ')}）。先退到 ${kg} kg、少做一組，把動作做穩；也看看最近的睡眠和吃的量。`);
  }
  /* ---- 連兩次做不到下限 ---- */
  if (L0 < lo0 && prev[0] && low(prev[0]) < lo0 && Math.abs(prev[0].kg - kg0) < eps && diffDays(base.date, prev[0].date) <= 45) {
    const kg = st.below(kg0 * .97);
    return fin({ kg, reps: R.lo, change: 'down', rule: 'regress', from: kg0, regress: true }, `連兩次沒做到 ${lo0} 下（上次 ${did}）。降到 ${kg} kg，先把 ${R.lo} 下做滿。`);
  }
  if (L0 < lo0) return fin({ kg: kg0, reps: lo0, lo: lo0, change: 'hold', rule: 'addReps' }, `上次 ${did}，有幾組少於 ${lo0} 下。重量不變，先把每組都做到 ${lo0} 下。`);

  /* ---- 達標 → 加重 ---- */
  const again = prev[0] && prev[0].kg >= kg0 - eps && prev[0].reps >= R.hi && diffDays(base.date, prev[0].date) <= 45;
  const top = L0 >= R.hi && (base.rir != null ? base.rir >= 1 : base.rl ? true : again || base.reps >= R.hi + 2);
  const bestPast = Math.max(0, ...valid.filter(e => !e.light && diffDays(ctx.today, e.date) <= 400 && e.reps >= R.lo).map(e => e.kg));
  if (top) {
    if (easy) return fin({ kg: kg0, reps: R.hi, change: 'hold', rule: 'energy' }, `上次 ${did} 已達標，本來可以加重；${ctx.easyWhy || '今天狀態不好'}，先維持 ${kg0} kg。`);
    let up = st.up(kg0); const pc = k => pct(k, kg0);
    if (bestPast > kg0 * 1.1 && (base.rir == null || base.rir >= 2)) { const back = Math.min(bestPast, st.down(kg0 * (1 + MAX_JUMP))); if (back > up) up = back; }
    else if ((L0 >= R.hi + 3 || base.rir >= 3) && pc(st.up(up)) <= MAX_JUMP) up = st.up(up);
    const why = base.rl ? `上次 ${did}，每組都到上限 ${R.hi} 下${base.rir != null ? `、還有約 ${base.rir}${base.rir >= 3 ? ' 下以上' : ' 下'}餘力` : ''}` : again ? `連兩次用 ${kg0} kg 做到上限 ${R.hi} 下` : `上次 ${did}，超過上限`;
    if (pc(up) <= MAX_JUMP + eps) return fin({ kg: up, reps: R.lo, change: 'up', rule: 'progress', from: kg0 }, `${why}，加到 ${up} kg${M.bwOk ? '' : `（+${Math.round(pc(up) * 1000) / 10}%）`}，次數先回到 ${R.lo} 下起。`);
    /* 器材級距太大（例如啞鈴 5 → 6 kg 是 +20%）：先把次數做高，夠力再跳 */
    const lo1 = loAt(up), need = Math.ceil(30 * (E(up) / E(kg0) * (1 + lo1 / 30) - 1)), topReps = Math.min(30, R.hi + 8), goal = Math.min(need, topReps);
    if (L0 + Math.min(base.rir ?? 0, 2) >= need || (L0 >= topReps && (base.rir ?? 0) >= 2 && pc(up) <= .35)) return fin({ kg: up, reps: lo1, lo: lo1, change: 'up', rule: 'progress', from: kg0, bigStep: true }, `${why}，次數已經高到撐得住下一級：換 ${up} kg，次數會先掉到 ${lo1} 下左右，正常。`);
    if (L0 >= topReps) return fin({ kg: kg0, reps: topReps, hi: topReps, change: 'harder', rule: 'progress' }, `${why}，但下一級 ${up} kg（+${Math.round(pc(up) * 100)}%）還跳不上去。次數別再加，改成放慢下放 3–4 秒，或換一個級距小的動作。`);
    return fin({ kg: kg0, reps: Math.min(goal, L0 + (base.rir >= 3 ? 2 : 1)), hi: Math.max(R.hi, goal), change: 'reps', rule: 'addReps' }, `${why}。但下一級是 ${up} kg（+${Math.round(pc(up) * 100)}%）跳太多，先用 ${kg0} kg 做到 ${goal} 下再換。`);
  }
  if (L0 >= R.hi) return fin({ kg: kg0, reps: R.hi, change: 'hold', rule: 'progress' }, base.rir === 0 ? `上次 ${did} 做到上限但已經沒有餘力。同重量再做一次，做得輕鬆些就加重。` : `上次 ${did}，做到上限了。這次每組都做到 ${R.hi} 下，下次就加重。`);

  /* ---- 區間內 → 多做 1 下 ---- */
  if (easy) return fin({ kg: kg0, reps: L0, change: 'hold', rule: 'energy' }, `上次 ${did}。${ctx.easyWhy || '今天狀態不好'}，照上次的做就好，不用多。`);
  /* 停滯：同重量 3 週以上、5 次以上都沒有多做 → 退一級重新往上推 */
  const cut = hist.findIndex(e => Math.abs(e.kg - kg0) > eps), same = cut < 0 ? hist : hist.slice(0, cut);     // 只看「目前這一段」連續同重量，不能把以前用過的也算進來
  if (same.length >= 5 && !(base.rir >= 2) && diffDays(same[0].date, same[same.length - 1].date) >= 21 && Math.max(...same.slice(0, 3).map(e => e.reps)) <= Math.max(...same.slice(3).map(e => e.reps))) {
    const kg = Math.min(st.near(kg0 * .93), st.below(kg0));
    if (kg < kg0) return fin({ kg, reps: Math.max(R.lo, Math.min(R.hi - 1, L0 + 1)), change: 'down', rule: 'plateau', from: kg0 }, `${kg0} kg 已經卡了 ${diffDays(ctx.today, same[same.length - 1].date)} 天沒有多做。退到 ${kg} kg 重新往上推，比硬撐有效；也可以換一個類似動作練 4–6 週。`);
  }
  if (base.rir != null && base.rir <= Math.max(0, rirT - 2)) return fin({ kg: kg0, reps: L0, change: 'hold', rule: 'addReps' }, `上次 ${did}，最後一組${base.rir === 0 ? '已經沒力' : `只剩 ${base.rir} 下餘力`}。次數先不加，同樣 ${L0} 下但每組多留點力，輕鬆了再往上。`);
  const plus = Math.min(R.hi, Math.max(L0, lo0 - 1) + (base.rir >= 3 ? 2 : 1));
  return fin({ kg: kg0, reps: plus, change: 'reps', rule: 'addReps' }, `上次 ${did}。重量不變，這次目標每組 ${plus} 下，做滿 ${R.hi} 下就加重。`);

  function bodyweight() {
    const ps = [base, ...prev].filter(e => diffDays(ctx.today, e.date) <= 45);
    if (slid(ps) && L0 < R.hi) {
      return fin({ kg: kg0 > 0 ? Math.max(0, kg0 - 2.5) : 0, reps: Math.max(1, Math.round(L0 * .8)), sets: Math.max(2, sets0 - 1), rir: Math.max(3, rirT), change: 'down', rule: 'regress', regress: true }, `連續 3 次變少（${ps.slice(0, 3).reverse().map(e => e.reps).join(' → ')} 下）。少做一組、每組多留幾下，把動作做穩。`);
    }
    if (easy) return fin({ kg: kg0, reps: L0, change: 'hold', rule: 'energy' }, `上次 ${did}。${ctx.easyWhy || '今天狀態不好'}，照上次的做就好，不用多。`);
    const full = L0 >= R.hi && (base.rir != null ? base.rir >= 1 : base.rl ? true : again2());
    if (full && LOADABLE.includes(exId) && (ctx.equip !== 'bw' || exId === 'push-up' || exId === 'home-pullup' || exId === 'close-pushup')) return fin({ kg: r1(kg0 + 2.5), reps: R.open ? Math.max(5, Math.round(L0 * .7)) : R.lo, change: 'up', rule: 'progress', from: kg0 }, `上次 ${did}，做滿了。加 2.5 kg（背包、負重腰帶或腳夾啞鈴），次數回到 ${R.open ? Math.max(5, Math.round(L0 * .7)) : R.lo} 下起。`);
    if (full && M.bwOk && ctx.equip !== 'bw') return fin({ kg: M.load === 'db' ? st.down(Math.max(1, M.s[ctx.g === 'f' ? 1 : 0] * bw * .6)) : 0, reps: R.lo, change: 'up', rule: 'progress', from: 0 }, `上次自體重 ${base.reps} 下做滿了，雙手各拿一顆輕啞鈴繼續。`);
    if (full) return fin({ kg: kg0, reps: R.hi, change: 'harder', rule: 'progress' }, `上次 ${did} 做滿了。次數不用再加，改成放慢 1–2 秒或停頓久一點，難度就會上來。`);
    return fin({ kg: kg0, reps: Math.min(R.hi, L0 + 1), change: L0 >= R.hi ? 'hold' : 'reps', rule: 'addReps' }, `上次 ${did}，這次每組多做 1 下試試。`);
  }
  function again2() { return !!(prev[0] && prev[0].reps >= R.hi) || base.reps >= R.hi + 2; }
}

const STEP_TXT = { bar: '含槓', ez: '含桿', db: '單手', mach: '', cable: '', kb: '', bw: '' };
function decorate(o, M, ctx) {
  if (M.load === 'bw' || (M.bwOk && !(o.kg > 0))) o.kgText = o.kg > 0 ? `自體重＋${o.kg}` : '自體重';
  else o.kgText = `${o.kg}`;
  o.unit = o.kgText === '自體重' ? '' : 'kg';
  o.kgNote = o.kg > 0 ? STEP_TXT[M.load] || '' : '';
  o.load = M.load;
  if (ctx.energy === 'low' && o.change !== 'deload' && o.change !== 'return') o.sets = Math.max(Math.min(2, o.sets), Math.round(o.sets * .67));
  return o;
}

/* 主項前的熱身組（約 40%／60%／80%） */
export function warmupSets(kg, load) {
  if (!(kg > 0)) return [];
  const rd = v => load === 'kb' ? BELLS.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a, 4) : load === 'db' ? Math.max(1, Math.round(v)) : Math.max(load === 'bar' ? 20 : 2.5, Math.round(v / 2.5) * 2.5);
  const s = [[.4, 8], [.6, 5], [.8, 3]].map(([p, r]) => [rd(kg * p), r]).filter(([k]) => k < kg);
  const uniq = s.filter(([k], i) => i === s.findIndex(([q]) => q === k));
  return kg < 25 && load !== 'db' ? uniq.slice(0, 1) : uniq;
}
