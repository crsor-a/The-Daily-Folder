// Every installed game. Shells read this to install the programs, open game files and draw badges.
import { GAME_FILE_TYPES, type FsNode, type GameId, type Nodes } from '../core/fs';
import type { GameDef, TicketBadge } from './types';
import { ticketOf } from './tickets';
import { sortsBadge } from './sorts/logic';

export const GAMES: Record<GameId, GameDef> = {
  sorts: {
    id: 'sorts', name: GAME_FILE_TYPES.sorts.name, cls: 'puzzle', size: { w: 540, h: 640 },
    badge: sortsBadge,
    view: () => import('./sorts/SortsView'),
  },
};
export const gameDef = (id: GameId) => GAMES[id];
export const allGames = () => Object.values(GAMES);

/** The corner badge for a game file, or null if the node isn't one. */
export function ticketBadge(n: FsNode | undefined, nodes: Nodes): TicketBadge | null {
  const t = ticketOf(n);
  return t ? GAMES[t.game].badge(t.day, nodes) : null;
}
