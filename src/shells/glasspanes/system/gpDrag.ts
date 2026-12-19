// Drag and drop for GlassPanes: left-drag moves (Ctrl copies, across drives/read-only copies), right-drag asks.
import type { ReactNode } from 'react';
import { useUI, type DragItem } from '../../../ui/ui';
import { useFS, canModifyFolder } from '../../../core/fs';
import { toScreen } from '../../fruitx/screen';
import { gpTransfer, gpMakeShortcuts, gpDelete } from './gpFileOps';
import { gpOpenFile } from './gpActions';
import { gpSound } from '../gpSound';

export interface GpDragOpts {
  ids: string[]; source: string; sourceFolder: string; icon: (id: string) => ReactNode;
  origins?: Record<string, { x: number; y: number }>;
  onDropSame?: (d: { dx: number; dy: number }, at: { x: number; y: number }) => void;
  positionsFor?: (dest: string, at: { x: number; y: number }, offsets: { dx: number; dy: number }[]) => Record<string, { x: number; y: number }> | undefined;
}
function targetAt(x: number, y: number) { const el = document.elementFromPoint(x, y) as HTMLElement | null; return (el?.closest('[data-drop]') as HTMLElement | null)?.dataset.drop ?? null; }

export function gpBeginDrag(e: React.PointerEvent, o: GpDragOpts) {
  const right = e.button === 2;
  const start = { x: e.clientX, y: e.clientY }; const s0 = toScreen(e.clientX, e.clientY);
  let dragging = false;
  const nodes = useFS.getState().nodes;
  const items: DragItem[] = o.ids.filter((id) => nodes[id]).map((id) => ({ id, name: nodes[id].name, icon: o.icon(id) }));
  const offsets = o.ids.map((id) => { const p = o.origins?.[id]; return p ? { dx: p.x - s0.x, dy: p.y - s0.y } : { dx: -24, dy: -24 }; });
  const readonlySrc = !canModifyFolder(nodes, o.sourceFolder) && o.sourceFolder !== 'trash';
  const mv = (ev: PointerEvent) => {
    if (!dragging) { if (Math.abs(ev.clientX - start.x) + Math.abs(ev.clientY - start.y) < 5) return; dragging = true; }
    const p = toScreen(ev.clientX, ev.clientY);
    let key = targetAt(ev.clientX, ev.clientY);
    if (key?.startsWith('folder:') && o.ids.includes(key.slice(7))) key = null;
    useUI.getState().set({ drag: { items, x: p.x, y: p.y, copy: ev.ctrlKey || readonlySrc, source: o.source, offsets, target: key } });
  };
  const up = async (ev: PointerEvent) => {
    window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
    if (!dragging) return;
    const st = useUI.getState().drag; useUI.getState().set({ drag: null });
    const key = st?.target; if (!key) return;
    const p = toScreen(ev.clientX, ev.clientY);
    let dest: string | null = null; let viewId: string | null = null;
    if (key === 'trash') dest = 'trash';
    else if (key.startsWith('folder:')) dest = key.slice(7);
    else if (key.startsWith('view:')) { const [d, v] = key.slice(5).split('|'); dest = d; viewId = v; }
    else if (key === 'prog:scratchpad') { o.ids.forEach((id) => { const n = useFS.getState().nodes[id]; if (n?.kind === 'file') gpOpenFile(n, 'scratchpad'); }); return; }
    if (!dest) return;
    const same = dest === o.sourceFolder && viewId === o.source;
    let mode: 'move' | 'copy' | 'shortcut' = ev.ctrlKey || readonlySrc ? 'copy' : 'move';
    if (ev.altKey || (ev.ctrlKey && ev.shiftKey)) mode = 'shortcut';
    if (right) {
      const choice = await new Promise<string>((res) => {
        useUI.getState().set({ contextMenu: { x: p.x, y: p.y, onClose: () => res('cancel'), items: [
          { label: '&Copy Here', action: () => res('copy') },
          { label: '&Move Here', action: () => res('move'), enabled: () => !readonlySrc && dest !== 'trash' },
          { label: 'Create &Shortcuts Here', action: () => res('shortcut'), enabled: () => dest !== 'trash' },
          { separator: true },
          { label: 'Cancel', action: () => res('cancel') },
        ] } });
      });
      if (choice === 'cancel') return;
      mode = choice as typeof mode;
    }
    if (dest === 'trash') { if (readonlySrc) { gpSound('critical'); return; } await gpDelete(o.ids); return; }
    if (same && mode === 'move') { o.onDropSame?.({ dx: p.x - s0.x, dy: p.y - s0.y }, p); return; }
    if (mode === 'shortcut') { await gpMakeShortcuts(o.ids, dest); return; }
    const positions = viewId ? o.positionsFor?.(dest, p, offsets) ?? placers[viewId]?.(dest, o.ids, p, offsets) : undefined;
    await gpTransfer(o.ids, dest, mode === 'copy', positions);
  };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
}
const placers: Record<string, (dest: string, ids: string[], at: { x: number; y: number }, offsets: { dx: number; dy: number }[]) => Record<string, { x: number; y: number }> | undefined> = {};
export function registerGpPlacer(viewId: string, fn: typeof placers[string]) { placers[viewId] = fn; return () => { delete placers[viewId]; }; }
