// Games: game files (tickets), the shared per-day state, and Sorts' folder logic.
import { describe, it, expect, beforeEach } from 'vitest';
import { useFS, childrenOf, inTrash, kindLabel, type FsNode } from '../src/core/fs';
import { useGameState } from '../src/games/state';
import { ticketContent, parseTicket, ticketOf } from '../src/games/tickets';
import { ticketBadge } from '../src/games/registry';
import { seedGameFiles } from '../src/games/seed';
import { validateSorts, type SortsPuzzle } from '../src/games/sorts/data';
import { unpackSorts, scanSorts, slipOrder, folderName } from '../src/games/sorts/logic';

const DAY = '2026-12-19';
const PUZZLE: SortsPuzzle = { groups: [
  { name: 'A', items: ['a1', 'a2', 'a3', 'a4'] }, { name: 'B', items: ['b1', 'b2', 'b3', 'b4'] },
  { name: 'C', items: ['c1', 'c2', 'c3', 'c4'] }, { name: 'D', items: ['d1', 'd2', 'd3', 'd4'] },
] };
const fs = () => useFS.getState();
const N = () => useFS.getState().nodes;
const kids = (id: string) => childrenOf(N(), id);
const byName = (parent: string, name: string) => kids(parent).find((n) => n.name === name)!;

beforeEach(() => { fs().reset('tabby'); useGameState.setState({ records: {} }); });

describe('game files', () => {
  it('carry their game and day, and look like binary to a text editor', () => {
    const c = ticketContent('sorts', DAY);
    expect(parseTicket(c)).toEqual({ game: 'sorts', day: DAY });
    expect(c).toMatch(/[ÿØàÞ¶®§]/);
    expect(ticketContent('sorts', DAY)).toBe(c); // the same for everyone
  });
  it('are only tickets with the game’s own extension', () => {
    const r = fs().createFile('tasks', 'Sorts.sort', ticketContent('sorts', DAY));
    const n = N()[r.ok ? r.ids![0] : ''];
    expect(ticketOf(n)).toEqual({ game: 'sorts', day: DAY });
    fs().rename(n.id, 'Sorts.txt');
    expect(ticketOf(N()[n.id])).toBeNull();
    expect(kindLabel({ ...n, name: 'x.sort' })).toBe('Sorts Puzzle');
  });
  it('are seeded into Tasks only when the day file has valid data', () => {
    seedGameFiles({ date: DAY, games: { sorts: PUZZLE } }, DAY);
    expect(kids('tasks').map((n) => n.name)).toEqual(['Sorts.sort']);
    fs().reset('tabby');
    seedGameFiles({ date: DAY, games: { sorts: { groups: [] } } }, DAY);
    expect(kids('tasks')).toEqual([]);
  });
});

