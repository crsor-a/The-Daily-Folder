// Chance that always lands the same way. The same words always make the same person, on every computer.
export class Dice {
  private s: number;
  constructor(seed: string | number) { let h = 1779033703 ^ String(seed).length; for (const c of String(seed)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); } this.s = h >>> 0; for (let i = 0; i < 4; i++) this.next(); }
  /** 0 up to 1. */
  next() { this.s = (this.s + 0x6d2b79f5) | 0; let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  between(a: number, b: number) { return a + (b - a) * this.next(); }
  /** Usually near the middle, sometimes not: −1 to 1. */
  bell() { return (this.next() + this.next() + this.next()) / 1.5 - 1; }
  chance(p: number) { return this.next() < p; }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.next() * a.length)]; }
  /** Picks by weight. */
  weigh<T extends string>(w: Partial<Record<T, number>>): T { const e = Object.entries(w) as [T, number][]; let r = this.next() * e.reduce((a, [, v]) => a + v, 0); for (const [k, v] of e) if ((r -= v) <= 0) return k; return e[e.length - 1][0]; }
  /** A separate stream, so adding a choice in one place never changes another. */
  fork(name: string) { return new Dice(`${this.s}|${name}`); }
}
