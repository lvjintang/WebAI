import { beforeEach, expect, it, vi } from 'vitest';
const request = vi.hoisted(() => vi.fn());
vi.mock('@/ws/client', () => ({ ws: { request } }));
import { codexSidebarAuth, publishCodexAccount, refreshCodexAccount, useCodexAccount } from './codex-account';
import { accountName } from '@/features/sidebar/status';

beforeEach(() => { request.mockReset(); useCodexAccount.setState({ account: null }); });

it('reads the Codex account and displays it independently of Claude login', async () => {
  request.mockResolvedValue({ signedIn: true, email: 'user@example.com', plan: 'plus' });
  await refreshCodexAccount();
  expect(request).toHaveBeenCalledWith({ kind: 'agents.codex.account' });
  const auth = codexSidebarAuth(useCodexAccount.getState().account);
  expect(auth).toMatchObject({ loggedIn: true, subscriptionType: 'plus' });
  expect(accountName(auth, 0)).toEqual({ name: 'user', initial: 'U', signedIn: true });
});

it('publishes login and logout immediately; API key accounts have a Codex name', () => {
  publishCodexAccount({ signedIn: true, apiKey: true });
  expect(accountName(codexSidebarAuth(useCodexAccount.getState().account), 0).name).toBe('Codex');
  publishCodexAccount({ signedIn: false });
  expect(accountName(codexSidebarAuth(useCodexAccount.getState().account), 0).signedIn).toBe(false);
  expect(codexSidebarAuth(null)).toBeNull();
});

it('shares simultaneous reads and never overwrites a newer login with a stale response', async () => {
  let resolve!: (value: { signedIn: boolean }) => void;
  request.mockReturnValue(new Promise((r) => { resolve = r; }));
  const first = refreshCodexAccount();
  expect(refreshCodexAccount()).toBe(first);
  publishCodexAccount({ signedIn: true, email: 'new@example.com' });
  resolve({ signedIn: false });
  await first;
  expect(useCodexAccount.getState().account?.email).toBe('new@example.com');
});
