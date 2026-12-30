/* 動作卡：動畫、處方、要領、提醒、紀錄 */
import React from 'react';
import { Icon } from './ui.jsx';
import { META } from '../engine/meta.js';
import { Figure } from './Figure.jsx';
import { RestTimer } from './RestTimer.jsx';
import { LogBox } from './LogBox.jsx';

const JOINT = { neck: '脖子', shoulder: '肩膀', elbow: '手肘', wrist: '手腕', lowback: '下背', hip: '髖部', knee: '膝蓋', ankle: '腳踝' };
export function ExerciseCard({ ex, gender, main, entries, onLog, onDelLog }) {
  const rx = ex.rx[gender === 'female' ? 'f' : 'm'];
  const stats = [rx.plan ? ['配置', rx.plan, 'list'] : ['組數 × 次數', `${rx.sets} × ${rx.reps}`, 'list'], ['rest'], ['RPE', rx.rpe, 'gauge'], rx.alt ? [rx.alt[0], rx.alt[1], 'zap'] : ['離心', `${rx.tempo[0]} 秒`, 'zap']];
  return (
    <article id={'ex-' + ex.id} className="rounded-2xl border border-line bg-panel overflow-hidden grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Figure ex={ex} rx={rx} />
      <div className="p-5 sm:p-6 flex flex-col gap-5">
        <header>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className={`text-xs font-bold px-2 py-1 rounded-md ${main ? 'bg-acc text-onacc' : 'bg-panel2 text-mute border border-line'}`}>{main ? '主菜單' : '選配／替換'}</span>
            {rx.tag && <span className="text-xs font-semibold text-acct">{rx.tag}</span>}
          </div>
          <h3 className="text-xl sm:text-2xl font-bold leading-tight">{ex.name}</h3>
          <p className="text-sm text-mute">{ex.en}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ex.targets.map((t, i) => <span key={t} className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[13px] ${i === 0 ? 'bg-acc/15 text-acct border border-acc/30' : 'border border-line text-mute'}`}>{i === 0 && <Icon n="target" size={13} />}{t}</span>)}
          </div>
        </header>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {stats.map(([a, b, ic]) => a === 'rest' ? <RestTimer key="rest" label={rx.rest} title={ex.timerTitle} /> : (
            <div key={a} className="rounded-xl bg-bg border border-line px-3 py-2.5">
              <dt className="text-xs text-mute flex items-center gap-1"><Icon n={ic} size={13} />{a}</dt>
              <dd className="font-d text-lg sm:text-xl font-bold leading-tight mt-0.5">{b}</dd>
            </div>
          ))}
        </dl>
        {rx.note && <p className="text-sm text-acct/90 -mt-2">{rx.note}</p>}
        <section>
          <h4 className="font-bold mb-2">動作要領</h4>
          <ol className="grid gap-2.5">
            {ex.steps.map(([k, v], i) => (
              <li key={k} className="grid grid-cols-[28px_minmax(0,1fr)] gap-2 text-[15px] leading-relaxed">
                <span className="grid place-items-center w-6 h-6 mt-0.5 rounded-full bg-panel2 border border-line text-xs font-bold text-mute">{i + 1}</span>
                <p><b className="text-ink">{k}｜</b><span className="text-ink/85">{v}</span></p>
              </li>
            ))}
          </ol>
        </section>
        <section className="rounded-xl border border-acc/25 bg-acc/[0.06] p-4">
          <h4 className="font-bold mb-2 flex items-center gap-1.5 text-acct"><Icon n="alert" size={16} />教練小細節・常見錯誤</h4>
          <ul className="grid gap-1.5 text-[15px] leading-relaxed">
            {ex.tips.map(t => <li key={t} className="pl-4 relative before:content-[''] before:absolute before:left-0 before:top-[0.7em] before:w-1.5 before:h-1.5 before:rounded-full before:bg-acc">{t}</li>)}
          </ul>
          {META[ex.id] && META[ex.id].j.length > 0 && <p className="mt-3 text-sm leading-relaxed"><b>先不要做：</b>{META[ex.id].j.map(j => JOINT[j]).join('、')}正在痛的時候。做的途中會痛就停，不要硬撐。</p>}
        </section>
        {!ex.noLog && <LogBox ex={ex} rx={rx} entries={entries || []} onSave={onLog} onDelete={onDelLog} />}
      </div>
    </article>
  );
}
