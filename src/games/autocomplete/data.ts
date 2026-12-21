// Autocomplete puzzle data, as it appears in a day file under `games.autocomplete`.
// Three chats. Each is a small graph of turns: the other side sends a burst, you pick one of three
// replies, and each reply leads to another turn (paths may merge) or ends the chat (`next: null`).
//
// Every reply means well; how well it lands depends on who you're talking to. `mood` is the hidden
// effect on how the chat feels: the next burst uses its `cool` variant while the running total is
// below zero (shorter replies, fewer emoji), and `reply` is an immediate reaction to that pick.

export interface AcPerson { id: string; name: string; color: string }
export interface AcMsg { from: string; text: string }
export interface AcOption {
  text: string;
  /** Next turn's id, or null to end the chat. */
  next: string | null;
  /** Hidden effect on the chat's mood (about -3…+3). */
  mood?: number;
  /** What they say straight back to this pick (comes first in the next burst). */
  reply?: AcMsg[];
}
export interface AcTurn {
  /** Their burst, sent while your 15 seconds run. */
  burst: AcMsg[];
  /** The same burst when the mood has gone cool (shorter, flatter). Defaults to `burst`. */
  cool?: AcMsg[];
  options: [AcOption, AcOption, AcOption];
}
export interface AcChat {
  id: string;
  /** Group chats have a title; one-to-one chats use the person's name. */
  title?: string;
  people: AcPerson[];
  /** Shown during the warmup: what you're trying to do. */
  goal: string;
  /** The scroll you open on (about ten messages). `from: "me"` is you. */
  history: (AcMsg & { day?: string })[];
  start: string;
  turns: Record<string, AcTurn>;
}
export interface AutocompletePuzzle { chats: AcChat[] }

export const CHATS = 3;
export const WARMUP_MS = 30_000;
export const TURN_MS = 15_000;
/** The last message of a burst lands by this point, leaving about five quiet seconds. */
export const BURST_END_MS = 10_000;
export const MAX_BURST = 7;
export const MAX_TURNS = 10;

export const chatTitle = (c: AcChat) => c.title ?? c.people[0]?.name ?? 'Chat';

/** Problems with a puzzle, as plain sentences (empty when it's fine). */
export function validateAutocomplete(p: unknown): string[] {
  const q = p as AutocompletePuzzle;
  if (!q || !Array.isArray(q.chats)) return ['Autocomplete needs a "chats" list.'];
  const out: string[] = [];
  if (q.chats.length !== CHATS) out.push(`Autocomplete needs exactly ${CHATS} chats (found ${q.chats.length}).`);
  q.chats.forEach((c, ci) => {
    const where = `Chat ${ci + 1}`;
    if (!c || !Array.isArray(c.people) || !c.people.length) { out.push(`${where} needs people.`); return; }
    const ids = new Set(c.people.map((x) => x.id));
    if (ids.has('me')) out.push(`${where}: “me” is reserved for the player.`);
    const from = (m: AcMsg, at: string) => { if (m.from !== 'me' && !ids.has(m.from)) out.push(`${where}, ${at}: unknown sender “${m.from}”.`); if (!m.text?.trim()) out.push(`${where}, ${at}: an empty message.`); };
    if (!c.goal?.trim()) out.push(`${where} needs a goal.`);
    if (!Array.isArray(c.history) || c.history.length < 3) out.push(`${where} needs some history (at least 3 messages).`);
    c.history?.forEach((m, i) => from(m, `history ${i + 1}`));
    if (!c.turns || !c.turns[c.start]) { out.push(`${where}: the start turn “${c.start}” doesn’t exist.`); return; }
    for (const [tid, t] of Object.entries(c.turns)) {
      const at = `turn “${tid}”`;
      if (!Array.isArray(t.burst) || !t.burst.length) out.push(`${where}, ${at}: an empty burst.`);
      for (const b of [t.burst ?? [], t.cool ?? []]) b.forEach((m) => { if (m.from === 'me') out.push(`${where}, ${at}: bursts come from the other side.`); from(m, at); });
      if (!Array.isArray(t.options) || t.options.length !== 3) { out.push(`${where}, ${at}: needs exactly 3 options.`); continue; }
      t.options.forEach((o, k) => {
        if (!o.text?.trim()) out.push(`${where}, ${at}: option ${k + 1} is empty.`);
        if (o.next !== null && !c.turns[o.next]) out.push(`${where}, ${at}: option ${k + 1} leads to “${o.next}”, which doesn’t exist.`);
        o.reply?.forEach((m) => from(m, `${at} reply`));
        const longest = (o.reply?.length ?? 0) + Math.max(o.next ? c.turns[o.next]?.burst.length ?? 0 : 0, o.next ? c.turns[o.next]?.cool?.length ?? 0 : 0);
        if (longest > MAX_BURST) out.push(`${where}, ${at}: option ${k + 1} makes a burst of ${longest} messages (at most ${MAX_BURST} fit in the clock).`);
      });
    }
    // every path ends, with no loops, within MAX_TURNS picks
    const depth = (tid: string, seen: string[]): number => {
      if (seen.includes(tid)) { out.push(`${where}: turns loop back on themselves at “${tid}”.`); return Infinity; }
      const t = c.turns[tid]; if (!t?.options) return 0;
      return 1 + Math.max(...t.options.map((o) => (o.next ? depth(o.next, [...seen, tid]) : 0)));
    };
    const d = depth(c.start, []);
    if (d > MAX_TURNS && Number.isFinite(d)) out.push(`${where}: a path runs ${d} turns (at most ${MAX_TURNS}).`);
  });
  return [...new Set(out)];
}
