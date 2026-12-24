/* 動作動畫 */
import React, { useState, useEffect, useRef } from 'react';
import { buildSeq, sampleSeq, drawScene } from '../anim.js';
import { Icon } from './ui.jsx';

export function Figure({ ex, rx }) {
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
