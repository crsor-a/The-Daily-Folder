import { registerFruitMenu } from '../../../menus/registry';
import type { MenuItem } from '../../../menus/types';
import { useSettings } from '../../../core/settings';
import { useRecents } from '../../../core/recents';
import { useFS, inTrash } from '../../../core/fs';
import { Icon } from '../icons/Icon';
import { iconForNode } from '../icons/nodeIcon';
import { FruitLogo } from './MenuBar';
import { openAboutFruit, openSoftwareUpdate } from '../apps/about/aboutApp';
import { openPane } from '../apps/sysprefs/sysprefsApp';
import { openDockPrefs } from '../apps/system/dockPrefs';
import { openForceQuit } from '../apps/forcequit/forceQuit';
import { launchApp, openNode } from '../system/actions';
import { sleep, confirmEnd } from '../session/session';
import { APP_NAMES } from '../../../wm/wm';

function recentItems(): MenuItem[] {
  const s = useSettings.getState(); const r = useRecents.getState(); const nodes = useFS.getState().nodes;
  const apps = r.apps.slice(0, s.recentApps);
  const docs = r.docs.filter((id) => nodes[id] && !inTrash(nodes, id)).slice(0, s.recentDocs);
  const out: MenuItem[] = [];
  if (s.recentApps > 0) {
    out.push({ label: 'Applications', header: true });
    apps.forEach((a) => out.push({ label: APP_NAMES[a], icon: <Icon name={a === 'sysprefs' ? 'sysprefs' : a} size={16} />, action: () => launchApp(a), indent: 0 }));
  }
  if (s.recentDocs > 0) {
    if (out.length) out.push({ separator: true });
    out.push({ label: 'Documents', header: true });
    docs.forEach((id) => out.push({ label: nodes[id].name, icon: <Icon name={iconForNode(nodes[id])} size={16} />, action: () => openNode(id) }));
  }
  out.push({ separator: true }, { label: 'Clear Menu', action: () => useRecents.getState().clear(), enabled: () => apps.length + docs.length > 0 });
  return out;
}

registerFruitMenu(() => {
  const s = useSettings.getState();
  const name = s.fullName || s.username;
  return {
    id: 'fruit', title: 'Fruit', icon: <FruitLogo />,
    items: (): MenuItem[] => [
      { label: 'About My Fruit', action: openAboutFruit },
      { separator: true },
      { label: 'Software Update…', action: openSoftwareUpdate },
      { label: 'System Configuration…', action: () => openPane(null) },
      {
        label: 'Dock', submenu: () => [
          { label: useSettings.getState().dockMagnify ? 'Turn Magnification Off' : 'Turn Magnification On', action: () => useSettings.getState().set('dockMagnify', !useSettings.getState().dockMagnify) },
          { label: useSettings.getState().dockAutohide ? 'Turn Hiding Off' : 'Turn Hiding On', shortcut: '⌥⌘D', action: () => useSettings.getState().set('dockAutohide', !useSettings.getState().dockAutohide) },
          { separator: true },
          { label: 'Position on Left', checked: () => useSettings.getState().dockPosition === 'left', action: () => useSettings.getState().set('dockPosition', 'left') },
          { label: 'Position on Bottom', checked: () => useSettings.getState().dockPosition === 'bottom', action: () => useSettings.getState().set('dockPosition', 'bottom') },
          { label: 'Position on Right', checked: () => useSettings.getState().dockPosition === 'right', action: () => useSettings.getState().set('dockPosition', 'right') },
          { separator: true },
          { label: 'Dock Preferences…', action: openDockPrefs },
        ],
      },
      { separator: true },
      { label: 'Recent Items', submenu: recentItems },
      { separator: true },
      { label: 'Force Quit…', shortcut: '⌥⌘⎋', action: openForceQuit },
      { separator: true },
      { label: 'Sleep', action: () => sleep() },
      { label: 'Restart…', action: () => confirmEnd('restart') },
      { label: 'Shut Down…', action: () => confirmEnd('shutdown') },
      { separator: true },
      { label: `Log Out ${name}…`, shortcut: '⇧⌘Q', action: () => confirmEnd('logout') },
    ],
  };
});
