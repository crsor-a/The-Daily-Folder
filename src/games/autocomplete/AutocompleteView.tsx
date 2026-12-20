// The Autocomplete window: a dark desktop messenger. Three chats, one after another. Each opens with
// thirty seconds of history to read, then the other side starts texting in bursts while three
// suggested replies wait above the composer. Fifteen seconds to pick; run out and autocomplete
// sends the highlighted middle one. Nobody ever says how it went.
import '@fontsource-variable/inter';
import './autocomplete.css';
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useFS } from '../../core/fs';
import { useDay } from '../../core/day';
import { parseDayKey, MONTHS, DAYS_LONG } from '../../core/time';
import { useGameState } from '../state';
import { readSaveData } from '../tickets';
import type { GameViewProps } from '../types';
import { CHATS, WARMUP_MS, TURN_MS, chatTitle, type AcChat, type AcPerson, type AutocompletePuzzle } from './data';
import { record, begin, pick, advance, arrivals, replay, saveAutocomplete, AUTO_PICK, type AcRecord, type AcSave, type Line } from './logic';
import { playAc } from './sound';

const longDay = (day: string) => { const d = parseDayKey(day); return `${DAYS_LONG[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`; };
const shortDay = (day: string) => { const d = parseDayKey(day); return `${MONTHS[d.getMonth()]} ${d.getDate()}`; };
const isAway = () => typeof document !== 'undefined' && (document.hidden || !document.hasFocus());

export default function AutocompleteView({ ticket, host, fileId }: GameViewProps) {
  const today = useDay((s) => s.today);
  const loaded = useDay((s) => s.loaded);
  const content = useDay((s) => s.content);
  useGameState((s) => s.records);
  const nodes = useFS((s) => s.nodes);
  const day = ticket.day;
  const puzzle = day === today ? content?.games?.autocomplete : undefined;
  const r = record(day);
  const [now, setNow] = useState(() => Date.now());
  const [savedFile, setSavedFile] = useState<string | undefined>(fileId);
  const file = savedFile ? nodes[savedFile] : undefined;
  const fileSaved = !!readSaveData<AcSave>(file?.content)?.picks;

  // the clock: ticks while the window is open; leaving is handled by the wall-clock rules in logic.ts
  useEffect(() => {
    if (!puzzle) return;
    const step = () => { const t = Date.now(); setNow(t); advance(day, puzzle, t, isAway()); };
    step();
    const id = window.setInterval(step, 100);
    window.addEventListener('focus', step); document.addEventListener('visibilitychange', step);
    return () => { window.clearInterval(id); window.removeEventListener('focus', step); document.removeEventListener('visibilitychange', step); };
  }, [day, puzzle]);

  let screen: 'loading' | 'expired' | 'early' | 'absent' | 'start' | 'app';
  if (day < today) screen = 'expired';
  else if (day > today) screen = 'early';
  else if (!loaded) screen = 'loading';
  else if (!puzzle) screen = 'absent';
  else if (!r.begun) screen = 'start';
  else screen = 'app';

  return (
    <div className={`ac ac-screen-${screen}`}>
      {screen === 'start' && <Landing day={day} onStart={() => { begin(day); playAc('start', host.sounds()); }} />}
      {screen === 'app' && puzzle && (
        <Messenger day={day} puzzle={puzzle} r={r} now={now} host={host} saved={fileSaved} fileName={file ? host.displayName(file) : 'Autocomplete'}
          inFinished={file?.parent === 'finished'} onSave={() => { const id = saveAutocomplete(day, savedFile); if (id) { setSavedFile(id); playAc('save', host.sounds()); } }} />
      )}
      {screen === 'expired' && <Notice title="These chats expired at midnight." text={`Autocomplete for ${shortDay(day)} can’t be played anymore. New chats arrive with each day’s files.`} action={{ label: 'Open Tasks', run: () => host.openFolder('tasks') }} />}
      {screen === 'early' && <Notice title="Nobody’s texting yet." text={`These chats are for ${longDay(day)}. Come back then.`} />}
      {screen === 'absent' && <Notice title="No Autocomplete today." text="Today’s files don’t include Autocomplete. Check Tasks for today’s lineup." action={{ label: 'Open Tasks', run: () => host.openFolder('tasks') }} />}
    </div>
  );
}

