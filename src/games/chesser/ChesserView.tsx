// The Chesser window. A showy start page and finish page; quiet, minimal boards in between.
// Five positions, one move each. Undo until you continue; continue locks the board in.
// When all five are played, File ▸ Save (or the Save button) writes the moves into the Chesser file.
// Nothing here says whether a move was good: results only appear after submitting.
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/inter';
import './chesser.css';
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Chess } from 'chess.js';
import { useFS } from '../../core/fs';
import { useDay } from '../../core/day';
import { parseDayKey, MONTHS, DAYS_LONG } from '../../core/time';
import { useGameState } from '../state';
import { readSaveData } from '../tickets';
import type { GameViewProps } from '../types';
import { BOARDS, type ChesserPuzzle } from './data';
import { record, begin, play, undo, continueOn, finished, san, saveChesser, type ChesserSave } from './logic';
import { ChessBoard, MiniBoard } from './Board';
import { Piece, PieceDefs } from './pieces';
import { playChesser } from './sound';

const longDay = (day: string) => { const d = parseDayKey(day); return `${DAYS_LONG[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`; };
const shortDay = (day: string) => { const d = parseDayKey(day); return `${MONTHS[d.getMonth()]} ${d.getDate()}`; };
const sideOf = (fen: string) => (new Chess(fen).turn() === 'w' ? 'White' : 'Black');

export default function ChesserView({ ticket, host, fileId }: GameViewProps) {
  const today = useDay((s) => s.today);
  const loaded = useDay((s) => s.loaded);
  const content = useDay((s) => s.content);
  useGameState((s) => s.records);
  const nodes = useFS((s) => s.nodes);
  const day = ticket.day;
  const puzzle = day === today ? content?.games?.chesser : undefined;
  const rec = record(day);
  const [entered, setEntered] = useState(false);
  const [savedFile, setSavedFile] = useState<string | undefined>(fileId);
  const file = savedFile ? nodes[savedFile] : undefined;
  const fileSaved = !!readSaveData<ChesserSave>(file?.content)?.moves;

  let screen: 'loading' | 'expired' | 'early' | 'absent' | 'start' | 'play' | 'done';
  if (day < today) screen = 'expired';
  else if (day > today) screen = 'early';
  else if (!loaded) screen = 'loading';
  else if (!puzzle) screen = 'absent';
  else if (finished(day)) screen = 'done';
  else if (!rec.started || !entered) screen = 'start';
  else screen = 'play';

  const save = () => {
    const id = saveChesser(day, savedFile);
    if (id) { setSavedFile(id); playChesser('save', host.sounds()); }
  };

  return (
    <div className={`cz cz-screen-${screen}`}>
      <PieceDefs />
      <div className="cz-bg" />
      {screen === 'start' && puzzle && (
        <Start day={day} resume={rec.started ? (rec.current ?? 0) + 1 : 0}
          onBegin={() => { begin(day); setEntered(true); playChesser('begin', host.sounds()); }} />
      )}
      {screen === 'play' && puzzle && <Play day={day} puzzle={puzzle} host={host} />}
      {screen === 'done' && puzzle && (
        <Done day={day} puzzle={puzzle} host={host} saved={fileSaved} fileName={file ? host.displayName(file) : 'Chesser'}
          inFinished={file?.parent === 'finished'} onSave={save} />
      )}
      {screen === 'expired' && <Notice title="This game expired at midnight." text={`Chesser for ${shortDay(day)} can’t be played anymore. A new one arrives with each day’s files.`} action={{ label: 'Open Tasks', run: () => host.openFolder('tasks') }} />}
      {screen === 'early' && <Notice title="This game isn’t ready yet." text={`It’s for ${longDay(day)}. Come back then.`} />}
      {screen === 'absent' && <Notice title="No Chesser today." text="Today’s files don’t include Chesser. Check Tasks for today’s lineup." action={{ label: 'Open Tasks', run: () => host.openFolder('tasks') }} />}
    </div>
  );
}

