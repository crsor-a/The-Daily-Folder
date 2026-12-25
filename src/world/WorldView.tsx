// The one component a Graphical or 3D game puts on screen. It makes the world, gives it today's weather and the
// player's own clock, stops it when nobody can see it, and cleans everything up. The game only adds its objects.
//
//   <WorldView label="A lakeside road" sounds={host.sounds} build={(world) => import('./scene').then((m) => m.build(world))} />
//
// Only types come from the 3D code here, so nothing heavy loads until a game is actually opened.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useDay } from '../core/day';
import type { World } from './world';
import type { Moment } from './passage';
import type { Level } from './quality';
import './world.css';

export type Cleanup = void | (() => void);
export interface WorldViewProps {
  /** Puts the game's objects in and points the camera. May return a function that undoes anything outside the scene (listeners, timers). */
  build(world: World): Cleanup | Promise<Cleanup>;
  /** What the picture shows, for anyone using a screen reader. */
  label: string;
  /** Which way the camera starts facing: 0 north, 180 south (into the noon sun), 270 west (into the sunset). */
  facing?: number;
  /** Holds the clock at one time of day, such as "21:30". The date, moon and weather stay real. */
  hour?: string;
  /** For a game that keeps its own clock with `world.at`: the moment it opens at, `{ day: 0, hour: 8.67 }`, so the first picture is right. Read once. */
  starts?: Moment;
  /** Snow builds up and melts, ice grows, puddles fill and dry, by what the day has really done. Read once. */
  remembers?: boolean;
  /** Whether sounds are on: pass the game host's `sounds`. */
  sounds?: () => boolean;
  /** Holds the picture still, for a pause menu. */
  paused?: boolean;
  className?: string;
  /** Anything drawn on top: buttons, captions, a cursor. */
  children?: ReactNode;
}

/** While developing only: `?weather=snow&clock=21:30&quality=low` shows any game in any conditions. Players always get their own clock. */
function trial() {
  if (!import.meta.env.DEV || typeof location === 'undefined') return {};
  const q = new URLSearchParams(location.search), t = /^(\d{1,2}):(\d\d)$/.exec(q.get('clock') ?? '');
  const clock = t ? () => { const d = new Date(); d.setHours(+t[1], +t[2], 0, 0); return d; } : undefined;
  return { weather: q.get('weather') ?? undefined, clock, quality: (q.get('quality') as Level | null) ?? undefined };
}

type Phase = 'loading' | 'ready' | 'unsupported' | 'broken';
const SAYS = {
  unsupported: ['This game needs 3D graphics.', 'Your browser has them switched off or can’t do them. Turning on hardware acceleration in its settings usually fixes it, and so does a different browser.'],
  broken: ['The graphics stopped working.', 'Close this window and open the file again. If it keeps happening, restart your browser.'],
} as const;

export function WorldView({ build, label, facing, hour, starts, remembers, sounds, paused = false, className, children }: WorldViewProps) {
  const host = useRef<HTMLDivElement>(null), world = useRef<World | null>(null), seen = useRef(true), held = useRef(paused);
  const latest = useRef({ build, sounds, starts, remembers }); latest.current = { build, sounds, starts, remembers };
  const [phase, setPhase] = useState<Phase>('loading'), [done, setDone] = useState(0), [attempt, setAttempt] = useState(0);
  const loaded = useDay((s) => s.loaded);
  held.current = paused;
  const run = () => { const w = world.current; if (!w) return; if (seen.current && !held.current) w.start(); else w.pause(); };

  useEffect(() => {
    if (!loaded || !host.current) return;
    const el = host.current, day = useDay.getState(); let gone = false, undo: Cleanup, w: World | null = null;
    setPhase('loading'); setDone(0);
    (async () => {
      const kit = await import('./world'); if (gone) return;
      const t = trial();
      w = new kit.World(el, {
        weather: t.weather ?? day.content?.weather, seed: day.today, facing, hour, starts: latest.current.starts, remembers: latest.current.remembers, clock: t.clock, quality: t.quality,
        gentle: matchMedia('(prefers-reduced-motion: reduce)').matches, sound: () => latest.current.sounds?.() ?? false,
        onProgress: (n) => { if (!gone) setDone(n); },
        onLost: () => { if (gone) return; if (attempt < 2) setAttempt(attempt + 1); else setPhase('broken'); },
      });
      await w.build(); if (gone) return;
      undo = await latest.current.build(w); if (gone) { undo?.(); return; }
      w.settle(2); world.current = w; if (import.meta.env.DEV) (window as any).__world = w;
      setPhase('ready'); run();
    })().catch((e) => { if (gone) return; console.error('[world]', e); setPhase(e?.name === 'WorldUnsupported' ? 'unsupported' : 'broken'); });
    return () => { gone = true; world.current = null; undo?.(); w?.dispose(); };
    // The weather line and seed are read once: a game left open past midnight keeps its own day's sky.
  }, [loaded, facing, hour, attempt]);

  // Minimized, hidden or scrolled away: draw nothing at all
  useEffect(() => {
    const el = host.current; if (!el || typeof IntersectionObserver === 'undefined') return;
    const o = new IntersectionObserver((e) => { seen.current = e[e.length - 1].isIntersecting; run(); }); o.observe(el); return () => o.disconnect();
  }, []);
  useEffect(run, [paused]);

  const says = phase === 'unsupported' || phase === 'broken' ? SAYS[phase] : null;
  return (
    <div className={`world${className ? ` ${className}` : ''}`} data-phase={phase}>
      <div className="world-picture" ref={host} role="img" aria-label={label} />
      {phase === 'loading' && <div className="world-wait" role="progressbar" aria-label="Loading" aria-valuenow={Math.round(done * 100)}><i style={{ transform: `scaleX(${0.06 + 0.94 * done})` }} /></div>}
      {says && <div className="world-sorry" role="alert"><b>{says[0]}</b><p>{says[1]}</p></div>}
      {phase === 'ready' && children}
    </div>
  );
}