// ---------- the logo: a chat bubble with a text cursor and a ghost of the rest of the word ----------
function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg className="ac-logo" viewBox="0 0 32 32" width={size} height={size} aria-hidden>
      <defs><linearGradient id="ac-logo-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5aa2ff" /><stop offset="1" stopColor="#1f5cff" /></linearGradient></defs>
      <path d="M6 4 H26 A4 4 0 0 1 30 8 V20 A4 4 0 0 1 26 24 H14 L7.5 29 V24 H6 A4 4 0 0 1 2 20 V8 A4 4 0 0 1 6 4 Z" fill="url(#ac-logo-g)" />
      <rect x="8" y="10" width="7" height="2.6" rx="1.3" fill="#fff" />
      <rect x="16.5" y="10" width="7" height="2.6" rx="1.3" fill="#fff" opacity=".38" />
      <rect x="15.2" y="8" width="1.6" height="9" rx=".8" fill="#fff" />
      <rect x="8" y="15.4" width="11" height="2.6" rx="1.3" fill="#fff" opacity=".38" />
    </svg>
  );
}

// ---------- start page ----------
function Landing({ day, onStart }: { day: string; onStart: () => void }) {
  return (
    <div className="ac-landing">
      <div className="ac-meta"><span>{longDay(day).toUpperCase()}</span><span>{CHATS} CHATS</span></div>
      <div className="ac-floaters" aria-hidden>
        <span className="ac-fl ac-fl-1">ok dont be mad</span>
        <span className="ac-fl ac-fl-2 is-me">lmaooo wait what</span>
        <span className="ac-fl ac-fl-3">lol.</span>
        <span className="ac-fl ac-fl-4 is-me">i’m on my way 🙏</span>
        <span className="ac-fl ac-fl-5">who’s paying the deposit</span>
      </div>
      <div className="ac-landing-body">
        <Logo size={58} />
        <h1 className="ac-word" aria-label="Autocomplete">
          {'Auto'.split('').map((c, i) => <span key={i} className="ac-typed" style={{ '--i': i } as CSSProperties}>{c}</span>)}
          <span className="ac-ghostword">complete</span>
          <span className="ac-caret" />
          <kbd className="ac-tabkey">tab</kbd>
        </h1>
        <p className="ac-tag">Three conversations. Fifteen seconds a reply.<br />Nobody tells you how it went.</p>
        <div className="ac-chips"><span>Read the room</span><span>Match their texting</span><span>Remember what they said</span></div>
        <button className="ac-btn ac-btn-primary" data-autofocus autoFocus onClick={onStart}>Start</button>
        <p className="ac-fine">The clock keeps running if you leave.</p>
      </div>
    </div>
  );
}

// ---------- the messenger ----------
interface MessengerProps { day: string; puzzle: AutocompletePuzzle; r: AcRecord; now: number; host: GameViewProps['host']; saved: boolean; fileName: string; inFinished: boolean; onSave: () => void }

