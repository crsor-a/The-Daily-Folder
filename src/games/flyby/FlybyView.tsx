// The Flyby window: two people fishing on Lake Willow, and fifteen banners that want something. The record (logic.ts) says how far the trip has got, the stage (scene/stage.ts) shows it,
// and this joins them: the bars along the top, the plate you answer on, and the clock.
import '@fontsource/barlow-semi-condensed/latin-500.css'; import '@fontsource/barlow-semi-condensed/latin-600.css'; import '@fontsource/barlow-semi-condensed/latin-700.css';
import './flyby.css';
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useFS } from '../../core/fs';
import { useDay } from '../../core/day';
import { parseDayKey, MONTHS } from '../../core/time';
import { WorldView } from '../../world/WorldView';
import { Skip } from '../../voxel/Skip';
import { calm, useScreens } from '../../voxel/useScreens';
import { useGameState } from '../state';
import { readSaveData } from '../tickets';
import type { GameHost, GameViewProps } from '../types';
import { Bars, type Clock } from './Bars';
import { BANNERS, KINDS, order, type FlybyDay, type Kind } from './data';
import { Plain, type Director } from './director';
import { Letters } from './Letters';
import { appear, banner, begin, catchOf, EACH, goHome, hand, lose, record, saveFlyby, stepOf, TEXT_MAX, TIME, type FlybyRecord, type FlybySave } from './logic';
import { Ribbon } from './Ribbon';
import { FACING } from './scene/layout';
import { startsAt } from './when';

const shortDay = (day: string) => { const d = parseDayKey(day); return `${MONTHS[d.getMonth()]} ${d.getDate()}`; };
/** While developing: no pictures, so the clock and the answer box can be tried on their own. */
const plain = () => import.meta.env.DEV && new URLSearchParams(location.search).has('plain');

export default function FlybyView({ ticket, host, fileId, front = true }: GameViewProps) {
  const today = useDay((s) => s.today), loaded = useDay((s) => s.loaded), content = useDay((s) => s.content); useGameState((s) => s.records);
  const nodes = useFS((s) => s.nodes), day = ticket.day, d = day === today ? content?.games?.flyby : undefined, r = record(day), file = nodes[r.file ?? fileId ?? ''], tasks = { label: 'Open Tasks', run: () => host.openFolder('tasks') };
  if (day < today) return <Closed title="They’ve packed up." text={`Those planes flew on ${shortDay(day)}, and nobody has explained them since. There are new ones in today’s files.`} action={tasks} />;
  if (day > today) return <Closed title="Nothing in the sky yet." text={`This trip is on ${shortDay(day)}. The fish have been told.`} />;
  if (!loaded) return <div className="fb" />;
  if (!d) return <Closed title="No planes today." text="Just a lake, a dock and a very quiet afternoon. Check Tasks for today’s files." action={tasks} />;
  return <Trip key={day} day={day} d={d} r={r} host={host} front={front} saved={!!readSaveData<FlybySave>(file?.content)?.given} fileName={file ? host.displayName(file) : 'Flyby'} inFinished={file?.parent === 'finished'} onSave={() => saveFlyby(day, fileId)} />;
}
function Closed({ title, text, action: a }: { title: string; text: string; action?: { label: string; run: () => void } }) {
  return <div className="fb"><div className="fb-closed"><div className="fb-enamel"><h1>{title}</h1><p>{text}</p>{a && <button className="fb-press" onClick={a.run}>{a.label}</button>}</div></div></div>;
}

/** What's on screen. film: something plays by itself. wait: sitting on the dock, a plane on its way. banner: one is in view, and the clock is running. */
type Ui = 'title' | 'film' | 'wait' | 'banner' | 'end';
interface TripProps { day: string; d: FlybyDay; r: Partial<FlybyRecord>; host: GameHost; front: boolean; saved: boolean; fileName: string; inFinished: boolean; onSave: () => void }