// ---------- start: a glass board assembles, a knight hops in, the ! lands ----------
function Start({ day, resume, onBegin }: { day: string; resume: number; onBegin: () => void }) {
  const tiles = useMemo(() => Array.from({ length: 64 }, (_, i) => ({ r: Math.floor(i / 8), c: i % 8 })), []);
  return (
    <div className="cz-start">
      <div className="cz-meta"><span>{longDay(day).toUpperCase()}</span><span>{BOARDS} BOARDS</span></div>
      <div className="cz-start-body">
      <div className="cz-stage">
        <div className="cz-plane">
          {tiles.map(({ r, c }) => <i key={r * 8 + c} className={(r + c) % 2 ? 'is-dark' : 'is-light'} style={{ '--d': `${(r + c) * 34}ms` } as CSSProperties} />)}
        </div>
        <div className="cz-hero">
          <div className="cz-hero-shadow" />
          <div className="cz-hero-knight"><Piece type="n" color="b" size={150} /></div>
          <div className="cz-bang" aria-hidden><span /><b /></div>
        </div>
      </div>
      <h1 className="cz-title">Chesser</h1>
      <p className="cz-tag">Five positions. One best move on each.</p>
      <button className="cz-btn cz-btn-primary" data-autofocus autoFocus onClick={onBegin}>
        {resume ? `Resume · Board ${resume} of ${BOARDS}` : 'Begin'}
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden><path d="M3 8 H12 M8.5 4.5 L12 8 L8.5 11.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <p className="cz-fine">Undo freely. Once you continue, that board is locked in.</p>
      </div>
    </div>
  );
}