function Messenger({ day, puzzle, r, now, host, saved, fileName, inFinished, onSave }: MessengerProps) {
  const live = r.chat ?? 0;
  const done = r.phase === 'done';
  const [viewing, setViewing] = useState<number | null>(null);
  const shown = viewing ?? (done ? null : live);
  useEffect(() => { if (r.phase === 'warmup') setViewing(null); }, [r.chat, r.phase]);
  const elapsed = now - (r.at ?? now);
  const remaining = r.phase === 'turn' && !r.waiting ? Math.max(0, TURN_MS - elapsed) : r.phase === 'warmup' ? Math.max(0, WARMUP_MS - elapsed) : 0;

  return (
    <div className="ac-app">
      <aside className="ac-side">
        <div className="ac-brand"><Logo /> <span>Autocomplete</span></div>
        <div className="ac-list">
          {puzzle.chats.map((c, i) => {
            const status = done || i < live ? 'done' : i === live ? 'live' : 'locked';
            const { lines } = replay(c, r.picks?.[i] ?? []);
            const last = lines[lines.length - 1];
            const preview = status === 'locked' ? 'Unlocks after this chat'
              : status === 'live' && r.phase === 'warmup' ? `Starts texting in ${Math.ceil(remaining / 1000)}s`
                : status === 'live' && r.phase === 'turn' ? 'typing…'
                  : last ? `${last.from === 'me' ? 'You: ' : c.people.length > 1 ? `${nameOf(c, last.from)}: ` : ''}${last.text}` : '';
            return (
              <button key={c.id} className={`ac-row is-${status} ${shown === i ? 'is-open' : ''}`} disabled={status === 'locked'}
                onClick={() => setViewing(status === 'live' ? null : i)}>
                <Avatar chat={c} size={38} />
                <span className="ac-row-text">
                  <span className="ac-row-top"><b>{chatTitle(c)}</b>{status === 'done' && <em>Delivered</em>}{status === 'locked' && <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden><rect x="2" y="5.2" width="8" height="5.6" rx="1.4" fill="currentColor" /><path d="M3.8 5.4 V4 A2.2 2.2 0 0 1 8.2 4 V5.4" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>}</span>
                  <span className={`ac-row-prev ${status === 'live' && r.phase === 'turn' ? 'is-typing' : ''}`}>{preview}</span>
                </span>
                {status === 'live' && !done && <span className="ac-live-dot" />}
              </button>
            );
          })}
        </div>
        <div className="ac-side-foot">{longDay(day)}</div>
      </aside>
      <main className="ac-main">
        {shown == null
          ? <DoneCard puzzle={puzzle} r={r} saved={saved} fileName={fileName} inFinished={inFinished} onSave={onSave} onOpen={(i) => setViewing(i)} />
          : <Thread key={shown} chat={puzzle.chats[shown]} index={shown} day={day} puzzle={puzzle} r={r} now={now} host={host}
            isLive={!done && shown === live} remaining={remaining} onBack={viewing != null && !done ? () => setViewing(null) : undefined} liveName={chatTitle(puzzle.chats[live])} />}
      </main>
    </div>
  );
}

const nameOf = (c: AcChat, id: string) => c.people.find((p) => p.id === id)?.name ?? id;
const personOf = (c: AcChat, id: string): AcPerson | undefined => c.people.find((p) => p.id === id);

function Avatar({ chat, person, size = 32 }: { chat?: AcChat; person?: AcPerson; size?: number }) {
  const people = person ? [person] : chat?.people ?? [];
  if (people.length > 1) {
    return (
      <span className="ac-av-group" style={{ width: size, height: size }}>
        {people.slice(0, 3).map((p, i) => <span key={p.id} className="ac-av" style={{ '--c': p.color, width: size * 0.6, height: size * 0.6, fontSize: size * 0.25, left: [0, size * 0.4, size * 0.2][i], top: [size * 0.04, size * 0.04, size * 0.38][i] } as CSSProperties}>{p.name[0]}</span>)}
      </span>
    );
  }
  const p = people[0];
  return <span className="ac-av" style={{ '--c': p?.color ?? '#666', width: size, height: size, fontSize: size * 0.4 } as CSSProperties}>{p?.name.slice(0, 1)}</span>;
}

// ---------- one conversation ----------
interface ThreadProps { chat: AcChat; index: number; day: string; puzzle: AutocompletePuzzle; r: AcRecord; now: number; host: GameViewProps['host']; isLive: boolean; remaining: number; onBack?: () => void; liveName: string }

