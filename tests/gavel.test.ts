// Gavel: how a case goes, its clocks, what a ruling is worth, and the ruling inside the file.
import { beforeEach, describe, expect, it } from 'vitest';
import { useFS } from '../src/core/fs';
import type { GavelCase } from '../src/games/gavel/data';
import { breaths } from '../src/games/gavel/Talk';
import * as gv from '../src/games/gavel/logic';
import { sections } from '../src/games/gavel/pages';
import { fair, scoreGavel, total, type Ruling } from '../src/games/gavel/score';
import { pronounce } from '../src/games/gavel/GavelView';
import { useGameState } from '../src/games/state';
import { parseTicket, readSaveData, ticketContent } from '../src/games/tickets';

const DAY = '2026-12-19', N = () => useFS.getState().nodes, line = (who: string, text: string) => ({ who, text });
const C: GavelCase = {
  v: 1, id: 'test', title: 'The Continental States v. Ada Bell', place: 'A lift', summary: ['Somebody pressed the wrong button.'], truth: 'guilty',
  people: [{ id: 'ada', role: 'defendant', name: 'Ada Bell', job: 'Lift operator', side: 'defence' }, { id: 'sam', role: 'victim', name: 'Sam Orr', job: 'Passenger', side: 'state' }, { id: 'kit', role: 'witness', name: 'Kit Lowe', job: 'Doorman', side: 'state' }, { id: 'farro', role: 'investigator', name: 'Dominic Farro', job: 'Detective', side: 'state' }, { id: 'teddy', role: 'official', name: 'Teddy Sandoval', job: 'Junior assistant', side: 'state' }],
  scene: [{ title: 'The lift', text: ['It goes up.'] }], evidence: [{ id: 'button', title: 'A button', by: 'farro', text: ['Red.'] }], witnesses: [{ who: 'kit', asks: 'farro', lines: [line('farro', 'Well?'), line('kit', 'Well.')] }],
  defendant: { who: 'ada', asks: 'farro', lines: [line('ada', 'I pressed it.')] }, victim: { who: 'sam', asks: 'farro', lines: [line('sam', 'She did.')] }, reports: [{ by: 'farro', leans: 'guilty', text: ['Trust me.'] }], appeals: [],
  interruptions: [{ at: 200, who: 'teddy', lines: [line('teddy', 'Sorry!'), line('judge', 'Go on.')], leaves: { title: 'A note', text: ['It says sorry.'] } }, { at: 90, who: 'kit', lines: [line('kit', 'It was me.')] }],
  actions: [{ kind: 'interview', of: 'ada', worth: 'revealing', with: [], lines: [line('ada', 'Twice.')] }, { kind: 'interview', of: 'kit', worth: 'thin', with: [], lines: [line('kit', 'No.')] }, { kind: 'evidence', of: 'button', worth: 'useful', by: 'farro', text: ['Still red.'] }, { kind: 'interview', of: 'sam', worth: 'thin', with: [], lines: [line('sam', 'Ow.')] }],
  hearing: [{ kind: 'charges', who: 'farro', lines: [line('farro', 'She pressed it.')] }, { kind: 'last', who: 'ada', lines: [line('ada', 'I did.')] }],
  charges: [{ id: 'murder', name: 'Murder', years: 30, text: '', group: 'a' }, { id: 'manslaughter', name: 'Manslaughter', years: 9, text: '', group: 'a', just: true }, { id: 'leaving', name: 'Leaving', years: 5, text: '', just: true }, { id: 'pressing', name: 'Pressing', years: 1, text: '' }],
  referrals: [{ who: 'kit', worth: 'right' }, { who: 'sam', worth: 'wrong' }, { who: 'nobody', worth: 'fair' }], facts: {}, story: [], county: [],
};
const INNOCENT: GavelCase = { ...C, truth: 'innocent', charges: C.charges.map(({ just: _j, ...x }) => x) };
const rec = () => gv.record(DAY), guilty = (...charges: string[]): Ruling => ({ verdict: 'guilty', charges, next: null }), free = (next: string): Ruling => ({ verdict: 'innocent', charges: [], next });
/** Reads until the queue, meeting whoever walks in. */
const read = () => { gv.begin(DAY); gv.openInfo(DAY); for (let i = 0; i < 400 && rec().step === 'info'; i++) { if (gv.due(C, rec()) !== null) gv.interrupted(DAY); gv.spend(DAY, C, 1000); } };
const day = (r: Ruling = guilty('manslaughter')) => { read(); gv.ask(DAY, C, 'interview:ada'); gv.send(DAY); gv.acted(DAY); gv.morning(DAY); C.hearing.forEach(() => gv.heard(DAY, C)); gv.rule(DAY, C, r); gv.adjourn(DAY); };
beforeEach(() => { useFS.getState().reset('tabby'); useGameState.setState({ records: {} }); });

