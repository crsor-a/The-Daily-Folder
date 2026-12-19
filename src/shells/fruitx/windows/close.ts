import { useWM } from '../../../wm/wm';
import { windowType } from './registry';

/** Close a window, giving its type a chance to refuse (e.g. unsaved InText documents). ⌥ closes all of the app's windows. */
export async function requestClose(id: string, all = false): Promise<boolean> {
  const st = useWM.getState(); const win = st.wins.find((w) => w.id === id); if (!win) return true;
  if (all) {
    const same = st.wins.filter((w) => w.app === win.app && !w.panel && w.type === win.type);
    for (const w of same) if (!(await requestClose(w.id))) return false;
    return true;
  }
  const def = windowType(win.type);
  if (def?.onClose) {
    const ok = await def.onClose(win);
    if (!ok) return false;
  }
  useWM.getState().destroy(id);
  return true;
}
