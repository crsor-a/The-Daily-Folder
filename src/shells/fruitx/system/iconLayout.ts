import { kindLabel, nodeSize, type FsNode, type Nodes } from '../../../core/fs';
import type { IconViewOptions, ArrangeBy } from '../../../core/settings';

export interface Pt { x: number; y: number }
export function cellSize(o: IconViewOptions) {
  if (o.labelPos === 'right') return { w: o.iconSize + 170, h: Math.max(o.iconSize + 10, 40) + o.gridSpacing * 0.3 };
  return { w: Math.max(o.iconSize + 26, 76) + o.gridSpacing * 0.5, h: o.iconSize + 34 + (o.showInfo ? 14 : 0) + o.gridSpacing * 0.25 };
}

export function sortNodes(list: FsNode[], by: ArrangeBy | 'name', nodes: Nodes): FsNode[] {
  const byName = (a: FsNode, b: FsNode) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  const arr = [...list];
  switch (by) {
    case 'kind': return arr.sort((a, b) => kindLabel(a).localeCompare(kindLabel(b)) || byName(a, b));
    case 'modified': return arr.sort((a, b) => b.modified - a.modified || byName(a, b));
    case 'created': return arr.sort((a, b) => b.created - a.created || byName(a, b));
    case 'size': return arr.sort((a, b) => nodeSize(nodes, b.id) - nodeSize(nodes, a.id) || byName(a, b));
    case 'label': return arr.sort((a, b) => (a.label || 99) - (b.label || 99) || byName(a, b));
    default: return arr.sort(byName);
  }
}

/**
 * Compute icon positions inside an area. `fromRight` fills columns top-to-bottom starting at the right edge
 * (the desktop); otherwise rows fill left-to-right (Seeker windows).
 */
export function layoutIcons(list: FsNode[], o: IconViewOptions, area: { w: number; h: number }, nodes: Nodes, fromRight = false, pinned: Record<string, Pt | undefined> = {}): Record<string, Pt> {
  const cell = cellSize(o); const pad = fromRight ? 12 : 10;
  const cols = Math.max(1, Math.floor((area.w - pad) / cell.w));
  const rows = Math.max(1, Math.floor((area.h - pad) / cell.h));
  const slot = (i: number): Pt => {
    if (fromRight) { const c = Math.floor(i / rows), r = i % rows; return { x: area.w - pad - (c + 1) * cell.w, y: pad + r * cell.h }; }
    const r = Math.floor(i / cols), c = i % cols; return { x: pad + c * cell.w, y: pad + r * cell.h };
  };
  const out: Record<string, Pt> = {};
  const sorted = o.arrange !== 'none' && o.arrange !== 'grid';
  if (sorted) {
    sortNodes(list, o.arrange, nodes).forEach((n, i) => { out[n.id] = slot(i); });
    return out;
  }
  const taken = new Set<string>();
  const keyOf = (p: Pt) => `${Math.round(p.x / cell.w)}:${Math.round(p.y / cell.h)}`;
  const snap = (p: Pt): Pt => {
    if (fromRight) {
      const c = Math.max(0, Math.round((area.w - pad - cell.w - p.x) / cell.w)); const r = Math.max(0, Math.round((p.y - pad) / cell.h));
      return { x: area.w - pad - (c + 1) * cell.w, y: pad + r * cell.h };
    }
    const c = Math.max(0, Math.round((p.x - pad) / cell.w)); const r = Math.max(0, Math.round((p.y - pad) / cell.h));
    return { x: pad + c * cell.w, y: pad + r * cell.h };
  };
  const placed: FsNode[] = []; const loose: FsNode[] = [];
  for (const n of list) ((pinned[n.id] ?? n.pos) ? placed : loose).push(n);
  for (const n of placed) {
    let p = (pinned[n.id] ?? n.pos)!;
    if (o.arrange === 'grid') p = snap(p);
    // keep icons inside the visible area
    p = { x: Math.max(0, Math.min(p.x, Math.max(0, area.w - cell.w))), y: Math.max(0, Math.min(p.y, Math.max(0, area.h - cell.h))) };
    out[n.id] = p; taken.add(keyOf(snap(p)));
  }
  let i = 0;
  for (const n of sortNodes(loose, 'name', nodes)) {
    let p = slot(i++);
    while (taken.has(keyOf(p)) && i < 5000) p = slot(i++);
    out[n.id] = p; taken.add(keyOf(p));
  }
  return out;
}

export function cleanUp(list: FsNode[], o: IconViewOptions, area: { w: number; h: number }, nodes: Nodes, fromRight: boolean, by?: ArrangeBy): Record<string, Pt> {
  if (by) return layoutIcons(list, { ...o, arrange: by }, area, nodes, fromRight);
  return layoutIcons(list, { ...o, arrange: 'grid' }, area, nodes, fromRight);
}

export function rectsIntersect(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
