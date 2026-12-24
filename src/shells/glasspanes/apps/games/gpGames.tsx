// GlassPanes hosts every game as a program in C:\Games. A game never starts on its own: running it
// asks for one of its files, and only today's files in Tasks have anything to play.
import { lazy, Suspense, useMemo, type ComponentType } from 'react';
import { useFS, extOf, GAME_FILE_TYPES, type FsNode, type GameId } from '../../../../core/fs';
import { useWM, type Win } from '../../../../wm/wm';
import { GP_VERSION } from '../../../../core/version';
import { registerGpWindow } from '../../windows/gpRegistry';
import { registerGpProgram, gpInfo, gpOpenNode } from '../../system/gpActions';
import { gpOpen, gpClose } from '../../windows/gpWindows';
import { useGpMenu } from '../../windows/GpWindow';
import { useGpUI } from '../../gpUI';
import { useGP } from '../../gpSettings';
import { useUI } from '../../../../ui/ui';
import { gpName } from '../../gpNames';
import { fileDialog } from '../../dialogs/fileDialog';
import { allGames } from '../../../../games/registry';
import { ticketOf } from '../../../../games/tickets';
import type { GameDef, GameHost, GameViewProps } from '../../../../games/types';
import type { MenuDef } from '../../../../menus/types';

/** Frame around the game area: title bar, menu bar and borders. */
const FRAME = { w: 8, h: 56 };
const winType = (id: GameId) => `gp-game-${id}`;
const gameWins = (id: GameId) => useWM.getState().wins.filter((w) => w.type === winType(id));

/** The launch gate: an Open dialog that only lists the game's own files, starting in Tasks. */
export function chooseGameFile(id: GameId) {
  const t = GAME_FILE_TYPES[id];
  fileDialog({
    mode: 'open', title: 'Open', folder: 'tasks',
    types: [[`${t.name} Files (*.${t.ext})`, t.ext]],
    onDone: (fid) => { const n = useFS.getState().nodes[fid]; if (n) openGameFile(id, n); },
  });
}

export function openGameFile(id: GameId, n: FsNode) {
  const t = GAME_FILE_TYPES[id];
  const ticket = ticketOf(n);
  if (!ticket || ticket.game !== id) { void gpInfo(t.name, `Cannot open ${gpName(n, true)}.\n\nThis is not a valid ${t.name} file.`, 'error'); return; }
  const ex = gameWins(id).find((w) => w.props.day === ticket.day);
  if (ex) { if (ex.minimized) useWM.getState().minimize(ex.id, false); useWM.getState().focus(ex.id); return; }
  const g = allGames().find((x) => x.id === id)!;
  gpOpen({
    type: winType(id), app: id, title: g.name, w: g.size.w + FRAME.w, h: g.size.h + FRAME.h, center: true,
    resizable: false, docId: n.id, props: { day: ticket.day, game: id }, remember: false,
  });
}

function hostFor(win: Win): GameHost {
  return {
    fileBrowser: 'Pane Explorer',
    trashName: 'Recycle Bin',
    displayName: (n) => gpName(n),
    reveal: (id) => {
      const n = useFS.getState().nodes[id]; if (!n?.parent) return;
      import('../explorer/explorerApp').then((m) => m.openExplorer(n.parent!, { newWindow: true, select: [id] }));
    },
    openFolder: (id) => gpOpenNode(id, { newWindow: true }),
    putBack: (id) => { useFS.getState().putBack([id]); },
    sounds: () => useGP.getState().sounds,
    close: () => void gpClose(win.id),
  };
}

const views = new Map<GameId, ComponentType<GameViewProps>>();
function viewFor(g: GameDef) {
  if (!views.has(g.id)) views.set(g.id, lazy(g.view));
  return views.get(g.id)!;
}
function GameWindow({ win }: { win: Win }) {
  const g = allGames().find((x) => x.id === win.props.game)!;
  const View = viewFor(g);
  const host = useMemo(() => hostFor(win), [win.id]);
  const key = useWM((s) => s.keyWin === win.id && !win.minimized && !s.hidden.includes(g.id)), menu = useGpMenu((s) => !!s.open), over = useGpUI((s) => s.startOpen || !!s.switcher || s.modals.length > 0 || !!s.fade), said = useUI((s) => !!s.contextMenu || s.alerts.length > 0);
  return (
    <div className="gp-game-host" style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Suspense fallback={null}><View ticket={{ game: g.id, day: win.props.day }} host={host} winId={win.id} fileId={win.docId} front={key && !menu && !over && !said} /></Suspense>
    </div>
  );
}

function about(id: GameId) {
  const t = GAME_FILE_TYPES[id];
  void gpInfo(`About ${t.name}`, `${t.name}\nPart of The Daily Folder.\nRuns on GlassPanes RT ${GP_VERSION.label}.\n\n${t.name} opens ${t.name} files (*.${t.ext}). Today’s arrive in Tasks.`, 'info');
}

for (const g of allGames()) {
  const id = g.id;
  const menus = (win: Win): MenuDef[] => [
    { id: 'file', title: '&File', items: () => [
      { label: '&Open...', shortcut: 'Ctrl+O', action: () => chooseGameFile(id) },
      ...(g.save ? [{ label: '&Save', shortcut: 'Ctrl+S', action: () => { g.save!.run(win.props.day, win.docId); }, enabled: () => g.save!.can(win.props.day) }] : []),
      { separator: true },
      { label: 'E&xit', action: () => void gpClose(win.id) },
    ] },
    { id: 'help', title: '&Help', items: () => [
      { label: '&Help Topics', action: () => import('../help/gpHelp').then((m) => m.openGpHelp(id)) },
      { separator: true },
      { label: `&About ${g.name}`, action: () => about(id) },
    ] },
  ];
  registerGpProgram({
    id, name: g.name, icon: id,
    launch: () => chooseGameFile(id),
    canOpen: (n) => extOf(n.name) === GAME_FILE_TYPES[id].ext,
    open: (n) => openGameFile(id, n),
  });
  registerGpWindow(winType(id), { component: GameWindow, chrome: 'main', icon: () => id, menus, maximizable: false });
}
