import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { tr } from '@/i18n';
import { tunnelHost } from './ws/tunnel';
import './styles/login.css';

export async function checkAccess(token: string | null): Promise<boolean> {
  const response = await fetch('/api/auth', { headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: 'no-store' });
  if (response.status === 401) return false;
  if (!response.ok) throw new Error('auth unavailable');
  return (await response.json()).ok === true;
}

function Login({ unavailable = false }: { unavailable?: boolean }) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(unavailable ? tr('无法连接服务，请稍后重试') : '');
  return <main className="login-page"><form className="login-card" onSubmit={async (event) => {
    event.preventDefault();
    if (busy || !key) return;
    setBusy(true);
    setError('');
    try {
      if (!await checkAccess(key)) { setError(tr('密钥不正确，请重新输入')); return; }
      try { localStorage.setItem('cw.token', key); }
      catch { setError(tr('浏览器无法保存密钥，请允许本地存储后重试')); return; }
      location.replace('/');
    } catch { setError(tr('无法连接服务，请稍后重试')); }
    finally { setBusy(false); }
  }}>
    <h1>{tr('登录 WebAI')}</h1>
    <p>{tr('输入访问密钥以进入主页')}</p>
    <label htmlFor="access-key">{tr('访问密钥')}</label>
    <input id="access-key" className="field" type="password" autoComplete="current-password" autoFocus required value={key} onChange={(event) => setKey(event.target.value)} disabled={busy} />
    {error && <p role="alert" className="login-error">{error}</p>}
    <button className="btn" type="submit" disabled={busy || !key}>{busy ? tr('正在验证…') : tr('登录')}</button>
  </form></main>;
}

/** Authenticate before importing the store or opening any app connections. */
export async function enterApp(): Promise<void> {
  if (tunnelHost()) { (await import('./boot')).boot(); return; }
  let token: string | null = new URLSearchParams(location.search).get('token');
  try { token ||= localStorage.getItem('cw.token'); } catch { /* login explains unavailable storage */ }
  let unavailable = false;
  try {
    if (await checkAccess(token)) {
      if (token) { try { localStorage.setItem('cw.token', token); } catch { /* legacy URL still works */ } }
      const url = new URL(location.href);
      // Legacy desktop links keep working, while browser login uses only local storage.
      try {
        if (url.searchParams.has('token') && localStorage.getItem('cw.token') === token) url.searchParams.delete('token');
      } catch { /* leave legacy links usable when storage is disabled */ }
      if (url.pathname === '/login') url.pathname = '/';
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
      (await import('./boot')).boot();
      return;
    }
    try { localStorage.removeItem('cw.token'); } catch { /* storage blocked */ }
  } catch { unavailable = true; }
  history.replaceState(history.state, '', '/login');
  createRoot(document.getElementById('root')!).render(<Login unavailable={unavailable} />);
}
