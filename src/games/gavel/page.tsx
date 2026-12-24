// Gavel on a page of its own (/gavel.html), for trying it without either computer. Its saves are kept apart from the real ones.
// `?again` (or `#again`) starts the case over. While developing: `?plain` leaves the pictures out, `?case=voss` opens a case from cases/ instead of today's, and
// `?at=hearing&n=2` starts at any step (n: which interruption, action or part of the hearing; `&asked=interview:nadia,evidence:phone` for what was asked for).
import { createRoot } from 'react-dom/client';
import { useDay } from '../../core/day';
import { useGameState } from '../state';
import type { GameHost } from '../types';
import GavelView from './GavelView';
import { actionId, type GavelCase } from './data';
import { record } from './logic';

const q = new URLSearchParams(location.search), again = q.has('again') || location.hash === '#again', day = useDay.getState().today, set = (r: Record<string, unknown>) => useGameState.getState().patch('gavel', day, r);
const host: GameHost = { fileBrowser: 'the folder', trashName: 'Trash', displayName: (n) => n.name, reveal: () => {}, openFolder: () => {}, putBack: () => {}, sounds: () => true, close: () => {} };
if (again || q.has('at')) { set({ begun: undefined, step: undefined, left: undefined, cut: 0, asked: [], acted: 0, heard: 0, read: [], ruling: undefined, savedAt: undefined, file: undefined }); if (!q.has('at')) history.replaceState(null, '', location.pathname + location.search.replace(/[?&]again/, '').replace(/^&/, '?')); }
await useDay.getState().load();
if (import.meta.env.DEV) {
  const id = q.get('case'); if (id) { const { parseCase } = await import('../../../tools/case/parse'), read = parseCase(await (await fetch(`/cases/${id}.case`)).text(), id), c: GavelCase = read.c, s = useDay.getState(); if (read.problems.length) console.warn(read.problems); useDay.setState({ content: { ...s.content!, games: { ...s.content!.games, gavel: c } } }); }
  const c = useDay.getState().content?.games?.gavel, at = q.get('at'), n = Number(q.get('n') ?? 0);
  if (at && c) set({ begun: true, step: at, left: at === 'queue' ? 30000 : n && c.interruptions[n - 1] ? c.interruptions[n - 1].at * 1000 + 3000 : 300000, cut: at === 'info' && n ? n - 1 : at === 'info' ? 0 : c.interruptions.length, asked: at === 'queue' ? [] : q.get('asked')?.split(',') ?? c.actions.slice(0, 3).map(actionId), acted: at === 'acts' ? n : 3, heard: at === 'hearing' ? n : 99, ruling: at === 'gavel' || at === 'done' ? { verdict: q.has('innocent') ? 'innocent' : 'guilty', charges: q.has('innocent') ? [] : c.charges.filter((x) => x.just).map((x) => x.id), next: q.has('innocent') ? c.referrals[0].who : null } : undefined });
  (window as any).__record = () => record(day);
}
createRoot(document.getElementById('root')!).render(<div style={{ position: 'fixed', inset: 0 }}><GavelView ticket={{ game: 'gavel', day }} host={host} winId="page" /></div>);
