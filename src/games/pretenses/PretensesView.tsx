// The Pretenses window: opening night in a white gallery. Three guests know what the draped piece
// is about; you don't. Three rounds of clues, one line from you each time, then you engrave the word
// on its plaque. Everyone agrees with whatever you say, and the cloth never comes off.
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/newsreader';
import '@fontsource-variable/newsreader/wght-italic.css';
import './pretenses.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useFS } from '../../core/fs';
import { useDay } from '../../core/day';
import { parseDayKey, MONTHS } from '../../core/time';
import { useGameState } from '../state';
import { readSaveData } from '../tickets';
import type { GameViewProps } from '../types';
import { GUESTS, ROUNDS, plain, type PretensesPuzzle } from './data';
import { record, begin, hold, say, draft, engrave, cardOrder, savePretenses, GUESS_MAX, type PretensesRecord, type PretensesSave } from './logic';
import { Defs, Guest, Piece } from './art';
import { playPretenses } from './sound';

const shortDay = (day: string) => { const d = parseDayKey(day); return `${MONTHS[d.getMonth()]} ${d.getDate()}`; };
const NOD_MS = 2300;
const FINALE_MS = 3600;

export default function PretensesView({ ticket, host, fileId }: GameViewProps) {
  const today = useDay((s) => s.today);
  const loaded = useDay((s) => s.loaded);
  const content = useDay((s) => s.content);
  useGameState((s) => s.records);
  const nodes = useFS((s) => s.nodes);
  const day = ticket.day;
  const puzzle = day === today ? content?.games?.pretenses : undefined;
  const r = record(day);
  const [entered, setEntered] = useState(false);
  const file = nodes[r.file ?? fileId ?? ''];
  const fileSaved = !!readSaveData<PretensesSave>(file?.content)?.guess;

  if (day < today) return <Shell state="dark"><Notice title="This opening closed at midnight." text={`Pretenses for ${shortDay(day)} can’t be played anymore. A new piece arrives with each day’s files.`} action={{ label: 'Open Tasks', run: () => host.openFolder('tasks') }} /></Shell>;
  if (day > today) return <Shell state="dark"><Notice title="They’re still hanging the lights." text={`This one opens on ${shortDay(day)}. Come back then.`} /></Shell>;
  if (!loaded) return <Shell state="dark">{null}</Shell>;
  if (!puzzle) return <Shell state="dark"><Notice title="The gallery is closed today." text="Today’s files don’t include Pretenses. Check Tasks for today’s lineup." action={{ label: 'Open Tasks', run: () => host.openFolder('tasks') }} /></Shell>;
  if (!r.guess && (!r.begun || !entered)) return <Shell state="lobby"><Lobby day={day} r={r} sounds={host.sounds} onEnter={() => { begin(day); setEntered(true); }} /></Shell>;
  return <Opening day={day} puzzle={puzzle} r={r} host={host} saved={fileSaved} fileName={file ? host.displayName(file) : 'Pretenses'} inFinished={file?.parent === 'finished'}
    onSave={() => { if (savePretenses(day, fileId)) playPretenses('save', host.sounds()); }} />;
}

function Shell({ state, children }: { state: string; children: ReactNode }) {
  return <div className={`pt pt-is-${state}`}><Defs />{children}</div>;
}

// ---------- the lobby: the lights come up one at a time ----------
function Lobby({ day, r, sounds, onEnter }: { day: string; r: PretensesRecord; sounds: () => boolean; onEnter: () => void }) {
  useEffect(() => { const ts = [250, 850, 1350].map((t) => window.setTimeout(() => playPretenses('light', sounds()), t)); return () => ts.forEach((t) => window.clearTimeout(t)); }, []);
  const round = r.picks?.length ?? 0;
  return (
    <div className="pt-lobby">
      <div className="pt-wall" /><div className="pt-floor" />
      <div className="pt-beam pt-beam-c" /><div className="pt-beam pt-beam-l" /><div className="pt-beam pt-beam-r" />
      <h1 className="pt-title">Pretenses</h1>
      <div className="pt-lobby-cast">
        <span className="pt-g1"><Guest id="ines" height={262} /></span><span className="pt-g2"><Guest id="theo" height={256} /></span>
        <span className="pt-pc"><i className="pt-pool" /><Piece height={318} /></span>
        <span className="pt-g3"><Guest id="bo" height={246} /></span>
      </div>
      <div className="pt-card-label">
        <b>Untitled, {shortDay(day)}</b>
        <p>Everyone here knows what this piece is about. You don’t. Don’t let on.</p>
        <button className="pt-btn" data-autofocus autoFocus onClick={onEnter}>{r.begun ? (round < ROUNDS ? `Back to round ${round + 1}` : 'Back to the plaque') : 'Walk in confidently'}</button>
      </div>
    </div>
  );
}

