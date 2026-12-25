// The weather range: a page for looking at the shared world in any conditions, and for trying it on a real computer.
// Not part of the site. `npm run dev` then /weather.html, or `npm run weather` for a single file that opens anywhere.
//
// ?still=1 draws nothing until asked, for screenshots: w= weather, t= HH:MM, d= date, v= view, f= facing, q= quality, seed=, bare=1 (sky only).
import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { useDay } from '../../core/day';
import { dayKey } from '../../core/time';
import { parseWeather, seasonalWeather } from '../forecast';
import { WEATHER_IDS } from '../conditions';
import type { Level } from '../quality';
import type { World } from '../world';
import { WorldView } from '../WorldView';
import type { Valley } from './valley';
import { VALLEY, VIEWS, type ValleyView, type ViewName } from './views';
import './range.css';

type Place = 'range' | 'valley';
const q = new URLSearchParams(location.search);
const aim = (w: World, v: ViewName | ValleyView) => { const { at, look, fov } = v in VALLEY ? VALLEY[v as ValleyView] : VIEWS[v as ViewName]; w.camera.fov = fov; w.camera.position.set(...at); w.camera.lookAt(...look); w.camera.updateProjectionMatrix(); w.cut(); };

async function still(host: HTMLElement) {
  const { createWorld } = await import('../world'), at = q.get('t') ? new Date(`${q.get('d') ?? '2026-06-21'}T${q.get('t')}`) : null;
  const world = await createWorld(host, { weather: q.get('w') ?? undefined, seed: q.get('seed') ?? 'range', facing: Number(q.get('f') ?? 0), clock: at ? () => at : undefined, quality: (q.get('q') as Level) ?? undefined });
  const valley = q.get('place') === 'valley';
  if (valley) Object.assign(window, { valley: (await import('./valley')).buildValley(world) }); else if (!q.get('bare')) (await import('./place')).buildPlace(world);
  aim(world, (q.get('v') as ViewName | ValleyView) ?? (valley ? 'Dock' : 'Road')); Object.assign(window, { world, ready: true });
}

interface Moment { name: string; line: string; time: string; date: string; view: ViewName | ValleyView; ice?: number }
const MOMENTS: Moment[] = [
  { name: 'Golden evening', line: 'fair', time: '19:05', date: '2026-06-21', view: 'Lake' },
  { name: 'Storm at night', line: 'thunderstorm', time: '22:10', date: '2026-07-14', view: 'Road' },
  { name: 'Northern lights', line: 'frost', time: '23:00', date: '2026-02-02', view: 'Road' },
  { name: 'Waiting out a downpour', line: 'downpour', time: '15:30', date: '2026-04-18', view: 'Shelter' },
  { name: 'First snow', line: 'snow', time: '11:00', date: '2026-12-22', view: 'Road' },
  { name: 'Mist off the lake', line: 'mist', time: '07:10', date: '2026-09-20', view: 'Lake' },
];
const VALLEY_MOMENTS: Moment[] = [
  { name: 'Glassy morning', line: 'clear wind=1', time: '08:30', date: '2026-07-04', view: 'Dock' },
  { name: 'Lake smoking', line: 'clear wind=1', time: '06:50', date: '2026-10-10', view: 'Dock' },
  { name: 'Shadows over the valley', line: 'clear', time: '17:30', date: '2026-07-04', view: 'High' },
  { name: 'After the rain', line: '["rain", "11:15 clearing"]', time: '12:00', date: '2026-05-10', view: 'Peaks' },
  { name: 'Half frozen', line: 'frost', time: '10:00', date: '2026-01-20', view: 'Shore', ice: 0.5 },
  { name: 'Moon path', line: 'clear', time: '23:40', date: '2026-07-29', view: 'Dock' },
];
const LEVELS: ['auto' | Level, string][] = [['auto', 'Automatic'], ['low', 'Low'], ['standard', 'Standard'], ['rich', 'Rich'], ['high', 'High']];
const clockText = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

