// A film reel: a cutscene is just a list of awaited moves. Skipping makes every move left finish at once, so nothing is ever left half open.
export const ease = { io: (x: number) => x * x * (3 - 2 * x), out: (x: number) => 1 - (1 - x) ** 3, in: (x: number) => x * x * x, line: (x: number) => x, soft: (x: number) => x * x * x * (x * (6 * x - 15) + 10) };
export type Ease = (x: number) => number;
interface Move { at: number; len: number; f: (k: number) => void; e: Ease; done: () => void }

export class Reel {
  private moves = new Set<Move>(); private t = 0; private rushed = false; private dead = false;
  /** True while a skipped scene is running out: hold sounds back. */
  get rushing() { return this.rushed; }
  tick(dt: number) { this.t += dt; for (const m of [...this.moves]) { const k = m.len > 0 ? Math.min(1, Math.max(0, (this.t - m.at) / m.len)) : 1; m.f(m.e(k)); if (k >= 1) { this.moves.delete(m); m.done(); } } }
  /** Calls f with 0 → 1 over some seconds. */
  move(seconds: number, f: (k: number) => void = () => {}, e: Ease = ease.io): Promise<void> {
    if (this.dead) return new Promise(() => {});   // a closed game never carries on
    if (this.rushed || seconds <= 0) { f(1); return Promise.resolve(); }
    return new Promise((done) => { f(e(0)); this.moves.add({ at: this.t, len: seconds, f, e, done }); });
  }
  wait(seconds: number) { return this.move(seconds); }
  /** Runs one scene to its end. Skipping it finishes all its moves. */
  async play(scene: () => Promise<void>) { this.rushed = false; await scene(); this.rushed = false; }
  skip() { this.rushed = true; for (const m of [...this.moves]) { m.f(1); this.moves.delete(m); m.done(); } }
  close() { this.dead = true; this.moves.clear(); }
}

/** Cuts between views through black. Only the newest one counts: a second click must never leave an old change waiting to happen. */
export class Curtain {
  private n = 0;
  /** Darkens, makes the change, then lightens again. `live` says whether this night is still the one on screen. */
  async draw(change: () => void, dark: (on: boolean) => void, ms: number, live: () => boolean = () => true) {
    const mine = ++this.n, ok = () => mine === this.n && live(), rest = (t: number) => new Promise<void>((f) => setTimeout(f, t));
    dark(true); await rest(ms); if (!ok()) return; change(); await rest(90); if (ok()) dark(false);
  }
  /** Forgets whatever was about to happen. */
  drop() { this.n++; }
}