function Thread({ chat, index, day, puzzle, r, now, host, isLive, remaining, onBack, liveName }: ThreadProps) {
  const picks = r.picks?.[index] ?? [];
  const playing = isLive && (r.phase === 'turn' || r.phase === 'sent');
  const { lines, live } = useMemo(() => replay(chat, picks, isLive && r.phase === 'turn' ? r.turn : null), [chat, picks, isLive, r.phase, r.turn]);
  const elapsed = now - (r.at ?? now);
  const times = arrivals(live.length);
  const revealed = isLive && r.phase === 'turn' && !r.waiting ? times.filter((t) => elapsed >= t).length : isLive && r.phase === 'turn' ? 0 : live.length;
  const visible: Line[] = [...lines, ...live.slice(0, revealed).map((m) => ({ ...m, turn: r.turn ?? undefined }))];
  const optionsOn = isLive && r.phase === 'turn' && !r.waiting && elapsed >= 500;
  const typing = isLive && ((r.phase === 'turn' && !r.waiting && revealed < live.length) || (r.phase === 'ending' && elapsed > 600 && elapsed < 2700));
  const typer = r.phase === 'turn' ? live[revealed]?.from : chat.people[0]?.id;
  const ended = !isLive || r.phase === 'ending';
  const group = chat.people.length > 1;
  const opts = isLive && r.phase === 'turn' && r.turn ? chat.turns[r.turn]?.options : undefined;

  // sounds: a pop for each message that lands, a tick for each of the last five seconds
  const lastCount = useRef(visible.length);
  useEffect(() => { if (visible.length > lastCount.current && visible[visible.length - 1]?.from !== 'me') playAc('receive', host.sounds()); lastCount.current = visible.length; }, [visible.length]);
  const sec = Math.ceil(remaining / 1000);
  useEffect(() => { if (optionsOn && sec <= 5 && sec > 0) playAc('tick', host.sounds()); }, [sec, optionsOn]);
  const prevPhase = useRef(r.phase);
  useEffect(() => {
    if (isLive && prevPhase.current === 'turn' && r.phase === 'sent') playAc(picks.at(-1)?.auto ? 'auto' : 'send', host.sounds());
    if (isLive && prevPhase.current === 'sent' && r.phase === 'ending') window.setTimeout(() => playAc('end', host.sounds()), 2700);
    prevPhase.current = r.phase;
  }, [r.phase]);

  // keep the newest message in view unless the player scrolled up to check something
  const scroller = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  useLayoutEffect(() => { const el = scroller.current; if (el && pinned.current) el.scrollTop = el.scrollHeight; }, [visible.length, typing, optionsOn, r.phase]);
  const onScroll = () => { const el = scroller.current; if (el) pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; };

  const subtitle = group ? chat.people.map((p) => p.name).join(', ')
    : isLive && r.phase === 'warmup' ? `Starts texting in ${Math.ceil(remaining / 1000)}s`
      : typing ? 'typing…' : isLive ? 'Active now' : 'Chat ended';

  const lastMine = (() => { for (let i = visible.length - 1; i >= 0; i--) if (visible[i].from === 'me') return i; return -1; })();
  return (
    <div className={`ac-thread ${group ? 'is-group' : ''}`}>
      <header className="ac-head">
        <Avatar chat={chat} size={34} />
        <div className="ac-head-text"><b>{chatTitle(chat)}</b><span className={typing && !group ? 'is-typing' : ''}>{subtitle}</span></div>
        {onBack && <button className="ac-back" onClick={onBack}><span className="ac-live-dot" />Back to {liveName}{remaining > 0 && r.phase === 'turn' ? ` · ${Math.ceil(remaining / 1000)}s` : ''}</button>}
      </header>
      <div className="ac-scroll" ref={scroller} onScroll={onScroll}>
        <div className="ac-msgs">
          {visible.map((m, i) => {
            const prev = visible[i - 1]; const next = visible[i + 1];
            const first = !prev || prev.from !== m.from || !!m.day;
            const lastOfRun = !next || next.from !== m.from || !!next.day;
            const me = m.from === 'me';
            const p = me ? undefined : personOf(chat, m.from);
            const nowMsg = !m.history && prev?.history;
            return (
              <Fragment key={i}>
                {m.day && <div className="ac-divider">{m.day}</div>}
                {nowMsg && <div className="ac-divider">Today</div>}
                <div className={`ac-line ${me ? 'is-me' : 'is-them'} ${first ? 'is-first' : ''} ${lastOfRun ? 'is-last' : ''} ${m.history ? 'is-history' : ''}`}>
                  {group && !me && <span className="ac-line-av">{lastOfRun && p && <Avatar person={p} size={26} />}</span>}
                  <div className="ac-line-col">
                    {group && !me && first && p && <span className="ac-sender" style={{ color: p.color }}>{p.name}</span>}
                    <div className={`ac-b ${me ? 'is-me' : 'is-them'}`}>{m.text}</div>
                    {me && m.auto && <span className="ac-note">Sent by Autocomplete</span>}
                    {me && i === lastMine && i === visible.length - 1 && !typing && <span className="ac-note">Delivered</span>}
                  </div>
                </div>
              </Fragment>
            );
          })}
          {typing && (
            <div className="ac-line is-them is-first is-last">
              {group && <span className="ac-line-av">{personOf(chat, typer ?? '') && <Avatar person={personOf(chat, typer ?? '')} size={26} />}</span>}
              <div className="ac-line-col">
                {group && typer && <span className="ac-sender" style={{ color: personOf(chat, typer)?.color }}>{nameOf(chat, typer)}</span>}
                <div className="ac-b is-them ac-typing"><i /><i /><i /></div>
              </div>
            </div>
          )}
        </div>
      </div>
      <footer className="ac-compose">
        {isLive && r.phase === 'warmup' && <Warmup chat={chat} remaining={remaining} />}
        {opts && optionsOn && <Suggestions key={`${r.turn}-${r.at}`} options={opts.map((o) => o.text)} remaining={remaining} onSend={(k) => pick(day, puzzle, k)} sounds={host.sounds} />}
        {isLive && r.phase === 'turn' && (!optionsOn) && <div className="ac-compose-idle">{r.waiting ? 'Welcome back.' : '…'}</div>}
        {(playing && r.phase === 'sent') && <div className="ac-compose-idle">Sent</div>}
        {ended && <div className="ac-compose-idle">{isLive ? ' ' : 'This conversation has ended.'}</div>}
      </footer>
    </div>
  );
}

