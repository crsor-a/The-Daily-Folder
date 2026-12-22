// The Crawford window: one night at the desk of a very expensive restaurant. Ten guests come up in the elevator, each says a name and one wish,
// and you have a minute to pick a chair. The record (logic.ts) says where the night is; the stage (scene/stage.ts) shows it; this joins the two.
import '@fontsource-variable/instrument-sans';
import './crawford.css';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useFS } from '../../core/fs';
import { useDay } from '../../core/day';
import { parseDayKey, MONTHS } from '../../core/time';
import { WorldView } from '../../world/WorldView';
import { useGameState } from '../state';
import { readSaveData } from '../tickets';
import type { GameHost, GameViewProps } from '../types';
import { fullName, GUESTS, type CrawfordGuest, type CrawfordPuzzle } from './data';
import { arrived, begin, gone, heard, hold, MINUTE, name as pickName, photoIn, record, saveCrawford, shoot, spend, submit, turn, type CrawfordRecord, type CrawfordSave } from './logic';
import { unpackPhoto } from './photo';
import { describe, SEATS } from './seats';
import { Evening, playCrawford } from './sound';
import { Curtain } from './scene/reel';
import type { Stage } from './scene/stage';
import { Tablet } from './Tablet';

const shortDay = (day: string) => { const d = parseDayKey(day); return `${MONTHS[d.getMonth()]} ${d.getDate()}`; };
const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function CrawfordView({ ticket, host, fileId }: GameViewProps) {
  const today = useDay((s) => s.today), loaded = useDay((s) => s.loaded), content = useDay((s) => s.content); useGameState((s) => s.records);
  const nodes = useFS((s) => s.nodes), day = ticket.day, puzzle = day === today ? content?.games?.crawford : undefined, r = record(day), file = nodes[r.file ?? fileId ?? ''], tasks = { label: 'Open Tasks', run: () => host.openFolder('tasks') };
  if (day < today) return <Shut title="This table was cleared at midnight." text={`The Crawford’s dinner for ${shortDay(day)} is over. A new party arrives with each day’s files.`} action={tasks} />;
  if (day > today) return <Shut title="They’re still polishing the glasses." text={`This dinner is on ${shortDay(day)}. Come back then.`} />;
  if (!loaded) return <div className="cf" />;
  if (!puzzle) return <Shut title="The Crawford is closed tonight." text="Today’s files don’t include Crawford. Check Tasks for today’s lineup." action={tasks} />;
  const saved = readSaveData<CrawfordSave>(file?.content)?.placed?.length === GUESTS;
  return <Night day={day} puzzle={puzzle} r={r} host={host} saved={saved} photo={r.photo ? unpackPhoto(r.photo) : photoIn(file?.content)} fileName={file ? host.displayName(file) : 'Crawford'} inFinished={file?.parent === 'finished'}
    onSave={() => { if (saveCrawford(day, fileId)) playCrawford('save', host.sounds()); }} />;
}
function Shut({ title, text, action }: { title: string; text: string; action?: { label: string; run: () => void } }) {
  return <div className="cf"><div className="cf-shut"><h2>{title}</h2><p>{text}</p>{action && <button className="cf-btn" onClick={action.run}>{action.label}</button>}</div></div>;
}

/** What's on screen. `film` plays by itself; the rest wait for the player. */
type Ui = 'title' | 'film' | 'desk' | 'tablet' | 'table' | 'finder' | 'paper';
/** Where a conversation is. */
type Beat = 'greet' | 'name' | 'wrong' | 'wish' | 'send' | 'photo';
const OPENING = ['The Crawford. Forty-one floors up, eleven months’ wait.', 'The steak by the window is art. People still ask how it’s cooked.', 'Tonight a party of ten has the private dining room, through those doors.', 'They’ll sit wherever you put them.', 'The first one is in the elevator.'];

