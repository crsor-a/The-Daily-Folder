// Every installed game. Shells read this to install the programs, open game files and draw badges.
import { GAME_FILE_TYPES, GAME_IDS, type FsNode, type GameId, type Nodes } from '../core/fs';
import type { GameDef, TicketBadge } from './types';
import { ticketOf } from './tickets';
import { sortsBadge } from './sorts/logic';
import { chesserBadge, canSave, saveChesser } from './chesser/logic';
import { autocompleteBadge, canSave as acCanSave, saveAutocomplete } from './autocomplete/logic';
import { pretensesBadge, canSave as prCanSave, savePretenses } from './pretenses/logic';
import { crawfordBadge, canSave as cfCanSave, saveCrawford } from './crawford/logic';
import { gavelBadge, canSave as gvCanSave, saveGavel } from './gavel/logic';
import { flybyBadge, canSave as fbCanSave, saveFlyby } from './flyby/logic';

export const GAMES: Record<GameId, GameDef> = {
  sorts: {
    id: 'sorts', name: GAME_FILE_TYPES.sorts.name, cls: 'puzzle', size: { w: 540, h: 640 },
    badge: (_f, day, nodes) => sortsBadge(day, nodes),
    view: () => import('./sorts/SortsView'),
  },
  chesser: {
    id: 'chesser', name: GAME_FILE_TYPES.chesser.name, cls: 'puzzle', size: { w: 520, h: 680 },
    badge: chesserBadge,
    save: { can: canSave, run: saveChesser },
    view: () => import('./chesser/ChesserView'),
  },
  autocomplete: {
    id: 'autocomplete', name: GAME_FILE_TYPES.autocomplete.name, cls: 'puzzle', size: { w: 780, h: 560 },
    badge: autocompleteBadge,
    save: { can: acCanSave, run: saveAutocomplete },
    view: () => import('./autocomplete/AutocompleteView'),
  },
  pretenses: {
    id: 'pretenses', name: GAME_FILE_TYPES.pretenses.name, cls: 'puzzle', size: { w: 920, h: 610 },
    badge: pretensesBadge,
    save: { can: prCanSave, run: savePretenses },
    view: () => import('./pretenses/PretensesView'),
  },
  crawford: {
    id: 'crawford', name: GAME_FILE_TYPES.crawford.name, cls: 'graphical', size: { w: 1060, h: 640 },
    badge: crawfordBadge,
    save: { can: cfCanSave, run: saveCrawford },
    view: () => import('./crawford/CrawfordView'),
  },
  gavel: {
    id: 'gavel', name: GAME_FILE_TYPES.gavel.name, cls: 'graphical', size: { w: 1060, h: 640 },
    badge: gavelBadge,
    save: { can: gvCanSave, run: saveGavel },
    view: () => import('./gavel/GavelView'),
  },
  flyby: {
    id: 'flyby', name: GAME_FILE_TYPES.flyby.name, cls: 'graphical', size: { w: 1060, h: 640 },
    badge: flybyBadge,
    save: { can: fbCanSave, run: saveFlyby },
    view: () => import('./flyby/FlybyView'),
  },
};
export const gameDef = (id: GameId) => GAMES[id];
/** Games players can have. One that is built but held back (see release.ts) isn't among them. */
export const allGames = () => GAME_IDS.map((id) => GAMES[id]);

/** The corner badge for a game file, or null if the node isn't one. */
export function ticketBadge(n: FsNode | undefined, nodes: Nodes): TicketBadge | null {
  const t = ticketOf(n);
  return t && n ? GAMES[t.game].badge(n, t.day, nodes) : null;
}
