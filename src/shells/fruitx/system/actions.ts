// Opening things: the glue between the file system, Seeker, the apps and the Dock.
import { useFS, fileTypeOf, isTextNode, extOf, gameForExt, GAME_FILE_TYPES, type AppId, type FsNode } from '../../../core/fs';
import { useWM } from '../../../wm/wm';
import { useUI } from '../../../ui/ui';
import { useRecents } from '../../../core/recents';
import { useSettings } from '../../../core/settings';
import { appDef } from '../apps/lifecycle';
import { showAlert } from './alerts';
import { playAlert } from '../../../core/sound';

const launchTimers = new Map<AppId, number>();

export function launchApp(app: AppId, then?: () => void) {
  const wm = useWM.getState();
  const def = appDef(app); if (!def) return;
  useRecents.getState().addApp(app);
  if (wm.running.includes(app)) {
    wm.activate(app);
    const hasWin = wm.wins.some((w) => w.app === app && !w.panel);
    if (then) then(); else if (!hasWin) def.reopen();
    return;
  }
  if (launchTimers.has(app)) return;
  wm.launch(app);
  const delay = useSettings.getState().animateOpening ? 650 : 120;
  launchTimers.set(app, window.setTimeout(() => {
    launchTimers.delete(app);
    if (!useWM.getState().running.includes(app)) return;
    if (then) then(); else def.launch();
    useWM.getState().finishLaunch(app);
  }, delay));
}

export function openNode(id: string, opts: { fromWin?: string; newWindow?: boolean } = {}) {
  const nodes = useFS.getState().nodes;
  let n: FsNode | undefined = nodes[id];
  if (!n) return;
  if (n.kind === 'alias') {
    const t = n.target ? nodes[n.target] : undefined;
    if (!t) {
      showAlert({ app: 'seeker', icon: 'caution', message: `The alias “${n.name}” can’t be opened because the original item can’t be found.`, buttons: [{ label: 'OK', kind: 'default' }] });
      return;
    }
    n = t;
  }
  if (n.noPermission) {
    playAlert();
    showAlert({ app: 'seeker', icon: 'caution', message: `The folder “${n.name}” can’t be opened because you don’t have permission to see its contents.`, buttons: [{ label: 'OK', kind: 'default' }] });
    return;
  }
  if (n.kind === 'folder' || n.kind === 'volume') {
    import('../apps/seeker/seekerApp').then((m) => m.openFolder(n!.id, opts));
    useRecents.getState().addFolder(n.id);
    return;
  }
  if (n.kind === 'app') { launchApp(n.app!); return; }
  openFile(n);
}

export function openFile(n: FsNode, app?: AppId) {
  const target: AppId | null = app ?? (isTextNode(n) ? 'intext' : gameForExt(extOf(n.name)));
  if (fileTypeOf(n) === 'image' && !app) {
    useUI.getState().set({ quickLook: { ids: [n.id], index: 0 } });
    useRecents.getState().addDoc(n.id);
    return;
  }
  if (!target) {
    showAlert({
      app: 'seeker', icon: 'caution',
      message: `There is no application set to open the document “${n.name}”.`,
      info: 'Search the Applications folder for an application that can open it, or choose an existing application.',
      buttons: [
        { label: 'Choose Application…', kind: 'default', action: () => import('../apps/seeker/openWith').then((m) => m.chooseApplication(n.id)) },
        { label: 'Cancel', kind: 'cancel' },
      ],
    });
    return;
  }
  const def = appDef(target);
  if (!def?.canOpen?.(n)) {
    showAlert({ app: 'seeker', icon: 'caution', message: `The document “${n.name}” could not be opened. ${appName(target)} cannot open files of this type.`, buttons: [{ label: 'OK', kind: 'default' }] });
    return;
  }
  useRecents.getState().addDoc(n.id);
  launchApp(target, () => def.openFile?.(n));
}

export function appName(a: AppId) { return ({ seeker: 'Seeker', intext: 'InText', sahara: 'Sahara', sysprefs: 'System Configuration' } as Record<string, string>)[a] ?? GAME_FILE_TYPES[a as keyof typeof GAME_FILE_TYPES]?.name ?? a; }

export function quitApp(app: AppId) {
  const def = appDef(app);
  if (app === 'seeker') return Promise.resolve(true);
  return (def?.quit ? def.quit() : Promise.resolve(true)).then((ok) => { if (ok) useWM.getState().quit(app); return ok; });
}
export function forceQuitApp(app: AppId) {
  if (app === 'seeker') { relaunchSeeker(); return; }
  useWM.getState().quit(app);
}
export function relaunchSeeker() {
  const st = useWM.getState();
  st.wins.filter((w) => w.app === 'seeker' || w.app === 'system').forEach((w) => st.destroy(w.id));
  document.documentElement.classList.add('seeker-relaunch');
  window.setTimeout(() => document.documentElement.classList.remove('seeker-relaunch'), 700);
}
