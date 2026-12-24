/* npm run sim：印出每位虛擬使用者的結果 */
import { PROFILES, simulate, audit } from './virtual.js';
const days = +(process.argv[2] || 182), seeds = +(process.argv[3] || 1), verbose = process.argv.includes('-v');
let total = 0, n = 0; const agg = {};
for (let s = 1; s <= seeds; s++) for (const p of PROFILES) {
  const sim = simulate(p, { days, seed: s }), { bad, m } = audit(sim); n++; total += bad.length;
  if (seeds === 1) console.log(`${bad.length ? '✗' : '✓'} ${p.n}｜練 ${m.trainDays} 休 ${m.restDays} 減量週 ${m.deloads} 連練最多 ${m.maxStreak}｜最大加幅 ${(m.maxJump * 100).toFixed(1)}%｜大肌群最長間隔 ${Object.entries(m.maxGap).map(([k, v]) => k + v).join(' ')}｜單週最多 ${m.maxWeek} 組｜推估力量 ${m.gain == null ? '—' : (m.gain * 100).toFixed(0) + '%'}（真實 ${(m.truth * 100).toFixed(0)}%）｜強度貼合 ${m.fit == null ? '—' : Math.round(m.fit * 100) + '%'}｜up ${m.up} reps ${m.reps} hold ${m.hold} down ${m.down} harder ${m.harder || 0}｜太重 ${m.tooHeavy}/${m.items}`);
  if (verbose || seeds === 1) bad.slice(0, verbose ? 40 : 4).forEach(b => console.log('    ', b));
  for (const b of bad) { const k = b.replace(/^\d{4}-\d\d-\d\d /, '').replace(/[\d.]+/g, '#').replace(/^[^#]*?(?= #→#)/, '動作'); agg[k] = (agg[k] || 0) + 1; }
}
console.log(`\n${n} 位 × ${days} 天，問題 ${total} 件`); Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([k, v]) => console.log(v, k));
