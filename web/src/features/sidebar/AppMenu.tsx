import { Menu, closeDrawer } from './menus';
import { runCommand } from '@/features/workbench/commands';
import { modKey } from '@/features/workbench/shortcuts';
import { useNav } from '@/features/workbench/nav-history';
import { useStore } from '@/store';
import { Icon } from '@/ui/icons';
import { tr } from '@/i18n';
import { desktop } from '@/desktop';
import { clsx } from '@/util';
import { openArtifacts } from '@/features/artifacts/state';
import { ARTIFACTS_TITLE } from '@/features/artifacts/page';
import { openFamily, useAutomationWaiting } from '@/features/automation/family';
import { AUTOMATION_TITLE } from '@/features/automation/page';
import { openExtensions, EXTENSIONS_TITLE } from '@/features/extensions/state';
import { useSection } from '@/features/sections';
import type { TopId } from './entries';

/**
 * Shared brand menu on desktop, browser and phone: navigation first, followed by application actions.
 */
export function AppMenu({ onClose, onNew }: { onClose: () => void; onNew: () => void }) {
  const canBack = useNav((n) => n.back.length > 0);
  const canFwd = useNav((n) => n.forward.length > 0);
  const infoOn = useStore((s) => s.settings['ui.infoPanel'] !== false);
  const mobile = useStore((s) => s.mobile);
  const section = useSection();
  const autoWaiting = useAutomationWaiting();
  const autoOn = section === 'automation' || section === 'background' || section === 'bots';
  const top = (id: TopId) => id;
  const navigate = (fn: () => unknown) => () => { onClose(); fn(); closeDrawer(); };
  const run = (id: string) => () => { onClose(); runCommand(id); };
  const edit = (cmd: 'undo' | 'redo' | 'cut' | 'copy' | 'paste' | 'selectAll') => () => { onClose(); document.execCommand(cmd); };
  // the edit rows act on the text box that had the focus: the menu must not take it
  const keep = (e: React.MouseEvent) => e.preventDefault();
  return (
    <Menu onClose={onClose} className="app-menu" align="left" prefer="down" label={tr('应用菜单')}>
      <div className="menu-label">{tr('导航')}</div>
      <button data-act="new" data-id={top('new')} onClick={navigate(onNew)}><Icon name="edit" size={14} /> {tr('新对话')}{!mobile && <span className="k">{desktop ? `${modKey} N` : 'Alt N'}</span>}</button>
      <button data-act="palette" data-id={top('search')} title={tr('搜索对话、Artifacts、命令和设置；在侧栏里按 / 就地筛选')} onClick={navigate(() => useStore.setState({ paletteOpen: true }))}><Icon name="search" size={14} /> {tr('搜索')}{!mobile && <span className="k">{modKey} K</span>}</button>
      <button data-id={top('artifacts')} className={clsx(section === 'artifacts' && 'on')} aria-current={section === 'artifacts' ? 'page' : undefined} title={tr('Claude 在最近的对话里做出来的网页、文档、图片和数据')} onClick={navigate(openArtifacts)}><Icon name="works" size={14} /> {ARTIFACTS_TITLE}</button>
      <button data-id={top('automation')} className={clsx(autoOn && 'on')} aria-current={autoOn ? 'page' : undefined} title={tr('运行中、定时任务、Bot、目标、编排')} onClick={navigate(openFamily)}><Icon name="workflow" size={14} /> {AUTOMATION_TITLE}{autoWaiting > 0 && <span className="cnt" title={tr('{autoWaiting} 件事等你：Bot 收件箱、等你审批的编排', { autoWaiting })}>{autoWaiting}</span>}</button>
      <button data-id={top('extensions')} className={clsx(section === 'extensions' && 'on')} aria-current={section === 'extensions' ? 'page' : undefined} title={tr('连接器、Skills、插件')} onClick={navigate(openExtensions)}><Icon name="extensions" size={14} /> {EXTENSIONS_TITLE}</button>
      <div className="menu-sep" />
      <div className="menu-label">{tr('编辑')}</div>
      <button data-act="undo" onMouseDown={keep} onClick={edit('undo')}><Icon name="undo" size={14} /> {tr('撤销')}<span className="k">{modKey} Z</span></button>
      <button data-act="copy" onMouseDown={keep} onClick={edit('copy')}><Icon name="copy" size={14} /> {tr('复制')}<span className="k">{modKey} C</span></button>
      <button data-act="paste" onMouseDown={keep} onClick={() => { onClose(); void navigator.clipboard?.readText().then((t) => document.execCommand('insertText', false, t)).catch(() => {}); }}><Icon name="clipboard" size={14} /> {tr('粘贴')}<span className="k">{modKey} V</span></button>
      <button data-act="select-all" onMouseDown={keep} onClick={edit('selectAll')}><Icon name="check" size={14} /> {tr('全选')}<span className="k">{modKey} A</span></button>
      <div className="menu-sep" />
      <div className="menu-label">{tr('视图')}</div>
      <button data-act="sidebar" onClick={run('sidebar')}><Icon name="sidebar" size={14} /> {tr('侧栏')}<span className="k">{modKey} B</span></button>
      <button data-act="dock" onClick={run('dock.toggle')}><Icon name="inspector" size={14} /> {tr('右侧面板')}<span className="k">{modKey} J</span></button>
      <button data-act="info" onClick={() => { onClose(); void useStore.getState().setSetting('ui.infoPanel', !infoOn); }}><Icon name="info" size={14} /> {infoOn ? tr('收起对话信息栏') : tr('打开对话信息栏')}</button>
      <button data-act="view" onClick={run('view.cycle')}><Icon name="eye" size={14} /> {tr('切换查看模式')}<span className="k">{modKey} O</span></button>
      <div className="menu-sep" />
      <div className="menu-label">{tr('前往')}</div>
      <button data-act="back" disabled={!canBack} onClick={run('nav.back')}><Icon name="arrowLeft" size={14} /> {tr('后退')}<span className="k">Alt ←</span></button>
      <button data-act="forward" disabled={!canFwd} onClick={run('nav.forward')}><Icon name="arrowRight" size={14} /> {tr('前进')}<span className="k">Alt →</span></button>
      <button data-act="settings" onClick={run('settings')}><Icon name="settings" size={14} /> {tr('设置')}<span className="k">{modKey} ,</span></button>
      <div className="menu-sep" />
      <div className="menu-label">{tr('帮助')}</div>
      <button data-act="shortcuts" onClick={run('shortcuts')}><Icon name="keyboard" size={14} /> {tr('键盘快捷键')}<span className="k">{modKey} /</span></button>
    </Menu>
  );
}
