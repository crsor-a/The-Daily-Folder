import { useWM, type Win } from '../../../../wm/wm';
import { registerGpWindow } from '../../windows/gpRegistry';
import { registerGpProgram } from '../../system/gpActions';
import { gpOpen, gpClose } from '../../windows/gpWindows';
import { GpIcon } from '../../icons/GpIcon';
import type { MenuDef } from '../../../../menus/types';
import * as P from './pages';

interface Page { id: string; label: string; icon: string; desc: string; open: () => void }
export const CP_PAGES: Page[] = [
  { id: 'display', label: 'Display', icon: 'display', desc: 'Change the appearance of your desktop, such as the background, screen saver, colors, font sizes, and screen resolution.', open: () => P.openDisplayProps() },
  { id: 'folder', label: 'Folder Options', icon: 'folder-options', desc: 'Customize the display of files and folders, and show or hide hidden files.', open: () => P.openFolderOptions() },
  { id: 'internet', label: 'Internet Options', icon: 'internet-options', desc: 'Configure your Internet display settings, history and temporary files.', open: () => P.openInternetOptions() },
  { id: 'scratchpad', label: 'Scratchpad', icon: 'scratchpad', desc: 'Choose the default font, Word Wrap, status bar and encoding for Scratchpad.', open: () => P.openScratchpadSettings() },
  { id: 'startup', label: 'Startup', icon: 'startup', desc: 'Choose which operating system starts when you restart your computer.', open: () => P.openStartup() },
  { id: 'system', label: 'System', icon: 'system', desc: 'See information about your computer system, your stats and your history.', open: () => P.openSystemProps() },
  { id: 'taskbar', label: 'Taskbar and Start Menu', icon: 'taskbar', desc: 'Customize the Start menu and the taskbar, such as the types of items to be displayed and how they should appear.', open: () => P.openTaskbarProps() },
  { id: 'accounts', label: 'User Accounts', icon: 'accounts', desc: 'Change user account settings and passwords for people who share this computer.', open: () => P.openUserAccounts() },
];
const byId = (id: string) => CP_PAGES.find((p) => p.id === id)!;
interface Category { id: string; label: string; icon: string; tasks: [string, () => void][]; pages: string[] }
export const CATEGORIES: Category[] = [
  { id: 'appearance', label: 'Appearance and Themes', icon: 'appearance', tasks: [['Change the desktop background', () => P.openDisplayProps('Desktop')], ['Change the color scheme', () => P.openDisplayProps('Appearance')], ['Change the screen resolution', () => P.openDisplayProps('Settings')]], pages: ['display', 'taskbar', 'folder'] },
  { id: 'network', label: 'Network and Internet Connections', icon: 'network', tasks: [['Change your home page and history settings', () => P.openInternetOptions()]], pages: ['internet'] },
  { id: 'accounts', label: 'User Accounts', icon: 'accounts', tasks: [['Change your account picture', () => P.openUserAccounts()], ['Create or change your password', () => P.openUserAccounts()]], pages: ['accounts'] },
  { id: 'performance', label: 'Performance and Maintenance', icon: 'performance', tasks: [['See basic information about your computer', () => P.openSystemProps()], ['Free up space on your hard disk', () => P.openSystemProps('Storage')], ['Choose which system starts up', () => P.openStartup()]], pages: ['system', 'startup'] },
  { id: 'programs', label: 'Programs', icon: 'programs', tasks: [['Change how Pane Explorer shows files', () => P.openFolderOptions()], ['Change Scratchpad defaults', () => P.openScratchpadSettings()]], pages: ['folder', 'scratchpad'] },
];

export function openCommandPanel(): string {
  const ex = useWM.getState().wins.find((w) => w.type === 'gp-cmdpanel');
  if (ex) { if (ex.minimized) useWM.getState().minimize(ex.id, false); useWM.getState().focus(ex.id); return ex.id; }
  return gpOpen({ type: 'gp-cmdpanel', app: 'cmdpanel', title: 'Command Panel', w: 700, h: 480, minW: 420, minH: 300, props: { classic: false, cat: null }, remember: 'gp-cmdpanel' });
}