describe('Sorts', () => {
  it('validates puzzle data', () => {
    expect(validateSorts(PUZZLE)).toEqual([]);
    expect(validateSorts({ groups: PUZZLE.groups.slice(0, 3) }).length).toBeGreaterThan(0);
    expect(validateSorts({ groups: [...PUZZLE.groups.slice(0, 3), { name: 'D', items: ['d1', 'd2', 'd3', 'a1'] }] })).toContain('“a1” appears more than once.');
  });
  it('deals the same slips to everyone on a day', () => {
    expect(slipOrder(DAY, PUZZLE)).toEqual(slipOrder(DAY, PUZZLE));
    expect(slipOrder(DAY, PUZZLE).map((s) => s.text)).not.toEqual(slipOrder('2026-12-20', PUZZLE).map((s) => s.text));
    expect(folderName(DAY)).toBe('Sorts for December 19');
    expect(folderName(DAY, 132)).toBe('Sorts for Day 132');
  });
  it('unpacks four group folders and sixteen slips into Tasks', () => {
    const root = unpackSorts(DAY, PUZZLE)!;
    expect(N()[root].parent).toBe('tasks');
    const names = kids(root).map((n) => n.name).sort();
    expect(names.filter((n) => n.startsWith('Group'))).toEqual(['Group 1', 'Group 2', 'Group 3', 'Group 4']);
    expect(names.filter((n) => n.startsWith('Slip')).length).toBe(16);
    expect(byName(root, 'Group 2').icon).toBe('sorts-group-2');
    const s = scanSorts(DAY);
    expect(s.state).toBe('ready');
    expect(s.loose.length).toBe(16);
    expect(s.complete).toBe(false);
  });
  it('counts slips in groups (progress, not correctness) and completes at four each', () => {
    const root = unpackSorts(DAY, PUZZLE)!;
    const slips = kids(root).filter((n) => n.name.startsWith('Slip')).map((n) => n.id);
    const groups = [1, 2, 3, 4].map((i) => byName(root, `Group ${i}`).id);
    fs().move(slips.slice(0, 3), groups[0]);
    expect(scanSorts(DAY).placed).toBe(3);
    expect(ticketBadge({ id: 't', name: 'Sorts.sort', kind: 'file', parent: 'tasks', created: 0, modified: 0, content: ticketContent('sorts', DAY) }, N())).toEqual({ kind: 'progress', value: 3 / 16 });
    groups.forEach((g, i) => fs().move(slips.slice(i * 4, i * 4 + 4), g));
    const s = scanSorts(DAY);
    expect(s.complete).toBe(true); // any four in each: the game never says whether they're right
    expect(s.groups.map((g) => g.slips.length)).toEqual([4, 4, 4, 4]);
  });
  it('finds the originals wherever they are moved or renamed, and ignores copies', () => {
    const root = unpackSorts(DAY, PUZZLE)!;
    const slip = kids(root).find((n) => n.name === 'Slip 01.txt')!;
    const g1 = byName(root, 'Group 1');
    fs().rename(g1.id, 'Fish?');
    fs().copy([slip.id], g1.id);
    expect(scanSorts(DAY).placed).toBe(0); // the copy doesn't count
    fs().move([root], 'finished');
    expect(fs().move([slip.id], g1.id).ok).toBe(false); // the copy already holds that name
    fs().move([slip.id], byName(root, 'Group 2').id);
    expect(scanSorts(DAY).groups[1].slips.map((n: FsNode) => n.id)).toEqual([slip.id]);
    expect(scanSorts(DAY).groups[0].slips).toEqual([]);
  });
  it('knows when its folder is in the Trash or gone, and unpacks fresh', () => {
    const root = unpackSorts(DAY, PUZZLE)!;
    fs().trash([root]);
    expect(inTrash(N(), root)).toBe(true);
    expect(scanSorts(DAY).state).toBe('trashed');
    fs().emptyTrash();
    expect(scanSorts(DAY).state).toBe('missing');
    const again = unpackSorts(DAY, PUZZLE)!;
    expect(scanSorts(DAY).state).toBe('ready');
    expect(scanSorts(DAY).root?.id).toBe(again);
  });
});

describe('game file contents', () => {
  it('never show the game or the date in plain text', () => {
    const c = ticketContent('sorts', DAY);
    expect(c).not.toContain(DAY);
    expect(c).not.toContain('sorts');
    expect(parseTicket(c.replace(/\u0001/, ''))).toBeNull();
    expect(parseTicket('hello')).toBeNull();
  });
});

import { validateChesser, type ChesserPuzzle } from '../src/games/chesser/data';
import { begin, play, undo, continueOn, finished, record, san, saveChesser, chesserBadge } from '../src/games/chesser/logic';
import { readSaveData } from '../src/games/tickets';
import fsNode from 'node:fs';
import pathNode from 'node:path';

const CHESS: ChesserPuzzle = JSON.parse(fsNode.readFileSync(pathNode.resolve(__dirname, '../public/days/default.json'), 'utf8')).games.chesser;

