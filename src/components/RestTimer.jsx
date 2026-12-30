/* 組間休息計時器 */
import React, { useState, useEffect, useRef } from 'react';
import { pad } from '../lib/date.js';
import { restSeconds, beep } from '../lib/timer.js';
import { Icon } from './ui.jsx';

/* kick：數字每加 1 就重新開始倒數（做完一組自動計時） */
export function RestTimer({ label, title = '組間休息', kick = 0, resume = null, onEnd }) {
  const total = restSeconds(label);
  const [end, setEnd] = useState(resume && resume > Date.now() ? resume : null), [left, setLeft] = useState(resume && resume > Date.now() ? (resume - Date.now()) / 1000 : total), [done, setDone] = useState(false), [paused, setPaused] = useState(null);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } setEnd(null); setPaused(null); setDone(false); setLeft(total); }, [total]);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => { const l = (end - Date.now()) / 1000; if (l <= 0) { setLeft(0); setEnd(null); setDone(true); beep(); } else setLeft(l); }, 200);
    return () => clearInterval(id);
  }, [end]);
  useEffect(() => { if (kick > 0) { setDone(false); setPaused(null); setLeft(total); const t = Date.now() + total * 1000; setEnd(t); if (onEnd) onEnd(t); } }, [kick]);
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
        <span className={`text-xs flex items-center gap-1 text-mute whitespace-nowrap ${active ? 'pr-8' : ''}`} data-timer-label><Icon n={done ? 'bell' : 'timer'} size={13} />{done ? '時間到！' : running ? '倒數中' : paused != null ? '已暫停' : <>{title}<span className="ml-auto pr-0.5 text-acct font-semibold">▶ 計時</span></>}</span>
        <span className="block font-d text-xl font-bold leading-tight mt-0.5 tabular-nums">{active ? `${Math.floor(shown / 60)}:${pad(shown % 60)}` : label}</span>
      </button>
      {running && <span className="absolute left-0 bottom-0 h-[3px] rounded-b-xl bg-acc" style={{ width: (left / total * 100) + '%' }} />}
      {active && <button onClick={reset} className="absolute top-1.5 right-1.5 grid place-items-center w-8 h-8 rounded-lg hover:bg-panel2" aria-label="重置計時器"><Icon n="reset" size={14} /></button>}
    </div>
  );
}
