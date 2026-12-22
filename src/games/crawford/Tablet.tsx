// The reservations tablet: a real page, laid over the glass of the tablet on the desk (scene/stage.ts bends it into place).
// Always 900 × 615 of its own pixels, so its layout never depends on the window.
import { fullName, GUESTS, type CrawfordPuzzle } from './data';
import { MINUTE, turn, type CrawfordRecord } from './logic';
import { describe } from './seats';

const STATE = { seated: 'Seated', expected: 'Expected', late: 'Running late' } as const;
interface Props { p: CrawfordPuzzle; r: Partial<CrawfordRecord>; live: boolean; wrong: string | null; clock: string; covered: boolean; onName: (id: string) => void; onLook: () => void; onSubmit: () => void }
export function Tablet({ p, r, live, wrong, clock, covered, onName, onLook, onSubmit }: Props) {
  const i = turn(r), placed = r.placed ?? [], naming = r.step === 'name' && live, asking = r.step === 'seat', g = p.guests[Math.min(i, GUESTS - 1)], names = [...p.guests].sort((a, b) => a.last.localeCompare(b.last)), at = p.guests.find((x) => x.id === wrong), left = Math.max(0, r.left ?? MINUTE) / MINUTE;
  return (
    <div className={`cf-page${naming ? ' is-naming' : ''}`}>
      <aside>
        <h2>Dinner service</h2>
        <ul>{p.groups.map((x) => <li key={x.name}><b>{x.name}</b><span>{x.size}</span><em>{STATE[x.state]}</em></li>)}<li className="is-ours"><b>{p.party}</b><span>{GUESTS}</span><em>Private dining room</em></li></ul>
        <h3>Notes on this party</h3>{p.notes.map((n) => <p key={n}>{n}</p>)}
      </aside>
      <main>
        <header><h2>{p.party}</h2><span>{placed.length} of {GUESTS} seated</span></header>
        <div className="cf-names">{names.map((x) => { const k = p.guests.indexOf(x), s = placed[k], here = k === i && (r.step === 'wish' || r.step === 'seat'); return <button key={x.id} disabled={!naming || !!s} className={`${s ? 'is-in' : ''}${here ? ' is-here' : ''}${wrong === x.id ? ' is-wrong' : ''}`} onClick={() => onName(x.id)}><b>{fullName(x)}</b><span>{s ? `Seat ${s.seat}` : here ? 'At the desk' : 'Expected'}</span></button>; })}</div>
        <footer>
          {asking ? <>
            <div className="cf-ask"><div><b>Seat for {fullName(g)}</b><p>{covered ? '' : g.says.wish}</p></div><time className={left <= 0.175 ? 'is-low' : ''}>{clock}</time></div>
            <i className="cf-left"><i style={{ transform: `scaleX(${left})` }} /></i>
            <div className="cf-acts"><span>{r.held ? <><b>Seat {r.held}</b> {describe(r.held)}</> : 'No seat chosen yet'}</span><button className={r.held ? 'is-quiet' : ''} onClick={onLook}>{r.held ? 'Look again' : 'Look at the table'}</button>{r.held && <button onClick={onSubmit}>Submit</button>}</div>
          </> : <p className="cf-hint" aria-live="polite">{at && naming ? (g.says.wrong ?? `“No, that’s not me. ${fullName(g)}.”`) : naming ? 'Who’s at the desk?' : i >= GUESTS ? 'Everyone has a chair.' : 'Waiting for the next guest.'}</p>}
        </footer>
      </main>
    </div>
  );
}
