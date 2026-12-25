/* 建議的規則、依據與證據強弱 */
import React from 'react';
import { RULES, SOURCES, LEVELS } from '../engine/index.js';
import { Modal } from './ui.jsx';

const TONE = { strong: 'border-acc/50 bg-acc/15 text-acct', mid: 'border-line bg-panel2 text-ink', rule: 'border-dashed border-mute/60 text-mute' };
export function WhyModal({ open, onClose, used = [] }) {
  const ids = [...new Set([...used.filter(k => RULES[k]), ...Object.keys(RULES)])];
  return (
    <Modal open={open} onClose={onClose} title="為什麼這樣排" wide>
      <p className="text-sm text-mute leading-relaxed">處方只看你自己的紀錄：重量、打卡、團課、運動消耗與今天的狀態。每條規則都標出證據強弱——標「經驗法則」的，是研究還沒有定論、由本站取保守值。</p>
      <ul className="mt-4 grid gap-3">
        {ids.map(k => { const r = RULES[k], on = used.includes(k); return (
          <li key={k} className={`rounded-xl border p-4 ${on ? 'border-acc/50 bg-acc/[0.05]' : 'border-line bg-bg'}`}>
            <p className="flex flex-wrap items-center gap-2"><b>{r.t}</b><span className={`text-[11px] font-semibold px-2 h-6 inline-flex items-center rounded-full border ${TONE[r.level]}`} title={LEVELS[r.level].d}>{LEVELS[r.level].l}</span>{on && <span className="text-[11px] font-semibold text-acct">今天用到</span>}</p>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink/85">{r.d}</p>
            {r.src.length > 0 && <ul className="mt-2 grid gap-1 text-xs">{r.src.map(s => <li key={s}><a className="text-acct underline underline-offset-2" href={SOURCES[s].u} target="_blank" rel="noreferrer">{SOURCES[s].t}</a></li>)}</ul>}
          </li>); })}
      </ul>
    </Modal>
  );
}