/** Drag to look, W A S D or the arrow keys to walk. With `floor`, they fly instead: the way you're looking, never into the ground. */
function hands(world: World, floor?: (x: number, z: number) => number) {
  const el = world.canvas, cam = world.camera, held = new Set<string>(); let drag: [number, number] | null = null; cam.rotation.order = 'YXZ';
  const down = (e: PointerEvent) => { drag = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); }, up = () => { drag = null; };
  const move = (e: PointerEvent) => { if (!drag) return; const k = (cam.fov * Math.PI) / 180 / el.clientHeight; cam.rotation.y += (e.clientX - drag[0]) * k; cam.rotation.x = Math.max(-1.3, Math.min(1.45, cam.rotation.x + (e.clientY - drag[1]) * k)); cam.rotation.z = 0; drag = [e.clientX, e.clientY]; };
  const typing = (e: KeyboardEvent) => !!(e.target as HTMLElement).closest('input, select, textarea, button'), key = (e: KeyboardEvent) => { if (typing(e) || e.metaKey || e.ctrlKey) return; held.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); }, off = (e: KeyboardEvent) => held.delete(e.code), blur = () => held.clear();
  el.style.touchAction = 'none'; el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); addEventListener('keydown', key); addEventListener('keyup', off); addEventListener('blur', blur);
  const any = (...k: string[]) => (k.some((x) => held.has(x)) ? 1 : 0);
  const stop = world.onFrame((_t, dt) => {
    const f = any('KeyW', 'ArrowUp') - any('KeyS', 'ArrowDown'), r = any('KeyD', 'ArrowRight') - any('KeyA', 'ArrowLeft'); if (!f && !r) return;
    if (floor) { const p = cam.position, v = (held.has('ShiftLeft') ? 160 : 14) * dt / Math.hypot(f, r), ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); p.addScaledVector(ahead, f * v); p.x += Math.cos(cam.rotation.y) * r * v; p.z -= Math.sin(cam.rotation.y) * r * v; p.y = Math.max(p.y, Math.max(0, floor(p.x, p.z)) + 1.2); return; }
    const a = cam.rotation.y, v = (held.has('ShiftLeft') ? 4.4 : 1.9) * dt / Math.hypot(f, r), p = cam.position;
    p.x = Math.max(-34, Math.min(34, p.x + (-Math.sin(a) * f + Math.cos(a) * r) * v)); p.z = Math.max(-5.4, Math.min(11, p.z + (-Math.cos(a) * f - Math.sin(a) * r) * v)); p.y += ((p.z < -2.2 ? 1.1 : 1.62) - p.y) * Math.min(1, dt * 5);
  });
  return () => { stop(); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); removeEventListener('keydown', key); removeEventListener('keyup', off); removeEventListener('blur', blur); };
}