describe('the two days', () => {
  it('has no clock on the first page, and five minutes after it', () => {
    gv.begin(DAY); expect(rec().step).toBe('file'); expect(gv.spend(DAY, C, 60_000)).toBe(false); expect(rec().left).toBe(300_000); gv.openInfo(DAY); expect(rec().step).toBe('info'); gv.spend(DAY, C, 1000); expect(rec().left).toBe(299_000);
  });
  it('stops the clock for an interruption, and never skips one', () => {
    gv.begin(DAY); gv.openInfo(DAY); gv.spend(DAY, C, 250_000); expect(rec().left).toBe(200_000); expect(gv.due(C, rec())).toBe(0); gv.spend(DAY, C, 5000); expect(rec().left).toBe(200_000);
    gv.interrupted(DAY); expect(gv.due(C, rec())).toBeNull(); gv.closeInfo(DAY, C); expect(gv.due(C, rec())).toBe(1); gv.closeInfo(DAY, C); expect(rec().cut).toBe(1); gv.interrupted(DAY); gv.closeInfo(DAY, C); expect(rec().step).toBe('queue'); expect(rec().left).toBe(30_000);
  });
  it('takes three requests and no more, and lets the clock send what there is', () => {
    read(); expect(rec().step).toBe('queue'); for (const a of ['interview:ada', 'interview:nobody', 'interview:kit', 'evidence:button', 'interview:sam']) gv.ask(DAY, C, a); expect(rec().asked).toEqual(['interview:ada', 'interview:kit', 'evidence:button']);
    gv.ask(DAY, C, 'interview:kit'); expect(rec().asked).toEqual(['interview:ada', 'evidence:button']); expect(gv.spend(DAY, C, 30_000)).toBe(true); expect(rec().step).toBe('acts'); gv.ask(DAY, C, 'interview:sam'); expect(rec().asked).toHaveLength(2); gv.acted(DAY); expect(rec().step).toBe('acts'); gv.acted(DAY); expect(rec().step).toBe('night');
  });
  it('shuts the folder for good when it is closed early', () => {
    gv.begin(DAY); gv.openInfo(DAY); expect(rec().shut).toBeFalsy(); gv.closeInfo(DAY, C); expect(rec().shut).toBe(true);
    let visits = 0; for (; rec().step === 'info' && visits < 5; visits++) { expect(gv.due(C, rec())).toBe(visits); gv.interrupted(DAY); gv.closeInfo(DAY, C); }
    expect(visits).toBe(C.interruptions.length); expect(rec().step).toBe('queue');
  });
  it('keeps what the judge asked in the page a visitor leaves behind', () => { const x = { ...C, interruptions: [{ ...C.interruptions[0], leaves: undefined }] }, page = sections(x, 1).flatMap((s) => s.sheets).find((q) => q.id === 'int.0'); expect(page?.lines?.map((l) => l.who)).toEqual(['teddy', 'judge']); });
  it('wastes the afternoon of a judge who asks for nothing', () => { read(); gv.spend(DAY, C, 30_000); expect(rec().step).toBe('night'); });
  it('only signs an order that makes sense, once', () => {
    read(); gv.send(DAY); gv.morning(DAY); expect(gv.rule(DAY, C, guilty('leaving'))).toBe(false); C.hearing.forEach(() => gv.heard(DAY, C)); expect(rec().step).toBe('ruling');
    for (const r of [guilty(), guilty('murder', 'manslaughter'), guilty('jaywalking'), free('ada'), { verdict: 'innocent' as const }, {}]) expect(gv.rule(DAY, C, r)).toBe(false);
    expect(gv.rule(DAY, C, guilty('leaving', 'manslaughter'))).toBe(true); expect(rec().ruling).toEqual(guilty('manslaughter', 'leaving')); expect(gv.rule(DAY, C, free('kit'))).toBe(false);
  });
  it('swaps charges that rule each other out', () => { expect(gv.tick(C, ['murder', 'leaving'], 'manslaughter')).toEqual(['leaving', 'manslaughter']); expect(gv.tick(C, ['leaving'], 'leaving')).toEqual([]); });
});

