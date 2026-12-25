// The game contract. A game is OS-neutral: it only touches the shared file system, its own saved
// state and the day's puzzle data. Each shell hosts it in a window and hands it a GameHost.
import type { ComponentType } from 'react';
import type { FsNode, GameId, Nodes } from '../core/fs';
import type { SortsPuzzle } from './sorts/data';
import type { ChesserPuzzle } from './chesser/data';
import type { AutocompletePuzzle } from './autocomplete/data';
import type { PretensesPuzzle } from './pretenses/data';
import type { CrawfordPuzzle } from './crawford/data';
import type { GavelCase } from './gavel/data';
import type { FlybyDay } from './flyby/data';

/** Internal blueprint the game was built to (never shown to players). */
export type GameClass = '3d' | 'graphical' | 'puzzle';

/** Puzzle data for each game in a day file (`games` field). */
export interface DayGames { sorts?: SortsPuzzle; chesser?: ChesserPuzzle; autocomplete?: AutocompletePuzzle; pretenses?: PretensesPuzzle; crawford?: CrawfordPuzzle; gavel?: GavelCase; flyby?: FlybyDay }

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

/** `fileId` is the game file the window was opened from (where Save writes, for games that save). */
export interface GameViewProps {
  ticket: Ticket; host: GameHost; winId: string; fileId?: string;
  /** Whether the player is really in this window: it's the front one, and no menu, message or search is open over it. Left out on a page of its own, where it always is. */
  front?: boolean;
}

export interface GameDef {
  id: GameId;
  name: string;
  cls: GameClass;
  /** Inner size of the game area, in CSS pixels. */
  size: { w: number; h: number };
  /** Badge for one of this game's files (its day is `day`). */
  badge(file: FsNode, day: string, nodes: Nodes): TicketBadge;
  /** Games with an end state are saved into their own file (File ▸ Save). Sorts has no Save. */
  save?: {
    /** Whether File ▸ Save can run now (greyed otherwise). */
    can(day: string): boolean;
    /** Write the result into the game file. Returns the file's id. */
    run(day: string, fileId: string | undefined): string | null;
  };
  /** The game's window contents, loaded only when it's opened. */
  view: () => Promise<{ default: ComponentType<GameViewProps> }>;
}