function Warmup({ chat, remaining }: { chat: AcChat; remaining: number }) {
  const s = Math.ceil(remaining / 1000);
  const name = chat.people.length > 1 ? chatTitle(chat) : chat.people[0].name;
  return (
    <div className="ac-warmup">
      <div className="ac-ring" style={{ '--p': remaining / WARMUP_MS } as CSSProperties}><span>{s}</span></div>
      <div className="ac-warmup-text">
        <b>{name} {chat.people.length > 1 ? 'will start texting' : 'will start texting you'} in {s} seconds.</b>
        <span>Goal: {chat.goal}</span>
      </div>
      <div className="ac-warmup-hint">Scroll up and read the room.</div>
    </div>
  );
}

// ---------- the three suggestions ----------
function Suggestions({ options, remaining, onSend, sounds }: { options: string[]; remaining: number; onSend: (k: number) => void; sounds: () => boolean }) {
  const [sel, setSel] = useState(AUTO_PICK);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  const move = (k: number) => { const n = Math.max(0, Math.min(2, k)); if (n !== sel) playAc('move', sounds()); setSel(n); };
  const frac = remaining / TURN_MS;
  const urgent = remaining <= 5000;
  return (
    <div className={`ac-suggest ${urgent ? 'is-urgent' : ''}`} ref={ref} tabIndex={0} data-autofocus
      onKeyDown={(e) => {
        if (['ArrowUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); move(sel - 1); }
        else if (['ArrowDown', 'ArrowRight'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); move(sel + 1); }
        else if (['1', '2', '3'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); move(Number(e.key) - 1); }
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); onSend(sel); }
      }}>
      <div className="ac-clock" aria-label={`${Math.ceil(remaining / 1000)} seconds`}><span style={{ transform: `scaleX(${frac})` }} /></div>
      <div className="ac-suggest-head"><span>Suggestions</span><span className="ac-secs">{Math.ceil(remaining / 1000)}s</span></div>
      <div className="ac-options" role="listbox">
        {options.map((t, k) => (
          <button key={k} role="option" aria-selected={sel === k} className={`ac-opt ${sel === k ? 'is-sel' : ''}`} style={{ '--k': k } as CSSProperties}
            onPointerMove={() => { if (sel !== k) setSel(k); }} onClick={() => onSend(k)}>
            <span className="ac-opt-k">{k + 1}</span><span className="ac-opt-t">{t}</span>
          </button>
        ))}
      </div>
      <div className="ac-keys"><kbd>↑</kbd><kbd>↓</kbd> choose · <kbd>Enter</kbd> send · out of time sends the highlighted one</div>
    </div>
  );
}