describe('the folder', () => {
  it('has a page for everything, and one more after somebody walks in', () => {
    const ids = (cut: number) => sections(C, cut).flatMap((s) => s.sheets.map((x) => x.id)); expect(ids(0)).toEqual(['scene.0', 'ev.button', 'wit.kit', 'def', 'vic', 'rep.farro']); expect(ids(2).slice(-2)).toEqual(['int.0', 'int.1']); expect(new Set(ids(2)).size).toBe(8);
  });
  it('says nothing about who was telling the truth', () => { const s = JSON.stringify(sections(C, 2)); for (const w of ['revealing', '"thin"', '"truth"', 'worth', 'leans', '"just"', 'proves']) expect(s).not.toContain(w); });
  it('gives a line a second breath when something changes', () => { expect(breaths({ who: 'ada', text: 'I did.', feel: 'calm', then: [{ text: 'I’m sorry.', feel: 'grief' }] }).map((b) => [b.text, b.feel])).toEqual([['I did.', 'calm'], ['I’m sorry.', 'grief']]); });
});

describe('what a ruling is worth', () => {
  it('gives half for the verdict and half for the justice', () => {
    expect(fair(C)).toEqual(['manslaughter', 'leaving']); expect(total(C.charges, fair(C))).toBe(14); expect(scoreGavel(C, guilty('manslaughter', 'leaving'))).toEqual({ verdict: 50, justice: 50, total: 100, exact: true });
    const near = scoreGavel(C, guilty('manslaughter')).total, far = scoreGavel(C, guilty('murder', 'leaving', 'pressing')).total; expect(near).toBeLessThan(95); expect(near).toBeGreaterThan(far); expect(far).toBeGreaterThan(50); expect(scoreGavel(C, free('kit')).total).toBe(0);
  });
  it('asks who next when they didn’t do it', () => {
    expect(scoreGavel(INNOCENT, free('kit')).total).toBe(100); expect(scoreGavel(INNOCENT, free('nobody')).total).toBe(70); expect(scoreGavel(INNOCENT, free('sam')).total).toBe(50);
    const light = scoreGavel(INNOCENT, guilty('pressing')).total, heavy = scoreGavel(INNOCENT, guilty('murder', 'leaving')).total; expect(light).toBeLessThanOrEqual(10); expect(light).toBeGreaterThan(heavy); expect(heavy).toBe(0);
  });
});

describe('the end', () => {
  it('reads the ruling out in plain words', () => {
    expect(pronounce(C, guilty('manslaughter', 'leaving'))).toBe('Ada Bell: guilty of manslaughter and leaving. The sentence is fourteen years.'); expect(pronounce(C, guilty('murder', 'leaving', 'pressing'))).toContain('murder, leaving and pressing. The sentence is thirty-six years.'); expect(pronounce(C, guilty('pressing'))).toContain('one year.'); expect(pronounce(C, free('kit'))).toContain('not guilty'); expect(pronounce(C, free('nobody'))).not.toContain('nobody');
  });
  it('saves the ruling in the file, and says nothing about whether it was right', () => {
    const made = useFS.getState().createFile('tasks', 'Gavel.gvl', ticketContent('gavel', DAY)), id = made.ok ? made.ids![0] : ''; read(); expect(gv.saveGavel(DAY, id)).toBeNull(); expect(gv.gavelBadge(N()[id], DAY, N()).kind).toBe('progress');
    useGameState.setState({ records: {} }); day(); expect(gv.saveGavel(DAY, id, 'test')).toBe(id); const t = N()[id].content!; expect(parseTicket(t)).toEqual({ game: 'gavel', day: DAY }); expect(readSaveData(t)).toEqual({ v: 1, day: DAY, case: 'test', asked: ['interview:ada'], ruling: guilty('manslaughter') }); expect(gv.gavelBadge(N()[id], DAY, N())).toEqual({ kind: 'done' }); expect(t).not.toMatch(/score|correct|innocent/);
  });
  it('makes a new file in Finished when the first one is gone', () => { day(); const id = gv.saveGavel(DAY, 'nothing')!; expect(N()[id].parent).toBe('finished'); expect(N()[id].name).toBe('Gavel.gvl'); });
  it('only ever goes forward', () => { let last = -1; const see = () => { const p = gv.progress(rec()); expect(p).toBeGreaterThanOrEqual(last); last = p; }; gv.begin(DAY); see(); gv.openInfo(DAY); see(); read(); see(); gv.ask(DAY, C, 'interview:kit'); gv.send(DAY); see(); gv.acted(DAY); see(); gv.morning(DAY); see(); C.hearing.forEach(() => { gv.heard(DAY, C); see(); }); gv.rule(DAY, C, free('kit')); see(); gv.adjourn(DAY); see(); expect(last).toBeLessThanOrEqual(1); });
});
