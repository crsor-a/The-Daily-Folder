import { create } from 'zustand';
import type { AppId } from '../core/fs';
import { store } from '../core/storage';
import { dayKey } from '../core/time';
import { uid } from '../core/format';

import type { GameId } from '../core/fs';
export type GpAppId = 'explorer' | 'scratchpad' | 'ruminator' | 'cmdpanel' | 'taskmgr' | GameId;
export type ProgId = AppId | GpAppId;
export type OwnerApp = ProgId | 'system';
export interface Rect { x: number; y: number; w: number; h: number }
export interface Win {
  id: string;
  type: string;
  app: OwnerApp;
  title: string;
  x: number; y: number; w: number; h: number;
  z: number;
  minimized: boolean;
  zoomed: Rect | null;
  panel: boolean;
  hud?: boolean;
  resizable: boolean;
  minW: number; minH: number;
  props: Record<string, any>;
  dirty?: boolean;
  docId?: string;
  noMinimize?: boolean;
  noZoom?: boolean;
  createdAt: number;
}
export interface OpenSpec {
  type: string; app: OwnerApp; title: string;
  w: number; h: number; x?: number; y?: number;
  panel?: boolean; hud?: boolean; resizable?: boolean; minW?: number; minH?: number;
  props?: Record<string, any>; docId?: string; noMinimize?: boolean; noZoom?: boolean;
  remember?: string | false; // frame memory key (defaults to type)
  center?: boolean;
  singleton?: string; // if a window with this singleton key exists, focus it instead
}

export const APP_NAMES: Record<OwnerApp, string> = {
  seeker: 'Seeker', intext: 'InText', sahara: 'Sahara', sysprefs: 'System Configuration', system: 'Seeker',
  explorer: 'Pane Explorer', scratchpad: 'Scratchpad', ruminator: 'Internet Ruminator', cmdpanel: 'Command Panel', taskmgr: 'Task Manager',
  sorts: 'Sorts', chesser: 'Chesser', autocomplete: 'Autocomplete', pretenses: 'Pretenses', crawford: 'Crawford', gavel: 'Gavel', flyby: 'Flyby',
};

interface WMState {
  wins: Win[];
  zTop: number;
  running: ProgId[];
  launching: ProgId[];
  active: ProgId;
  hidden: ProgId[];
  keyWin: string | null;
  screen: { w: number; h: number };
  open(spec: OpenSpec): string;
  focus(id: string): void;
  activate(app: ProgId): void;
  update(id: string, patch: Partial<Win>): void;
  setProps(id: string, patch: Record<string, any>): void;
  destroy(id: string): void;
  minimize(id: string, value: boolean): void;
  launch(app: ProgId): void;
  finishLaunch(app: ProgId): void;
  quit(app: ProgId): void;
  hide(app: ProgId): void;
  unhide(app: ProgId): void;
  hideOthers(app: ProgId): void;
  showAll(): void;
  setScreen(w: number, h: number): void;
  closeAll(): void;
}

const MENU_H = 22;
/** The shell's always-running program: Seeker on Fruit X, Pane Explorer on GlassPanes. */
let baseApp: ProgId = 'seeker';
export function setBaseApp(a: ProgId) { baseApp = a; useWM?.setState?.({ running: [a], active: a, wins: [], hidden: [], keyWin: null, launching: [] }); }
export function getBaseApp() { return baseApp; }

function frameKey(k: string) { return `frames:${dayKey()}:${k}`; }
export function rememberFrame(key: string, r: Rect) {
  store.set(frameKey(key), r);
}
function recallFrame(key: string): Rect | null { return store.get<Rect | null>(frameKey(key), null); }

function topVisible(wins: Win[], hidden: ProgId[]): Win | null {
  let best: Win | null = null;
  for (const w of wins) {
    if (w.minimized || (w.app !== 'system' && hidden.includes(w.app as ProgId))) continue;
    if (!best || w.z > best.z) best = w;
  }
  return best;
}

