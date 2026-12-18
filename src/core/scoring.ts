// Scoring runner. Game modes are plugins: each reads the submitted folders and returns a result.
// No modes ship during the alpha, so a submission records the files and the day without a score.
import type { Nodes, FsNode } from './fs';
import { childrenOf, pathOf, nodeSize } from './fs';
import type { ModeResult, DayRecord } from './history';

export interface Submission { tasks: FsNode[]; finished: FsNode[]; nodes: Nodes; date: string }
export interface Mode { id: string; label: string; score(s: Submission): ModeResult | null }
const modes: Mode[] = [];
export function registerMode(m: Mode) { modes.push(m); }
export function registeredModes() { return [...modes]; }

function walk(nodes: Nodes, id: string, out: FsNode[] = []): FsNode[] {
  for (const c of childrenOf(nodes, id)) { out.push(c); if (c.kind === 'folder') walk(nodes, c.id, out); }
  return out;
}

export function scoreSubmission(nodes: Nodes, date: string, os: DayRecord['os']): DayRecord {
  const tasks = walk(nodes, 'tasks'); const finished = walk(nodes, 'finished');
  const sub: Submission = { tasks, finished, nodes, date };
  const results = modes.map((m) => m.score(sub)).filter(Boolean) as ModeResult[];
  const score = results.length ? Math.round(results.reduce((a, r) => a + (r.max ? r.score / r.max : 0), 0) / results.length * 100) : null;
  const files = [...tasks, ...finished].filter((n) => n.kind !== 'folder').map((n) => ({ path: pathOf(nodes, n.id), name: n.name, size: nodeSize(nodes, n.id) }));
  const grid = results.length ? results.map((r) => r.emoji).join('') : '📁'.repeat(Math.min(5, Math.max(1, files.length)));
  return { date, os, submittedAt: Date.now(), files, results, score, grid };
}