function CmdPanelWindow({ win }: { win: Win }) {
  const classic = !!win.props.classic; const cat = win.props.cat ? CATEGORIES.find((c) => c.id === win.props.cat) : null;
  const set = (p: Record<string, unknown>) => useWM.getState().setProps(win.id, p);
  return (
    <div className="gp-cmdpanel">
      <div className="gp-taskpane gp-scroll">
        <div className="gp-tp-box"><div className="gp-tp-head"><span>Command Panel</span></div>
          <div className="gp-tp-body">
            <a className="gp-tp-link gp-link" onClick={() => set({ classic: !classic, cat: null })}><GpIcon name="cmdpanel" size={16} />{classic ? 'Switch to Category View' : 'Switch to Classic View'}</a>
          </div>
        </div>
        <div className="gp-tp-box"><div className="gp-tp-head"><span>See Also</span></div>
          <div className="gp-tp-body">
            <a className="gp-tp-link gp-link" onClick={() => import('../help/gpHelp').then((m) => m.openGpHelp('cmdpanel'))}><GpIcon name="help" size={16} />Help and Support</a>
            <a className="gp-tp-link gp-link" onClick={() => import('../taskmgr/taskmgr').then((m) => m.openTaskManager())}><GpIcon name="taskmgr" size={16} />Task Manager</a>
          </div>
        </div>
      </div>
      <div className="gp-cp-main gp-scroll">
        {classic ? (
          <div className="gp-cp-classic">
            {CP_PAGES.map((p) => (
              <div key={p.id} className="gp-ex-item" title={p.desc} onDoubleClick={p.open} onKeyDown={(e) => { if (e.key === 'Enter') p.open(); }} tabIndex={0}>
                <span className="gp-ex-img"><GpIcon name={p.icon} size={32} /></span><span className="gp-ex-text"><span className="gp-ex-name">{p.label}</span></span>
              </div>
            ))}
          </div>
        ) : cat ? (
          <div className="gp-cp-cat">
            <h1><GpIcon name={cat.icon} size={40} />{cat.label}</h1>
            <h2>Pick a task...</h2>
            {cat.tasks.map(([l, f]) => <a key={l} className="gp-cp-task gp-link" onClick={f}>▸ {l}</a>)}
            <h2>or pick a Command Panel icon</h2>
            <div className="gp-cp-icons">{cat.pages.map((id) => { const p = byId(id); return <a key={id} className="gp-cp-icon gp-link" onClick={p.open}><GpIcon name={p.icon} size={32} />{p.label}</a>; })}</div>
            <div className="gp-btnrow" style={{ justifyContent: 'flex-start' }}><button className="gp-btn" onClick={() => set({ cat: null })}>&lt; Back</button></div>
          </div>
        ) : (
          <div className="gp-cp-home">
            <h1>Pick a category</h1>
            <div className="gp-cp-grid">
              {CATEGORIES.map((c) => <a key={c.id} className="gp-cp-catlink gp-link" onClick={() => set({ cat: c.id })}><GpIcon name={c.icon} size={40} /><span>{c.label}</span></a>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function menus(win: Win): MenuDef[] {
  const set = (p: Record<string, unknown>) => useWM.getState().setProps(win.id, p);
  return [
    { id: 'file', title: '&File', items: () => [
      ...(win.props.classic ? CP_PAGES.map((p) => ({ label: p.label, action: p.open })) : []),
      ...(win.props.classic ? [{ separator: true }] : []),
      { label: '&Close', action: () => void gpClose(win.id) },
    ] },
    { id: 'view', title: '&View', items: () => [
      { label: '&Category View', checked: () => (!win.props.classic ? 'diamond' : false) as any, action: () => set({ classic: false, cat: null }) },
      { label: 'C&lassic View', checked: () => (win.props.classic ? 'diamond' : false) as any, action: () => set({ classic: true, cat: null }) },
      { separator: true },
      { label: '&Go To', submenu: () => [
        { label: '&Back', shortcut: 'Alt+Left', action: () => set({ cat: null }), enabled: () => !!win.props.cat },
        { separator: true },
        { label: 'My &Computer', action: () => import('../explorer/explorerApp').then((m) => m.openExplorer('mycomputer', { newWindow: true })) },
        { label: 'My &Documents', action: () => import('../explorer/explorerApp').then((m) => m.openExplorer('documents', { newWindow: true })) },
      ] },
    ] },
    { id: 'tools', title: '&Tools', items: () => [
      { label: 'Folder &Options...', action: () => P.openFolderOptions() },
    ] },
    { id: 'help', title: '&Help', items: () => [
      { label: 'Help and Support &Center', action: () => import('../help/gpHelp').then((m) => m.openGpHelp('cmdpanel')) },
      { separator: true },
      { label: '&About GlassPanes', action: () => import('../help/gpHelp').then((m) => m.openAboutGP()) },
    ] },
  ];
}

registerGpWindow('gp-cmdpanel', { component: CmdPanelWindow, chrome: 'main', icon: () => 'cmdpanel', menus });
registerGpProgram({ id: 'cmdpanel', name: 'Command Panel', icon: 'cmdpanel', launch: () => openCommandPanel() });
