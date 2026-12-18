// Pointer-driven drag and drop of file icons between the desktop, Seeker windows, the sidebar and the Dock.
import type { ReactNode } from 'react';
import { useUI, type DragItem } from '../../../ui/ui';
import { useFS, canModifyFolder, isTextNode } from '../../../core/fs';
import { toScreen } from '../screen';
import { moveItems, trashItems } from './fileops';
import { openFile } from './actions';
import { playAlert } from '../../../core/sound';

export interface DragStartOpts {
  ids: string[];
  source: string;              // e.g. 'desktop' or a window id
  sourceFolder: string;
  icon: (id: string) => ReactNode;
  /** element rects of the dragged icons (screen coords) to keep the formation */
  origins?: Record<string, { x: number; y: number }>;
  /** Called when dropped back into the same folder of the same view: reposition. */
  onDropSame?: (delta: { dx: number; dy: number }, at: { x: number; y: number }) => void;
  /** Optional: drop onto this view's background in a different folder needs positions. */
  positionsFor?: (dest: string, at: { x: number; y: number }) => Record<string, { x: number; y: number }> | undefined;
}

function targetAt(x: number, y: number): { key: string; el: HTMLElement } | null {
  const el = document.elementFromPoint(x, y) as HTMLElement | null;
  const t = el?.closest('[data-drop]') as HTMLElement | null;
  return t ? { key: t.dataset.drop!, el: t } : null;
}

export function beginDrag(e: PointerEvent | React.PointerEvent, o: DragStartOpts) {
  const start = { x: e.clientX, y: e.clientY };
  const startS = toScreen(e.clientX, e.clientY);
  let dragging = false;
  const nodes = useFS.getState().nodes;
  const items: DragItem[] = o.ids.filter((id) => nodes[id]).map((id) => ({ id, name: nodes[id].name, icon: o.icon(id) }));
  const offsets = o.ids.map((id) => {
    const p = o.origins?.[id];
    return p ? { dx: p.x - startS.x, dy: p.y - startS.y } : { dx: -32, dy: -32 };
  });
  const readonlySource = !canModifyFolder(nodes, o.sourceFolder) && o.sourceFolder !== 'trash';

  const move = (ev: PointerEvent) => {
    if (!dragging) {
      if (Math.abs(ev.clientX - start.x) + Math.abs(ev.clientY - start.y) < 5) return;
      dragging = true;
      document.documentElement.classList.add('dragging-files');
    }
    const p = toScreen(ev.clientX, ev.clientY);
    const t = targetAt(ev.clientX, ev.clientY);
    let key = t?.key ?? null;
    // can't drop a folder onto itself
    if (key && key.startsWith('folder:') && o.ids.includes(key.slice(7))) key = null;
    useUI.getState().set({ drag: { items, x: p.x, y: p.y, copy: ev.altKey || readonlySource, source: o.source, offsets, target: key } });
  };
  const up = async (ev: PointerEvent) => {
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
    document.documentElement.classList.remove('dragging-files');
    if (!dragging) return;
    const st = useUI.getState().drag;
    useUI.getState().set({ drag: null });
    if (!st) return;
    const p = toScreen(ev.clientX, ev.clientY);
    const key = st.target;
    if (!key) return;
    const copy = ev.altKey || readonlySource;
    if (key === 'trash') {
      if (readonlySource) { playAlert(); return; }
      await trashItems(o.ids); return;
    }
    if (key.startsWith('app:')) {
      const app = key.slice(4);
      if (app === 'intext') {
        const files = o.ids.map((id) => useFS.getState().nodes[id]).filter((n) => n && isTextNode(n));
        if (!files.length) { playAlert(); return; }
        files.forEach((n) => openFile(n!, 'intext'));
      } else playAlert();
      return;
    }
    if (key.startsWith('folder:') || key.startsWith('view:')) {
      const [kind, rest] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
      const [dest, viewId] = rest.split('|');
      if (kind === 'view' && dest === o.sourceFolder && viewId === o.source && !copy) {
        o.onDropSame?.({ dx: p.x - startS.x, dy: p.y - startS.y }, p);
        return;
      }
      if (dest === o.sourceFolder && !copy) return;
      const positions = kind === 'view' ? viewPositions(viewId, dest, o.ids, p, offsets) : undefined;
      await moveItems(o.ids, dest, { copy, positions });
    }
  };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
}

// Views that support free icon placement register a function that maps a drop point to icon positions.
const viewPlacers: Record<string, (dest: string, ids: string[], at: { x: number; y: number }, offsets: { dx: number; dy: number }[]) => Record<string, { x: number; y: number }> | undefined> = {};
export function registerPlacer(viewId: string, fn: typeof viewPlacers[string]) { viewPlacers[viewId] = fn; return () => { delete viewPlacers[viewId]; }; }
function viewPositions(viewId: string, dest: string, ids: string[], at: { x: number; y: number }, offsets: { dx: number; dy: number }[]) {
  return viewPlacers[viewId]?.(dest, ids, at, offsets);
}

export function useDropClass(key: string) {
  return useUI((s) => (s.drag?.target === key ? 'drop-target' : ''));
}
