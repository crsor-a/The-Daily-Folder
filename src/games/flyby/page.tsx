// Flyby on a page of its own (/flyby.html), for trying it without either computer. Its saves are kept apart from the real ones.
// `?again` (or `#again`) starts the trip over. While developing: `?plain` leaves the pictures out, `?banners=slipper` flies a day from banners/ instead of today's, `?n=7` starts at any banner (15 is the ending, 16 is after it), `?day=2026-07-04` tries any date,
// and `?look=dock` shows the lake alone (scene/look.ts).
import { createRoot } from 'react-dom/client';
import { useDay } from '../../core/day';
import { useGameState } from '../state';
import type { GameHost } from '../types';
import { TIME, record } from './logic';

const q = new URLSearchParams(location.search), root = document.getElementById('root')!;
if (import.meta.env.DEV && q.has('look')) { root.style.cssText = 'position:fixed;inset:0'; void import('./scene/look').then((m) => m.look(root)); } else {
  const { default: FlybyView } = await import('./FlybyView'), again = q.has('again') || location.hash === '#again', day = (import.meta.env.DEV && q.get('day')) || useDay.getState().today, set = (r: Record<string, unknown>) => useGameState.getState().patch('flyby', day, r);
  const host: GameHost = { fileBrowser: 'the folder', trashName: 'Trash', displayName: (n) => n.name, reveal: () => {}, openFolder: () => {}, putBack: () => {}, sounds: () => true, close: () => {} };
  if (again || q.has('n')) { set({ begun: undefined, given: undefined, up: false, home: undefined, savedAt: undefined, file: undefined }); if (!q.has('n')) history.replaceState(null, '', location.pathname + location.search.replace(/[?&]again/, '').replace(/^&/, '?')); }
  if (import.meta.env.DEV && q.has('day')) useDay.setState({ today: day });
  await useDay.getState().load();
  if (import.meta.env.DEV) {
    const name = q.get('banners'); if (name) { const { parseDay } = await import('../../../tools/flyby/banners/parse'), s = useDay.getState(), read = parseDay(await (await fetch(`/banners/${name}.flyby`)).text()); if (read.problems.length) console.warn(read.problems); useDay.setState({ content: { ...s.content!, games: { ...s.content!.games, flyby: read.d } } }); }
    const n = q.get('n'); if (n) set({ begun: true, given: Array.from({ length: Math.min(15, Number(n)) }, () => ({ text: '', ms: TIME })), home: Number(n) > 15 }); (window as any).__record = () => record(day);
  }
  createRoot(root).render(<div style={{ position: 'fixed', inset: 0 }}><FlybyView ticket={{ game: 'flyby', day }} host={host} winId="page" /></div>);
}