interface NightProps { day: string; puzzle: CrawfordPuzzle; r: Partial<CrawfordRecord>; host: GameHost; saved: boolean; photo: string | null; fileName: string; inFinished: boolean; onSave: () => void }
function Night({ day, puzzle: p, r, host, saved, photo, fileName, inFinished, onSave }: NightProps) {
  const root = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), run = useRef(0), music = useRef<Evening | null>(null);
  const [ui, setShown] = useState<Ui>('title'), [beat, setBeat] = useState<Beat>('greet'), [caption, setCaption] = useState<{ who?: string; text: string } | null>(null), [dark, setDark] = useState(false), [white, setWhite] = useState(false), [away, setAway] = useState<false | true | number>(false), [wrongPick, setWrongPick] = useState<string | null>(null), [above, setAbove] = useState(false), [over, setOver] = useState<number | null>(null), [busy, setBusy] = useState(false);
  const step = r.step, i = turn(r), guest = p.guests[Math.min(GUESTS - 1, step === 'send' ? i - 1 : i)], waiter = p.waiters[(step === 'send' ? i - 1 : i) % p.waiters.length], sound = useCallback((n: Parameters<typeof playCrawford>[0]) => playCrawford(n, host.sounds()), [host]);
  const screen = useRef<Ui>('title'), setUi = useCallback((k: Ui) => { screen.current = k; setShown(k); }, []);   // the ref is where we are; the state is what's been drawn so far
  const held = r.held ?? null, timing = step === 'seat' && (ui === 'tablet' || ui === 'table');

  // ————— the world —————
  const build = useCallback(async (world: import('../../world').World) => {
    const { Stage } = await import('./scene/stage'), s = new Stage(world, { base: `${import.meta.env.BASE_URL}crawford/`, calm: still(), sounds: host.sounds }); await s.load(p); stage.current = s; run.current++; const rec = record(day);
    s.restore(p, rec.step === 'send' ? (rec.placed ?? []).slice(0, -1) : rec.placed ?? []); if (import.meta.env.DEV) (window as any).__stage = s;
    if (rec.step === 'done') { s.atPhoto(); void s.dim(); setUi('paper'); } else { s.title(); setUi('title'); } setCaption(null); setAway(false); setDark(false);
    return () => { run.current++; stage.current = null; s.dispose(); };
  }, [p, day, host]);
  useEffect(() => () => { music.current?.stop(); }, []);
  const play = () => { if (!music.current) music.current = new Evening(() => host.sounds()); music.current.start(); music.current.level(0.5); };
  useEffect(() => { const m = music.current; if (!m) return; m.level(away === true ? 0 : ui === 'desk' ? 0.34 : ui === 'film' ? 0.6 : ui === 'paper' ? 0.42 : 0.46); m.hearth(ui === 'table' || ui === 'finder' || ui === 'paper'); }, [ui, away]);

  // ————— moving through the night —————
  const curtain = useRef(new Curtain()), fade = (f: () => void) => { const me = run.current; return curtain.current.draw(f, setDark, still() ? 60 : 240, () => me === run.current); };
  /** Whether a click on a view still means anything. The old buttons stay up for a moment after the screen has moved on, longer on a slow computer. */
  const on = (k: Ui) => screen.current === k && record(day).step === 'seat';
  /** Picks up wherever the record says the night is. */
  const go = async (fresh = false) => {
    const s = stage.current; if (!s) return; const me = run.current, ok = () => me === run.current && !!stage.current, rec = record(day), n = turn(rec), g = p.guests[n]; setCaption(null); setWrongPick(null);
    if (rec.step === 'arrive') { setUi('film'); if (!fresh) setDark(true); await s.arrive(g, n, () => setDark(false)); if (!ok()) return; arrived(day); sound('line'); setBeat('greet'); setUi('desk'); }
    else if (rec.step === 'name' || rec.step === 'wish') { await fade(() => { s.atDesk(g); s.toDesk(0); setBeat(rec.step === 'wish' ? 'wish' : 'greet'); setUi('desk'); }); }
    else if (rec.step === 'seat') { setAway(true); await fade(() => { s.atDesk(g); s.toTablet(0); setUi('tablet'); }); }
    else if (rec.step === 'send') { await fade(() => { s.atDesk(p.guests[n - 1]); s.toDesk(0); setBeat('send'); setUi('desk'); }); }
    else if (rec.step === 'photo') { setUi('film'); await s.called(p); if (!ok()) return; sound('line'); setBeat('photo'); setUi('desk'); }
  };
  const enter = async () => {
    const s = stage.current; if (!s || busy) return; play(); sound('tap'); setBusy(true); const me = run.current;
    if (!record(day).begun) { begin(day); setUi('film'); await fade(() => {}); if (me !== run.current) return; await s.opening((n) => setCaption({ text: OPENING[n] })); if (me !== run.current) return; }
    setBusy(false); await go();
  };
  const ask = () => { sound('tap'); setBeat('name'); sound('line'); };
  const toList = async () => { const s = stage.current; if (!s) return; sound('tap'); setUi('film'); await s.toTablet(1.0); setUi('tablet'); };
  const choose = async (id: string) => {
    const s = stage.current; if (!s || step !== 'name') return; if (!pickName(day, p, id)) { sound('wrong'); setWrongPick(id); return; }
    sound('right'); setWrongPick(null); setUi('film'); await s.toDesk(1.0); sound('line'); s.talking(guest.id, true); setBeat('wish'); setUi('desk');
  };
  const oneMoment = async () => { const s = stage.current; if (!s) return; sound('tap'); s.talking(guest.id, false); setUi('film'); await s.toTablet(0.9); heard(day); kept.current = 0; setUi('tablet'); };
  const toTable = () => { if (!on('tablet')) return; sound('tap'); void fade(() => { stage.current?.lookRound(); setAbove(false); setOver(null); setUi('table'); }); };
  const toTablet = () => { if (!on('table')) return; sound('tap'); void fade(() => { stage.current?.backToDesk(); setUi('tablet'); }); };
  const send = async () => { const s = stage.current; if (!s || !submit(day)) return; curtain.current.drop(); setDark(false); sound('submit'); setUi('film'); await s.toDesk(1.0); setBeat('send'); setUi('desk'); };
  const showIn = async () => {
    const s = stage.current; if (!s) return; const me = run.current, rec = record(day), last = rec.placed?.[turn(rec) - 1]; if (!last) return; sound('tap'); setUi('film'); setCaption({ who: guest.first, text: guest.says.parting }); sound('line'); s.talking(guest.id, true);
    await s.beat(2.6); if (me !== run.current) return; s.talking(guest.id, false); window.setTimeout(() => { if (me === run.current) setCaption(null); }, 1500); await s.leave(guest, waiter, last.seat); if (me !== run.current) return; gone(day); setCaption(null); await go(true);
  };
  const toPhoto = async () => { const s = stage.current; if (!s) return; const me = run.current; sound('tap'); setUi('film'); await s.throughTheDoors(); if (me === run.current) setUi('finder'); };
  const press = async () => {
    const s = stage.current; if (!s || ui !== 'finder') return; const me = run.current, picture = s.snap(); setWhite(true); shoot(day, picture); setUi('film'); await pause(90); setWhite(false); await s.dim(); if (me !== run.current) return; sound('paper'); setUi('paper');
  };

  // ————— the minute —————
  const spentAt = useRef(0), kept = useRef(0), running = timing && away === false && !dark;
  useEffect(() => {
    if (!running) return; spentAt.current = performance.now(); const count = () => { const now = performance.now(); kept.current += now - spentAt.current; spentAt.current = now; };   // what's left under a second carries over, so changing views never stops the clock
    const id = window.setInterval(() => {
      count(); if (kept.current < 1000) return; const ms = Math.min(kept.current, 2500); kept.current = 0; const left = record(day).left ?? MINUTE; if (left <= 11_000 && left > 1000) sound('tick');
      if (spend(day, ms)) { sound('late'); void fade(() => { const s = stage.current; if (!s) return; s.backToDesk(); void s.toDesk(0); setBeat('send'); setUi('desk'); }); }
    }, 250); return () => { window.clearInterval(id); count(); };
  }, [running, day, sound]);
  // Looking away stops the minute, and covers the wish and the table until you're back
  useEffect(() => {
    if (!timing) return; const leave = () => setAway(true), vis = () => { if (document.hidden) leave(); }, out = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) leave(); };
    document.addEventListener('visibilitychange', vis); window.addEventListener('blur', leave); document.addEventListener('pointerdown', out, true); const el = root.current, io = el && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((e) => { if (!e[e.length - 1].isIntersecting) leave(); }) : null; if (el) io?.observe(el);
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('blur', leave); document.removeEventListener('pointerdown', out, true); io?.disconnect(); };
  }, [timing]);
  useEffect(() => { if (typeof away !== 'number') return; sound('tick'); const t = window.setTimeout(() => setAway(away > 1 ? away - 1 : false), 800); return () => window.clearTimeout(t); }, [away, sound]);

  // ————— at the table —————
  const placed = r.placed ?? [], whoIn = (n: number): CrawfordGuest | undefined => { const k = placed.findIndex((x) => x.seat === n); return k < 0 ? undefined : p.guests[k]; };
  useEffect(() => { const t = stage.current?.table; if (!t) return; t.mark('held', ui === 'table' ? held : null); t.mark('over', ui === 'table' && over !== held ? over : null); }, [held, over, ui]);
  const take = (n: number | null) => { if (n !== null && !whoIn(n)) { if (n !== held) sound('pick'); hold(day, n); } };
  const drag = useRef<{ x: number; y: number; far: boolean } | null>(null), at = (e: React.PointerEvent) => { const b = e.currentTarget.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2] as const; };
  const move = (e: React.PointerEvent) => { const d = drag.current; if (d) { const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.far && Math.hypot(dx, dy) < 5) return; d.far = true; d.x = e.clientX; d.y = e.clientY; if (!above) stage.current?.turn(dx * 0.14, dy * 0.1); return; } const n = stage.current?.pick(...at(e)) ?? null; setOver(n && !whoIn(n) ? n : null); };
  const keys = (e: React.KeyboardEvent) => {
    if (ui !== 'table') return; const free = SEATS.map((s) => s.n).filter((n) => !whoIn(n)), k = free.indexOf(over ?? held ?? 0), to = (n: number) => { e.preventDefault(); e.stopPropagation(); setOver(n); take(n); if (!above) stage.current?.turnTo(n); };
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to(free[(k + 1) % free.length]); else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to(free[(k + free.length - 1) % free.length]);
  };
  const setView = (up: boolean) => { if (up === above || !on('table')) return; sound('tap'); void fade(() => { const s = stage.current; if (up) s?.fromAbove(); else s?.lookRound(); setAbove(up); }); };

  // A screen that goes away takes the keyboard with it. Bring it back to the game, unless the player is busy elsewhere
  useEffect(() => { const el = root.current, f = document.activeElement; if (el && (ui === 'table' || ui === 'tablet') && away === false && (!f || f === document.body || (el.contains(f) && f.closest('[inert]')))) el.focus({ preventScroll: true }); }, [ui, away]);

  const clock = `0:${String(Math.min(59, Math.ceil((r.left ?? MINUTE) / 1000))).padStart(2, '0')}`, covered = timing && away !== false;
  const line: { who: string; text: string; reply: string; run: () => void } | null = ui !== 'desk' ? null
    : beat === 'greet' ? { who: 'Guest', text: guest.says.greeting, reply: 'Good evening. May I have your name?', run: ask }
    : beat === 'name' ? { who: 'Guest', text: guest.says.name, reply: 'Let me find you.', run: () => void toList() }
    : beat === 'wish' ? { who: fullName(guest), text: guest.says.wish, reply: 'Of course. One moment.', run: () => void oneMoment() }
    : beat === 'send' ? { who: 'You', text: '', reply: placed[i - 1]?.late ? `Right this way. ${waiter} will take you to the best seat in the house.` : `Right this way. ${waiter} will show you to your seat.`, run: () => void showIn() }
    : beat === 'photo' ? { who: p.waiters[0], text: 'They’d like a photograph. They asked for you, specifically. One of them did an impression.', reply: 'I’ll be right there.', run: () => void toPhoto() } : null;

  return (
    <div className={`cf cf-is-${ui}${above ? ' cf-is-above' : ''}`} ref={root} tabIndex={-1} onKeyDown={keys}>
      <WorldView label={LABEL[ui]} facing={0} hour="21:30" sounds={host.sounds} paused={away === true} build={build}>
        <div className="cf-tablet" ref={(el) => { if (stage.current) stage.current.tablet = el; }} aria-hidden={ui !== 'tablet'} {...{ inert: ui !== 'tablet' || covered ? '' : undefined }}>
          <Tablet p={p} r={r} live={ui === 'tablet'} wrong={wrongPick} clock={clock} covered={covered} onName={(id) => void choose(id)} onLook={toTable} onSubmit={() => void send()} />
        </div>
        {ui === 'table' && <>
          <div className="cf-pick" onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, far: false }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ } }} onPointerMove={move} onPointerLeave={() => setOver(null)} onPointerUp={(e) => { const d = drag.current; drag.current = null; if (d && !d.far) take(stage.current?.pick(...at(e)) ?? null); }} style={{ cursor: over ? 'pointer' : above ? 'default' : 'grab' }} />
          <Seats stage={stage} held={held} over={over} above={above} whoIn={whoIn} onTake={take} onOver={setOver} />
          <header className="cf-wish"><div><b>{fullName(guest)}</b><p>{guest.says.wish}</p></div><time className={(r.left ?? MINUTE) <= 10_500 ? 'is-low' : ''}>{clock}</time></header>
          <footer className="cf-bar">
            <div className="cf-switch" role="group" aria-label="View"><button aria-pressed={!above} onClick={() => setView(false)}>Look around</button><button aria-pressed={above} onClick={() => setView(true)}>From above</button></div>
            <div className="cf-seat" aria-live="polite">{(over ?? held) ? <><b>Seat {over ?? held}</b><span>{describe((over ?? held)!)}</span></> : <span>{above ? 'Pick a chair.' : 'Drag to look around. Pick a chair.'}</span>}</div>
            <button className="cf-btn" onClick={toTablet}>{held ? `Take seat ${held}` : 'Back to the desk'}</button>
          </footer>
        </>}
        {ui === 'title' && <div className="cf-title">
          <h1>Crawford</h1><p><b>The {p.party} party, ten guests.</b> They arrive one at a time, and each has thoughts about where to sit.</p>
          <button className="cf-btn" data-autofocus autoFocus disabled={busy} onClick={() => void enter()}>{!r.begun ? 'Start the evening' : step === 'photo' ? 'Back for the photograph' : step === 'arrive' ? `Back to the desk, guest ${i + 1} of ${GUESTS}` : `Back to ${fullName(guest)}`}</button>
        </div>}
        {line && <div className="cf-talk" key={`${i}${beat}`}>
          {line.text && <div className="cf-said" aria-live="polite"><b>{line.who}</b><p>{line.text}</p></div>}
          <button className="cf-reply" data-autofocus autoFocus onClick={line.run}>{line.reply}</button>
        </div>}
        {ui === 'film' && <>{caption && <div className="cf-caption" key={caption.text} aria-live="polite">{caption.who && <b>{caption.who}</b>}<p>{caption.text}</p></div>}<Skip onSkip={() => stage.current?.reel.skip()} /></>}
        {ui === 'finder' && <Finder onPress={() => void press()} />}
        {ui === 'paper' && <div className="cf-paper">
          <figure className={photo ? '' : 'is-blank'}>{photo && <img src={photo} alt="Tonight’s table at the Crawford" draggable={false} />}</figure>
          <div><h2>Everyone has a chair.</h2><p>{saved ? (inFinished ? <>The photograph is saved in <b>{fileName}</b>, in Finished. Submit your folder whenever you’re ready.</> : <>The photograph is saved in <b>{fileName}</b>. Put it in Finished, then submit your folder.</>) : <>Save the photograph to your Crawford file to finish.</>}</p>
            <button className="cf-btn" data-autofocus autoFocus disabled={saved} onClick={onSave}>{saved ? 'Saved' : 'Save the photograph'}</button></div>
        </div>}
        <div className={`cf-dark${dark ? ' is-on' : ''}`} /><div className={`cf-white${white ? ' is-on' : ''}`} />
        {covered && <div className="cf-away">{away === true ? <><h2>{fullName(guest)} is waiting politely.</h2><p>The clock is stopped.</p><button className="cf-btn" autoFocus onClick={() => { play(); sound('tap'); setAway(3); }}>Carry on</button></> : <span key={String(away)} aria-live="assertive">{away}</span>}</div>}
      </WorldView>
    </div>
  );
}
const LABEL: Record<Ui, string> = { title: 'The Crawford’s lounge at night, with Manhattan beyond the glass', film: 'The Crawford, a restaurant above the river at night', desk: 'The reception desk, looking across the lounge to the elevators', tablet: 'The reservations tablet on the desk', table: 'The private dining room, with a table for ten', finder: 'The full table, through a camera', paper: 'The dining room with the lights down' };
const pause = (ms: number) => new Promise<void>((f) => window.setTimeout(f, ms));

