// The weather range: a page for looking at the shared world in any conditions, and for trying it on a real computer.
// Not part of the site. `npm run dev` then /weather.html, or `npm run weather` for a single file that opens anywhere.
//
// ?still=1 draws nothing until asked, for screenshots: w= weather, t= HH:MM, d= date, v= view, f= facing, q= quality, seed=, bare=1 (sky only).
import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useDay } from '../../core/day';
import { dayKey } from '../../core/time';
import { parseWeather, seasonalWeather } from '../forecast';
import { WEATHER_IDS } from '../conditions';
import type { Level } from '../quality';
import type { World } from '../world';
import { WorldView } from '../WorldView';
import { VALLEY, VIEWS, type ValleyView, type ViewName } from './views';
import './range.css';

const q = new URLSearchParams(location.search);
const aim = (w: World, v: ViewName | ValleyView) => { const { at, look, fov } = v in VALLEY ? VALLEY[v as ValleyView] : VIEWS[v as ViewName]; w.camera.fov = fov; w.camera.position.set(...at); w.camera.lookAt(...look); w.camera.updateProjectionMatrix(); w.cut(); };

async function still(host: HTMLElement) {
  const { createWorld } = await import('../world'), at = q.get('t') ? new Date(`${q.get('d') ?? '2026-06-21'}T${q.get('t')}`) : null;
  const world = await createWorld(host, { weather: q.get('w') ?? undefined, seed: q.get('seed') ?? 'range', facing: Number(q.get('f') ?? 0), clock: at ? () => at : undefined, quality: (q.get('q') as Level) ?? undefined });
  const valley = q.get('place') === 'valley';
  if (valley) Object.assign(window, { valley: (await import('./valley')).buildValley(world) }); else if (!q.get('bare')) (await import('./place')).buildPlace(world);
  aim(world, (q.get('v') as ViewName | ValleyView) ?? (valley ? 'Dock' : 'Road')); Object.assign(window, { world, ready: true });
}

interface Moment { name: string; line: string; time: string; date: string; view: ViewName; }
const MOMENTS: Moment[] = [
  { name: 'Golden evening', line: 'fair', time: '19:05', date: '2026-06-21', view: 'Lake' },
  { name: 'Storm at night', line: 'thunderstorm', time: '22:10', date: '2026-07-14', view: 'Road' },
  { name: 'Northern lights', line: 'frost', time: '23:00', date: '2026-02-02', view: 'Road' },
  { name: 'Waiting out a downpour', line: 'downpour', time: '15:30', date: '2026-04-18', view: 'Shelter' },
  { name: 'First snow', line: 'snow', time: '11:00', date: '2026-12-22', view: 'Road' },
  { name: 'Mist off the lake', line: 'mist', time: '07:10', date: '2026-09-20', view: 'Lake' },
];
const LEVELS: ['auto' | Level, string][] = [['auto', 'Automatic'], ['low', 'Low'], ['standard', 'Standard'], ['rich', 'Rich'], ['high', 'High']];
const clockText = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

/** Drag to look, W A S D or the arrow keys to walk. */
function hands(world: World) {
  const el = world.canvas, cam = world.camera, held = new Set<string>(); let drag: [number, number] | null = null; cam.rotation.order = 'YXZ';
  const down = (e: PointerEvent) => { drag = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); }, up = () => { drag = null; };
  const move = (e: PointerEvent) => { if (!drag) return; const k = (cam.fov * Math.PI) / 180 / el.clientHeight; cam.rotation.y += (e.clientX - drag[0]) * k; cam.rotation.x = Math.max(-1.3, Math.min(1.45, cam.rotation.x + (e.clientY - drag[1]) * k)); cam.rotation.z = 0; drag = [e.clientX, e.clientY]; };
  const typing = (e: KeyboardEvent) => !!(e.target as HTMLElement).closest('input, select, textarea, button'), key = (e: KeyboardEvent) => { if (typing(e) || e.metaKey || e.ctrlKey) return; held.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); }, off = (e: KeyboardEvent) => held.delete(e.code), blur = () => held.clear();
  el.style.touchAction = 'none'; el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); addEventListener('keydown', key); addEventListener('keyup', off); addEventListener('blur', blur);
  const any = (...k: string[]) => (k.some((x) => held.has(x)) ? 1 : 0);
  const stop = world.onFrame((_t, dt) => {
    const f = any('KeyW', 'ArrowUp') - any('KeyS', 'ArrowDown'), r = any('KeyD', 'ArrowRight') - any('KeyA', 'ArrowLeft'); if (!f && !r) return;
    const a = cam.rotation.y, v = (held.has('ShiftLeft') ? 4.4 : 1.9) * dt / Math.hypot(f, r), p = cam.position;
    p.x = Math.max(-34, Math.min(34, p.x + (-Math.sin(a) * f + Math.cos(a) * r) * v)); p.z = Math.max(-5.4, Math.min(11, p.z + (-Math.cos(a) * f - Math.sin(a) * r) * v)); p.y += ((p.z < -2.2 ? 1.1 : 1.62) - p.y) * Math.min(1, dt * 5);
  });
  return () => { stop(); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); removeEventListener('keydown', key); removeEventListener('keyup', off); removeEventListener('blur', blur); };
}