describe('Chesser', () => {
  it('checks that positions are legal and the best move is playable', () => {
    expect(validateChesser(CHESS)).toEqual([]);
    expect(validateChesser({ boards: CHESS.boards.slice(0, 4) })[0]).toMatch(/exactly 5/);
    expect(validateChesser({ boards: [...CHESS.boards.slice(0, 4), { fen: CHESS.boards[4].fen, best: 'a1a8' }] })[0]).toMatch(/isn’t a legal move/);
    expect(validateChesser({ boards: [...CHESS.boards.slice(0, 4), { fen: 'nonsense', best: 'a1a2' }] })[0]).toMatch(/isn’t valid/);
  });
  it('lets a move be undone until Continue locks the board in', () => {
    begin(DAY);
    play(DAY, 'a8a2'); undo(DAY);
    expect(record(DAY).moves?.[0]).toBeNull();
    continueOn(DAY); // nothing to lock in yet
    expect(record(DAY).current).toBe(0);
    play(DAY, 'a8a1'); continueOn(DAY);
    expect(record(DAY).current).toBe(1);
    play(DAY, 'a7a1'); // a new move on board 2 never touches board 1
    expect(record(DAY).moves?.[0]).toBe('a8a1');
    expect(san(CHESS.boards[0], 'a8a1')).toBe('Ra1+'); // mate, but the game mustn't say so
  });
  it('saves the five moves into the Chesser file itself, and only then shows the check', () => {
    const r = fs().createFile('tasks', 'Chesser.chsr', ticketContent('chesser', DAY));
    const id = r.ok ? r.ids![0] : '';
    begin(DAY);
    expect(chesserBadge(N()[id], DAY, N())).toEqual({ kind: 'progress', value: 0 });
    expect(saveChesser(DAY, id)).toBeNull(); // not finished yet
    CHESS.boards.forEach((b) => { play(DAY, b.best); continueOn(DAY); });
    expect(finished(DAY)).toBe(true);
    expect(chesserBadge(N()[id], DAY, N())).toEqual({ kind: 'progress', value: 1 });
    const before = kids('tasks').length;
    expect(saveChesser(DAY, id)).toBe(id);
    expect(kids('tasks').length).toBe(before); // no new file
    const saved = readSaveData<{ moves: string[] }>(N()[id].content);
    expect(saved?.moves).toEqual(CHESS.boards.map((b) => b.best));
    expect(N()[id].content).not.toContain('a8a1');
    expect(ticketOf(N()[id])).toEqual({ game: 'chesser', day: DAY });
    expect(chesserBadge(N()[id], DAY, N())).toEqual({ kind: 'done' });
  });
});

import { validateAutocomplete, type AutocompletePuzzle } from '../src/games/autocomplete/data';
import * as ac from '../src/games/autocomplete/logic';

const AC: AutocompletePuzzle = JSON.parse(fsNode.readFileSync(pathNode.resolve(__dirname, '../public/days/default.json'), 'utf8')).games.autocomplete;

