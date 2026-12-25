/* 肌群分頁 */
import React from 'react';
import { EX, PAGES } from '../data.js';
import { ExerciseCard } from '../components/ExerciseCard.jsx';

export function GroupPage({ id, gender, logs, onLog, onDelLog }) {
  const P = PAGES[id], g = gender === 'female' ? 'f' : 'm', order = P.order[g];
  return (
    <div className="grid gap-6">
      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start">
        <div>
          <p className="font-d text-acct font-bold tracking-wide">{P.en} · {gender === 'female' ? '女生版' : '男生版'}</p>
          <h1 className="font-d text-4xl sm:text-5xl font-extrabold leading-none mt-1">{P.title}</h1>
          <p className="mt-3 text-ink/85 leading-relaxed max-w-[60ch]">{P.focus[g]}</p>
          <p className="mt-3 text-sm text-mute">建議一次訓練：從「主菜單」的前 {P.main[g]} 個動作開始，依序執行；選配動作可替換或在狀態好時加做。</p>
        </div>
        <div className="rounded-2xl border border-line bg-panel p-5">
          <h2 className="font-bold mb-3 text-sm text-mute">重點肌群訓練量比例</h2>
          <div className="grid gap-2.5">
            {P.ratio[g].map(([l, v], i) => (
              <div key={l} className="grid grid-cols-[88px_minmax(0,1fr)_40px] items-center gap-2 text-sm">
                <span>{l}</span>
                <span className="h-2.5 rounded-full bg-line overflow-hidden"><span className="block h-full rounded-full bg-acc transition-all duration-500" style={{ width: v * 2 + '%', opacity: 1 - i * .18 }} /></span>
                <span className="text-right font-d font-bold">{v}%</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="grid gap-5">{order.map((eid, i) => <ExerciseCard key={eid} ex={EX[eid]} gender={gender} main={i < P.main[g]} entries={logs[eid]} onLog={onLog} onDelLog={onDelLog} />)}</div>
    </div>
  );
}
