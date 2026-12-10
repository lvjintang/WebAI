import { useEffect, useState } from 'react';
import type { AgentKind } from '@shared';
import { useStore } from '@/store';
import { tr } from '@/i18n';
import { openCodexLogin } from '@/features/settings/CodexLoginDialog';
import { loginInTerminal } from '@/features/providers/ConnectModel';
import { ws } from '@/ws/client';

/** The same first-class agent choice on the home page and in first-run setup. */
export function AgentConnect({ onContinue, onLogin }: { onContinue?: () => void; onLogin?: () => void }) {
  const agents = useStore((s) => s.agents);
  const selected = useStore((s) => s.settings['agent.selected'] as AgentKind | undefined);
  const [busy, setBusy] = useState(false);
  const toast = useStore((s) => s.toast);
  useEffect(() => { void useStore.getState().loadAgents().catch((e) => toast(e.message)); }, []);
  const agent = agents.find((a) => a.kind === selected);
  const run = (cmd: string) => {
    onLogin?.();
    useStore.getState().openTile({ id: `t${Date.now()}`, kind: 'term', cwd: '', cmd, title: agent?.name ?? cmd }, 'tab');
  };
  const choose = async (kind: string) => {
    setBusy(true);
    try {
      if (agents.find((a) => a.kind === kind)?.enabled === false) {
        await ws.request({ kind: 'agents.set', agent: kind as AgentKind, patch: { enabled: true } });
        await useStore.getState().loadAgents();
      }
      await useStore.getState().setSetting('agent.selected', kind);
    }
    catch (e) { toast((e as Error).message); }
    finally { setBusy(false); }
  };
  return <div className="agent-connect" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
    <label>{tr('选择 Agent')} <select className="field" aria-label={tr('选择 Agent')} value={selected ?? ''} disabled={busy} onChange={(e) => void choose(e.target.value)}>
      <option value="" disabled>{tr('请选择 Agent')}</option>
      {agents.map((a) => <option key={a.kind} value={a.kind}>{a.name}{a.installed ? '' : ` · ${tr('未安装')}`}</option>)}
    </select></label>
    {agent?.installed && (agent.login || selected === 'codex' || selected === 'claude') && <button className="btn sm" onClick={() => {
      if (selected === 'codex') { onLogin?.(); openCodexLogin(); }
      else if (selected === 'claude') { onLogin?.(); loginInTerminal(); }
      else if (agent.login) run(agent.login);
    }}>{tr('登录 / 换账号')}</button>}
    {agent && !agent.installed && agent.installNeeds && <a className="btn sm" href={agent.installNeeds.url} target="_blank" rel="noreferrer">{tr('下载 {name}', { name: agent.installNeeds.name })}</a>}
    {agent && !agent.installed && agent.install && <button className="btn sm" onClick={() => run(agent.install!)}>{tr('安装')}</button>}
    <button className="btn sm ghost" disabled={busy} onClick={() => { setBusy(true); void useStore.getState().loadAgents(true).catch((e) => toast(e.message)).finally(() => setBusy(false)); }}>{tr('重新检测')}</button>
    {onContinue && selected && agent?.installed && <button className="btn sm primary" onClick={onContinue}>{tr('使用这个 Agent')}</button>}
  </div>;
}
