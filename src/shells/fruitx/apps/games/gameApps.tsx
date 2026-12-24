// Fruit X hosts every game as an application in /Applications. A game never launches on its own:
// opening the app asks for one of its files, and only today's files in Tasks have anything to play.
import { lazy, Suspense, useMemo, type ComponentType } from 'react';
import { useFS, extOf, GAME_FILE_TYPES, type FsNode, type GameId } from '../../../../core/fs';
import { useSettings } from '../../../../core/settings';
import { useWM, type Win } from '../../../../wm/wm';
import { useUI } from '../../../../ui/ui';
import { registerApp } from '../lifecycle';
import { registerMenus, appMenu, windowMenu, helpMenu } from '../../../../menus/registry';
import { registerWindowType } from '../../windows/registry';
import { allGames } from '../../../../games/registry';
import { ticketOf } from '../../../../games/tickets';
import type { GameDef, GameHost, GameViewProps } from '../../../../games/types';
import type { MenuItem } from '../../../../menus/types';
import { openAboutApp } from '../about/aboutApp';
import { quitApp, launchApp, openNode } from '../../system/actions';
import { showAlert } from '../../system/alerts';
import { requestClose } from '../../windows/close';
import { displayName } from '../../desktop/FileIcon';

const TITLE_H = 22;
const winType = (id: GameId) => `game-${id}`;
const gameWins = (id: GameId) => useWM.getState().wins.filter((w) => w.type === winType(id));
const frontGame = (id: GameId) => gameWins(id).filter((w) => !w.minimized).sort((a, b) => b.z - a.z)[0];

/** The launch gate: pick one of the game's files. Starts in Tasks, where today's files arrive. */
export function chooseGameFile(id: GameId) {
  const t = GAME_FILE_TYPES[id];
  import('../../dialogs/fileDialogs').then((m) => m.showOpenDialog({
    app: id, title: `Open ${t.name} File`, folder: 'tasks',
    canChoose: (n) => n.kind === 'file' && extOf(n.name) === t.ext,
    onOpen: (n) => openGameFile(id, n),
  }));
}

/** Open a game file. Every copy of a day's file opens the same game, so one window per game and day. */
export function openGameFile(id: GameId, n: FsNode) {
  const ticket = ticketOf(n);
  if (!ticket || ticket.game !== id) {
    showAlert({ app: id, icon: 'caution', message: `The document “${n.name}” could not be opened.`, info: `It isn’t a ${GAME_FILE_TYPES[id].name} file, or it is damaged.`, buttons: [{ label: 'OK', kind: 'default' }] });
    return;
  }
  const ex = gameWins(id).find((w) => w.props.day === ticket.day);
  if (ex) { useWM.getState().focus(ex.id); if (ex.minimized) import('../../windows/minimize').then((m) => m.restoreWindow(ex.id)); return; }
  const g = allGames().find((x) => x.id === id)!;
  useWM.getState().open({
    type: winType(id), app: id, title: g.name, w: g.size.w, h: g.size.h + TITLE_H, center: true,
    resizable: false, noZoom: true, docId: n.id, props: { day: ticket.day, game: id }, remember: false,
  });
}

function hostFor(win: Win): GameHost {
  return {
    fileBrowser: 'Seeker',
    trashName: 'Trash',
    displayName: (n) => displayName(n),
    reveal: (id) => {
      const n = useFS.getState().nodes[id]; if (!n?.parent) return;
      import('../seeker/seekerApp').then((m) => m.openFolder(n.parent!, { newWindow: true, select: [id] }));
    },
    openFolder: (id) => openNode(id, { newWindow: true }),
    putBack: (id) => { useFS.getState().putBack([id]); },
    sounds: () => useSettings.getState().uiSounds,
    close: () => void requestClose(win.id),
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
  const key = useWM((s) => s.keyWin === win.id && !win.minimized && !s.hidden.includes(g.id)), over = useUI((s) => !!s.menuOpen || !!s.contextMenu || s.spotlight || !!s.quickLook || !!s.appSwitcher || s.alerts.length > 0);
  return (
    <div className="game-host" style={{ width: '100%', height: '100%' }}>
      <Suspense fallback={<div className="game-loading" />}>
        <View ticket={{ game: g.id, day: win.props.day }} host={host} winId={win.id} fileId={win.docId} front={key && !over} />
      </Suspense>
    </div>
  );
}

for (const g of allGames()) {
  const id = g.id;
  registerApp({
    id,
    launch: () => chooseGameFile(id),
    reopen: () => { if (!gameWins(id).length) chooseGameFile(id); },
    quit: () => Promise.resolve(true),
    canOpen: (n) => extOf(n.name) === GAME_FILE_TYPES[id].ext,
    openFile: (n) => openGameFile(id, n),
  });
  registerWindowType(winType(id), { component: GameWindow, chrome: 'titled', bottomBar: true, className: 'game-window' });
  registerMenus(id, () => [
    appMenu({ app: id, about: () => openAboutApp(id), quit: () => void quitApp(id) }),
    { id: 'file', title: 'File', items: () => [
      { label: 'Open…', shortcut: '⌘O', action: () => launchApp(id, () => chooseGameFile(id)) },
      { separator: true },
      ...(g.save ? [{ label: 'Save', shortcut: '⌘S', action: () => { const w = frontGame(id); if (w) g.save!.run(w.props.day, w.docId); }, enabled: () => { const w = frontGame(id); return !!w && g.save!.can(w.props.day); } } as MenuItem] : []),
      { label: 'Close Window', shortcut: '⌘W', action: () => { const w = gameWins(id).sort((a, b) => b.z - a.z)[0]; if (w) void requestClose(w.id); }, enabled: () => gameWins(id).some((w) => !w.minimized) },
    ] },
    windowMenu(id),
    helpMenu(id),
  ]);
}
