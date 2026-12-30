/* 登入／註冊 */
import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';
import { Icon, Modal } from './ui.jsx';

export function AuthModal({ open, onClose, onAuthed }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setErr(''); setF(x => ({ ...x, password: '' })); } }, [open]);
  const run = async fn => { setBusy(true); setErr(''); try { await onAuthed(await fn(), mode === 'signup'); } catch (x) { setErr(x.message); } setBusy(false); };
  const submit = e => { e.preventDefault(); run(() => mode === 'login' ? api.signIn(f) : api.signUp(f)); };
  const inp = 'w-full h-11 rounded-xl bg-bg border border-line pl-10 pr-3 text-base focus:outline-none focus:border-acc';
  return (
    <Modal open={open} onClose={onClose} title={mode === 'login' ? '登入帳號' : '建立帳號'}>
      <div className="grid grid-cols-2 p-1 rounded-xl bg-bg border border-line mb-4">
        {[['login', '登入'], ['signup', '註冊']].map(([k, l]) => (
          <button key={k} onClick={() => { setMode(k); setErr(''); }} className={`h-9 rounded-lg text-sm font-semibold ${mode === k ? 'bg-panel2 text-ink' : 'text-mute'}`}>{l}</button>
        ))}
      </div>
      <form onSubmit={submit} className="grid gap-3">
        {mode === 'signup' && <label className="relative block"><span className="sr-only">暱稱</span><Icon n="user" size={16} className="absolute left-3.5 top-3.5 text-mute" />
          <input className={inp} placeholder="暱稱" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} autoComplete="nickname" /></label>}
        <label className="relative block"><span className="sr-only">Email</span><Icon n="mail" size={16} className="absolute left-3.5 top-3.5 text-mute" />
          <input className={inp} type="email" placeholder="Email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} autoComplete="email" required /></label>
        <label className="relative block"><span className="sr-only">密碼</span><Icon n="lock" size={16} className="absolute left-3.5 top-3.5 text-mute" />
          <input className={inp} type="password" placeholder="密碼（至少 6 碼）" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /></label>
        {err && <p className="text-sm text-[#e5484d] flex items-center gap-1.5"><Icon n="alert" size={15} />{err}</p>}
        <button disabled={busy} className="h-11 rounded-xl bg-acc text-onacc font-bold hover:brightness-110 disabled:opacity-50">{mode === 'login' ? '登入' : '建立帳號並登入'}</button>
      </form>
      {mode === 'login' && <p className="mt-3 text-sm text-mute text-center">還沒有帳號？<button onClick={() => { setMode('signup'); setErr(''); }} className="text-acct font-semibold hover:underline">免費註冊</button></p>}
      {api.guestEnabled && <button onClick={() => run(() => api.signInGuest())} disabled={busy} className="mt-2 w-full h-10 text-sm text-mute hover:text-ink">先以訪客身分試用</button>}
      {api.mode === 'local' && <p className="mt-3 text-xs text-mute leading-relaxed border-t border-line pt-3">預覽模式：帳號與紀錄只存在這台裝置的瀏覽器。正式上線改接 Firebase 後即可跨裝置同步。</p>}
    </Modal>
  );
}
