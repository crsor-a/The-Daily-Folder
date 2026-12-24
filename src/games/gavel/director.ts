// What the window asks the film set for, one call to a scene. The real one is scene/stage.ts. The plain one below has no pictures at all: every scene is over at once,
// which is how the case, the clocks and the talking are tested on their own (/gavel.html?plain).
import type { Action, Feeling, Gesture } from './data';
import type { Step } from './logic';

/** One breath of a line: somebody says this, feeling this, doing that. */
export interface Breath { who: string; text: string; feel?: Feeling; act?: Gesture }
type Interview = Extract<Action, { kind: 'interview' }>; type Closer = Extract<Action, { kind: 'evidence' }>;

export interface Director {
  /** Finishes whatever is playing. */
  skip(): void;
  /** Tells the window where and when a scene is, for a line of type at the foot of the picture. */
  onPlace: (where: string, when: string) => void;
  /** Fades the picture to black, or back. */
  onDark: (on: boolean) => void;
  /** Behind the title. */
  title(step: Step): void;
  /** From the square, over the road, through the doors and into your chair; you look round, then down at the folder. */
  dash(): Promise<void>;
  /** You're in your chair, looking down at the folder. Every step that happens at the desk can start from here. */
  desk(): Promise<void>;
  /** You're about to read these pages: the paper is turned over. */
  turn(): void;
  /** Interruption i: the door opens, your eyes come up, and somebody crosses the room. */
  visit(i: number): Promise<void>;
  /** They leave what they brought, and go. Your eyes come back down. */
  leave(i: number): Promise<void>;
  /** An interview: they're brought to you, or you go down to them. */
  meet(a: Interview): Promise<void>;
  part(a: Interview): Promise<void>;
  /** A page you asked for is carried in and put in front of you. */
  bring(a: Closer): Promise<void>;
  /** The night goes by outside. */
  night(): Promise<void>;
  /** The Great Hall, the doors, every head. Ends at the bench. */
  hall(): Promise<void>;
  /** At the bench, for coming back to a hearing half heard. */
  bench(): Promise<void>;
  /** The next stretch of the hearing: whoever it belongs to gets up. */
  beat(i: number): Promise<void>;
  /** They sit down again. */
  rest(i: number): Promise<void>;
  /** Down to the folder on the bench. */
  order(): Promise<void>;
  /** Up again. Everyone stands. */
  rise(): Promise<void>;
  /** Close on the block. */
  block(): Promise<void>;
  /** It falls, and half the room is happy. */
  strike(guilty: boolean): Promise<void>;
  /** Late sun, everyone on the steps. Stays there. */
  home(): Promise<void>;
  /** The same, at once. */
  after(): void;
  /** Somebody is speaking, or nobody is. */
  say(b: Breath | null): void;
  /** The defendant's face, for the order. */
  portrait(): string | null;
  dispose(): void;
}
export class Plain implements Director {
  onPlace = () => {}; onDark = () => {}; skip() {} title() {} turn() {} after() {} say() {} dispose() {} portrait() { return null; } private soon = () => new Promise<void>((f) => setTimeout(f, 150));
  dash = this.soon; desk = this.soon; visit = this.soon; leave = this.soon; meet = this.soon; part = this.soon; bring = this.soon; night = this.soon; hall = this.soon; bench = this.soon; beat = this.soon; rest = this.soon; order = this.soon; rise = this.soon; block = this.soon; strike = this.soon; home = this.soon;
}
