// GlassPanes "no dead menus": every in-window menu of every GlassPanes program (in several states),
// the window (system) menu, the Start menu cascades, the taskbar menu, and the desktop and item menus.
import { describe, it, expect } from 'vitest';
import '../src/shells/glasspanes/register';
import type { MenuItem } from '../src/menus/types';
import { useWM, type Win } from '../src/wm/wm';
import { useFS } from '../src/core/fs';
import { useSettings } from '../src/core/settings';
import { allGpWindowTypes, gpWindowType } from '../src/shells/glasspanes/windows/gpRegistry';
import { allGpPrograms } from '../src/shells/glasspanes/system/gpActions';
import { systemMenu } from '../src/shells/glasspanes/windows/GpWindow';
import { desktopMenu, itemMenu, newMenu } from '../src/shells/glasspanes/system/gpCommands';
import { allProgramsMenu, recentDocsMenu, startItemMenu } from '../src/shells/glasspanes/startmenu/StartMenu';
import { taskbarMenu } from '../src/shells/glasspanes/taskbar/Taskbar';
import { useGP, GP_DEFAULTS } from '../src/shells/glasspanes/gpSettings';

interface Problem { path: string; why: string }
let visited = 0;
function walk(items: MenuItem[], path: string, out: Problem[], depth = 0) {
  for (const it of items) {
    if (it.separator || it.header || it.custom) continue;
    visited++;
    const here = `${path} ▸ ${it.label ?? '(no label)'}`;
    if (!it.label) out.push({ path: here, why: 'item has no label' });
    if (it.info) continue;
    if (!it.action && !it.submenu) out.push({ path: here, why: 'no action and no submenu' });
    let enabled = true;
    try { enabled = it.enabled ? it.enabled() : true; } catch (e) { out.push({ path: here, why: `enabled() threw: ${e}` }); }
    if (!enabled && !it.enabled) out.push({ path: here, why: 'disabled without a declared rule' });
    try { it.checked?.(); } catch (e) { out.push({ path: here, why: `checked() threw: ${e}` }); }
    if (it.submenu && depth < 6) {
      let sub: MenuItem[] = [];
      try { sub = typeof it.submenu === 'function' ? it.submenu() : it.submenu; } catch (e) { out.push({ path: here, why: `submenu() threw: ${e}` }); }
      walk(sub, here, out, depth + 1);
    }
  }
}

function reset() {
  useWM.getState().closeAll();
  useFS.getState().reset('robin');
  useSettings.getState().patch({ username: 'robin', fullName: 'Robin' });
  useGP.setState({ ...GP_DEFAULTS, usage: {}, folderViews: {}, deskPos: {} });
}
const open = (type: string, app: Win['app'], props: Record<string, unknown>, docId?: string) =>
  useWM.getState().open({ type, app, title: type, w: 500, h: 400, props, docId });
const explorer = (folder: string, extra: Record<string, unknown> = {}) =>
  open('gp-explorer', 'explorer', { folder, back: ['root'], forward: ['documents'], view: 'tiles', sel: [], pane: 'tasks', sortKey: 'name', sortDir: 1, search: null, ...extra });

const STATES: Record<string, () => void> = {
  'My Computer': () => { explorer('mycomputer'); },
  'Local Disk (C:)': () => { explorer('root'); },
  'folder with a file selected': () => { const r = useFS.getState().createFile('tasks', 'a.txt', 'x'); explorer('tasks', { sel: r.ok ? r.ids : [] }); },
  'folder with two items selected': () => { const a = useFS.getState().createFile('documents', 'a.txt', 'x'); const b = useFS.getState().createFolder('documents', 'Stuff'); explorer('documents', { sel: [...(a.ok ? a.ids! : []), ...(b.ok ? b.ids! : [])], view: 'details' }); },
  'Recycle Bin with an item': () => { const r = useFS.getState().createFile('desktop', 'old.txt', 'x'); if (r.ok) useFS.getState().trash(r.ids!); explorer('trash', { sel: Object.values(useFS.getState().nodes).filter((n) => n.parent === 'trash').map((n) => n.id), view: 'details' }); },
  'search results': () => { explorer('root', { pane: 'search', search: { name: 'a', text: '', scope: 'root', results: [] } }); },
  'Scratchpad (untitled, word wrap)': () => { open('gp-scratchpad', 'scratchpad', { text: 'hi', saved: '', wrap: true, status: false, encoding: 'ansi', caret: 0 }); },
  'Scratchpad (file)': () => { const r = useFS.getState().createFile('documents', 'n.txt', '.LOG'); open('gp-scratchpad', 'scratchpad', { text: '.LOG', saved: '.LOG', wrap: false, status: true, encoding: 'utf8', caret: 0 }, r.ok ? r.ids![0] : undefined); },
  'Internet Ruminator': () => { open('gp-ruminator', 'ruminator', { url: 'http://submitfolder.org/', pending: null, progress: 0, back: ['http://submitfolder.org/archive'], forward: [], title: 'x', bar: 'history', encoding: 'utf8', full: false, find: false }); },
  'Internet Ruminator (loading, full screen)': () => { open('gp-ruminator', 'ruminator', { url: '', pending: 'http://example.com/', progress: 0.3, back: [], forward: ['http://submitfolder.org/'], title: '', bar: null, encoding: 'latin1', full: true, find: true }); },
  'Command Panel (category)': () => { open('gp-cmdpanel', 'cmdpanel', { classic: false, cat: 'appearance' }); },
  'Command Panel (classic)': () => { open('gp-cmdpanel', 'cmdpanel', { classic: true, cat: null }); },
  'Sorts': () => { open('gp-game-sorts', 'sorts', { day: '2026-12-19', game: 'sorts' }); },
  'Crawford': () => { open('gp-game-crawford', 'crawford', { day: '2026-12-19', game: 'crawford' }); },
  'Gavel': () => { open('gp-game-gavel', 'gavel', { day: '2026-12-19', game: 'gavel' }); },
  'Flyby': () => { open('gp-game-flyby', 'flyby', { day: '2026-12-19', game: 'flyby' }); },
  'Pretenses': () => { open('gp-game-pretenses', 'pretenses', { day: '2026-12-19', game: 'pretenses' }); },
  'Autocomplete': () => { open('gp-game-autocomplete', 'autocomplete', { day: '2026-12-19', game: 'autocomplete' }); },
  'Chesser': () => { open('gp-game-chesser', 'chesser', { day: '2026-12-19', game: 'chesser' }); },
  'Task Manager': () => { open('gp-taskmgr', 'taskmgr', { tab: 'Processes', sel: null }); },
  'Help and Support': () => { open('gp-help', 'system', { section: 'explorer', topic: 'Searching', q: '' }); },
};