function Skip({ onSkip }: { onSkip: () => void }) {
  const [on, setOn] = useState(false); useEffect(() => { const t = window.setTimeout(() => setOn(true), 1200); return () => window.clearTimeout(t); }, []);
  return on ? <button className="cf-skip" onClick={onSkip}>Skip</button> : null;
}
function Seats({ stage, held, over, above, whoIn, onTake, onOver }: { stage: React.RefObject<Stage | null>; held: number | null; over: number | null; above: boolean; whoIn: (n: number) => CrawfordGuest | undefined; onTake: (n: number) => void; onOver: (n: number | null) => void }) {
  const put = (n: number) => (el: HTMLElement | null) => { const m = stage.current?.table.labels; if (!m) return; if (el) m.set(n, el); else m.delete(n); }, mark = (k: string) => (el: HTMLElement | null) => { const m = stage.current?.table.marks; if (!m) return; if (el) m.set(k, el); else m.delete(k); };
  return <div className="cf-seats">{SEATS.map(({ n }) => { const g = whoIn(n); return <button key={n} ref={put(n)} className={`${g ? 'is-taken' : ''}${n === held ? ' is-held' : ''}${n === over ? ' is-over' : ''}`} disabled={!!g} aria-pressed={n === held} aria-label={g ? `Seat ${n}, ${fullName(g)}` : `Seat ${n}. ${describe(n)}`} onClick={() => onTake(n)} onFocus={(e) => { if (!g && e.currentTarget.matches(':focus-visible')) { onOver(n); if (!above) stage.current?.turnTo(n); } }} onPointerEnter={() => { if (!g) onOver(n); }} onPointerLeave={() => onOver(null)}>{g ? g.first : n}</button>; })}
    {above && ['Window', 'Fire', 'Painting', 'Doors', 'Air vent'].map((k) => <i key={k} ref={mark(k)}>{k}</i>)}</div>;
}
function Finder({ onPress }: { onPress: () => void }): ReactNode {
  return <div className="cf-finder"><i /><i /><i /><i /><span>All ten, looking at you</span><button aria-label="Take the photograph" data-autofocus autoFocus onClick={onPress} /></div>;
}