// ---------- after the third chat ----------
function DoneCard({ puzzle, r, saved, fileName, inFinished, onSave, onOpen }: { puzzle: AutocompletePuzzle; r: AcRecord; saved: boolean; fileName: string; inFinished: boolean; onSave: () => void; onOpen: (i: number) => void }) {
  return (
    <div className={`ac-done ${saved ? 'is-saved' : ''}`}>
      <div className="ac-done-stack" aria-hidden>
        {puzzle.chats.map((c, i) => <span key={c.id} className="ac-done-bubble" style={{ '--k': i } as CSSProperties}><Avatar chat={c} size={22} />{chatTitle(c)}<em>Delivered</em></span>)}
      </div>
      <h2>That’s all three.</h2>
      <p>{saved
        ? (inFinished ? <>Saved in <b>{fileName}</b>, in Finished. Submit your folder whenever you’re ready.</> : <>Saved in <b>{fileName}</b>. Put it in Finished, then submit your folder.</>)
        : <>Save this Autocomplete file to finish. How it went stays a mystery until you submit.</>}</p>
      <div className="ac-done-list">
        {puzzle.chats.map((c, i) => {
          const n = (r.picks?.[i] ?? []).length; const autos = (r.picks?.[i] ?? []).filter((p) => p.auto).length;
          return (
            <button key={c.id} className="ac-done-row" onClick={() => onOpen(i)} style={{ '--k': i } as CSSProperties}>
              <Avatar chat={c} size={30} />
              <span className="ac-done-text"><b>{chatTitle(c)}</b><em>{n} {n === 1 ? 'reply' : 'replies'}{autos ? ` · ${autos} by Autocomplete` : ''}</em></span>
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden><path d="M6 3.5 L10.5 8 L6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          );
        })}
      </div>
      <button className="ac-btn ac-btn-primary ac-save" disabled={saved} onClick={onSave}>
        {saved ? <><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden><path d="M3 8.5 L6.5 12 L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>Saved</> : <>Save Autocomplete<span className="ac-kbd">File ▸ Save</span></>}
      </button>
    </div>
  );
}

function Notice({ title, text, action }: { title: string; text: string; action?: { label: string; run: () => void } }) {
  return (
    <div className="ac-notice">
      <Logo size={64} />
      <h2>{title}</h2>
      <p>{text}</p>
      {action && <button className="ac-btn ac-btn-primary" data-autofocus autoFocus onClick={action.run}>{action.label}</button>}
    </div>
  );
}
