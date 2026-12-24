// The Gavel window: two days in the life of the only judge in Rumour County. The record (logic.ts) says how far the case has got; the film set (scene/stage.ts) shows it;
// the folder (Folder.tsx) is everything there is to read, and Talk.tsx is everybody who speaks. This joins the four.
import '@fontsource/libre-caslon-text/latin-400.css'; import '@fontsource/libre-caslon-text/latin-400-italic.css'; import '@fontsource/libre-caslon-text/latin-700.css'; import '@fontsource/libre-caslon-condensed/latin-500.css'; import '@fontsource/libre-caslon-condensed/latin-700.css'; import '@fontsource/courier-prime/latin-400.css'; import '@fontsource/courier-prime/latin-700.css';
import './gavel.css';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useFS } from '../../core/fs';
import { useDay } from '../../core/day';
import { parseDayKey, MONTHS } from '../../core/time';
import { WorldView } from '../../world/WorldView';
import { Skip } from '../../voxel/Skip';
import { calm, useScreens } from '../../voxel/useScreens';
import { useGameState } from '../state';
import { readSaveData } from '../tickets';
import type { GameHost, GameViewProps } from '../types';
import { CLOCK, person, type GavelCase, type Line } from './data';
import { Plain, type Director } from './director';
import { Folder, type Leaf } from './Folder';
import { action, acted, adjourn, ask, begin, closeInfo, due, heard, interrupted, morning, opened, openInfo, record, rule, saveGavel, send, spend, type GavelRecord, type GavelSave, type Step } from './logic';
import { total, type Ruling } from './score';
import { Talk } from './Talk';

/** Twenty to nine, in the square outside. */
const WAKE = { day: 0, hour: 8.67 };
const shortDay = (day: string) => { const d = parseDayKey(day); return `${MONTHS[d.getMonth()]} ${d.getDate()}`; };
/** While developing: no pictures, so the case itself can be tried on its own. */
const plain = () => import.meta.env.DEV && new URLSearchParams(location.search).has('plain');

export default function GavelView({ ticket, host, fileId, front = true }: GameViewProps) {
  const today = useDay((s) => s.today), loaded = useDay((s) => s.loaded), content = useDay((s) => s.content); useGameState((s) => s.records);
  const nodes = useFS((s) => s.nodes), day = ticket.day, c = day === today ? content?.games?.gavel : undefined, r = record(day), file = nodes[r.file ?? fileId ?? ''], tasks = { label: 'Open Tasks', run: () => host.openFolder('tasks') };
  if (day < today) return <Closed title="That case is closed." text={`The county stopped waiting for a ruling at midnight on ${shortDay(day)}. There’s a new one in today’s files.`} action={tasks} />;
  if (day > today) return <Closed title="It hasn’t happened yet." text={`This case comes to court on ${shortDay(day)}. For now, everybody in it is fine.`} />;
  if (!loaded) return <div className="gv" />;
  if (!c) return <Closed title="No case today." text="Nobody in Rumour County has been accused of anything, which has made people suspicious. Check Tasks for today’s files." action={tasks} />;
  return <Case key={c.id} day={day} c={c} r={r} host={host} front={front} saved={!!readSaveData<GavelSave>(file?.content)?.ruling} fileName={file ? host.displayName(file) : 'Gavel'} inFinished={file?.parent === 'finished'} onSave={() => saveGavel(day, fileId, c.id)} />;
}
function Closed({ title, text, action: a }: { title: string; text: string; action?: { label: string; run: () => void } }) {
  return <div className="gv"><div className="gv-closed"><h1>{title}</h1><p>{text}</p>{a && <button className="gv-press" onClick={a.run}>{a.label}</button>}</div></div>;
}

/** What's on screen. `film` plays by itself; the rest wait for you. */
type Ui = 'title' | 'film' | 'folder' | 'talk' | 'strike' | 'end';
interface Speech { key: string; lines: Line[]; done: () => void }
interface CaseProps { day: string; c: GavelCase; r: Partial<GavelRecord>; host: GameHost; front: boolean; saved: boolean; fileName: string; inFinished: boolean; onSave: () => void }

