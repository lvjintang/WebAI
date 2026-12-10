import { create } from 'zustand';
import type { CodexAccount } from '@shared';
import { ws } from '@/ws/client';

/** Shared by the sign-in dialog and sidebar; credentials remain owned by Codex. */
export const useCodexAccount = create<{ account: CodexAccount | null }>(() => ({ account: null }));
export function codexSidebarAuth(account: CodexAccount | null) {
  return account ? { loggedIn: account.signedIn, email: account.email, orgName: 'Codex', subscriptionType: account.plan } : null;
}
let pending: Promise<void> | null = null;
let revision = 0;
export function publishCodexAccount(account: CodexAccount): void {
  revision++;
  useCodexAccount.setState({ account });
}
export function refreshCodexAccount(): Promise<void> {
  if (pending) return pending;
  const before = revision;
  pending = ws.request<CodexAccount>({ kind: 'agents.codex.account' }).then((account) => {
    // A read started before a completed sign-in / sign-out must not overwrite it.
    if (before === revision) publishCodexAccount(account);
  }).finally(() => { pending = null; });
  return pending;
}
