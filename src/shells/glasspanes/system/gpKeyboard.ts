import { useWM, keyWindow } from '../../../wm/wm';
import { useUI } from '../../../ui/ui';
import { useGpUI } from '../gpUI';
import { gpWindowType } from '../windows/gpRegistry';
import { useGpMenu } from '../windows/GpWindow';
import { gpMatches, isGpShortcut } from './gpShortcut';
import { flatten, isEnabled } from '../../../menus/shortcuts';
import { accessKey } from '../../../menus/MenuList';
import { gpClose } from '../windows/gpWindows';
import type { MenuDef } from '../../../menus/types';

let installed = false; let altAlone = false;
const editable = (el: Element | null) => !!el && ((el as HTMLElement).tagName === 'INPUT' || (el as HTMLElement).tagName === 'TEXTAREA' || (el as HTMLElement).isContentEditable);
function keyMenus(): { winId: string; defs: MenuDef[] } | null {
  const w = keyWindow(); if (!w) return null;
  const defs = gpWindowType(w.type)?.menus?.(w) ?? [];
  return { winId: w.id, defs };
}
export const gpGlobal: { onDesktopKey?: (e: KeyboardEvent) => boolean } = {};

export function installGpKeyboard() {
  if (installed) return; installed = true;
  window.addEventListener('keydown', (e) => {
    const g = useGpUI.getState();
    if (!document.querySelector('.gp')) return;
    if (g.phase !== 'desktop') return;
    if (e.key === 'Alt') { altAlone = true; g.set({ showAccess: true }); return; }
    altAlone = false;
    if (useUI.getState().alerts.length || g.modals.length || g.fade) return;
    if (useUI.getState().contextMenu || useGpMenu.getState().open) return;
    const ctrl = e.ctrlKey || e.metaKey;
    // Start menu
    if (ctrl && e.shiftKey && e.key === 'Escape') { e.preventDefault(); import('../apps/taskmgr/taskmgr').then((m) => m.openTaskManager()); return; }
    if (ctrl && e.key === 'Escape') { e.preventDefault(); g.set({ startOpen: !g.startOpen }); return; }
    if (e.altKey && e.key === 'F4') { e.preventDefault(); const w = keyWindow(); if (w) void gpClose(w.id); else g.set({ fade: 'turnoff' }); return; }
    if (e.altKey && e.code === 'Space') { e.preventDefault(); window.dispatchEvent(new Event('gp-sysmenu')); return; }
    if (e.altKey && e.key === 'Tab') { e.preventDefault(); const n = visibleWins().length; if (n) g.set({ switcher: { index: ((g.switcher?.index ?? 0) + (e.shiftKey ? -1 : 1) + n) % n } }); return; }
    if (e.metaKey && !e.ctrlKey && /^[edr]$/i.test(e.key)) {
      e.preventDefault();
      const k = e.key.toLowerCase();
      if (k === 'e') import('./gpActions').then((m) => m.gpOpenNode('mycomputer', { newWindow: true }));
      if (k === 'r') import('../dialogs/run').then((m) => m.openRun());
      if (k === 'd') import('../taskbar/Taskbar').then((m) => m.showDesktop());
      return;
    }
    if (e.key === 'F10' && !e.shiftKey) { const km = keyMenus(); if (km?.defs.length) { e.preventDefault(); useGpMenu.getState().set({ winId: km.winId, menuId: km.defs[0].id, kbd: true }); } return; }
    // Alt+letter opens the menu with that access key
    if (e.altKey && !ctrl && e.key.length === 1) {
      const km = keyMenus(); const d = km?.defs.find((x) => accessKey(x.title) === e.key.toLowerCase());
      if (km && d) { e.preventDefault(); useGpMenu.getState().set({ winId: km.winId, menuId: d.id, kbd: true }); return; }
    }
    const inText = editable(document.activeElement);
    const km = keyMenus();
    if (km) {
      for (const d of km.defs) for (const { item } of flatten(d.items())) {
        if (!item.shortcut || !item.action || !isGpShortcut(item.shortcut)) continue;
        if (!gpMatches(e, item.shortcut)) continue;
        const plainKey = !ctrl && !e.altKey && !/^F\d/.test(e.key);
        if (inText && (plainKey || (ctrl && /^[acvxz]$/i.test(e.key) && !document.activeElement?.closest('[data-own-edit-keys]')))) return; // let the field edit
        e.preventDefault(); e.stopPropagation();
        if (isEnabled(item)) item.action();
        return;
      }
    } else if (!inText && gpGlobal.onDesktopKey?.(e)) { e.preventDefault(); }
    if (e.key === 'F5' || (ctrl && /^[rwnt]$/i.test(e.key) && !inText)) e.preventDefault(); // never reload or open real browser tabs
  }, true);
  window.addEventListener('keyup', (e) => {
    const g = useGpUI.getState();
    if (!document.querySelector('.gp')) return;
    if (e.key === 'Alt') {
      g.set({ showAccess: false });
      if (g.switcher) { const w = visibleWins()[g.switcher.index]; g.set({ switcher: null }); if (w) { if (w.minimized) useWM.getState().minimize(w.id, false); useWM.getState().focus(w.id); } return; }
      if (altAlone && g.phase === 'desktop') { const km = keyMenus(); if (km?.defs.length) useGpMenu.getState().set(useGpMenu.getState().open ? null : { winId: km.winId, menuId: km.defs[0].id, kbd: true }); }
      altAlone = false;
    }
    if (e.key === 'Meta' && g.phase === 'desktop' && !e.ctrlKey) g.set({ startOpen: !g.startOpen });
  }, true);
  window.addEventListener('blur', () => useGpUI.getState().set({ showAccess: false }));
}
export function visibleWins() { return [...useWM.getState().wins].filter((w) => w.app !== 'system' || true).sort((a, b) => b.z - a.z); }