function Case({ day, c, r, host, front, saved, fileName, inFinished, onSave }: CaseProps) {
  const root = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null), set = useRef<Director | null>(null), run = useRef(0);
  const { shown: ui, show, on } = useScreens<Ui>('title'), [ready, setReady] = useState(false), [talk, setTalk] = useState<Speech | null>(null), [where, setWhere] = useState<{ where: string; when: string } | null>(null), [dark, setDark] = useState(false), [away, setAway] = useState<false | true | number>(false), [open, setOpen] = useState('scene.0'), [draft, setDraft] = useState<Partial<Ruling>>({ charges: [], next: null }), [busy, setBusy] = useState(false), [face, setFace] = useState<string | null>(null);
  const step: Step = r.step ?? 'file', quick = calm(), extra = step === 'acts' ? action(c, r.asked?.[r.acted ?? 0] ?? '') : undefined, leaf: Leaf = step === 'file' ? 'cover' : step === 'info' ? 'info' : step === 'queue' ? 'queue' : step === 'acts' ? 'extra' : 'ruling', timing = ui === 'folder' && (step === 'info' || step === 'queue'), covered = timing && away !== false;

  // ————— the film set —————
  const arrive = useCallback((d: Director) => {
    set.current = d; run.current++; const rec = record(day); d.onPlace = (a, b) => setWhere({ where: a, when: b }); d.onDark = setDark; setTalk(null); setWhere(null); setDark(false); setAway(false); setBusy(false);
    if (rec.step === 'done') { d.after(); show('end'); } else { d.title(rec.step ?? 'file'); show('title'); } setReady(true); if (import.meta.env.DEV) (window as any).__stage = d;
    return () => { run.current++; set.current = null; d.dispose(); setReady(false); };
  }, [day, show]);
  const build = useCallback(async (world: import('../../world').World) => { const { Stage } = await import('./scene/stage'), s = new Stage(world, { c, base: `${import.meta.env.BASE_URL}gavel/`, calm: calm(), sounds: host.sounds, page: () => page.current, record: () => record(day), day }); await s.load(record(day)); return arrive(s); }, [c, day, host, arrive]);
  const bare = plain(); useEffect(() => { if (!bare) return; const e = root.current; e?.style.setProperty('--fit', String(Math.min(e.clientWidth / 1180, e.clientHeight / 730))); return arrive(new Plain()); }, [bare, arrive]);

  // ————— two days —————
  /** Carries on from wherever the record says the case is, until it's the player's turn. */
  const go = async (cut = false) => {
    const s = set.current; if (!s) return; const me = run.current, live = () => me === run.current && !!set.current, film = () => { setTalk(null); show('film'); };
    const say = (key: string, lines: Line[]) => new Promise<void>((done) => { if (!lines.length) { done(); return; } setWhere(null); setTalk({ key, lines, done }); show('talk'); });
    const through = async (f: () => Promise<void>) => { film(); cut = false; await f(); };
    for (;;) {
      const rec = record(day);
      if (rec.step === 'file') { await through(() => s.desk()); if (live()) show('folder'); return; }
      if (rec.step === 'info') {
        const n = due(c, rec); if (n === null) { if (cut) { setAway(true); await through(() => s.desk()); } if (live()) show('folder'); return; }
        if (cut) await through(() => s.desk()); film(); await s.visit(n); if (!live()) return; await say(`visit${n}`, c.interruptions[n].lines); if (!live()) return; film(); await s.leave(n); if (!live()) return; interrupted(day); if (record(day).shut) { closeInfo(day, c); if (record(day).step === 'queue') s.turn(); continue; } show('folder'); return;
      }
      if (rec.step === 'queue') { if (cut) { setAway(true); await through(() => s.desk()); } if (live()) show('folder'); return; }
      if (rec.step === 'acts') {
        const n = rec.acted ?? 0, a = action(c, rec.asked?.[n] ?? ''); if (!a) { acted(day); continue; }
        if (a.kind === 'evidence') { await through(() => s.bring(a)); if (live()) { setWhere(null); show('folder'); } return; }
        await through(() => s.meet(a)); if (!live()) return; await say(`act${n}`, a.lines); if (!live()) return; film(); await s.part(a); if (!live()) return; acted(day); continue;
      }
      if (rec.step === 'night') { await through(() => s.night()); if (!live()) return; morning(day); film(); await s.hall(); if (!live()) return; cut = false; continue; }
      if (rec.step === 'hearing') { const n = rec.heard ?? 0; if (cut) await through(() => s.bench()); if (!live()) return; film(); await s.beat(n); if (!live()) return; await say(`beat${n}`, c.hearing[n].lines); if (!live()) return; film(); await s.rest(n); if (!live()) return; heard(day, c); continue; }
      if (rec.step === 'ruling') { await through(() => s.order()); if (!live()) return; setFace(s.portrait()); show('folder'); return; }
      if (rec.step === 'gavel' && rec.ruling) { await through(() => s.rise()); if (!live()) return; await say('ruling', [{ who: 'judge', text: pronounce(c, rec.ruling) }]); if (!live()) return; film(); await s.block(); if (live()) { setWhere(null); show('strike'); } return; }
      if (rec.step === 'done') { s.after(); show('end'); } return;
    }
  };
  const onward = useRef(go); onward.current = go;
  const start = async () => { const s = set.current; if (!s || !on('title') || busy) return; setBusy(true); const fresh = !record(day).begun, me = run.current; if (fresh) { begin(day); show('film'); await s.dash(); if (me !== run.current) return; show('folder'); } else await go(true); if (me === run.current) setBusy(false); };
  const strike = async () => { const s = set.current; if (!s || !on('strike')) return; const me = run.current; show('film'); await s.strike(record(day).ruling?.verdict === 'guilty'); if (me !== run.current) return; adjourn(day); await s.home(); if (me !== run.current) return; setWhere(null); show('end'); };
  const at = (k: Step) => on('folder') && record(day).step === k && away === false;

  // ————— the clocks —————
  const since = useRef(0), kept = useRef(0), running = timing && away === false && !dark && due(c, r) === null;
  useEffect(() => {
    if (!running) return; since.current = performance.now(); const count = () => { const now = performance.now(); kept.current += now - since.current; since.current = now; };   // what's left under a second carries over
    const id = window.setInterval(() => { count(); if (kept.current < 1000) return; const ms = Math.min(kept.current, 2500); kept.current = 0; const was = record(day).step; if (spend(day, c, ms) || due(c, record(day)) !== null) { if (was === 'info' && record(day).step === 'queue') { set.current?.turn(); return; } void onward.current(); } }, 250);
    return () => { window.clearInterval(id); count(); };
  }, [running, day, c]);
  // Looking away stops the clock, and closes the folder until you're back
  useEffect(() => {
    if (!timing) return; const leave = () => setAway(true); if (!front || document.hidden || !document.hasFocus()) leave(); const vis = () => { if (document.hidden) leave(); }, out = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) leave(); };
    document.addEventListener('visibilitychange', vis); window.addEventListener('blur', leave); document.addEventListener('pointerdown', out, true); const el = root.current, io = el && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((e) => { if (!e[e.length - 1].isIntersecting) leave(); }) : null; if (el) io?.observe(el);
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('blur', leave); document.removeEventListener('pointerdown', out, true); io?.disconnect(); };
  }, [timing, front]);
  useEffect(() => { if (typeof away !== 'number') return; const t = window.setTimeout(() => setAway(away > 1 ? away - 1 : false), 800); return () => window.clearTimeout(t); }, [away]);
  // A screen that goes away takes the keyboard with it. Bring it back, unless the player is busy elsewhere
  useEffect(() => { const el = root.current, f = document.activeElement; if (el && ui === 'folder' && away === false && (!f || f === document.body || (el.contains(f) && f.closest('[inert]')))) (el.querySelector<HTMLElement>('.gv-index .is-open:not(:disabled)') ?? el).focus({ preventScroll: true }); });
  // So does going to another window. Coming back brings it to whatever is waiting to be pressed
  useEffect(() => { const el = root.current; if (front && el && !el.contains(document.activeElement)) (el.querySelector<HTMLElement>('[data-autofocus]') ?? el).focus({ preventScroll: true }); }, [front]);

  const secs = Math.max(0, Math.ceil((r.left ?? CLOCK * 1000) / 1000)), clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, live = ui === 'folder' && !covered;
  const folder = <div className="gv-paper" ref={page} aria-hidden={ui !== 'folder'} {...{ inert: ui !== 'folder' || covered ? '' : undefined }}>
    <Folder c={c} r={r} leaf={leaf} clock={clock} live={live} page={open} portrait={face} draft={draft} extra={extra?.kind === 'evidence' ? extra : null}
      onTurn={() => { if (at('file')) { set.current?.turn(); setOpen('scene.0'); openInfo(day); opened(day, 'scene.0'); } }} onPage={(id) => { if (at('info')) { if (id !== open) set.current?.turn(); setOpen(id); opened(day, id); } }}
      onClose={() => { if (!at('info')) return; closeInfo(day, c); if (due(c, record(day)) !== null) void go(); else set.current?.turn(); }}
      onAsk={(id) => { if (at('queue')) ask(day, c, id); }} onSend={() => { if (at('queue')) { send(day); void go(); } }} onDone={() => { if (at('acts')) { acted(day); void go(); } }}
      onDraft={(d) => { if (at('ruling')) setDraft(d); }} onSign={() => { if (at('ruling') && rule(day, c, draft)) void go(); }} /></div>;
  const over = <>
    {ui === 'title' && ready && <div className="gv-title"><h1>Gavel</h1><p>{!r.begun ? 'One case. One day to investigate it, one day to rule.' : c.title}</p><button className="gv-press" data-autofocus autoFocus disabled={busy} onClick={() => void start()}>{!r.begun ? 'Start the Day' : BACK[step]}</button></div>}
    {ui === 'talk' && talk && <Talk key={talk.key} c={c} lines={talk.lines} live={away === false} quick={quick} say={(b) => set.current?.say(b)} tap={() => {}} onDone={talk.done} />}
    {ui === 'film' && <>{where && <div className="gv-where" key={where.where + where.when}><b>{where.where}</b><span>{where.when}</span></div>}<Skip className="gv-skip" onSkip={() => set.current?.skip()} /></>}
    {ui === 'strike' && <button className="gv-strike" data-autofocus autoFocus onClick={() => void strike()}><span>Bring it down</span></button>}
    {ui === 'end' && <div className="gv-end"><h1>Court is adjourned.</h1><p>{saved ? (inFinished ? <>Your ruling is saved in <b>{fileName}</b>, in Finished. Submit your folder whenever you’re ready.</> : <>Your ruling is saved in <b>{fileName}</b>. Put it in Finished, then submit your folder.</>) : 'Save this Gavel file to finish.'}</p><button className="gv-press" data-autofocus autoFocus disabled={saved} onClick={onSave}>{saved ? 'Saved' : 'Save the ruling'}</button></div>}
    <div className={`gv-dark${dark ? ' is-on' : ''}`} />
    {covered && <div className="gv-away">{away === true ? <><h1>The folder is closed.</h1><p>So is the clock. {clock} left.</p><button className="gv-press" data-autofocus autoFocus onClick={() => setAway(3)}>Open it</button></> : <span key={String(away)} aria-live="assertive">{away}</span>}</div>}
  </>;
  return (
    <div className={`gv gv-on-${ui}${bare ? ' is-plain' : ''}`} ref={root} tabIndex={-1} onKeyDownCapture={(e) => { e.currentTarget.dataset.keys = ''; if (e.ctrlKey || e.altKey || e.metaKey) return; if (e.key === 'Tab') around(e); else along(e); }} onPointerDownCapture={(e) => { delete e.currentTarget.dataset.keys; }}>
      {bare ? <>{folder}{over}</> : <WorldView label={LABEL[ui]} facing={255} starts={WAKE} sounds={host.sounds} paused={away === true} build={build}>{folder}{over}</WorldView>}
    </div>
  );
}