// ---------- the opening ----------
interface OpeningProps { day: string; puzzle: PretensesPuzzle; r: PretensesRecord; host: GameViewProps['host']; saved: boolean; fileName: string; inFinished: boolean; onSave: () => void }
function Opening({ day, puzzle, r, host, saved, fileName, inFinished, onSave }: OpeningProps) {
  const picks = r.picks ?? [];
  const [nodding, setNodding] = useState<number | null>(null);
  const [finale, setFinale] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
  // while they agree with you, the room stays on the round you just answered
  const round = nodding ?? Math.min(picks.length, ROUNDS - 1);
  const stage: 'round' | 'nod' | 'plaque' | 'finale' | 'done' = nodding != null ? 'nod' : r.guess ? (finale ? 'finale' : 'done') : picks.length >= ROUNDS ? 'plaque' : 'round';

  const speak = () => {
    if (r.choice == null || stage !== 'round') return;
    setNodding(picks.length); say(day); playPretenses('say', host.sounds());
    later(() => setNodding(null), NOD_MS);
  };
  const finish = () => {
    if (!plain(r.draft ?? '')) return;
    setFinale(true); engrave(day); playPretenses('engrave', host.sounds());
    later(() => playPretenses('dim', host.sounds()), 1900);
    later(() => setFinale(false), FINALE_MS);
  };
  // each new round's clues are said one after another
  useEffect(() => { if (stage !== 'round') return; const ts = [0, 1, 2].map((k) => window.setTimeout(() => playPretenses('clue', host.sounds()), 250 + k * 700)); return () => ts.forEach((t) => window.clearTimeout(t)); }, [stage, round]);

  const progress = stage === 'nod' ? round + 1 : picks.length + (r.guess ? 1 : 0);
  const label = stage === 'finale' || stage === 'done' ? 'Finished' : stage === 'plaque' ? 'The plaque' : `Round ${round + 1} of ${ROUNDS}`;
  return (
    <Shell state={`open pt-stage-${stage} pt-round-${round}`}>
      <div className="pt-scene">
        <div className="pt-wall" /><div className="pt-floor" />
        <div className="pt-progress"><span>{label}</span><div role="progressbar" aria-valuemin={0} aria-valuemax={ROUNDS + 1} aria-valuenow={progress}>{Array.from({ length: ROUNDS + 1 }, (_, i) => <i key={i} className={i < progress ? 'is-full' : ''} />)}</div></div>
        {GUESTS.map((g, gi) => (
          <section key={g.id} className={`pt-text pt-text-${g.id}`} style={{ '--g': gi } as CSSProperties}>
            <header><b>{g.name}</b> {g.who}</header>
            {puzzle.rounds.slice(0, round + 1).map((x, i) => <p key={i} className={i === round && stage !== 'plaque' && !r.guess ? 'is-new' : ''}>{x.clues[g.id]}</p>)}
          </section>
        ))}
        <section className="pt-text pt-text-you">
          <header><b>You</b> {picks.length ? 'said' : 'haven’t said a word'}</header>
          {picks.map((k, i) => <p key={i} className={stage === 'nod' && i === round ? 'is-new' : ''}>{puzzle.rounds[i].lines[k]?.text}</p>)}
        </section>
        <div className="pt-cast">
          {GUESTS.map((g, gi) => <span key={g.id} className={`pt-spot pt-spot-${g.id}`} style={{ '--g': gi } as CSSProperties}><i className="pt-pool" /><Guest id={g.id} height={[212, 206, 198][gi]} /></span>)}
          <span className="pt-spot pt-spot-piece"><i className="pt-pool" /><Piece height={226} plaque={r.guess} /></span>
        </div>
        <div className="pt-dark" />
      </div>
      <div className="pt-tray">
        {(stage === 'round' || stage === 'nod') && <Cards key={round} day={day} puzzle={puzzle} round={round} chosen={stage === 'nod' ? picks[round] : r.choice ?? null} locked={stage === 'nod'} onSpeak={speak} sounds={host.sounds} />}
        {stage === 'plaque' && <Plaque day={day} text={r.draft ?? ''} onDone={finish} />}
        {stage === 'finale' && <div className="pt-finale" aria-live="polite">Everyone agrees it’s the perfect word.</div>}
        {stage === 'done' && (
          <div className="pt-end">
            <div><h2>The cloth stays on.</h2>
              <p>{saved ? (inFinished ? <>Saved in <b>{fileName}</b>, in Finished. Submit your folder whenever you’re ready.</> : <>Saved in <b>{fileName}</b>. Put it in Finished, then submit your folder.</>) : <>Save this Pretenses file to finish. Nobody will correct you tonight.</>}</p></div>
            <button className="pt-btn" data-autofocus autoFocus disabled={saved} onClick={onSave}>{saved ? 'Saved' : 'Save Pretenses'}</button>
          </div>
        )}
      </div>
    </Shell>
  );
}