// ---------- play: one board at a time ----------
const BOARD_MAX = 416;
/** Everything on the page that isn't the board: header, prompt, status, buttons, note. */
const AROUND_BOARD = 264;
function Play({ day, puzzle, host }: { day: string; puzzle: ChesserPuzzle; host: GameViewProps['host'] }) {
  const r = record(day);
  const i = r.current ?? 0;
  const board = puzzle.boards[i];
  const played = r.moves?.[i] ?? null;
  const side = sideOf(board.fen);
  const last = i === BOARDS - 1;
  // short screens get a shorter window: shrink the board so Undo and Continue always fit
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(BOARD_MAX);
  useLayoutEffect(() => {
    const el = root.current; if (!el) return;
    const fit = () => { if (el.clientHeight) setSize(Math.max(256, Math.min(BOARD_MAX, Math.floor((el.clientHeight - AROUND_BOARD) / 8) * 8))); };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const lockIn = () => { continueOn(day); playChesser(last ? 'finish' : 'lock', host.sounds()); };
  return (
    <div className="cz-play" ref={root} tabIndex={-1} onKeyDown={(e) => { if (e.key === 'Enter' && played && !(e.target as HTMLElement).closest('button')) lockIn(); }}>
      <header className="cz-bar">
        <span className="cz-mark">Chesser</span>
        <span className="cz-pips" aria-label={`Board ${i + 1} of ${BOARDS}`}>
          {Array.from({ length: BOARDS }, (_, k) => <i key={k} className={k < i ? 'is-done' : k === i ? 'is-now' : ''} />)}
        </span>
        <span className="cz-count">Board {i + 1} of {BOARDS}</span>
      </header>
      <div className="cz-prompt" key={`p${i}`}>
        <h2>Find the best move.</h2>
        <span className={`cz-side is-${side.toLowerCase()}`}><i />{side} to move</span>
      </div>
      <div className="cz-board-wrap" key={`b${i}`}>
        <ChessBoard fen={board.fen} played={played} size={size}
          onPick={() => playChesser('pick', host.sounds())}
          onMove={(m) => { const cap = !!new Chess(board.fen).get(m.slice(2, 4) as never); play(day, m); playChesser(cap ? 'capture' : 'place', host.sounds()); }} />
      </div>
      <div className="cz-status">{played ? <>You played <b>{san(board, played)}</b>.</> : 'Choose a piece, then where it goes.'}</div>
      <div className="cz-actions">
        <button className="cz-btn cz-btn-ghost" disabled={!played} onClick={() => { undo(day); playChesser('undo', host.sounds()); }}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden><path d="M5 4 L2 7 L5 10 M2.5 7 H10 A3.5 3.5 0 0 1 10 14 H7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Undo
        </button>
        <button className="cz-btn cz-btn-primary" data-autofocus disabled={!played} onClick={lockIn}>
          {last ? 'Finish' : 'Continue'}
          <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden><path d="M3 8 H12 M8.5 4.5 L12 8 L8.5 11.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
      <p className="cz-fine">{last ? 'Finishing locks in your last move.' : 'Continuing locks this board in. You can’t come back to it.'}</p>
    </div>
  );
}

// ---------- done: every move, then Save ----------
function Done({ day, puzzle, host, saved, fileName, inFinished, onSave }: { day: string; puzzle: ChesserPuzzle; host: GameViewProps['host']; saved: boolean; fileName: string; inFinished: boolean; onSave: () => void }) {
  const moves = record(day).moves ?? [];
  const [open, setOpen] = useState<number | null>(null);
  void host;
  return (
    <div className={`cz-done ${saved ? 'is-saved' : ''}`}>
      <div className="cz-fan" aria-hidden>
        {puzzle.boards.map((b, k) => (
          <div key={k} className="cz-fan-card" style={{ '--k': k, '--rot': `${(k - 2) * 7}deg`, '--lift': `${Math.abs(k - 2) * 7}px` } as CSSProperties}>
            <MiniBoard fen={b.fen} uci={moves[k]} size={84} />
          </div>
        ))}
      </div>
      <h2 className="cz-done-title">All five boards played.</h2>
      <p className="cz-done-sub">
        {saved
          ? (inFinished ? <>Saved in <b>{fileName}</b>, in Finished. Submit your folder whenever you’re ready.</> : <>Saved in <b>{fileName}</b>. Put it in Finished, then submit your folder.</>)
          : <>Save this Chesser file to finish. You’ll see how you did after you submit.</>}
      </p>
      <div className="cz-list">
        {puzzle.boards.map((b, k) => {
          const m = moves[k];
          const isOpen = open === k;
          return (
            <div key={k} className={`cz-row ${isOpen ? 'is-open' : ''}`} style={{ '--k': k } as CSSProperties}>
              <button className="cz-row-head" onClick={() => setOpen(isOpen ? null : k)} aria-expanded={isOpen}>
                <span className="cz-row-n">{k + 1}</span>
                <span className={`cz-side is-${sideOf(b.fen).toLowerCase()}`}><i />{sideOf(b.fen)}</span>
                <span className="cz-row-move">{m ? san(b, m) : '—'}</span>
                <svg className="cz-chev" viewBox="0 0 16 16" width="14" height="14" aria-hidden><path d="M4 6 L8 10 L12 6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              <div className="cz-row-body"><div><div className="cz-row-inner"><MiniBoard fen={b.fen} uci={m} size={176} /></div></div></div>
            </div>
          );
        })}
      </div>
      <button className="cz-btn cz-btn-primary cz-save" data-autofocus autoFocus disabled={saved} onClick={onSave}>
        {saved
          ? <><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden><path d="M3 8.5 L6.5 12 L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>Saved</>
          : <>Save Chesser<span className="cz-kbd">File ▸ Save</span></>}
      </button>
    </div>
  );
}

function Notice({ title, text, action }: { title: string; text: string; action?: { label: string; run: () => void } }) {
  return (
    <div className="cz-notice">
      <div className="cz-notice-knight"><Piece type="n" color="b" size={96} /></div>
      <h2>{title}</h2>
      <p>{text}</p>
      {action && <button className="cz-btn cz-btn-primary" data-autofocus autoFocus onClick={action.run}>{action.label}</button>}
    </div>
  );
}
