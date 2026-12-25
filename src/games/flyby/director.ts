// What the window asks the lake for, one call to a scene. The real one is scene/stage.ts. The plain one below has no pictures at all: every scene is over almost at once,
// which is how the clock, the answer box and the fishing line are tested on their own (/flyby.html?plain).
import type { Banner } from './data';

export type Note = 'key' | 'lock' | 'tick' | 'cast' | 'reel';
export interface Director {
  /** Finishes whatever is playing. */
  skip(): void;
  /** Behind the start page: the lake and the road from far above, at the hour banner n flies. */
  title(n: number): void;
  /** The drive, the walk, your own eyes, the cast, and what goes over. */
  opening(): Promise<void>;
  /** Sitting on the dock with the line in, for coming back. */
  dock(n: number): void;
  /** Banner n sets out. Done the moment any of its message can be seen; false if it was called off first. */
  fly(n: number, b: Banner): Promise<boolean>;
  /** It's answered, lost or out of time: the plane opens its throttle and clears off. Also calls one off that nobody has seen yet. */
  clear(): void;
  /** The sky runs on to catch 1 or 2: afternoon, or midnight. */
  hours(level: number): Promise<void>;
  /** The line goes tight. Somebody lands it, they pack up, and they drive home. */
  ending(): Promise<void>;
  /** The lake with nobody there. */
  after(): void;
  /** A small sound for something the window did. */
  note(n: Note): void;
  dispose(): void;
}
const soon = (ms: number) => new Promise<void>((f) => setTimeout(f, ms));
export class Plain implements Director {
  private n = 0; constructor(private quick = 1) {} skip() {} title() {} dock() {} clear() { this.n++; } after() {} note() {} dispose() { this.n++; }
  opening() { return soon(300 * this.quick); } hours() { return soon(1600 * this.quick); } ending() { return soon(300 * this.quick); }
  async fly() { const me = ++this.n; await soon(900 * this.quick); return me === this.n; }
}
