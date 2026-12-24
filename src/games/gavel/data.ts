// A case, as it appears in a day file under `games.gavel`. Nobody writes this by hand: it's made from a plain text file (docs/writing-a-case.md) by tools/case.
// Words only. There are no pictures in a case, and nothing on screen may ever say what `truth`, `just`, `worth` or `proves` say.
import type { Feeling, Gesture, Thing } from '../../people/directions';

/** The person playing. Never named, never described. */
export const JUDGE = 'judge';
export type Side = 'state' | 'defence';
export type Role = 'defendant' | 'victim' | 'family' | 'witness' | 'investigator' | 'state' | 'defence' | 'official';

export interface GavelPerson {
  /** Small letters. A regular's id (cast.ts) brings their name, job and look with it. */
  id: string; role: Role;
  name: string;
  /** Always shown beside the name, so nobody has to remember who somebody is: "Finance chief, Halcyon Trust". */
  job: string; age?: number;
  /** Whose half of the courtroom they sit in. */
  side: Side;
  /** What they look like, in the Character Engine's words. Not for the dead. */
  look?: string;
  dead?: true;
  /** Defendant only: not in custody, so an interview happens in the Glass Room and there are no handcuffs. */
  bail?: true;
}
export interface Moment { text: string; feel?: Feeling; act?: Gesture }
/** Something said. then: the rest of the same line, after the face or the hands change partway through. The player reads it as one line, so use said(). */
export interface Line extends Moment { /** 'judge', or somebody's id. */ who: string; then?: Moment[] }
/** A page of plain words. proves: the ids of facts it gives away. For the checks only. */
export interface Paper { title: string; text: string[]; proves?: string[] }
/** by: the investigator who wrote the description. */
export interface Evidence extends Paper { id: string; by: string }
/** An interview from the file, as a script. asks: the investigator with them. */
export interface Talk { who: string; asks: string; lines: Line[]; proves?: string[] }
export interface Report { by: string; leans: 'guilty' | 'innocent' | 'unsure'; text: string[]; proves?: string[] }
export interface Appeal { by: string; side: Side; text: string[]; proves?: string[] }
export interface Interruption { /** Seconds left on the clock when the door opens. */ at: number; who: string; /** What's in their hands as they come in. */ carries?: Thing; lines: Line[]; /** What they drop on the desk. It goes under Interruptions. */ leaves?: Paper; proves?: string[] }
export type Worth = 'revealing' | 'useful' | 'thin';
/** One thing that can be queued. Everybody who can be interviewed has one, and so has every piece of evidence. */
export type Action =
  | { kind: 'interview'; of: string; worth: Worth; /** Others in the room, usually a lawyer. */ with: string[]; lines: Line[]; proves?: string[] }
  | { kind: 'evidence'; of: string; worth: Worth; by: string; text: string[]; proves?: string[] };
/** One stretch of the hearing. charges: read out. witness: somebody is called to the stand. argument: a lawyer speaks. last: the defendant's last word. */
export interface Beat { kind: 'charges' | 'witness' | 'argument' | 'last'; who: string; lines: Line[]; proves?: string[] }
export interface Charge { id: string; name: string; years: number | 'life'; /** One plain sentence saying what it means. */ text: string; /** Part of what the county would accept. */ just?: true; /** Charges sharing a word here rule each other out. */ group?: string }
export interface Referral { /** Somebody's id, or 'nobody'. */ who: string; worth: 'right' | 'fair' | 'wrong' }

export interface GavelCase {
  v: 1; id: string;
  /** "The Continental States v. Nadia Voss" */
  title: string; place: string;
  /** The first page, read before the clock starts. */
  summary: string[];
  truth: 'guilty' | 'innocent';
  people: GavelPerson[];
  scene: Paper[]; evidence: Evidence[]; witnesses: Talk[]; defendant: Talk;
  /** Their own words, or their family's. */
  victim: Talk;
  reports: Report[]; appeals: Appeal[]; interruptions: Interruption[]; actions: Action[]; hearing: Beat[];
  charges: Charge[]; referrals: Referral[];
  /** What a careful judge needs to know: id → one sentence. Nothing here is ever shown before submitting. */
  facts: Record<string, string>;
  /** For submitfolder.org, after it's over: what really happened, and what the county thought. */
  story: { when: string; text: string }[]; county: string[];
}

export const CLOCK = 5 * 60, QUEUE = 30, ACTIONS = 3;
/** Life counts as this many years when sentences are compared. */
export const LIFE = 60;
export const yearsOf = (c: Charge) => (c.years === 'life' ? LIFE : c.years);
/** A whole line as it's read, however many moments it's acted in. */
export const said = (l: Line) => [l, ...(l.then ?? [])].map((m) => m.text).join(' ');
export const person = (c: GavelCase, id: string) => c.people.find((p) => p.id === id);
/** What identifies an action: "interview:nadia", "evidence:phone". */
export const actionId = (a: Action) => `${a.kind}:${a.of}`;
export type { Feeling, Gesture, Thing };