describe('Autocomplete', () => {
  const T0 = 1_000_000;
  it('validates chats: three of them, every branch real, every path ends', () => {
    expect(validateAutocomplete(AC)).toEqual([]);
    const broken = JSON.parse(JSON.stringify(AC)) as AutocompletePuzzle;
    broken.chats[0].turns.t5.options[0].next = 't1';
    expect(validateAutocomplete(broken).join(' ')).toMatch(/loop/);
    broken.chats[0].turns.t5.options[0].next = 'nowhere';
    expect(validateAutocomplete(broken).join(' ')).toMatch(/doesn’t exist/);
    expect(validateAutocomplete({ chats: AC.chats.slice(0, 2) })[0]).toMatch(/exactly 3/);
  });
  it('spreads a burst so the last message lands with about five seconds to spare', () => {
    expect(ac.arrivals(5)[0]).toBe(500);
    expect(ac.arrivals(5).at(-1)).toBe(10_000);
  });
  it('runs on the wall clock: warmup, turn, autocomplete’s pick, next turn', () => {
    ac.begin(DAY, T0);
    expect(ac.advance(DAY, AC, T0 + 29_000, false)).toBe(false);
    ac.advance(DAY, AC, T0 + 30_000, false);
    expect(ac.record(DAY).phase).toBe('turn');
    ac.advance(DAY, AC, T0 + 45_000, false); // 15 s pass with no pick
    expect(ac.record(DAY).picks?.[0]).toEqual([{ turn: 't1', pick: 1, auto: true }]);
    ac.advance(DAY, AC, T0 + 46_000, false);
    expect(ac.record(DAY).turn).toBe('t2');
  });
  it('while you’re away, sends one reply and then waits for you', () => {
    ac.begin(DAY, T0);
    ac.advance(DAY, AC, T0 + 30_000, false);
    ac.advance(DAY, AC, T0 + 45_000, true);
    expect(ac.record(DAY).waiting).toBe(true);
    for (let t = 46_000; t < 400_000; t += 5_000) ac.advance(DAY, AC, T0 + t, true); // a long time away
    expect(ac.record(DAY).picks?.[0].length).toBe(1);
    ac.advance(DAY, AC, T0 + 400_000, false); // back: the clock starts again from now
    expect(ac.record(DAY).waiting).toBe(false);
    ac.advance(DAY, AC, T0 + 401_000, false);
    expect(ac.record(DAY).phase).toBe('turn');
    expect(ac.record(DAY).at).toBe(T0 + 401_000);
  });
  it('replays the chat from the picks, going cool after replies that don’t land', () => {
    const chat = AC.chats[0];
    const warm = ac.replay(chat, [{ turn: 't1', pick: 0 }], 't2');
    expect(warm.live).toEqual(chat.turns.t2.burst);
    const cool = ac.replay(chat, [{ turn: 't1', pick: 2 }], 't2');
    expect(cool.live.slice(0, 2).map((m) => m.text)).toEqual(['10*', 'but ok']); // the reaction comes first
    expect(cool.live.slice(2)).toEqual(chat.turns.t2.cool);
  });
  it('plays all three chats, then saves every pick into its own file', () => {
    const r = fs().createFile('tasks', 'Autocomplete.acmp', ticketContent('autocomplete', DAY));
    const id = r.ok ? r.ids![0] : '';
    let t = T0; ac.begin(DAY, t);
    expect(ac.autocompleteBadge(N()[id], DAY, N())).toEqual({ kind: 'progress', value: 0 });
    for (let guard = 0; guard < 200 && ac.record(DAY).phase !== 'done'; guard++) {
      if (ac.record(DAY).phase === 'turn') ac.pick(DAY, AC, 0, { now: t });
      t += 31_000; ac.advance(DAY, AC, t, false);
    }
    expect(ac.record(DAY).phase).toBe('done');
    expect(ac.record(DAY).picks?.map((p) => p.length)).toEqual([5, 5, 5]);
    expect(ac.saveAutocomplete(DAY, id)).toBe(id);
    expect(readSaveData<{ picks: unknown[][] }>(N()[id].content)?.picks.length).toBe(3);
    expect(ac.autocompleteBadge(N()[id], DAY, N())).toEqual({ kind: 'done' });
  });
});

import { validatePretenses, LINE_SCORES, type PretensesPuzzle } from '../src/games/pretenses/data';
import * as pr from '../src/games/pretenses/logic';

const PR: PretensesPuzzle = JSON.parse(fsNode.readFileSync(pathNode.resolve(__dirname, '../public/days/default.json'), 'utf8')).games.pretenses;
const broken = (f: (p: PretensesPuzzle) => void) => { const p = JSON.parse(JSON.stringify(PR)) as PretensesPuzzle; f(p); return validatePretenses(p).join(' '); };