function Range() {
  const today = dayKey(), world = useRef<World | null>(null), [ready, setReady] = useState(false), sound = useRef(false);
  const [line, setLine] = useState<string>(''), [live, setLive] = useState(true), [min, setMin] = useState(() => new Date().getHours() * 60 + new Date().getMinutes()), [date, setDate] = useState(today);
  const [view, setView] = useState<ViewName>('Road'), [level, setLevel] = useState<'auto' | Level>('auto'), [loud, setLoud] = useState(false), [now, setNow] = useState<World['now'] | null>(null);
  const value: unknown = useMemo(() => { const t = line.trim(); if (!t) return undefined; if (t.startsWith('[')) { try { return JSON.parse(t); } catch { return null; } } return t.replace(/^"|"$/g, ''); }, [line]);
  const good = value === undefined || parseWeather(value) !== null, picked = typeof value === 'string' ? value : value === undefined ? seasonalWeather(live ? today : date) : null;
  sound.current = loud;

  useEffect(() => { if (ready && good) world.current?.setWeather(value); }, [ready, value, good]);
  useEffect(() => { if (!ready) return; const at = new Date(`${date || today}T00:00`); at.setMinutes(min); world.current?.setClock(live ? () => new Date() : () => at); }, [ready, live, min, date]);
  useEffect(() => { if (ready && world.current) aim(world.current, view); }, [ready, view]);
  useEffect(() => { if (ready && world.current) world.current.quality = level; }, [ready, level]);
  useEffect(() => { const t = setInterval(() => { const w = world.current; if (w?.now) setNow({ ...w.now }); }, 400); return () => clearInterval(t); }, []);
  const go = (m: Moment) => { setLine(m.line); setLive(false); setMin(mins(m.time)); setDate(m.date); setView(m.view); if (view === m.view && world.current) aim(world.current, m.view); };
  const shown = live ? new Date().getHours() * 60 + new Date().getMinutes() : min;

  return (
    <main>
      <section className="look">
        <WorldView label="A lakeside road with a bus shelter, a street lamp and mountains across the water" sounds={() => sound.current}
          build={async (w) => { const { buildPlace } = await import('./place'); buildPlace(w); aim(w, 'Road'); world.current = w; (window as any).world = w; const undo = hands(w); setReady(true); return () => { undo(); world.current = null; setReady(false); }; }}>
          <p className="hint">Drag to look around. W A S D to walk, Shift to hurry.</p>
        </WorldView>
      </section>
      <aside>
        <header><h1>Weather range</h1><p>The sky, light and weather every Graphical and 3D game will share.</p></header>

        <div className="meter" role="status">
          <b>{now?.fps ? Math.round(now.fps) : '–'}</b><span>frames a second</span>
          <small>{now ? `${now.pixels[0]} × ${now.pixels[1]}, ${now.level} detail${now.gpuMs ? `, ${now.gpuMs.toFixed(1)} ms of graphics work` : ''}` : 'Getting ready'}</small>
        </div>

        <fieldset><legend>Moments</legend><div className="chips">{MOMENTS.map((m) => <button key={m.name} type="button" onClick={() => go(m)}>{m.name}</button>)}<button type="button" onClick={() => { setLine(''); setLive(true); setDate(today); }}>Right now</button></div></fieldset>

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

        <fieldset><legend>Stand at</legend><div className="chips">{(Object.keys(VIEWS) as ViewName[]).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => { setView(v); if (world.current) aim(world.current, v); }}>{v}</button>)}</div></fieldset>

        <fieldset><legend>Extras</legend>
          <div className="chips"><button type="button" aria-pressed={loud} onClick={() => setLoud(!loud)}>Sound</button><button type="button" onClick={() => world.current?.strike(1.6, -14)}>Strike lightning</button></div>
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
