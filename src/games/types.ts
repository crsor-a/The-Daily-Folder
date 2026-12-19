// The game contract. A game is OS-neutral: it only touches the shared file system, its own saved
// state and the day's puzzle data. Each shell hosts it in a window and hands it a GameHost.
import type { ComponentType } from 'react';
import type { FsNode, GameId, Nodes } from '../core/fs';
import type { SortsPuzzle } from './sorts/data';

/** Internal blueprint the game was built to (never shown to players). */
export type GameClass = '3d' | 'graphical' | 'puzzle';

/** Puzzle data for each game in a day file (`games` field). */
export interface DayGames { sorts?: SortsPuzzle }

/** What a game's file shows in the corner of its icon. Progress counts how far, never how well. */
export type TicketBadge = { kind: 'none' } | { kind: 'progress'; value: number } | { kind: 'done' };

/** A game file: names which game and which day it belongs to. Every copy opens the same game. */
export interface Ticket { game: GameId; day: string }

/** What the shell running the game provides. The game never asks which OS it's on. */
export interface GameHost {
  /** The file browser's name, for button labels ("Seeker", "Pane Explorer"). */
  fileBrowser: string;
  /** The deleted-items folder's name ("Trash", "Recycle Bin"). */
  trashName: string;
  /** How this computer names a file or folder. */
  displayName(n: FsNode): string;
  /** Open the folder holding an item and select it. */
  reveal(id: string): void;
  /** Open a folder. */
  openFolder(id: string): void;
  /** Take an item out of the Trash / Recycle Bin. */
  putBack(id: string): void;
  /** Whether interface sounds are on. */
  sounds(): boolean;
  /** Close the game's window. */
  close(): void;
}

export interface GameViewProps { ticket: Ticket; host: GameHost; winId: string }

export interface GameDef {
  id: GameId;
  name: string;
  cls: GameClass;
  /** Inner size of the game area, in CSS pixels. */
  size: { w: number; h: number };
  /** Badge for this game's file on a given day. */
  badge(day: string, nodes: Nodes): TicketBadge;
  /** The game's window contents, loaded only when it's opened. */
  view: () => Promise<{ default: ComponentType<GameViewProps> }>;
}