describe('GlassPanes: no dead menus', () => {
  for (const [name, setup] of Object.entries(STATES)) {
    it(`window and system menus are all live (${name})`, () => {
      reset(); setup();
      const problems: Problem[] = [];
      for (const w of useWM.getState().wins) {
        const def = gpWindowType(w.type);
        expect(def, w.type).toBeTruthy();
        for (const m of def!.menus?.(w) ?? []) walk(m.items(), `${w.type}:${m.title}`, problems);
        walk(systemMenu(w), `${w.type}:window menu`, problems);
      }
      expect(problems).toEqual([]);
    });
  }
  it('Start menu, taskbar, desktop and item menus are all live', () => {
    reset();
    const f = useFS.getState().createFile('desktop', 'note.txt', 'hi');
    const d = useFS.getState().createFolder('desktop', 'Stuff');
    const id = f.ok ? f.ids![0] : ''; const fid = d.ok ? d.ids![0] : '';
    useFS.getState().makeAlias([id]);
    const problems: Problem[] = [];
    walk(allProgramsMenu(), 'All Programs', problems);
    walk(recentDocsMenu(), 'My Recent Documents', problems);
    for (const p of allGpPrograms()) { walk(startItemMenu(p.id, true), `Start pinned ${p.id}`, problems); walk(startItemMenu(p.id, false), `Start ${p.id}`, problems); }
    walk(taskbarMenu(), 'Taskbar', problems);
    walk(desktopMenu(() => {}), 'Desktop', problems);
    walk(newMenu('desktop', 'desktop'), 'New', problems);
    const sel = (ids: string[], folder = 'desktop') => itemMenu({ folder, ids, scope: 'desktop', winId: null, select: () => {} });
    walk(sel([id]), 'Item (file)', problems);
    const game = useFS.getState().createFile('desktop', 'Sorts.sort', 'x');
    if (game.ok) walk(sel(game.ids!), 'Item (game file)', problems);
    walk(sel([fid]), 'Item (folder)', problems);
    walk(sel([id, fid]), 'Item (two)', problems);
    const alias = Object.values(useFS.getState().nodes).find((n) => n.kind === 'alias');
    if (alias) walk(sel([alias.id]), 'Item (shortcut)', problems);
    walk(sel(['root'], 'mycomputer'), 'Item (Local Disk)', problems);
    useFS.getState().trash([id]);
    const trashed = Object.values(useFS.getState().nodes).find((n) => n.parent === 'trash');
    if (trashed) walk(sel([trashed.id], 'trash'), 'Item (in Recycle Bin)', problems);
    expect(problems).toEqual([]);
  });
  it('registers all five programs, every game, and their windows', () => {
    expect(allGpPrograms().map((p) => p.id).sort()).toEqual(['autocomplete', 'chesser', 'cmdpanel', 'crawford', 'explorer', 'flyby', 'gavel', 'pretenses', 'ruminator', 'scratchpad', 'sorts', 'taskmgr']);
    expect(allGpWindowTypes().map(([t]) => t).sort()).toEqual(['gp-cmdpanel', 'gp-explorer', 'gp-game-autocomplete', 'gp-game-chesser', 'gp-game-crawford', 'gp-game-flyby', 'gp-game-gavel', 'gp-game-pretenses', 'gp-game-sorts', 'gp-help', 'gp-ruminator', 'gp-scratchpad', 'gp-taskmgr']);
  });
  it('actually walked the menus', () => { expect(visited).toBeGreaterThan(500); });
});