function Cards({ day, puzzle, round, chosen, locked, onSpeak, sounds }: { day: string; puzzle: PretensesPuzzle; round: number; chosen: number | null; locked: boolean; onSpeak: () => void; sounds: () => boolean }) {
  const order = useMemo(() => cardOrder(day, round, puzzle.rounds[round]), [day, round, puzzle]);
  const root = useRef<HTMLDivElement>(null);
  const take = (k: number) => { if (locked) return; if (k !== chosen) playPretenses('card', sounds()); hold(day, k); };
  const key = (e: React.KeyboardEvent) => {
    const at = chosen == null ? -1 : order.indexOf(chosen);
    const go = (i: number) => { e.preventDefault(); e.stopPropagation(); take(order[i]); root.current?.querySelectorAll<HTMLElement>('.pt-line')[i]?.focus(); };
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') go((at + 1) % 5);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go((at + 4 + (at < 0 ? 1 : 0)) % 5);
    else if (/^[1-5]$/.test(e.key)) go(Number(e.key) - 1);
    else if (e.key === 'Enter' && chosen != null && !locked) { e.preventDefault(); e.stopPropagation(); onSpeak(); }
  };
  return (
    <div className={`pt-cards ${locked ? 'is-locked' : ''}`} ref={root} onKeyDown={key}>
      <div className="pt-lines" role="radiogroup" aria-label="What do you say?">
        {order.map((k, i) => (
          <button key={k} role="radio" aria-checked={chosen === k} disabled={locked} data-autofocus={i === 0 || undefined} className={`pt-line ${chosen === k ? 'is-held' : ''}`} style={{ '--i': i } as CSSProperties} onClick={() => take(k)}>{puzzle.rounds[round].lines[k].text}</button>
        ))}
      </div>
      <div className="pt-say"><span>{locked ? 'They all nod. Of course they do.' : chosen == null ? 'Say something that fits whatever they’re talking about.' : 'Once it’s said, it’s said.'}</span><button className="pt-btn" disabled={chosen == null || locked} onClick={onSpeak}>Say it</button></div>
    </div>
  );
}

function Plaque({ day, text, onDone }: { day: string; text: string; onDone: () => void }) {
  const ok = !!plain(text);
  return (
    <form className="pt-plaqueform" onSubmit={(e) => { e.preventDefault(); if (ok) onDone(); }}>
      <label htmlFor="pt-word">They want you to name it. One word: what is everyone talking about?</label>
      <div className="pt-brass"><i /><i /><i /><i />
        <input id="pt-word" data-autofocus autoFocus autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} maxLength={GUESS_MAX} placeholder="Name the piece" value={text} onChange={(e) => draft(day, e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
      </div>
      <button className="pt-btn" disabled={!ok}>Engrave it</button>
      <small>Brass is permanent.</small>
    </form>
  );
}

function Notice({ title, text, action }: { title: string; text: string; action?: { label: string; run: () => void } }) {
  return <div className="pt-notice"><Piece height={240} /><div><h2>{title}</h2><p>{text}</p>{action && <button className="pt-btn" data-autofocus autoFocus onClick={action.run}>{action.label}</button>}</div></div>;
}