function Range() {
  const today = dayKey(), world = useRef<World | null>(null), [ready, setReady] = useState(false), sound = useRef(false);
  const [line, setLine] = useState<string>(''), [live, setLive] = useState(true), [min, setMin] = useState(() => new Date().getHours() * 60 + new Date().getMinutes()), [date, setDate] = useState(today);
  const [view, setView] = useState<ViewName | ValleyView>(q.get('place') === 'valley' ? 'Dock' : 'Road'), [level, setLevel] = useState<'auto' | Level>('auto'), [loud, setLoud] = useState(false), [now, setNow] = useState<World['now'] | null>(null);
  const [place, setPlace] = useState<Place>(q.get('place') === 'valley' ? 'valley' : 'range'), valley = useRef<Valley | null>(null), [remembers, setRemembers] = useState(false), [peaks, setPeaks] = useState(true), [ice, setIce] = useState<number | null>(null), [mist, setMist] = useState<number | null>(null), [hole, setHole] = useState(false);
  const move = (p: Place) => { if (p === place) return; setPlace(p); setView(p === 'valley' ? 'Dock' : 'Road'); };
  const value: unknown = useMemo(() => { const t = line.trim(); if (!t) return undefined; if (t.startsWith('[')) { try { return JSON.parse(t); } catch { return null; } } return t.replace(/^"|"$/g, ''); }, [line]);
  const good = value === undefined || parseWeather(value) !== null, picked = typeof value === 'string' ? value : value === undefined ? seasonalWeather(live ? today : date) : null;
  sound.current = loud;

  useEffect(() => { if (ready && good) world.current?.setWeather(value); }, [ready, value, good]);
  useEffect(() => { if (!ready) return; const at = new Date(`${date || today}T00:00`); at.setMinutes(min); world.current?.setClock(live ? () => new Date() : () => at); }, [ready, live, min, date]);
  useEffect(() => { if (ready && world.current) aim(world.current, view); }, [ready, view]);
  useEffect(() => { if (ready && world.current) world.current.quality = level; }, [ready, level]);
  useEffect(() => { if (ready && world.current) world.current.remembers = remembers; }, [ready, remembers]);
  useEffect(() => { if (ready && world.current && valley.current) world.current.peaks = peaks; }, [ready, peaks]);
  useEffect(() => { const v = valley.current; if (!ready || !v) return; v.lake.ice = ice; v.lake.mist.amount = mist; v.lake.hole = hole ? { x: 1.1, z: -3.2, r: 0.14 } : null; }, [ready, ice, mist, hole]);
  useEffect(() => { const t = setInterval(() => { const w = world.current; if (w?.now) setNow({ ...w.now }); }, 400); return () => clearInterval(t); }, []);
  const go = (m: Moment) => { setLine(m.line); setLive(false); setMin(mins(m.time)); setDate(m.date); setView(m.view); if (place === 'valley') setIce(m.ice ?? null); if (view === m.view && world.current) aim(world.current, m.view); };
  const shown = live ? new Date().getHours() * 60 + new Date().getMinutes() : min;

  return (
    <main>
      <section className="look">
        <WorldView key={place} label={place === 'valley' ? 'A mountain lake with a dock, a forest and high peaks' : 'A lakeside road with a bus shelter, a street lamp and mountains across the water'} sounds={() => sound.current}
          build={async (w) => {
            let undo: () => void; if (place === 'valley') { const { buildValley, ground } = await import('./valley'), v = valley.current = buildValley(w), h = hands(w, ground); (window as any).valley = v; aim(w, 'Dock'); undo = () => { h(); v.dispose(); valley.current = null; }; } else { const { buildPlace } = await import('./place'); buildPlace(w); aim(w, 'Road'); undo = hands(w); }
            world.current = w; (window as any).world = w; setReady(true); return () => { undo(); world.current = null; setReady(false); };
          }}>
          <p className="hint">{place === 'valley' ? 'Drag to look around. W A S D to fly, Shift to hurry.' : 'Drag to look around. W A S D to walk, Shift to hurry.'}</p>
        </WorldView>
      </section>
      <aside>
        <header><h1>Weather range</h1><p>The sky, light and weather every Graphical and 3D game will share.</p></header>

        <div className="meter" role="status">
          <b>{now?.fps ? Math.round(now.fps) : '–'}</b><span>frames a second</span>
          <small>{now ? `${now.pixels[0]} × ${now.pixels[1]}, ${now.level} detail${now.gpuMs ? `, ${now.gpuMs.toFixed(1)} ms of graphics work` : ''}` : 'Getting ready'}</small>
        </div>

        <fieldset><legend>Place</legend><div className="chips"><button type="button" aria-pressed={place === 'range'} onClick={() => move('range')}>Lakeside road</button><button type="button" aria-pressed={place === 'valley'} onClick={() => move('valley')}>Mountain valley</button></div></fieldset>

        <fieldset><legend>Moments</legend><div className="chips">{(place === 'valley' ? VALLEY_MOMENTS : MOMENTS).map((m) => <button key={m.name} type="button" onClick={() => go(m)}>{m.name}</button>)}<button type="button" onClick={() => { setLine(''); setLive(true); setDate(today); }}>Right now</button></div></fieldset>

        <fieldset><legend><label htmlFor="line">The day’s line</label></legend>
          <input id="line" value={line} spellCheck={false} autoCapitalize="off" placeholder={`Empty, so the date picks: ${seasonalWeather(live ? today : date || today)}`} aria-invalid={!good} aria-describedby="line-note" onChange={(e) => setLine(e.target.value)} />
          <p id="line-note" className={good ? '' : 'bad'}>{good ? 'This is all the daily script writes. Try rain wind=14, or ["fog", "10:00 fair", "17:00 thunderstorm"].' : 'Not understood yet. Check the spelling, and that times go in order.'}</p>
          <div className="chips tight">{WEATHER_IDS.map((id) => <button key={id} type="button" aria-pressed={picked === id} onClick={() => setLine(id)}>{id}</button>)}</div>
        </fieldset>

        <fieldset><legend><label htmlFor="time">Time of day</label></legend>
          <div className="row"><output htmlFor="time">{clockText(shown)}</output><button type="button" aria-pressed={live} onClick={() => { if (live) setMin(shown); setLive(!live); }}>Follow my clock</button></div>
          <input id="time" type="range" min={0} max={1439} step={5} value={shown} onChange={(e) => { setLive(false); setMin(+e.target.value); }} />
          <label className="field" htmlFor="date">Date<input id="date" type="date" value={date} onChange={(e) => { if (live) setMin(shown); setLive(false); setDate(e.target.value); }} /></label>
        </fieldset>

        <fieldset><legend>Stand at</legend><div className="chips">{(Object.keys(place === 'valley' ? VALLEY : VIEWS) as (ViewName | ValleyView)[]).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => { setView(v); if (world.current) aim(world.current, v); }}>{v}</button>)}</div></fieldset>

        {place === 'valley' && <fieldset><legend>Lake and mountains</legend>
          <div className="chips"><button type="button" aria-pressed={peaks} onClick={() => setPeaks(!peaks)}>Cloud on the peaks</button><button type="button" aria-pressed={hole} onClick={() => setHole(!hole)}>Hole in the ice</button><button type="button" onClick={() => void valley.current?.slide.run()}>Send a slide</button></div>
          {([['Ice', ice, setIce], ['Mist', mist, setMist]] as const).map(([name, v, set]) => <div key={name}><div className="row"><output className="small" htmlFor={name}>{name}: {v === null ? 'follows the weather' : `${Math.round(v * 100)}%`}</output><button type="button" aria-pressed={v === null} onClick={() => set(v === null ? 0.5 : null)}>Automatic</button></div><input id={name} aria-label={name} type="range" min={0} max={1} step={0.01} value={v ?? 0} onChange={(e) => set(+e.target.value)} /></div>)}
        </fieldset>}

        <fieldset><legend>Extras</legend>
          <div className="chips"><button type="button" aria-pressed={loud} onClick={() => setLoud(!loud)}>Sound</button><button type="button" aria-pressed={remembers} onClick={() => setRemembers(!remembers)}>Ground remembers</button><button type="button" onClick={() => world.current?.strike(1.6, -14)}>Strike lightning</button></div>
          <label className="field" htmlFor="level">Detail<select id="level" value={level} onChange={(e) => setLevel(e.target.value as Level)}>{LEVELS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
        </fieldset>
        <footer>Star positions from the Yale Bright Star Catalogue.</footer>
      </aside>
    </main>
  );
}

const root = document.getElementById('root')!;
if (q.get('still')) { root.className = 'still'; void still(root); }
else { useDay.setState({ today: dayKey(), loaded: true, content: { date: dayKey() } }); createRoot(root).render(<StrictMode><Range /></StrictMode>); (window as any).ready = true; }