function Trip({ day, d, r, host, front, saved, fileName, inFinished, onSave }: TripProps) {
  const root = useRef<HTMLDivElement>(null), box = useRef<HTMLInputElement>(null), stage = useRef<Director | null>(null), run = useRef(0), from = useRef<number | null>(null), flown = useRef(order(day, d)).current;
  const { shown: ui, show, on } = useScreens<Ui>('title'), [ready, setReady] = useState(false), [busy, setBusy] = useState(false), [away, setAway] = useState<false | 'waited' | 'lost'>(false), [text, setText] = useState(''), [left, setLeft] = useState(TIME / 1000), [open, setOpen] = useState(catchOf(banner(record(day)))), [kind, setKind] = useState<Kind>('definition');
  const step = stepOf(r), n = banner(r), playing = ui === 'wait' || ui === 'banner', gone = useRef(away), typed = useRef(text); gone.current = away; typed.current = text;

  // ————— the lake —————
  const arrive = useCallback((s: Director) => {
    // Somebody closed the window with a banner in the sky. It has gone by
    lose(day); stage.current = s; run.current++; from.current = null; setAway(false); setBusy(false); setText(''); setOpen(catchOf(banner(record(day)))); if (stepOf(record(day)) === 'home') { s.after(); show('end'); } else { s.title(banner(record(day))); show('title'); } setReady(true); if (import.meta.env.DEV) (window as any).__stage = s;
    return () => { run.current++; stage.current = null; s.dispose(); setReady(false); };
  }, [day, show]);
  const build = useCallback(async (world: import('../../world').World) => { const { Stage } = await import('./scene/stage'), s = new Stage(world, { base: `${import.meta.env.BASE_URL}flyby/`, calm: calm(), sounds: host.sounds, day }); await s.load(); return arrive(s); }, [day, host, arrive]);
  const bare = plain(); useEffect(() => (bare ? arrive(new Plain()) : undefined), [bare, arrive]);

  // ————— the trip —————
  /** Carries on from wherever the record says the trip is, until a banner is in view or it's all over. */
  const go = async (back = false) => {
    const s = stage.current; if (!s) return; const me = ++run.current, live = () => me === run.current && !!stage.current; from.current = null;
    if (stepOf(record(day)) === 'opening') { show('film'); await s.opening(); if (!live()) return; begin(day); back = false; }
    const k = banner(record(day)), rec = stepOf(record(day));
    if (rec === 'banners') {
      if (back) s.dock(k); show('wait'); if (!back && k && k % EACH === 0) { await rest(700); if (!live()) return; setOpen(catchOf(k)); await s.hours(catchOf(k)); if (!live()) return; }
      setOpen(catchOf(k)); if (gone.current) return;   // they looked away while the sky was changing: nothing flies until they're back
      if (!(await s.fly(k, flown[k].banner)) || !live()) return; appear(day); setText(''); setKind(flown[k].banner.kind); from.current = performance.now(); setLeft(TIME / 1000); show('banner'); return;
    }
    if (rec === 'ending') { if (!back) { await rest(1500); if (!live()) return; } show('film'); await s.ending(); if (!live()) return; goHome(day); } else s.after();
    show('end');
  };
  const onward = useRef(go); onward.current = go;
  const start = () => { if (!stage.current || !on('title') || busy) return; setBusy(true); stage.current.note('reel'); const me = run.current; window.setTimeout(() => { if (me !== run.current) return; setBusy(false); void onward.current(true); }, calm() ? 0 : 900); };
  /** Hands in what's in the box. It looks and sounds the same whatever it is. */
  const answer = useCallback((late = false) => { if (!on('banner') || from.current === null) return; const ms = late ? TIME : performance.now() - from.current; from.current = null; show('wait'); hand(day, typed.current, ms); stage.current?.note('lock'); stage.current?.clear(); void onward.current(); }, [day, on, show]);

  // ————— the clock —————
  useEffect(() => {
    if (ui !== 'banner' || from.current === null) return; const count = () => { if (from.current === null) return; const ms = TIME - (performance.now() - from.current); if (ms <= 0) { answer(true); return; } const s = Math.ceil(ms / 1000); setLeft((was) => { if (s !== was && s <= 5) stage.current?.note('tick'); return s; }); };
    const id = window.setInterval(count, 100); return () => window.clearInterval(id);
  }, [ui, answer]);
  // Looking away loses the banner that's up, and the next one waits. Otherwise leaving would be time to look things up
  const leave = useCallback(() => { if (!(on('wait') || on('banner')) || gone.current) return; const up = on('banner'); run.current++; from.current = null; if (up) lose(day); gone.current = up ? 'lost' : 'waited'; setAway(gone.current); show('wait'); setText(''); stage.current?.clear(); if (stepOf(record(day)) === 'ending') { gone.current = false; setAway(false); void onward.current(); } }, [day, on, show]);
  useEffect(() => {
    if (!playing) return; if (!front || document.hidden || !document.hasFocus()) leave(); const vis = () => { if (document.hidden) leave(); }, out = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) leave(); };
    document.addEventListener('visibilitychange', vis); window.addEventListener('blur', leave); document.addEventListener('pointerdown', out, true); const el = root.current, io = el && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((e) => { if (!e[e.length - 1].isIntersecting) leave(); }) : null; if (el) io?.observe(el);
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('blur', leave); document.removeEventListener('pointerdown', out, true); io?.disconnect(); };
  }, [playing, front, leave]);
  const back = () => { if (!gone.current) return; gone.current = false; setAway(false); void onward.current(true); };

  // The keyboard belongs to the answer box for as long as you're on the dock
  useEffect(() => { if (playing && !away) box.current?.focus({ preventScroll: true }); }, [playing, away, ui]);
  useEffect(() => { const el = root.current; if (front && el && !playing && !el.contains(document.activeElement)) (el.querySelector<HTMLElement>('[data-autofocus]') ?? el).focus({ preventScroll: true }); }, [front, playing, ui]);

  const submit = (e: FormEvent) => { e.preventDefault(); if (text.trim()) answer(); };
  const clock = useCallback((): Clock => ({ n: banner(record(day)), from: from.current }), [day]), k = KINDS[kind], some = !!text.trim();
  const over = <>
    {ui === 'title' && ready && <div className={`fb-title${busy ? ' is-off' : ''}`}><Ribbon text="FLYBY" away={busy} /><div className="fb-start"><p>{step === 'opening' ? 'Planes will tow questions across the lake. You get fifteen seconds with each: type your answer and press Enter.' : step === 'ending' ? 'That was the last plane. Something’s on the line.' : `${n} of ${BANNERS} banners have gone by.`}</p><button className="fb-press" data-autofocus autoFocus disabled={busy} onClick={start}>{step === 'opening' ? 'Go Fishing' : step === 'ending' ? 'Reel It In' : 'Back to the Dock'}</button></div></div>}
    {ui === 'film' && <Skip className="fb-skip" onSkip={() => stage.current?.skip()} />}
    {playing && <><Bars n={Math.min(n, BANNERS - 1)} now={open} clock={clock} still={!!away} />
      <form className={`fb-plate is-${kind}${ui === 'banner' && !away ? ' is-up' : ''}${left <= 5 ? ' is-short' : ''}`} onSubmit={submit} autoComplete="off">
        <div className="fb-ask"><b>{k.name}</b><span id="fb-ask">{k.ask}</span></div><div className="fb-left" role="timer" aria-label={`${left} seconds left`}><Letters text={String(left)} high={27} color={left <= 5 ? '#c22a1a' : '#143c33'} silent /></div>
        <input ref={box} className="fb-box" type="text" value={text} maxLength={TEXT_MAX} readOnly={ui !== 'banner'} aria-labelledby="fb-ask" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" name="flyby-answer" data-1p-ignore data-lpignore="true" onChange={(e) => { if (!on('banner')) return; setText(e.target.value); stage.current?.note('key'); }} onKeyDown={keep} />
        <button type={some ? 'submit' : 'button'} className={`fb-press${some ? '' : ' is-quiet'}`} disabled={ui !== 'banner'} onMouseDown={(e) => e.preventDefault()} onClick={some ? undefined : () => answer()}>{some ? 'Lock It In' : 'Let It Go'}</button>
      </form></>}
    {ui === 'end' && <div className="fb-end"><h1>That’s all fifteen banners.</h1><p>{saved ? (inFinished ? <>Your answers are saved in <b>{fileName}</b>, in Finished. Submit your folder whenever you’re ready.</> : <>Your answers are saved in <b>{fileName}</b>. Put it in Finished, then submit your folder.</>) : 'Save this Flyby file to finish.'}</p><button className="fb-press" data-autofocus autoFocus disabled={saved} onClick={onSave}>{saved ? 'Saved' : 'Save'}</button></div>}
    {away && <div className="fb-away"><div className="fb-enamel"><h1>{away === 'lost' ? 'That one flew by.' : 'The sky’s empty.'}</h1><p>{away === 'lost' ? 'You looked away with a banner up, so it left without an answer. The next plane is waiting for you.' : 'You looked away, so the planes are holding. The next one sets off when you’re back.'}</p><button className="fb-press" data-autofocus autoFocus onClick={back}>I’m Back</button></div></div>}
  </>;
  return (
    <div className={`fb fb-on-${ui}`} ref={root} tabIndex={-1} onKeyDownCapture={(e) => { e.currentTarget.dataset.keys = ''; if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey) around(e); }} onPointerDownCapture={(e) => { delete e.currentTarget.dataset.keys; }}>
      {bare ? <div className="fb-bare">{over}</div> : <WorldView remembers label={LABEL[ui]} facing={FACING} starts={startsAt(day, banner(r))} sounds={host.sounds} paused={!!away} build={build}>{over}</WorldView>}
    </div>
  );
}
const rest = (ms: number) => new Promise<void>((f) => window.setTimeout(f, ms));
/** Letters typed into the box are answers, never the computer's shortcuts. */
const keep = (e: KeyboardEvent) => { if (!e.ctrlKey && !e.metaKey && !e.altKey) e.stopPropagation(); };
/** Tab goes round and round inside the window. Past the last button it would wander into the windows behind, and that loses a banner. */
function around(e: KeyboardEvent<HTMLElement>) {
  const layer = e.currentTarget.querySelector('.fb-away') ?? e.currentTarget, all = [...layer.querySelectorAll<HTMLElement>('button:not(:disabled), input')].filter((b) => b.offsetParent), i = all.indexOf(document.activeElement as HTMLElement), to = e.shiftKey ? (i <= 0 ? all.length - 1 : i - 1) : (i + 1) % all.length;
  e.preventDefault(); all[to]?.focus({ preventScroll: true });
}
const LABEL: Record<Ui, string> = { title: 'Lake Willow from far above: a forest road, a small dock and mountains all round', film: 'Lake Willow', wait: 'The lake, seen from the end of the dock, with a fishing line in the water', banner: 'A small plane towing a banner across the lake', end: 'Lake Willow at midnight, with nobody on it' };
