import { useUI } from '../../../ui/ui';
import { useWM, type GpAppId } from '../../../wm/wm';
import { useFS, fileTypeOf, extOf, isTextNode, gameForExt, GAME_IDS, type FsNode, type GameId } from '../../../core/fs';
import { useRecents } from '../../../core/recents';
import { useGP } from '../gpSettings';
import { gpName } from '../gpNames';
import { busy } from '../../fruitx/theme/cursors';

export interface AskOpts { title: string; message: string; info?: string; kind?: 'info' | 'warning' | 'error' | 'question'; buttons: string[]; defaultIndex?: number; cancelIndex?: number }
/** Message box; resolves with the button pressed (Esc → the cancel button). */
export function gpAsk(o: AskOpts): Promise<string> {
  return new Promise((res) => {
    useUI.getState().alert({
      app: 'none', title: o.title, kind: o.kind ?? 'info', message: o.message, info: o.info,
      buttons: o.buttons.map((label, i) => ({ label, kind: i === (o.defaultIndex ?? 0) ? 'default' : i === (o.cancelIndex ?? (o.buttons.length > 1 ? o.buttons.length - 1 : -1)) ? 'cancel' : 'normal', action: () => res(label) })),
    });
  });
}
export const gpInfo = (title: string, message: string, kind: AskOpts['kind'] = 'info', info?: string) => gpAsk({ title, message, kind, info, buttons: ['OK'] });

export interface GpProgram { id: GpAppId; name: string; icon: string; launch(): void; open?(n: FsNode): void; canOpen?(n: FsNode): boolean }
const programs: Partial<Record<GpAppId, GpProgram>> = {};
export function registerGpProgram(p: GpProgram) { programs[p.id] = p; }
export function gpProgram(id: GpAppId) { return programs[id]; }
export function allGpPrograms() { return Object.values(programs) as GpProgram[]; }

/** Start a program (hourglass while it loads). */
export function gpLaunch(id: GpAppId, then?: () => void) {
  const p = programs[id]; if (!p) return;
  useGP.getState().bump(id);
  busy(true);
  window.setTimeout(() => {
    busy(false);
    if (then) then(); else p.launch();
    useWM.getState().finishLaunch(id);
  }, id === 'explorer' ? 60 : 320);
}

const COUNTERPART: Record<string, GpAppId> = { sahara: 'ruminator', intext: 'scratchpad', sysprefs: 'cmdpanel' };

export function gpOpenNode(id: string, opts: { fromWin?: string; newWindow?: boolean } = {}) {
  const nodes = useFS.getState().nodes;
  let n: FsNode | undefined = nodes[id];
  if (id === 'mycomputer') { import('../apps/explorer/explorerApp').then((m) => m.openExplorer('mycomputer', opts)); return; }
  if (!n) return;
  if (n.kind === 'alias') {
    const t = n.target ? nodes[n.target] : undefined;
    if (!t) {
      void gpAsk({ title: 'Problem with Shortcut', kind: 'warning', message: `The item '${n.name}' that this shortcut refers to has been changed or moved, so this shortcut will no longer work properly.`, info: 'Do you want to delete this shortcut?', buttons: ['Yes', 'No'], defaultIndex: 1, cancelIndex: 1 })
        .then((r) => { if (r === 'Yes') import('./gpFileOps').then((m) => m.gpDelete([id], true)); });
      return;
    }
    n = t;
  }
  if (n.kind === 'folder' || n.kind === 'volume') {
    useRecents.getState().addFolder(n.id);
    import('../apps/explorer/explorerApp').then((m) => m.openExplorer(n!.id, opts));
    return;
  }
  if (n.kind === 'app') { const p = COUNTERPART[n.app ?? ''] ?? (n.app && GAME_IDS.includes(n.app as GameId) ? (n.app as GameId) : undefined); if (p) gpLaunch(p); return; }
  gpOpenFile(n);
}

export function gpOpenFile(n: FsNode, prog?: GpAppId) {
  useRecents.getState().addDoc(n.id);
  const ext = extOf(n.name);
  const target: GpAppId | null = prog ?? (isTextNode(n) || ['txt', 'log', 'csv', 'md', 'rtf', 'ini'].includes(ext) ? 'scratchpad' : fileTypeOf(n) === 'image' || /^html?$/.test(ext) ? 'ruminator' : gameForExt(ext));
  if (!target) { void import('../dialogs/openWith').then((m) => m.openWithDialog(n.id)); return; }
  const p = programs[target];
  if (!p?.open) return;
  if (useWM.getState().running.includes(target)) p.open(n); else gpLaunch(target, () => p.open!(n));
}
export { gpName };
