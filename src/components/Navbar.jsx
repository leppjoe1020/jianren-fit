/* 導覽列 */
import React, { useState } from 'react';
import { Icon } from './ui.jsx';

export function GenderSwitch({ gender, onChange }) {
  const f = gender === 'female';
  return (
    <button role="switch" aria-checked={f} aria-label="切換男生版或女生版課表" onClick={() => onChange(f ? 'male' : 'female')}
      className="relative flex items-center h-10 w-[112px] sm:w-[188px] rounded-full border border-line bg-panel p-1 text-sm font-semibold select-none">
      <span className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-acc transition-transform duration-300 ${f ? 'translate-x-full' : ''}`} />
      <span className={`relative z-10 flex-1 text-center transition-colors ${!f ? 'text-onacc' : 'text-mute'}`}>男<span className="hidden sm:inline">生版</span></span>
      <span className={`relative z-10 flex-1 text-center transition-colors ${f ? 'text-onacc' : 'text-mute'}`}>女<span className="hidden sm:inline">生版</span></span>
    </button>
  );
}
export function Navbar({ user, gender, setGender, onLogin, onLogout, onSettings, dev }) {
  const [menu, setMenu] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center gap-2 sm:gap-3">
        <a href="#overview" className="flex items-center gap-2 mr-auto min-w-0">
          <span className="grid place-items-center w-9 h-9 shrink-0 rounded-lg bg-acc text-onacc"><Icon n="dumbbell" size={20} /></span>
          <span className="hidden min-[380px]:inline font-d text-[22px] sm:text-2xl font-extrabold leading-none truncate">健人就是<span className="text-acct">腳勤</span></span>
          {dev && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-acc text-onacc">DEV</span>}
        </a>
        <GenderSwitch gender={gender} onChange={setGender} />
        {user ? (
          <div className="relative">
            <button onClick={() => setMenu(m => !m)} className="flex items-center gap-2 h-10 pl-1 pr-1 sm:pr-3 rounded-full border border-line bg-panel hover:border-acc/60" aria-expanded={menu}>
              <span className="grid place-items-center w-8 h-8 rounded-full bg-acc text-onacc font-bold">{(user.displayName || '?').slice(0, 1)}</span>
              <span className="hidden sm:block text-sm max-w-[96px] truncate">{user.displayName}</span>
            </button>
            {menu && (
              <div className="absolute right-0 mt-2 w-60 rounded-xl border border-line bg-panel shadow-2xl p-2" onMouseLeave={() => setMenu(false)}>
                <div className="px-3 py-2">
                  <p className="font-semibold truncate">{user.displayName}</p>
                  <p className="text-xs text-mute truncate">{user.email}</p>
                  <p className="text-xs text-mute mt-1">登入方式：{user.provider === 'anonymous' ? '訪客' : 'Email／密碼'}</p>
                </div>
                <button onClick={() => { setMenu(false); onSettings(); }} className="w-full flex items-center gap-2 h-11 px-3 rounded-lg hover:bg-panel2 text-sm"><Icon n="settings" size={16} />設定（TDEE／營養目標）</button>
                {dev && <a href="#docs" onClick={() => setMenu(false)} className="w-full flex items-center gap-2 h-11 px-3 rounded-lg hover:bg-panel2 text-sm"><Icon n="database" size={16} />開發文件</a>}
                <button onClick={() => { setMenu(false); onLogout(); }} className="w-full flex items-center gap-2 h-11 px-3 rounded-lg hover:bg-panel2 text-sm"><Icon n="logout" size={16} />登出</button>
              </div>
            )}
          </div>
        ) : (
          <button onClick={onLogin} className="shrink-0 flex items-center gap-1.5 h-10 px-3 sm:px-4 rounded-full bg-ink text-bg font-semibold text-sm hover:opacity-90">
            <Icon n="login" size={16} /><span className="hidden sm:inline">登入／註冊</span><span className="sm:hidden whitespace-nowrap">登入</span>
          </button>
        )}
      </div>
    </header>
  );
}
