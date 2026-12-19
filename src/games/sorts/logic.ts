// Sorts: everything that touches the file system. No UI here, and nothing that knows which OS is running.
import { useFS, inTrash, type FsNode, type Nodes } from '../../core/fs';
import { parseDayKey, MONTHS } from '../../core/time';
import { seeded } from '../tickets';
import { useGameState, gameRecord } from '../state';
import type { TicketBadge } from '../types';
import { GROUPS, PER_GROUP, SLIPS, type SortsPuzzle } from './data';

export interface SortsRecord { unpacked?: boolean; gen?: number; rootId?: string; unpackedAt?: number }
export const RIBBONS = [
  { id: 'cinnabar', name: 'Cinnabar', color: '#c8452c', light: '#e2775c', dark: '#8f2b18' },
  { id: 'moss', name: 'Moss', color: '#6b7f35', light: '#93a75a', dark: '#46561f' },
  { id: 'ink', name: 'Ink', color: '#2c3a5c', light: '#52648f', dark: '#18223a' },
  { id: 'brass', name: 'Brass', color: '#b98a2e', light: '#dcb45a', dark: '#7f5c16' },
] as const;

const rec = (day: string) => gameRecord<SortsRecord>('sorts', day);
const pad = (n: number) => String(n).padStart(2, '0');

/** Which slip holds which item. Seeded by the day, so everyone's “Slip 07” says the same thing. */
export function slipOrder(day: string, puzzle: SortsPuzzle): { slip: number; group: number; text: string }[] {
  const items = puzzle.groups.flatMap((g, gi) => g.items.map((text) => ({ group: gi, text: text.trim() })));
  const rnd = seeded(`sorts:${day}:slips`);
  for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
  return items.map((it, i) => ({ slip: i + 1, ...it }));
}

export function dayLabel(day: string, number?: number): string {
  if (number) return `Day ${number}`;
  const d = parseDayKey(day);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}
export const folderName = (day: string, number?: number) => `Sorts for ${dayLabel(day, number)}`;
export const slipName = (n: number) => `Slip ${pad(n)}.txt`;

/** Makes the Sorts folder in Tasks: four group folders and sixteen loose slips. Returns the folder's id. */
export function unpackSorts(day: string, puzzle: SortsPuzzle, number?: number): string | null {
  const fs = useFS.getState();
  const gen = (rec(day).gen ?? 0) + 1;
  const tag = (role: string, key?: string) => ({ game: 'sorts' as const, day, role, key, gen });
  const r = fs.createFolder('tasks', folderName(day, number));
  if (!r.ok) return null;
  const root = r.ids![0];
  fs.setProps(root, { icon: 'sorts-folder', tag: tag('root') });
  for (let i = 0; i < GROUPS; i++) {
    const g = useFS.getState().createFolder(root, `Group ${i + 1}`);
    if (g.ok) useFS.getState().setProps(g.ids![0], { icon: `sorts-group-${i + 1}`, tag: tag('group', String(i + 1)) });
  }
  for (const s of slipOrder(day, puzzle)) useFS.getState().createFile(root, slipName(s.slip), `${s.text}\n`, { tag: tag('slip', pad(s.slip)) });
  useGameState.getState().patch('sorts', day, { unpacked: true, gen, rootId: root, unpackedAt: Date.now() });
  return root;
}

export interface SortsGroupScan { index: number; node?: FsNode; trashed: boolean; slips: FsNode[] }
export interface SortsScan {
  unpacked: boolean;
  root?: FsNode;
  rootTrashed: boolean;
  groups: SortsGroupScan[];
  /** Slips that aren't in a group folder (and aren't deleted). */
  loose: FsNode[];
  /** Slips in a group folder. */
  placed: number;
  /** Every group folder holds exactly four slips. A completion check, not a verdict. */
  complete: boolean;
  state: 'intro' | 'ready' | 'trashed' | 'missing';
}

/** Finds today's originals wherever the player moved them. Copies don't carry the hidden mark, so they never count. */
export function scanSorts(day: string, nodes: Nodes = useFS.getState().nodes): SortsScan {
  const r = rec(day);
  const groups: SortsGroupScan[] = Array.from({ length: GROUPS }, (_, i) => ({ index: i, trashed: false, slips: [] }));
  if (!r.unpacked) return { unpacked: false, rootTrashed: false, groups, loose: [], placed: 0, complete: false, state: 'intro' };
  let root: FsNode | undefined;
  const slips: FsNode[] = [];
  for (const k in nodes) {
    const n = nodes[k]; const t = n.tag;
    if (!t || t.game !== 'sorts' || t.day !== day || t.gen !== r.gen) continue;
    if (t.role === 'root') root = n;
    else if (t.role === 'group') { const i = Number(t.key) - 1; if (groups[i]) { groups[i].node = n; groups[i].trashed = inTrash(nodes, k); } }
    else if (t.role === 'slip' && !inTrash(nodes, k)) slips.push(n);
  }
  const loose: FsNode[] = [];
  let placed = 0;
  for (const s of slips) {
    const p = s.parent ? nodes[s.parent] : undefined;
    const g = p?.tag?.game === 'sorts' && p.tag.day === day && p.tag.gen === r.gen && p.tag.role === 'group' ? groups[Number(p.tag.key) - 1] : undefined;
    if (g && !g.trashed) { g.slips.push(s); placed++; } else loose.push(s);
  }
  for (const g of groups) g.slips.sort((a, b) => a.name.localeCompare(b.name));
  loose.sort((a, b) => a.name.localeCompare(b.name));
  const rootTrashed = !!root && inTrash(nodes, root.id);
  const anyGroupAlive = groups.some((g) => g.node && !g.trashed);
  const state = rootTrashed ? 'trashed' : !root && !anyGroupAlive ? 'missing' : 'ready';
  const complete = groups.every((g) => g.node && !g.trashed && g.slips.length === PER_GROUP);
  return { unpacked: true, root, rootTrashed, groups, loose, placed, complete, state };
}

export function sortsBadge(day: string, nodes: Nodes): TicketBadge {
  const s = scanSorts(day, nodes);
  if (!s.unpacked) return { kind: 'none' };
  if (s.complete) return { kind: 'done' };
  return { kind: 'progress', value: Math.min(1, s.placed / SLIPS) };
}
