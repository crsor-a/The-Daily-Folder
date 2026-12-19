// Global keyboard: menu shortcuts for the active app, Spotlight, Force Quit, the app switcher and ⌥ tracking.
import { activeMenuDefs } from '../../../menus/registry';
import { findShortcut, isEnabled, cmdDown, eventKey, IS_MAC } from '../../../menus/shortcuts';
import { useUI } from '../../../ui/ui';
import { useSession } from '../session/session';
import { useWM } from '../../../wm/wm';
import { launchApp } from './actions';

let installed = false;
const TEXT_EDIT_KEYS = new Set(['a', 'c', 'v', 'x', 'z']);

function editable(el: Element | null) {
  if (!el) return false;
  const h = el as HTMLElement;
  return h.tagName === 'INPUT' || h.tagName === 'TEXTAREA' || h.isContentEditable;
}

export function flashMenu(id: string) {
  useUI.getState().set({ menuFlash: id });
  window.setTimeout(() => { if (useUI.getState().menuFlash === id) useUI.getState().set({ menuFlash: null }); }, 140);
}

export function installKeyboard() {
  if (installed) return; installed = true;
  window.addEventListener('keydown', (e) => {
    const ui = useUI.getState();
    if (e.key === 'Alt') ui.set({ optionKey: true });
    if (useSession.getState().phase !== 'desktop') return;
    if (ui.menuOpen || ui.contextMenu) return; // menus own the keyboard
    const cmd = cmdDown(e);
    const k = eventKey(e);
    // Spotlight: ⌘Space (full screen) or ⌥Space anywhere
    if ((cmd && k === ' ' && !e.altKey) || (e.altKey && !cmd && k === ' ')) { e.preventDefault(); ui.set({ spotlight: !ui.spotlight }); return; }
    if (ui.alerts.length) return;
    // ⌘Tab app switcher (only reaches the page in full screen with keyboard lock)
    if (cmd && k === 'tab') {
      e.preventDefault();
      const running = useWM.getState().running;
      const cur = ui.appSwitcher?.index ?? 0;
      ui.set({ appSwitcher: { index: (cur + (e.shiftKey ? -1 : 1) + running.length) % running.length } });
      return;
    }
    if (!cmd && !e.altKey && !(IS_MAC && e.ctrlKey)) return;
    const inText = editable(document.activeElement);
    if (inText && cmd && !e.altKey && TEXT_EDIT_KEYS.has(k) && !document.activeElement?.closest('[data-own-edit-keys]')) {
      flashMenu('edit');
      return; // native text editing
    }
    const hit = findShortcut(activeMenuDefs(), e);
    if (hit) {
      e.preventDefault(); e.stopPropagation();
      if (!isEnabled(hit.item)) { flashMenu(hit.def.id); return; }
      flashMenu(hit.def.id);
      hit.item.action?.();
    }
  }, true);
  window.addEventListener('keyup', (e) => {
    const ui = useUI.getState();
    if (e.key === 'Alt') ui.set({ optionKey: false });
    if ((e.key === 'Meta' || e.key === 'Control') && ui.appSwitcher) {
      const app = useWM.getState().running[ui.appSwitcher.index];
      ui.set({ appSwitcher: null });
      if (app) launchApp(app as any);
    }
  }, true);
  window.addEventListener('blur', () => useUI.getState().set({ optionKey: false }));
}
