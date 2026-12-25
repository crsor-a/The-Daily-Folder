// "No dead menus": walks every menu bar menu of every app (in several states), the Fruit menu, the clock,
// the desktop and item context menus, and the Dock menus. Every item must either do something
// (action or submenu) or be explicitly informational, and any item that can be disabled must declare
// the rule that disables it.
import { describe, it, expect, beforeAll } from 'vitest';
import '../src/shells/fruitx/register';
import { menusFor, fruitMenuDef, allRegisteredApps } from '../src/menus/registry';
import type { MenuItem } from '../src/menus/types';
import { useWM } from '../src/wm/wm';
import { useFS } from '../src/core/fs';
import { useUI } from '../src/ui/ui';
import { useSettings } from '../src/core/settings';
import { clockMenuItems } from '../src/shells/fruitx/menubar/MenuBar';
import { desktopBackgroundMenu } from '../src/shells/fruitx/desktop/Desktop';
import { dockAppMenu, stackMenu, trashMenu } from '../src/shells/fruitx/dock/Dock';
import { itemContextMenu } from '../src/shells/fruitx/apps/seeker/commands';

interface Problem { path: string; why: string }
let visited = 0;
function walk(items: MenuItem[], path: string, out: Problem[], seen = 0) {
  for (const it of items) {
    if (it.separator || it.header || it.custom) continue;
    visited++;
    const label = it.label ?? '(no label)';
    const here = `${path} ▸ ${label}`;
    if (!it.label && !it.swatches) out.push({ path: here, why: 'item has no label' });
    if (it.info) continue;
    if (it.swatches) { it.swatches.forEach((s) => { if (typeof s.action !== 'function') out.push({ path: `${here} ${s.label}`, why: 'swatch without action' }); }); continue; }
    if (!it.action && !it.submenu) out.push({ path: here, why: 'no action and no submenu' });
    let enabled = true;
    try { enabled = it.enabled ? it.enabled() : true; } catch (e) { out.push({ path: here, why: `enabled() threw: ${e}` }); }
    if (!enabled && !it.enabled) out.push({ path: here, why: 'disabled without a declared rule' });
    try { it.checked?.(); } catch (e) { out.push({ path: here, why: `checked() threw: ${e}` }); }
    if (it.alternate) walk([it.alternate], path, out, seen);
    if (it.submenu && seen < 6) {
      let sub: MenuItem[] = [];
      try { sub = typeof it.submenu === 'function' ? it.submenu() : it.submenu; } catch (e) { out.push({ path: here, why: `submenu() threw: ${e}` }); }
      walk(sub, here, out, seen + 1);
    }
  }
}