describe('Pretenses', () => {
  it('checks a day: one line of each worth, nobody says the word, no repeats', () => {
    expect(validatePretenses(PR)).toEqual([]);
    expect(broken((p) => { p.rounds[0].lines[0].score = 60; })).toMatch(/one line worth each/);
    expect(broken((p) => { p.rounds[1].clues.bo = 'I love elevators.'; })).toMatch(/says the word/);
    expect(broken((p) => { p.words[3] = 'Lift'; })).toMatch(/twice/);
    expect(broken((p) => { p.words = p.words.slice(0, 5); })).toMatch(/other words/);
  });
  it('lays the cards out the same for everyone, in an order that says nothing', () => {
    const o = pr.cardOrder(DAY, 0, PR.rounds[0]);
    expect(pr.cardOrder(DAY, 0, PR.rounds[0])).toEqual(o);
    expect([...o].sort()).toEqual([0, 1, 2, 3, 4]);
    const best = Array.from({ length: 200 }, (_, i) => pr.cardOrder(`d${i}`, 0, PR.rounds[0]).indexOf(0));
    for (let slot = 0; slot < 5; slot++) expect(best.filter((b) => b === slot).length).toBeGreaterThan(20);
  });
  it('scores words: synonyms in full, the next closest at 70, down to 1, and 0 off the list', () => {
    const s = (w: string) => pr.scoreWord(PR, w).score;
    expect([s('elevator'), s('Lift'), s('the elevators')]).toEqual([100, 100, 100]);
    expect(s('escalator')).toBe(70);
    expect(s(PR.words.at(-1)!)).toBe(1);
    expect(s('banana')).toBe(0);
  });
  it('forgives one slip in longer words, but a real listed word is always itself', () => {
    const w = (t: string) => pr.scoreWord(PR, t).word;
    for (const t of ['elevater', 'elevtor', 'ellevator', 'elevaotr']) expect(w(t), t).toBe('elevator');
    expect(w('elvatr')).toBeNull();
    expect(w('lit')).toBeNull(); // too short to guess at
    expect(w('escalators')).toBe('escalator');
    expect(w('lobbies')).toBe('lobby');
  });
  it('weighs lines and word half and half', () => {
    expect(pr.scorePretenses(PR, [0, 0, 0], 'elevator').total).toBe(100);
    expect(pr.scorePretenses(PR, [0, 0, 0], 'banana').total).toBe(50);
    expect(pr.scorePretenses(PR, [4, 4, 4], 'escalator').total).toBe(35);
    expect(LINE_SCORES.length).toBe(5);
  });
  it('can’t take a line or the engraving back, and saves into its own file', () => {
    const r = fs().createFile('tasks', 'Pretenses.prtn', ticketContent('pretenses', DAY)); const id = r.ok ? r.ids![0] : '';
    pr.begin(DAY); pr.draft(DAY, 'too early'); pr.engrave(DAY);
    expect(pr.finished(DAY)).toBe(false);
    pr.say(DAY); expect(pr.record(DAY).picks).toEqual([]); // nothing held
    for (const k of [2, 0, 4]) { pr.hold(DAY, 1); pr.hold(DAY, k); pr.say(DAY); }
    expect(pr.record(DAY).picks).toEqual([2, 0, 4]);
    expect(pr.pretensesBadge(N()[id], DAY, N())).toEqual({ kind: 'progress', value: 0.75 });
    pr.draft(DAY, '  Phone   booth '); pr.engrave(DAY); pr.draft(DAY, 'x'); pr.engrave(DAY);
    expect(pr.record(DAY).guess).toBe('Phone booth');
    expect(pr.savePretenses(DAY, id)).toBe(id);
    expect(readSaveData(N()[id].content)).toEqual({ v: 1, day: DAY, picks: [2, 0, 4], guess: 'Phone booth' });
    expect(N()[id].content).not.toContain('booth');
    fs().trash([id]); // the file is gone: one new one in Finished, and saving again reuses it
    const made = pr.savePretenses(DAY, id)!; expect(N()[made].parent).toBe('finished');
    expect(pr.savePretenses(DAY, id)).toBe(made); expect(kids('finished').length).toBe(1);
    fs().putBack([id]);
    expect(pr.pretensesBadge(N()[id], DAY, N())).toEqual({ kind: 'done' });
  });
});
