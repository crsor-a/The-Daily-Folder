import { create } from 'zustand';
import { useSettings } from '../../../core/settings';
import { useWM } from '../../../wm/wm';
import { useUI } from '../../../ui/ui';
import { useDay, DEFAULT_NOTIFICATION } from '../../../core/day';
import { useFS } from '../../../core/fs';
import { seedGameFiles } from '../../../games/seed';
import { dayKey, msUntilMidnight } from '../../../core/time';
import { playBootChime, preloadChime, playSound } from '../../../core/sound';
import { store } from '../../../core/storage';
import { quitApp, launchApp, openNode } from '../system/actions';
import { showAlert } from '../system/alerts';
import type { AppId } from '../../../core/fs';
import { useOS } from '../../../core/os';

export type Phase = 'power' | 'boot' | 'setup' | 'login' | 'desktop' | 'sleep' | 'off';
interface SessionState {
  phase: Phase;
  beforeSleep: Phase;
  arrivedAt: number;
  bootedAt: number;
  bootCount: number;
  fastBoot: boolean;
  restarting: boolean;
  set(p: Partial<SessionState>): void;
}
export const useSession = create<SessionState>()((set) => ({
  phase: 'power', beforeSleep: 'desktop', arrivedAt: 0, bootedAt: 0, bootCount: 0, fastBoot: false, restarting: false,
  set: (p) => set(p),
}));

const OPEN_AT_LOGIN_KEY = 'openAtLogin';
export function openAtLogin(): AppId[] { return store.get<AppId[]>(OPEN_AT_LOGIN_KEY, []); }
export function setOpenAtLogin(app: AppId, on: boolean) {
  const cur = openAtLogin().filter((a) => a !== app);
  store.set(OPEN_AT_LOGIN_KEY, on ? [...cur, app] : cur);
}

/** Power button pressed (or a key on the "Press any key" screen): the chime plays immediately. */
export function powerOn() {
  preloadChime();
  playBootChime();
  const visits = store.get<number>('boots', 0);
  store.set('boots', visits + 1);
  if (useSettings.getState().fullscreenOnBoot) enterFullscreen();
  useSession.getState().set({ phase: 'boot', restarting: false, bootedAt: Date.now(), bootCount: useSession.getState().bootCount + 1, fastBoot: visits > 0 });
  const dur = visits > 0 ? 1100 : 2200;
  window.setTimeout(afterBoot, dur);
}

function afterBoot() {
  const s = useSettings.getState();
  if (!s.username) { useSession.getState().set({ phase: 'setup' }); return; }
  if (s.autoLogin && !s.password) { logIn(); return; }
  useSession.getState().set({ phase: 'login' });
}

export async function enterFullscreen() {
  try {
    const el = document.documentElement as any;
    if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
    const kb = (navigator as any).keyboard;
    if (kb?.lock) await kb.lock().catch(() => {});
  } catch { /* the browser refused; menus still work */ }
}
export function exitFullscreen() {
  try { (navigator as any).keyboard?.unlock?.(); if (document.fullscreenElement) document.exitFullscreen(); } catch { /* ignore */ }
}

let midnightTimer: number | null = null;
function scheduleMidnight() {
  if (midnightTimer) window.clearTimeout(midnightTimer);
  midnightTimer = window.setTimeout(async () => {
    useDay.getState().setToday(dayKey());
    if (useSession.getState().phase === 'desktop') await arriveDay();
    scheduleMidnight();
  }, msUntilMidnight() + 500);
}

export function logIn() {
  useSession.getState().set({ phase: 'desktop', arrivedAt: Date.now() });
  useWM.getState().closeAll();
  const today = dayKey();
  if (useDay.getState().today !== today) useDay.getState().setToday(today);
  window.setTimeout(() => { arriveDay(); openAtLogin().forEach((a) => launchApp(a)); }, 900);
  scheduleMidnight();
}

/** Drop the day's files in /Tasks once, and pop the notification on the first login of a day. */
async function arriveDay() {
  const day = useDay.getState();
  const content = await day.load();
  const today = useDay.getState().today;
  const fs = useFS.getState();
  if (!useDay.getState().seededDays.includes(today)) {
    for (const t of content.tasks ?? []) fs.createFile('tasks', t.name, t.content, { hideExt: t.hideExt });
    seedGameFiles(content, today);
    useDay.getState().markSeeded(today);
  }
  if (useDay.getState().lastSeenDay !== today) {
    useDay.getState().markSeen(today);
    playSound('pop');
    useUI.getState().notify({
      title: 'Fruit X Tabby', text: content.notification ?? DEFAULT_NOTIFICATION,
      onClick: () => openNode('root', { newWindow: true }),
    });
  }
}

type EndKind = 'restart' | 'shutdown' | 'logout';
const WORDS: Record<EndKind, { q: string; verb: string; btn: string }> = {
  restart: { q: 'Are you sure you want to restart your computer now?', verb: 'restart', btn: 'Restart' },
  shutdown: { q: 'Are you sure you want to shut down your computer now?', verb: 'shut down', btn: 'Shut Down' },
  logout: { q: 'Are you sure you want to quit all applications and log out now?', verb: 'log you out', btn: 'Log Out' },
};

/** Confirmation with a 60-second countdown; unsaved documents interrupt with their own save sheets. */
export function confirmEnd(kind: EndKind, skipConfirm = false) {
  const w = WORDS[kind];
  if (skipConfirm) { void endSession(kind); return; }
  showAlert({
    app: 'none', icon: 'cornucopia', message: w.q,
    info: '',
    countdown: { seconds: 60, text: (s) => `If you do nothing, the ${kind === 'logout' ? 'system will ' + w.verb : 'computer will ' + w.verb} automatically in ${s} seconds.`, onExpire: () => void endSession(kind) },
    buttons: [{ label: 'Cancel', kind: 'cancel' }, { label: w.btn, kind: 'default', action: () => void endSession(kind) }],
  });
}

export async function quitAllApps(): Promise<boolean> {
  const running = [...useWM.getState().running].filter((a) => a !== 'seeker') as AppId[];
  for (const a of running) {
    // bring the app forward so its save sheets are visible
    useWM.getState().activate(a);
    const ok = await quitApp(a);
    if (!ok) return false;
  }
  return true;
}

export async function endSession(kind: EndKind) {
  const ok = await quitAllApps();
  if (!ok) return;
  useUI.getState().set({ alerts: [], quickLook: null, spotlight: false, contextMenu: null, menuOpen: null, notifications: [] });
  useWM.getState().closeAll();
  if (kind === 'logout') { useSession.getState().set({ phase: 'login' }); return; }
  if (kind === 'shutdown') { exitFullscreen(); useSession.getState().set({ phase: 'off', restarting: false }); return; }
  useSession.getState().set({ phase: 'off', restarting: true });
  const next = useOS.getState().pending;
  window.setTimeout(() => { if (next && next !== 'fruitx') { useSession.getState().set({ phase: 'power', restarting: false }); useOS.getState().switchTo(next); } else powerOn(); }, 900);
}

export function sleep() {
  const ph = useSession.getState().phase;
  useUI.getState().set({ menuOpen: null, contextMenu: null });
  useSession.getState().set({ phase: 'sleep', beforeSleep: ph === 'sleep' ? 'desktop' : ph });
}
export function wake() {
  useSession.getState().set({ phase: useSession.getState().beforeSleep });
}
export function eraseEverything() {
  store.eraseAll();
  window.location.reload();
}