function resetState() {
  useWM.getState().closeAll();
  useFS.getState().reset('tabby');
  useSettings.getState().patch({ username: 'tabby', fullName: 'Tabby' });
  useUI.getState().set({ desktopSel: [], contextMenu: null });
}
const STATES: Record<string, () => void> = {
  'empty desktop': () => {},
  'desktop selection': () => { const r = useFS.getState().createFile('desktop', 'note.txt', 'hi'); useUI.getState().set({ desktopSel: r.ok ? r.ids! : [] }); },
  'Seeker window with selection': () => {
    const r = useFS.getState().createFile('tasks', 'a.txt', 'x');
    useWM.getState().open({ type: 'seeker', app: 'seeker', title: 'Tasks', w: 600, h: 400, props: { folder: 'tasks', back: ['root'], forward: [], view: 'icon', selection: r.ok ? r.ids : [], query: '', scope: 'mac', toolbar: true, sidebar: true, expanded: [] } });
  },
  'InText document': () => { useWM.getState().open({ type: 'intext', app: 'intext', title: 'Untitled', w: 500, h: 400, props: { rich: true, docId: null, meta: {}, deftab: 560 } }); },
  'Sahara window': () => { useWM.getState().open({ type: 'sahara', app: 'sahara', title: 'x', w: 800, h: 600, props: { tabs: [{ id: 't', url: 'http://submitfolder.org/', pending: null, back: [], forward: [], title: 'x', progress: 0 }], active: 0, zoom: 1, encoding: 'utf8' } }); },
  'About/Help windows in front of every app': () => {
    for (const app of ['seeker', 'intext', 'sahara', 'sysprefs', 'sorts', 'chesser', 'autocomplete', 'pretenses', 'crawford', 'gavel', 'flyby'] as const) {
      useWM.getState().open({ type: 'help', app, title: 'Help', w: 400, h: 300, props: { app, topic: 'x' } });
      useWM.getState().open({ type: 'about-app', app, title: '', w: 300, h: 250, props: { app } });
    }
  },
  'Sorts window': () => { useWM.getState().open({ type: 'game-sorts', app: 'sorts', title: 'Sorts', w: 540, h: 662, props: { day: '2026-12-19', game: 'sorts' } }); },
  'Sorts running with no window': () => { useWM.getState().launch('sorts'); },
  'Crawford window': () => { useWM.getState().open({ type: 'game-crawford', app: 'crawford', title: 'Crawford', w: 1060, h: 662, props: { day: '2026-12-19', game: 'crawford' } }); },
  'Gavel window': () => { useWM.getState().open({ type: 'game-gavel', app: 'gavel', title: 'Gavel', w: 1060, h: 662, props: { day: '2026-12-19', game: 'gavel' } }); },
  'Flyby window': () => { useWM.getState().open({ type: 'game-flyby', app: 'flyby', title: 'Flyby', w: 1060, h: 662, props: { day: '2026-12-19', game: 'flyby' } }); },
  'Pretenses window': () => { useWM.getState().open({ type: 'game-pretenses', app: 'pretenses', title: 'Pretenses', w: 920, h: 632, props: { day: '2026-12-19', game: 'pretenses' } }); },
  'Autocomplete window': () => { useWM.getState().open({ type: 'game-autocomplete', app: 'autocomplete', title: 'Autocomplete', w: 780, h: 582, props: { day: '2026-12-19', game: 'autocomplete' } }); },
  'Chesser window': () => { useWM.getState().open({ type: 'game-chesser', app: 'chesser', title: 'Chesser', w: 520, h: 702, props: { day: '2026-12-19', game: 'chesser' } }); },
  'System Configuration': () => { useWM.getState().open({ type: 'sysprefs', app: 'sysprefs', title: 'System Configuration', w: 668, h: 400, props: { pane: null, back: [], forward: [], q: '' } }); },
};

describe('no dead menus', () => {
  beforeAll(() => resetState());
  for (const [name, setup] of Object.entries(STATES)) {
    it(`menu bar menus are all live (${name})`, () => {
      resetState(); setup();
      const problems: Problem[] = [];
      walk(fruitMenuDef()!.items(), 'Fruit', problems);
      walk(clockMenuItems(), 'Clock', problems);
      for (const app of allRegisteredApps()) {
        useWM.getState().activate(app);
        for (const def of menusFor(app)) walk(def.items(), `${app}:${def.title}`, problems);
      }
      expect(problems).toEqual([]);
    });
  }
  it('actually walked the menus', () => { expect(visited).toBeGreaterThan(600); });
  it('registers all four apps and every game', () => {
    expect(allRegisteredApps().sort()).toEqual(['autocomplete', 'chesser', 'crawford', 'flyby', 'gavel', 'intext', 'pretenses', 'sahara', 'seeker', 'sorts', 'sysprefs']);
  });
  it('desktop, item, Dock, Trash and stack menus are all live', () => {
    resetState();
    const r = useFS.getState().createFile('desktop', 'note.txt', 'hi');
    const id = r.ok ? r.ids![0] : '';
    const problems: Problem[] = [];
    walk(desktopBackgroundMenu({ x: 10, y: 10 }), 'Desktop', problems);
    walk(itemContextMenu({ winId: null, folder: 'desktop', selection: [id], scope: 'desktop' }), 'Item', problems);
    const game = useFS.getState().createFile('desktop', 'Sorts.sort', 'x');
    if (game.ok) walk(itemContextMenu({ winId: null, folder: 'desktop', selection: game.ids!, scope: 'desktop' }), 'Item (game file)', problems);
    walk(itemContextMenu({ winId: null, folder: 'desktop', selection: ['root'], scope: 'desktop' }), 'Fruit HD', problems);
    for (const app of ['seeker', 'sahara', 'intext', 'sysprefs', 'sorts', 'chesser', 'autocomplete', 'pretenses', 'crawford', 'gavel', 'flyby'] as const) {
      walk(dockAppMenu(app, false, false), `Dock ${app} (not running)`, problems);
      walk(dockAppMenu(app, true, false), `Dock ${app} (running)`, problems);
      walk(dockAppMenu(app, true, true), `Dock ${app} (hidden)`, problems);
    }
    walk(trashMenu(), 'Trash', problems);
    walk(stackMenu(), 'Downloads', problems);
    expect(problems).toEqual([]);
  });
});