export const useWM = create<WMState>()((set, get) => ({
  wins: [],
  zTop: 10,
  running: [baseApp],
  launching: [],
  active: baseApp,
  hidden: [],
  keyWin: null,
  screen: { w: typeof window !== 'undefined' ? window.innerWidth : 1280, h: typeof window !== 'undefined' ? window.innerHeight : 800 },

  open(spec) {
    const st = get();
    if (spec.singleton) {
      const ex = st.wins.find((w) => w.props.singleton === spec.singleton);
      if (ex) { if (ex.minimized) get().minimize(ex.id, false); get().focus(ex.id); return ex.id; }
    }
    const id = uid('w');
    const { w: sw, h: sh } = st.screen;
    let w = Math.min(spec.w, sw - 40), h = Math.min(spec.h, sh - MENU_H - 60);
    let x: number, y: number;
    const key = spec.remember === false ? null : spec.remember ?? spec.type;
    const mem = key ? recallFrame(key) : null;
    if (spec.x != null && spec.y != null) { x = spec.x; y = spec.y; }
    else if (mem && spec.resizable !== false) { x = mem.x; y = mem.y; w = mem.w; h = mem.h; }
    else if (mem) { x = mem.x; y = mem.y; }
    else if (spec.center) { x = Math.round((sw - w) / 2); y = Math.round(MENU_H + (sh - MENU_H - h) / 3); }
    else { x = Math.round((sw - w) / 2) - 60; y = MENU_H + 60; }
    // cascade away from windows of the same type sitting at the same spot
    for (let i = 0; i < 12 && st.wins.some((o) => o.type === spec.type && Math.abs(o.x - x) < 4 && Math.abs(o.y - y) < 4); i++) { x += 22; y += 22; }
    x = Math.max(-w + 80, Math.min(x, sw - 80)); y = Math.max(MENU_H, Math.min(y, sh - 60));
    const z = st.zTop + 1;
    const win: Win = {
      id, type: spec.type, app: spec.app, title: spec.title, x, y, w, h, z,
      minimized: false, zoomed: null, panel: !!spec.panel, hud: spec.hud, resizable: spec.resizable !== false,
      minW: spec.minW ?? 200, minH: spec.minH ?? 120, props: { ...(spec.props ?? {}), ...(spec.singleton ? { singleton: spec.singleton } : {}), rememberKey: key },
      docId: spec.docId, noMinimize: spec.noMinimize, noZoom: spec.noZoom, createdAt: Date.now(),
    };
    const running = spec.app !== 'system' && !st.running.includes(spec.app) ? [...st.running, spec.app] : st.running;
    set({ wins: [...st.wins, win], zTop: z, keyWin: id, running, active: spec.app === 'system' ? st.active : spec.app, hidden: st.hidden.filter((a) => a !== spec.app) });
    if (spec.app !== 'system') get().finishLaunch(spec.app);
    return id;
  },
  focus(id) {
    const st = get(); const w = st.wins.find((x) => x.id === id); if (!w) return;
    const z = st.zTop + 1;
    set({
      wins: st.wins.map((x) => (x.id === id ? { ...x, z } : x)), zTop: z, keyWin: id,
      active: w.app === 'system' ? st.active : w.app, hidden: st.hidden.filter((a) => a !== w.app),
    });
  },
  activate(app) {
    const st = get();
    const appWins = st.wins.filter((w) => w.app === app && !w.minimized).sort((a, b) => a.z - b.z);
    let z = st.zTop; const zmap = new Map<string, number>();
    for (const w of appWins) zmap.set(w.id, ++z);
    const wins = st.wins.map((w) => (zmap.has(w.id) ? { ...w, z: zmap.get(w.id)! } : w));
    const top = appWins.length ? appWins[appWins.length - 1].id : null;
    set({ wins, zTop: z, active: app, hidden: st.hidden.filter((a) => a !== app), keyWin: top ?? st.keyWin });
  },
  update(id, patch) { set({ wins: get().wins.map((w) => (w.id === id ? { ...w, ...patch } : w)) }); },
  setProps(id, patch) { set({ wins: get().wins.map((w) => (w.id === id ? { ...w, props: { ...w.props, ...patch } } : w)) }); },
  destroy(id) {
    const st = get(); const w = st.wins.find((x) => x.id === id);
    if (w?.props.rememberKey) rememberFrame(w.props.rememberKey, w.zoomed ?? { x: w.x, y: w.y, w: w.w, h: w.h });
    const wins = st.wins.filter((x) => x.id !== id);
    // closing the last window doesn't quit the app: it stays active in the menu bar.
    const sameApp = wins.filter((x) => w && x.app === w.app && !x.minimized).sort((a, b) => b.z - a.z);
    const next = sameApp[0] ?? null;
    set({ wins, keyWin: next ? next.id : st.keyWin === id ? null : st.keyWin });
  },
  minimize(id, value) {
    const st = get();
    const wins = st.wins.map((w) => (w.id === id ? { ...w, minimized: value, z: value ? w.z : st.zTop + 1 } : w));
    const zTop = value ? st.zTop : st.zTop + 1;
    if (value) {
      const t = topVisible(wins.filter((w) => w.app === st.active), st.hidden);
      set({ wins, keyWin: t?.id ?? null });
    } else {
      const w = wins.find((x) => x.id === id)!;
      set({ wins, zTop, keyWin: id, active: w.app === 'system' ? st.active : w.app });
    }
  },
  launch(app) {
    const st = get();
    if (st.running.includes(app)) { get().activate(app); return; }
    set({ running: [...st.running, app], launching: [...st.launching.filter((a) => a !== app), app], active: app });
  },
  finishLaunch(app) { set({ launching: get().launching.filter((a) => a !== app) }); },
  quit(app) {
    if (app === baseApp) return;
    const st = get();
    st.wins.filter((w) => w.app === app && w.props.rememberKey).forEach((w) => rememberFrame(w.props.rememberKey, { x: w.x, y: w.y, w: w.w, h: w.h }));
    const wins = st.wins.filter((w) => w.app !== app);
    const running = st.running.filter((a) => a !== app);
    const nextApp: ProgId = st.active === app ? baseApp : st.active;
    const t = topVisible(wins.filter((w) => w.app === nextApp), st.hidden);
    set({ wins, running, active: nextApp, keyWin: t?.id ?? null, hidden: st.hidden.filter((a) => a !== app), launching: st.launching.filter((a) => a !== app) });
  },
  hide(app) {
    const st = get(); if (!st.running.includes(app)) return;
    const hidden = [...st.hidden.filter((a) => a !== app), app];
    const others = st.running.filter((a) => !hidden.includes(a));
    // activate the next app that has visible windows (Seeker if none)
    let nextApp: ProgId = baseApp;
    const cand = topVisible(st.wins.filter((w) => w.app !== 'system' && !hidden.includes(w.app as ProgId)), hidden);
    if (cand && cand.app !== 'system') nextApp = cand.app as ProgId; else if (others.includes(baseApp)) nextApp = baseApp;
    const finalHidden = nextApp === baseApp ? hidden.filter((a) => a !== baseApp) : hidden;
    set({ hidden: finalHidden, active: nextApp, keyWin: topVisible(st.wins.filter((w) => w.app === nextApp), finalHidden)?.id ?? null });
  },
  unhide(app) { set({ hidden: get().hidden.filter((a) => a !== app) }); },
  hideOthers(app) {
    const st = get();
    set({ hidden: st.running.filter((a) => a !== app), active: app });
  },
  showAll() { set({ hidden: [] }); },
  setScreen(w, h) { set({ screen: { w, h } }); },
  closeAll() { set({ wins: [], running: [baseApp], active: baseApp, hidden: [], keyWin: null, launching: [] }); },
}));

export const wm = () => useWM.getState();
export const MENU_BAR_HEIGHT = MENU_H;
export function windowsOf(app: OwnerApp) { return useWM.getState().wins.filter((w) => w.app === app); }
export function keyWindow(): Win | null {
  const st = useWM.getState(); return st.wins.find((w) => w.id === st.keyWin && !w.minimized) ?? null;
}
/** The frontmost document-ish window of the active app (panels excluded). */
export function mainWindow(app?: OwnerApp): Win | null {
  const st = useWM.getState(); const a = app ?? st.active;
  let best: Win | null = null;
  for (const w of st.wins) if (w.app === a && !w.panel && !w.minimized && (!best || w.z > best.z)) best = w;
  return best;
}
