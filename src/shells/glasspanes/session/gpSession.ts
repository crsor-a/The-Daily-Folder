import { useGpUI } from '../gpUI';
import { useWM, type ProgId } from '../../../wm/wm';
import { useUI } from '../../../ui/ui';
import { useSettings } from '../../../core/settings';
import { useDay, DEFAULT_NOTIFICATION } from '../../../core/day';
import { useFS } from '../../../core/fs';
import { seedGameFiles } from '../../../games/seed';
import { useOS } from '../../../core/os';
import { dayKey, msUntilMidnight } from '../../../core/time';
import { store } from '../../../core/storage';
import { gpSound, preloadGpStartup } from '../gpSound';
import { gpQuit } from '../windows/gpWindows';
import { enterFullscreen } from '../../fruitx/session/session';

const set = (p: Parameters<ReturnType<typeof useGpUI.getState>['set']>[0]) => useGpUI.getState().set(p);

export function gpPowerOn() {
  preloadGpStartup();
  gpSound('startup');
  const visits = store.get<number>('gp-boots', 0); store.set('gp-boots', visits + 1);
  if (useSettings.getState().fullscreenOnBoot) void enterFullscreen();
  set({ phase: 'boot', bootedAt: Date.now() });
  window.setTimeout(() => {
    set({ phase: 'off' });
    window.setTimeout(() => set({ phase: useSettings.getState().username ? 'welcome' : 'setup' }), 350);
  }, visits > 0 ? 1600 : 2800);
}

export function gpLogOn() {
  set({ phase: 'loggingon' });
  gpSound('logon');
  window.setTimeout(() => {
    useWM.getState().closeAll();
    set({ phase: 'desktop', startOpen: false, fade: null });
    if (useDay.getState().today !== dayKey()) useDay.getState().setToday(dayKey());
    window.setTimeout(() => void arriveDay(), 700);
    scheduleMidnight();
  }, 1400);
}

let midnight: number | null = null;
function scheduleMidnight() {
  if (midnight) window.clearTimeout(midnight);
  midnight = window.setTimeout(() => { useDay.getState().setToday(dayKey()); if (useGpUI.getState().phase === 'desktop') void arriveDay(); scheduleMidnight(); }, msUntilMidnight() + 500);
}

async function arriveDay() {
  const content = await useDay.getState().load();
  const today = useDay.getState().today;
  if (!useDay.getState().seededDays.includes(today)) {
    for (const t of content.tasks ?? []) useFS.getState().createFile('tasks', t.name, t.content, { hideExt: t.hideExt });
    seedGameFiles(content, today);
    useDay.getState().markSeeded(today);
  }
  if (useDay.getState().lastSeenDay !== today) {
    useDay.getState().markSeen(today);
    gpSound('notify');
    useGpUI.getState().balloon({
      title: content.notification ?? DEFAULT_NOTIFICATION, text: 'Click here to open Local Disk (C:).', icon: 'info', anchor: 'tray',
      onClick: () => import('../system/gpActions').then((m) => m.gpOpenNode('root', { newWindow: true })),
    });
  }
}

/** Close every program, giving each a chance to save. */
export async function gpQuitAll(): Promise<boolean> {
  const progs = [...new Set(useWM.getState().wins.map((w) => w.app))].filter((a) => a !== 'system') as ProgId[];
  for (const p of progs) if (!(await gpQuit(p))) return false;
  useWM.getState().closeAll();
  return true;
}

export async function gpLogOff() {
  set({ fade: null });
  if (!(await gpQuitAll())) return;
  useUI.getState().set({ alerts: [], contextMenu: null });
  gpSound('logoff');
  set({ phase: 'loggingoff', balloons: [], startOpen: false, modals: [] });
  window.setTimeout(() => set({ phase: 'welcome' }), 1600);
}

export async function gpTurnOff(restart: boolean) {
  set({ fade: null });
  if (useGpUI.getState().phase === 'desktop' && !(await gpQuitAll())) return;
  useUI.getState().set({ alerts: [], contextMenu: null });
  set({ balloons: [], startOpen: false, modals: [] });
  if (useGpUI.getState().phase === 'desktop') gpSound('shutdown');
  set({ phase: 'shuttingdown' });
  window.setTimeout(() => {
    if (restart) {
      const next = useOS.getState().pending;
      set({ phase: 'off' });
      window.setTimeout(() => { if (next && next !== 'glasspanes') { set({ phase: 'power' }); useOS.getState().switchTo(next); } else gpPowerOn(); }, 900);
    } else set({ phase: 'safe' });
  }, 2200);
}

let beforeStandby: 'desktop' | 'welcome' = 'desktop';
export function gpStandBy() { const ph = useGpUI.getState().phase; beforeStandby = ph === 'desktop' ? 'desktop' : 'welcome'; set({ fade: null, startOpen: false, phase: 'standby' }); }
export function gpWake() { set({ phase: beforeStandby }); }