/** Tab goes round and round inside the window. Past the last button it would wander into the windows behind, and then out of the page, which closes the folder. */
function around(e: KeyboardEvent<HTMLElement>) {
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')].filter((b) => !b.closest('[inert]') && b.offsetParent), i = all.indexOf(document.activeElement as HTMLElement), to = e.shiftKey ? (i <= 0 ? all.length - 1 : i - 1) : (i + 1) % all.length;
  e.preventDefault(); all[to]?.focus({ preventScroll: true });
}

/** Arrows, Home and End go up and down a list: the pages in the folder, the requests, the charges, the names. */
function along(e: KeyboardEvent<HTMLElement>) {
  const by = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>)[e.key], f = document.activeElement, list = f?.closest('.gv-index, .is-charges ul, .is-next ul, .gv-choose'); if ((!by && e.key !== 'Home' && e.key !== 'End') || !list) return;
  const all = [...list.querySelectorAll<HTMLElement>('button:not(:disabled)')], i = all.indexOf(f as HTMLElement); e.preventDefault(); all[e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : Math.min(all.length - 1, Math.max(0, i + by))]?.focus({ preventScroll: true });
}

/** What you say when you give your ruling. It's on the button, so you say it yourself. */
export function pronounce(c: GavelCase, r: Ruling): string {
  const d = c.people.find((p) => p.role === 'defendant')!.name; if (r.verdict === 'innocent') { const n = r.next && r.next !== 'nobody' ? person(c, r.next)?.name : null; return `${d}: not guilty. You’re free to go.${n ? ` ${n}: please don’t.` : ''}`; }
  const names = c.charges.filter((x) => r.charges.includes(x.id)).map((x) => x.name.toLowerCase()), list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0], life = c.charges.some((x) => x.years === 'life' && r.charges.includes(x.id)), y = total(c.charges, r.charges);
  return `${d}: guilty of ${list}. The sentence is ${life ? 'life' : `${number(y)} ${y === 1 ? 'year' : 'years'}`}.`;
}
const ONES = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const number = (n: number): string => (n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '') : String(n));
const BACK: Record<Step, string> = { file: 'Back to your desk', info: 'Back to the folder', queue: 'Back to the folder', acts: 'Back to the afternoon', night: 'Call it a day', hearing: 'Back to the bench', ruling: 'Back to the ruling', gavel: 'Finish it', done: 'Open' };
const LABEL: Record<Ui, string> = { title: 'Rumour County Courthouse, seen from the square across the road', film: 'Rumour County Courthouse', folder: 'A manila folder, open in front of you', talk: 'Somebody is speaking to you', strike: 'The gavel, above its block', end: 'The courthouse steps in the late sun, as everybody leaves' };
