/* 健人榜 */
import React from 'react';
import { dkey, weekStart } from '../lib/date.js';
import { Icon, Modal } from './ui.jsx';

export const rankBoard = (list, wk) => [...list]
  .map(e => ({ ...e, week: e.weekKey === wk ? (e.weekDays || 0) : 0 }))
  .sort((a, b) => (b.days || 0) - (a.days || 0) || b.week - a.week || String(b.lastDate || '').localeCompare(String(a.lastDate || '')));
export const MEDAL = ['#f5c542', '#c0c7cf', '#d08a4c'];
export function BoardRows({ rows, me, max }) {
  return (
    <ol className="grid gap-1">
      {rows.slice(0, max).map((e, i) => (
        <li key={e.uid} className={`flex items-center gap-2.5 px-2 h-11 rounded-lg ${e.uid === me ? 'bg-acc/10 border border-acc/40' : ''}`}>
          <span className="grid place-items-center w-6 h-6 rounded-full text-xs font-bold shrink-0" style={i < 3 ? { background: MEDAL[i], color: '#1a1a1a' } : { border: '1px solid rgb(var(--line))' }}>{i + 1}</span>
          <span className="flex-1 min-w-0 truncate text-sm font-semibold">{e.displayName || '健身夥伴'}{e.uid === me && <span className="text-acct font-normal">（我）</span>}</span>
          <span className="text-right shrink-0 leading-tight"><b className="font-d text-lg tabular-nums">{e.days || 0}</b><span className="text-[11px] text-mute"> 天</span>
            <span className="block text-[11px] text-mute">本週 {e.week}</span></span>
        </li>))}
    </ol>
  );
}
export function HeroBoard({ user, board, state, onOpenAll, onNeedLogin, className = '' }) {
  const wk = dkey(weekStart(new Date())), rows = rankBoard(board, wk), me = user && user.uid;
  const myRank = rows.findIndex(e => e.uid === me);
  const narrow = typeof window !== 'undefined' && window.innerWidth < 768;
  const max = narrow ? 3 : 5;
  return (
    <aside className={`rounded-2xl border border-line bg-panel p-4 flex flex-col ${className}`} aria-label="健人榜">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-bold flex items-center gap-2"><Icon n="trophy" className="text-acct" />健人榜</h2>
        <span className="text-[11px] text-mute">累計打卡天數</span>
      </div>
      {!user ? (
        <button onClick={onNeedLogin} className="flex-1 min-h-[96px] grid place-items-center text-sm text-mute rounded-xl border border-dashed border-line hover:border-acc/60">登入後查看夥伴們的打卡排行</button>
      ) : state === 'loading' && !rows.length ? (
        <p className="py-6 text-center text-sm text-mute">載入中…</p>
      ) : state === 'error' ? (
        <p className="py-6 text-center text-sm text-mute">健人榜暫時無法載入</p>
      ) : !rows.length ? (
        <p className="py-6 text-center text-sm text-mute">還沒有人上榜，打卡成為第一位上榜的健人！</p>
      ) : (<>
        <BoardRows rows={rows} me={me} max={max} />
        <div className="mt-auto pt-2 flex items-center justify-between text-xs text-mute">
          <span>{myRank >= 0 ? `我的名次：第 ${myRank + 1} 名` : user.showOnBoard === false ? '你已設定不顯示在健人榜' : '打卡後就會上榜'}</span>
          {rows.length > max && <button onClick={onOpenAll} className="text-acct font-semibold hover:underline">查看全部 {rows.length} 人</button>}
        </div>
      </>)}
    </aside>
  );
}
export function BoardModal({ open, onClose, user, board }) {
  const rows = rankBoard(board, dkey(weekStart(new Date())));
  return (
    <Modal open={open} onClose={onClose} title="健人榜">
      <p className="text-sm text-mute mb-3">依累計打卡天數排名，同天數時比本週天數。只會顯示暱稱與天數。</p>
      <BoardRows rows={rows} me={user && user.uid} max={50} />
    </Modal>
  );
}
