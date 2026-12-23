// Crawford on a page of its own (/crawford.html), for trying it without either computer. Its saves are kept apart from the real ones.
// `?again` (or `#again`) starts the night over. `?at=wish&guest=4` starts it at any point (while developing).
import { createRoot } from 'react-dom/client';
import { useDay } from '../../core/day';
import { useGameState } from '../state';
import type { GameHost } from '../types';
import CrawfordView from './CrawfordView';
import { record } from './logic';

const q = new URLSearchParams(location.search), again = q.has('again') || location.hash === '#again', day = useDay.getState().today;
if (again || q.has('at')) { useGameState.getState().patch('crawford', day, { begun: undefined, step: undefined, placed: undefined, photo: undefined, savedAt: undefined, file: undefined, held: null, left: undefined, wrong: 0 }); history.replaceState(null, '', location.pathname + (q.has('at') ? location.search : '')); }
if (import.meta.env.DEV && q.has('at')) { const chairs = [9, 1, 2, 6, 7, 10, 4, 3, 8, 5], n = Math.min(10, Number(q.get('guest') ?? 1) - 1); useGameState.getState().patch('crawford', day, { begun: true, step: q.get('at'), left: 60000, placed: chairs.slice(0, q.get('at') === 'send' ? n + 1 : q.get('at') === 'photo' || q.get('at') === 'done' ? 10 : n).map((seat) => ({ seat, late: false, secs: 20, wrong: 0 })) }); }
if (import.meta.env.DEV) (window as any).__record = () => record(day);
const host: GameHost = { fileBrowser: 'the folder', trashName: 'Trash', displayName: (n) => n.name, reveal: () => {}, openFolder: () => {}, putBack: () => {}, sounds: () => true, close: () => {} };
void useDay.getState().load();
createRoot(document.getElementById('root')!).render(<div style={{ position: 'fixed', inset: 0 }}><CrawfordView ticket={{ game: 'crawford', day }} host={host} winId="page" /></div>);
