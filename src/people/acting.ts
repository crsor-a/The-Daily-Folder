// What people do when a game directs them: feelings that arrive and pass, gestures, things that go on, and how whatever they carry is held.
// Nothing here moves a bone. It only says what a body should be trying to do, moment by moment; puppet.ts makes it happen.
// Day files use these names too, so adding one is safe and removing one isn't.
import type { HandShape, Shape7 } from './fingers';
import { GESTURES, type Doing, type Feeling, type Gesture, type Thing } from './directions';
import { SHAPES } from './fingers';
import { clamp, mix, noise, smooth, speck, type P3 } from './sdf';

export { DOINGS, FEELINGS, GESTURES, THINGS, type Doing, type Feeling, type Gesture, type Thing } from './directions';

/** Somebody being held or comforted: where they are, which way they face, and how big they are. */
export interface Partner { at: { x: number; y: number; z: number }; yaw: number; /** Height in metres. */ tall: number; /** How far their front and back stick out. */ front: number; back: number; sits?: boolean }

// ————— what a body can be asked for —————
/** The parts of a stance. Angles in radians, lengths in metres, faces as in mood.ts. 0 is ordinary. */
const CHANNELS = [
  /* the back */ 'bend', 'curve', 'neck', 'head', 'tilt', 'turn', 'twist', 'list', 'shift', 'sink', 'up', 'fwd', /* breath: above or below ordinary */ 'breath', 'rate', 'shake', /* eyes */ 'lookX', 'lookY', 'avert',
  /* the face */ 'mouth', 'side', 'brow', 'lift', 'lids', 'under', 'quirk', 'press', 'part', 'wide', 'flush', 'wet',
] as const;
// bend: forward from the hips. curve: the upper back rounds (below 0 it opens). neck: head pushed forward. head: chin down. tilt: ear to the left shoulder. turn: head to the left. twist: trunk to the left. list: trunk leans to the left.
// shift: weight to the left. sink: knees give. up: shoulders. fwd: shoulders rounded in. avert: how much the eyes leave whatever they were looking at, for lookX (left) and lookY (up).
export type Channel = (typeof CHANNELS)[number];
export type Stance = Record<Channel, number>;
export const still = (): Stance => Object.fromEntries(CHANNELS.map((c) => [c, 0])) as Stance;

/** chest: from the middle of the shoulders, in arm's lengths. face: from between the eyes, in metres for an ordinary head. table: metres, from the feet, with y measured from the top of the table. aim: from the shoulder towards whatever they look at, in arm's lengths. other: from the feet of their partner, in their heights, with x towards the near shoulder and z in thicknesses of their back. seat: metres, from where they sit or stand, always clear of their hips. here: the same, exactly. */
export type Space = 'chest' | 'face' | 'table' | 'aim' | 'other' | 'seat' | 'here';
/** Where one hand should be. x is out to its own side; below 0 crosses the body. */
export interface Reach { s?: Space; at: P3; /** Which way the palm faces, x again outwards. */ palm?: P3; /** The wrist bends towards the palm. */ flex?: number; /** Which way the fingers point, as far as the wrist can. Left out, they follow the forearm. */ dir?: P3; /** Which way the elbow points. */ pole?: P3; f?: HandShape; w?: number }
const POLES: Record<Space, P3> = { chest: [0.75, -0.75, -0.45], face: [0.45, -1, 0.15], table: [0.9, 0.1, -0.7], aim: [0.6, -0.9, -0.2], other: [1, -0.25, 0], seat: [0.7, 0.1, -1], here: [0.6, -1, -0.25] };
/** A hand's orders as plain numbers, so they can be blended: at 0–2, palm 3–5, flex 6, elbow 7–9, fingers 10–16, and 17–19 which way the fingers point, if it matters. */
export class Limb { s: Space = 'chest'; w = 0; readonly v = new Float64Array(20);
  set(r: Reach, w = r.w ?? 1): this { this.s = r.s ?? 'chest'; this.w = w; numbers(r).forEach((n, i) => (this.v[i] = n)); return this; }
  copy(l: Limb): this { this.s = l.s; this.w = l.w; this.v.set(l.v); return this; }
}
const numbers = (r: Reach): number[] => [...r.at, ...(r.palm ?? [-1, 0, 0]), r.flex ?? 0, ...(r.pole ?? POLES[r.s ?? 'chest']), ...(SHAPES[r.f ?? 'easy'] as Shape7), ...(r.dir ?? [0, 0, 0])];

// ————— a line through moments —————
/** Passes through every value without ever overshooting one, and rests only where it turns round: quick things look thrown, not steered. */
class Track {
  private m: number[]; constructor(private t: number[], private v: number[]) { const n = t.length, d = t.slice(1).map((x, i) => (v[i + 1] - v[i]) / Math.max(1e-6, x - t[i])); this.m = t.map((_, i) => (i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]))); }
  at(x: number): number { const { t, v, m } = this, n = t.length; if (x <= t[0]) return v[0]; if (x >= t[n - 1]) return v[n - 1]; let i = 0; while (x > t[i + 1]) i++; const h = t[i + 1] - t[i], u = (x - t[i]) / h, u2 = u * u, u3 = u2 * u; return v[i] * (2 * u3 - 3 * u2 + 1) + m[i] * h * (u3 - 2 * u2 + u) + v[i + 1] * (3 * u2 - 2 * u3) + m[i + 1] * h * (u3 - u2); }
}
/** One moment of a gesture: when (0…1), how the body stands, and where the hands are. main is the hand doing it. */
type Moment = [t: number, stance: Partial<Stance>, main?: Reach | null, other?: Reach | null];
interface Made { seconds: number; /** When the thing happens: the hand hits the desk, the paper is let go. */ moment: number; ch: [Channel, Track][]; main: Arm[]; other: Arm[] }
interface Arm { s: Space; w: Track; v: Track[] }
function made(seconds: number, moment: number, key: Moment[]): Made {
  const names = CHANNELS.filter((c) => key.some((k) => c in k[1])), arm = (n: 2 | 3): Arm[] => {
    // Moments measured from the same place belong together. Where that changes, the next lot fades in over the last
    const lots: Moment[][] = []; for (const k of key) if (k[n]) { const was = lots[lots.length - 1]; if (was && (was[0][n]!.s ?? 'chest') === (k[n]!.s ?? 'chest')) was.push(k); else lots.push([k]); }
    return lots.map((on, j) => { const rows = on.map((k) => numbers(k[n]!)), t = on.map((k) => k[0]), before = j ? lots[j - 1][lots[j - 1].length - 1][0] : 0, after = j < lots.length - 1 ? lots[j + 1][0][0] : 1, hold = j < lots.length - 1; return { s: on[0][n]!.s ?? 'chest', w: new Track([...(t[0] > 0 ? [before] : []), ...t, ...(hold ? [after, after + 1e-3] : t[t.length - 1] < 1 ? [1] : [])], [...(t[0] > 0 ? [0] : []), ...on.map((k) => k[n]!.w ?? 1), ...(hold ? [1, 0] : t[t.length - 1] < 1 ? [0] : [])]), v: rows[0].map((_, i) => new Track(t, rows.map((r) => r[i]))) }; });
  };
  return { seconds, moment, ch: names.map((c) => { const on = key.filter((k) => c in k[1]), t = on.map((k) => k[0]); return [c, new Track([...(t[0] > 0 ? [0] : []), ...t, ...(t[t.length - 1] < 1 ? [1] : [])], [...(t[0] > 0 ? [0] : []), ...on.map((k) => k[1][c]!), ...(t[t.length - 1] < 1 ? [0] : [])])]; }), main: arm(2), other: arm(3) };
}

// ————— gestures —————
// Each one gathers itself, does it, and settles. Hands start and end wherever they were.
const UP: P3 = [0, 1, 0], DOWN: P3 = [0, -1, 0], IN: P3 = [-1, 0, 0], AHEAD: P3 = [0, 0, 1], SELF: P3 = [0, 0, -1];
const OFFER = (x: number, y: number, z: number, f: HandShape = 'open'): Reach => ({ at: [x, y, z], palm: [0.12, 0.86, 0.42], flex: -0.25, pole: [0.5, -1, -0.35], f });
/** Arms crossed: one hand round the other arm, the other tucked underneath. */
const CROSSED: [Reach, Reach] = [{ at: [-0.1, -0.4, 0.4], palm: [-0.35, -0.35, -0.85], dir: [-1, 0.25, -0.25], pole: [1, -0.9, 0.1], f: 'cup' }, { at: [-0.06, -0.47, 0.29], palm: [-0.1, 0.2, -1], dir: [-1, 0.1, -0.1], pole: [1, -0.9, 0.1], f: 'easy' }];
const GESTURE: Record<Gesture, Made> = {
  nod: made(1.1, 0.36, [[0.13, { head: -0.08, neck: 0 }], [0.36, { head: 0.36, neck: 0.05, lids: 0.35 }], [0.56, { head: 0 }], [0.73, { head: 0.2, neck: 0.02, lids: 0.1 }]]),
  shake: made(1.5, 0.3, [[0.13, { turn: 0.22, lids: 0.3, brow: 0.25, head: 0.04 }], [0.33, { turn: -0.38 }], [0.53, { turn: 0.32, lids: 0.35, head: 0.06 }], [0.71, { turn: -0.2 }], [0.87, { turn: 0.07, brow: 0.12 }]]),
  shrug: made(1.5, 0.36, [[0.12, { up: -0.03, head: 0.02 }, OFFER(0.36, -0.62, 0.36, 'soft'), OFFER(0.36, -0.62, 0.36, 'soft')], [0.34, { up: 0.3, fwd: 0.05, tilt: 0.1, head: -0.03, lift: 0.75, brow: -0.2, mouth: -0.45, press: 0.5 }, OFFER(0.56, -0.5, 0.38), OFFER(0.56, -0.5, 0.38)], [0.56, { up: 0.26, tilt: 0.11, lift: 0.7, mouth: -0.4, press: 0.4 }, OFFER(0.57, -0.51, 0.38), OFFER(0.57, -0.51, 0.38)], [0.78, { up: -0.04, tilt: 0.02, lift: 0.1 }, OFFER(0.42, -0.72, 0.3, 'soft'), OFFER(0.42, -0.72, 0.3, 'soft')]]),
  point: made(1.7, 0.34, [[0.17, { bend: -0.03, twist: -0.1, brow: 0.3 }, { s: 'aim', at: [0.12, -0.22, 0.42], palm: [-0.8, -0.6, 0], pole: [1, -0.6, -0.4], f: 'fist' }], [0.34, { bend: 0.11, twist: 0.13, head: 0.04, brow: 0.6, lids: 0.12 }, { s: 'aim', at: [0, -0.02, 0.97], palm: [-0.55, -0.83, 0], pole: [0.8, -0.7, 0], f: 'point' }], [0.42, { bend: 0.09 }, { s: 'aim', at: [0, -0.03, 0.93], palm: [-0.55, -0.83, 0], pole: [0.8, -0.7, 0], f: 'point' }], [0.72, { bend: 0.09, twist: 0.12, brow: 0.55 }, { s: 'aim', at: [0.01, -0.05, 0.94], palm: [-0.55, -0.83, 0], pole: [0.8, -0.7, 0], f: 'point' }]]),
  'open-hands': made(1.8, 0.36, [[0.14, { curve: 0.03, head: 0.03 }, OFFER(0.2, -0.56, 0.4, 'soft'), OFFER(0.2, -0.56, 0.4, 'soft')], [0.36, { curve: -0.06, up: 0.05, lift: 0.4, brow: -0.25, head: -0.04 }, OFFER(0.62, -0.44, 0.52), OFFER(0.62, -0.44, 0.52)], [0.45, {}, OFFER(0.6, -0.48, 0.5), OFFER(0.6, -0.48, 0.5)], [0.72, { curve: -0.04, up: 0.03, lift: 0.35, brow: -0.2 }, OFFER(0.6, -0.49, 0.5), OFFER(0.6, -0.49, 0.5)]]),
  'hand-to-chest': made(2.2, 0.32, [[0.15, { head: -0.02 }, { at: [0.22, -0.4, 0.44], palm: [-0.5, 0.2, -0.8], pole: [1, -0.5, 0], f: 'open' }], [0.32, { bend: 0.05, head: 0.08, tilt: 0.05, brow: -0.4, lift: 0.15, curve: 0.05 }, { at: [-0.1, -0.24, 0], palm: SELF, flex: -0.1, pole: [1, -0.45, 0.1], f: 'flat' }], [0.72, { bend: 0.04, head: 0.05, tilt: 0.05, brow: -0.35 }, { at: [-0.1, -0.24, 0], palm: SELF, flex: -0.1, pole: [1, -0.45, 0.1], f: 'flat' }]]),
  'look-down': made(2.0, 0.3, [[0.3, { head: 0.3, neck: 0.06, lookY: -0.55, avert: 1, lids: 0.45, curve: 0.06, up: -0.03 }], [0.68, { head: 0.32, lookY: -0.55, avert: 1, lids: 0.5, curve: 0.07 }]]),
  'look-away': made(2.1, 0.28, [[0.28, { lookX: -0.85, lookY: -0.12, avert: 1, turn: -0.08, twist: -0.08, lids: 0.15, press: 0.3 }], [0.68, { lookX: -0.9, lookY: -0.16, avert: 1, turn: -0.1, twist: -0.08, lids: 0.2, press: 0.35 }]]),
  'lean-in': made(2.4, 0.34, [[0.12, { bend: -0.04, up: 0.03 }], [0.36, { bend: 0.4, neck: 0.14, head: -0.22, twist: 0.05, lids: 0.15, brow: 0.25 }], [0.7, { bend: 0.38, neck: 0.14, head: -0.2, twist: 0.05, lids: 0.15, brow: 0.25 }]]),
  'cover-face': made(3.0, 0.3, [[0.13, { head: -0.04, breath: 1 }, { s: 'face', at: [0.085, -0.17, 0.18], palm: [-0.4, 0, -1], dir: [-0.1, 1, 0], f: 'soft' }, { s: 'face', at: [0.085, -0.17, 0.18], palm: [-0.4, 0, -1], dir: [-0.1, 1, 0], f: 'soft' }], [0.29, { head: 0.24, curve: 0.18, bend: 0.1, up: 0.1, fwd: 0.1, avert: 1, lookY: -0.4, lids: 1 }, { s: 'face', at: [0.05, -0.105, 0.112], palm: [-0.28, 0, -1], dir: [-0.16, 1, -0.06], pole: [0.3, -1, 0.3], f: 'flat' }, { s: 'face', at: [0.052, -0.11, 0.114], palm: [-0.28, 0, -1], dir: [-0.16, 1, -0.06], pole: [0.3, -1, 0.3], f: 'flat' }], [0.74, { head: 0.29, curve: 0.22, bend: 0.13, up: 0.11, fwd: 0.1, avert: 1, lookY: -0.4, lids: 1, shake: 0.5 }, { s: 'face', at: [0.05, -0.107, 0.112], palm: [-0.28, 0, -1], dir: [-0.16, 1, -0.06], pole: [0.3, -1, 0.3], f: 'flat' }, { s: 'face', at: [0.052, -0.112, 0.114], palm: [-0.28, 0, -1], dir: [-0.16, 1, -0.06], pole: [0.3, -1, 0.3], f: 'flat' }], [0.87, { head: 0.1, lids: 0.4 }, { s: 'face', at: [0.06, -0.19, 0.14], palm: [-0.4, 0, -1], dir: [-0.1, 1, 0], f: 'soft' }, { s: 'face', at: [0.06, -0.19, 0.14], palm: [-0.4, 0, -1], dir: [-0.1, 1, 0], f: 'soft' }]]),
  'wipe-eyes': made(2.4, 0.3, [[0.26, { head: 0.12, tilt: -0.05, avert: 0.8, lookY: -0.4, lids: 0.75 }, { s: 'face', at: [0.034, -0.13, 0.118], palm: [-0.3, 0, -1], dir: [-0.02, 1, -0.12], pole: [0.5, -1, 0.2], f: 'soft' }], [0.4, { lids: 0.95 }, { s: 'face', at: [0.066, -0.125, 0.104], palm: [-0.5, 0, -1], dir: [-0.05, 1, -0.12], pole: [0.5, -1, 0.2], f: 'soft' }], [0.52, { head: 0.15 }, { s: 'face', at: [0.034, -0.135, 0.12], palm: [-0.3, 0, -1], dir: [-0.02, 1, -0.12], pole: [0.5, -1, 0.2], f: 'soft' }], [0.68, { head: 0.1, avert: 0.8, lookY: -0.3, lids: 0.75 }, { s: 'face', at: [0.07, -0.13, 0.104], palm: [-0.5, 0, -1], dir: [-0.05, 1, -0.12], pole: [0.5, -1, 0.2], f: 'soft' }], [0.84, { head: 0, lids: 0.1 }, { s: 'face', at: [0.12, -0.24, 0.17], palm: [-0.7, 0, -0.7], f: 'soft' }]]),
  slam: made(1.7, 0.36, [[0.22, { bend: -0.05, curve: -0.08, up: 0.1, twist: -0.12, breath: 2, brow: 0.5, lids: 0.05 }, { at: [0.42, 0.02, 0.5], palm: [-0.2, -0.75, 0.65], pole: [1, -0.4, -0.5], f: 'open' }], [0.36, { bend: 0.42, curve: 0.02, up: 0.04, twist: 0.1, head: -0.24, neck: 0.1, brow: 0.95, press: 0.7, lids: 0.2, sink: 0.02 }, { s: 'table', at: [0.2, 0.014, 0.52], palm: DOWN, f: 'flat', w: 1 }], [0.43, { bend: 0.38, head: -0.2 }, { s: 'table', at: [0.2, 0.02, 0.52], palm: DOWN, f: 'flat' }], [0.7, { bend: 0.36, up: 0.07, head: -0.2, neck: 0.1, brow: 0.9, press: 0.6 }, { s: 'table', at: [0.2, 0.014, 0.52], palm: DOWN, f: 'flat' }]]),
  'fold-arms': made(3.2, 0.25, [[0.25, { curve: -0.05, up: 0.02, head: -0.03 }, ...CROSSED], [0.8, { curve: -0.05, up: 0.02, head: -0.03 }, ...CROSSED]]),
  'adjust-tie': made(2.1, 0.35, [[0.22, { head: -0.1, turn: 0.05 }, { at: [0.14, -0.17, 0.03], palm: [-0.35, 0, -1], dir: [-0.75, 0.75, -0.1], pole: [1, -0.8, 0.1], f: 'pinch' }, { at: [0.17, -0.4, 0.03], palm: [-0.35, 0, -1], dir: [-0.75, 0.75, -0.1], pole: [1, -0.8, 0.1], f: 'pinch' }], [0.36, { head: -0.13, turn: -0.09, press: 0.3 }, { at: [0.12, -0.15, 0.03], palm: [-0.35, 0, -1], dir: [-0.75, 0.75, -0.1], pole: [1, -0.8, 0.1], f: 'pinch' }, { at: [0.17, -0.44, 0.03], palm: [-0.35, 0, -1], dir: [-0.75, 0.75, -0.1], pole: [1, -0.8, 0.1], f: 'pinch' }], [0.52, { head: -0.12, turn: 0.09 }, { at: [0.16, -0.18, 0.03], palm: [-0.35, 0, -1], dir: [-0.75, 0.75, -0.1], pole: [1, -0.8, 0.1], f: 'pinch' }, { at: [0.17, -0.41, 0.03], palm: [-0.35, 0, -1], dir: [-0.75, 0.75, -0.1], pole: [1, -0.8, 0.1], f: 'pinch' }], [0.7, { head: -0.08, turn: -0.03, curve: -0.05, up: 0.06 }, { at: [0.14, -0.15, 0.03], palm: [-0.35, 0, -1], dir: [-0.75, 0.75, -0.1], pole: [1, -0.8, 0.1], f: 'pinch' }, { at: [0.17, -0.44, 0.03], palm: [-0.35, 0, -1], dir: [-0.75, 0.75, -0.1], pole: [1, -0.8, 0.1], f: 'pinch' }]]),
  oath: made(4.2, 0.22, [[0.22, { curve: -0.08, head: -0.04, press: 0.2, sink: -0.002 }, { at: [0.5, -0.06, 0.3], palm: [-0.08, 0.05, 1], flex: -0.04, pole: [0.42, -1, -0.12], f: 'flat' }], [0.5, { curve: -0.08, head: -0.03 }, { at: [0.5, -0.07, 0.3], palm: [-0.08, 0.05, 1], flex: -0.04, pole: [0.42, -1, -0.12], f: 'flat' }], [0.82, { curve: -0.08, head: -0.03, press: 0.2 }, { at: [0.5, -0.06, 0.3], palm: [-0.08, 0.05, 1], flex: -0.04, pole: [0.42, -1, -0.12], f: 'flat' }]]),
  'check-watch': made(2.0, 0.36, [[0.17, {}, { at: [0.36, -0.38, 0.42], palm: [-0.6, -0.8, -0.1], pole: [1, -0.4, -0.1], f: 'easy' }], [0.34, { head: 0.26, turn: 0, avert: 1, lookX: 0.12, lookY: -0.6, lids: 0.2, brow: 0.2 }, { at: [-0.04, -0.27, 0.5], palm: [0.1, -0.75, -0.65], flex: 0.1, pole: [1, 0.05, 0.1], f: 'fist' }], [0.66, { head: 0.26, avert: 1, lookX: 0.12, lookY: -0.6, lids: 0.2, brow: 0.3 }, { at: [-0.04, -0.27, 0.5], palm: [0.1, -0.75, -0.65], flex: 0.1, pole: [1, 0.05, 0.1], f: 'fist' }], [0.8, { avert: 0.2, head: 0.05, press: 0.3 }]]),
  cough: made(1.7, 0.36, [[0.2, { curve: -0.05, breath: 1.5, up: 0.06 }, { s: 'face', at: [0.03, -0.12, 0.15], palm: [-0.8, 0, -0.5], pole: [0.8, -1, 0.1], f: 'fist' }], [0.32, { curve: 0.12, head: 0.16, bend: 0.06, up: 0.07, lids: 0.9, brow: 0.3 }, { s: 'face', at: [0.02, -0.09, 0.128], palm: [-0.8, 0, -0.5], pole: [0.8, -1, 0.1], f: 'fist' }], [0.4, { curve: 0.02, head: 0.08, lids: 0.6 }], [0.5, { curve: 0.13, head: 0.18, bend: 0.07, up: 0.07, lids: 0.9 }, { s: 'face', at: [0.02, -0.09, 0.128], palm: [-0.8, 0, -0.5], pole: [0.8, -1, 0.1], f: 'fist' }], [0.6, { curve: 0.03, head: 0.08, lids: 0.3 }], [0.72, { curve: 0.05, head: 0.08 }, { s: 'face', at: [0.02, -0.11, 0.14], palm: [-0.8, 0, -0.5], pole: [0.8, -1, 0.1], f: 'fist' }]]),
  sigh: made(2.6, 0.55, [[0.26, { up: 0.2, curve: -0.13, head: -0.12, breath: 0, lift: 0.3, lids: 0.1 }], [0.38, { up: 0.2, curve: -0.12, head: -0.1, part: 0.12 }], [0.62, { up: -0.12, curve: 0.2, head: 0.2, part: 0.22, wide: -0.4, lids: 0.7, lift: -0.1, sink: 0.008 }], [0.82, { up: -0.09, curve: 0.14, head: 0.14, lids: 0.4, press: 0.2 }]]),
  'hand-over': made(1.9, 0.52, [[0.18, { twist: -0.06 }, { at: [0.24, -0.42, 0.42], palm: [-0.55, 0.83, 0], pole: [0.7, -0.9, -0.5], f: 'plate' }], [0.44, { bend: 0.27, twist: 0.14, head: -0.06, curve: 0.03 }, { s: 'table', at: [0.13, 0.1, 0.62], palm: [-0.12, 1, 0.1], dir: [-0.08, 0.1, 1], pole: [0.6, -0.6, -0.6], f: 'plate' }], [0.52, { bend: 0.32, twist: 0.15, head: -0.08 }, { s: 'table', at: [0.12, 0.035, 0.64], palm: [-0.1, 1, 0.1], dir: [-0.08, 0.1, 1], pole: [0.6, -0.6, -0.6], f: 'plate' }], [0.6, { bend: 0.31, twist: 0.13 }, { s: 'table', at: [0.14, 0.04, 0.58], palm: [-0.15, 1, 0.1], dir: [-0.08, 0.1, 1], pole: [0.6, -0.6, -0.6], f: 'open' }], [0.74, { bend: 0.12, twist: 0.03 }, { s: 'table', at: [0.24, 0.12, 0.4], palm: [-0.7, 0.6, 0.1], pole: [0.7, -0.6, -0.6], f: 'soft' }]]),
  'count-off': made(3.0, 0.26, [[0.14, {}, { at: [0.3, -0.36, 0.5], palm: [-0.25, 0, -1], dir: [-0.1, 1, 0.1], pole: [0.7, -1, -0.1], f: 'fist' }], [0.22, { head: 0.08 }, { at: [0.3, -0.27, 0.55], palm: [-0.25, 0, -1], dir: [-0.1, 1, 0.1], pole: [0.7, -1, -0.1], f: 'point' }], [0.38, { head: 0 }, { at: [0.3, -0.31, 0.5], palm: [-0.25, 0, -1], dir: [-0.1, 1, 0.1], pole: [0.7, -1, -0.1], f: 'point' }], [0.46, { head: 0.09 }, { at: [0.32, -0.26, 0.56], palm: [-0.25, 0, -1], dir: [-0.1, 1, 0.1], pole: [0.7, -1, -0.1], f: 'two' }], [0.62, { head: 0 }, { at: [0.32, -0.31, 0.5], palm: [-0.25, 0, -1], dir: [-0.1, 1, 0.1], pole: [0.7, -1, -0.1], f: 'two' }], [0.7, { head: 0.12, brow: 0.3 }, { at: [0.33, -0.25, 0.57], palm: [-0.25, 0, -1], dir: [-0.1, 1, 0.1], pole: [0.7, -1, -0.1], f: 'three' }], [0.84, {}, { at: [0.33, -0.29, 0.53], palm: [-0.25, 0, -1], dir: [-0.1, 1, 0.1], pole: [0.7, -1, -0.1], f: 'three' }]]),
  dismiss: made(1.4, 0.42, [[0.24, { head: -0.02, brow: 0.2 }, { at: [0.02, -0.3, 0.42], palm: [-0.35, -0.6, -0.7], flex: 0.5, pole: [1, -0.6, 0], f: 'soft' }], [0.44, { turn: -0.22, head: -0.07, avert: 0.9, lookX: -0.5, lookY: 0.05, lids: 0.55, quirk: 0.3 }, { at: [0.72, -0.2, 0.55], palm: [0.55, -0.75, 0.35], flex: -0.55, pole: [0.2, -1, -0.25], f: 'open' }], [0.62, { turn: -0.2, avert: 0.9, lookX: -0.5, lids: 0.6 }, { at: [0.7, -0.32, 0.46], palm: [0.4, -0.9, 0.2], flex: 0.15, pole: [0.2, -1, -0.25], f: 'soft' }]]),
  'raise-finger': made(2.0, 0.3, [[0.15, {}, { at: [0.36, -0.38, 0.42], palm: [-0.55, 0, 0.8], flex: 0, dir: [-0.08, 1, 0.1], pole: [0.6, -1, 0], f: 'fist' }], [0.29, { head: -0.07, lift: 0.4, curve: -0.05, part: 0.1 }, { at: [0.36, -0.1, 0.46], palm: [-0.55, 0, 0.8], flex: 0, dir: [-0.08, 1, 0.1], pole: [0.6, -1, 0], f: 'point' }], [0.38, {}, { at: [0.36, -0.15, 0.44], palm: [-0.55, 0, 0.8], flex: 0, dir: [-0.08, 1, 0.1], pole: [0.6, -1, 0], f: 'point' }], [0.5, {}, { at: [0.36, -0.11, 0.49], palm: [-0.55, 0, 0.8], flex: 0, dir: [-0.08, 1, 0.1], pole: [0.6, -1, 0], f: 'point' }], [0.72, { head: -0.05, lift: 0.35, curve: -0.04 }, { at: [0.36, -0.13, 0.45], palm: [-0.55, 0, 0.8], flex: 0, dir: [-0.08, 1, 0.1], pole: [0.6, -1, 0], f: 'point' }]]),
  // Fishing. Where the hands go comes from RODDING, below, whether or not there's a rod in them
  cast: made(1.9, 0.56, [[0.16, { bend: 0.05, twist: 0.02, head: 0.02 }], [0.38, { bend: -0.1, curve: -0.06, twist: -0.2, list: -0.05, head: 0.02, up: 0.04, brow: 0.35, press: 0.4 }], [0.46, { bend: -0.12, twist: -0.23, press: 0.6, brow: 0.5 }], [0.62, { bend: 0.2, curve: 0.05, twist: 0.13, head: -0.2, up: 0, lift: 0.25, brow: 0.1, press: 0.2 }], [0.82, { bend: 0.09, twist: 0.05, head: -0.1, lift: 0.3, press: 0 }]]),
  'reel in': made(3.2, 0.5, [[0.12, { bend: 0.05, head: 0.08 }], [0.3, { bend: -0.09, up: 0.04, press: 0.35, brow: 0.3, head: 0.02 }], [0.5, { bend: 0.06, head: 0.07 }], [0.68, { bend: -0.09, up: 0.04, press: 0.35, brow: 0.3, head: 0.02 }], [0.86, { bend: 0.03, head: 0.05, brow: 0.1 }]]),
  // The flat of the hand over the eyes, like the peak of a cap
  'look up': made(3.0, 0.3, [[0.14, { head: -0.06, lift: 0.3 }, { s: 'face', at: [0.16, -0.12, 0.2], palm: [-0.5, -0.7, -0.4], dir: [-0.5, 0.8, 0.1], pole: [1, -0.5, 0.2], f: 'soft' }], [0.3, { head: -0.24, neck: 0.05, curve: -0.12, bend: -0.05, lids: 0.42, under: 0.3, brow: 0.25, part: 0.16, up: 0.03 }, { s: 'face', at: [0.128, 0.026, 0.098], palm: [-0.12, -1, -0.12], dir: [-1, 0.1, 0.34], pole: [1, -0.25, 0.35], f: 'flat' }], [0.76, { head: -0.27, neck: 0.05, curve: -0.13, bend: -0.06, lids: 0.4, under: 0.3, brow: 0.2, part: 0.2, up: 0.03 }, { s: 'face', at: [0.128, 0.028, 0.098], palm: [-0.12, -1, -0.12], dir: [-1, 0.1, 0.34], pole: [1, -0.25, 0.35], f: 'flat' }], [0.88, { head: -0.06, lids: 0.1 }, { s: 'face', at: [0.2, -0.2, 0.2], palm: [-0.5, -0.7, -0.4], pole: [1, -0.5, 0.2], f: 'soft' }]]),
  // Did you see that? The face goes first, then the whole head. Which way is up to whoever is beside them (gesture, below)
  glance: made(2.6, 0.34, [[0.13, { lift: 1.0, lids: -0.4, part: 0.45, head: -0.03 }], [0.34, { lookX: 1, avert: 1, lift: 1.3, lids: -0.5, part: 0.8, wide: -0.5, brow: -0.3, twist: 0.1, list: 0.03, head: -0.02, up: 0.09, curve: -0.05 }], [0.66, { lookX: 1, avert: 1, lift: 1.15, lids: -0.42, part: 0.5, wide: 0.1, mouth: 0.4, brow: -0.3, twist: 0.1, list: 0.03, up: 0.05, curve: -0.04 }], [0.86, { avert: 0.1, lift: 0.4, mouth: 0.45, part: 0.1 }]]),
  'lift the catch': made(3.8, 0.4, [[0.2, { bend: 0.05, head: -0.04, lift: 0.4, part: 0.2 }], [0.4, { bend: -0.08, curve: -0.12, head: -0.08, up: 0.04, mouth: 0.85, under: 0.55, lift: 0.5, part: 0.3, wide: 0.25 }], [0.78, { bend: -0.06, curve: -0.12, head: -0.06, tilt: 0.06, mouth: 0.9, under: 0.6, lift: 0.4, part: 0.2, wide: 0.25 }]]),
  stow: made(2.6, 0.5, [[0.2, { twist: -0.08, head: 0.06 }, { s: 'seat', at: [0.3, 0.42, 0.2], palm: [-0.6, -0.7, 0], f: 'cup' }], [0.42, { bend: 0.14, twist: -0.34, list: -0.2, head: 0.22, avert: 1, lookX: -0.95, lookY: -0.6 }, { s: 'seat', at: [0.5, 0.36, 0.02], palm: [-0.3, -1, 0], dir: [0.3, -0.9, 0.2], f: 'cup' }], [0.5, { bend: 0.18, twist: -0.38, list: -0.26, head: 0.24 }, { s: 'seat', at: [0.5, 0.24, 0.02], palm: [-0.3, -1, 0], dir: [0.3, -0.9, 0.2], f: 'cup' }], [0.58, { bend: 0.18, twist: -0.38, list: -0.25, avert: 1, lookX: -0.95, lookY: -0.6 }, { s: 'seat', at: [0.5, 0.25, 0.02], palm: [-0.3, -1, 0], dir: [0.3, -0.9, 0.2], f: 'open' }], [0.74, { bend: 0.06, twist: -0.12, list: -0.06, head: 0.06, avert: 0.3 }, { s: 'seat', at: [0.38, 0.42, 0.12], palm: [-0.6, -0.7, 0], f: 'soft' }]]),
};
/** Where a rod is while something is done with it, moment by moment: when, then its grip from the middle of the shoulders in arm's lengths (out to the right, up, ahead), how high it points and how far out to the right (radians), and how much the other hand is on the crank. */
type Rodding = [t: number, x: number, y: number, z: number, high: number, out: number, crank: number];
const AT_REST: Record<State, [number, number, number, number, number]> = { sit: [0.27, -0.66, 0.5, 0.4, 0.1], stand: [0.3, -0.62, 0.42, 0.5, 0.08], walk: [0.36, -0.62, 0.36, 1.12, 0.1] };
const RODDING: Partial<Record<Gesture, Track[]>> = Object.fromEntries((Object.entries({
  cast: [[0, 0, 0, 0, 0, 0, 0], [0.15, 0.02, 0.14, -0.04, 0.3, 0, 0], [0.36, 0.15, 0.78, -0.48, 1.78, 0.14, 0], [0.46, 0.15, 0.82, -0.54, 1.95, 0.16, 0], [0.56, 0.02, 0.62, 0.14, 0.52, 0, 0], [0.66, -0.06, 0.4, 0.34, -0.1, -0.08, 0], [0.82, -0.03, 0.22, 0.2, 0.02, -0.04, 0.3], [1, 0, 0, 0, 0, 0, 1]],
  'reel in': [[0, 0, 0, 0, 0, 0, 1], [0.12, 0, 0.02, 0.06, -0.08, 0, 1], [0.3, 0.02, 0.12, -0.1, 0.34, 0.03, 1], [0.5, 0, 0.02, 0.05, -0.04, 0, 1], [0.68, 0.02, 0.12, -0.1, 0.34, 0.03, 1], [0.86, 0, 0.03, 0, 0.05, 0, 1], [1, 0, 0, 0, 0, 0, 1]],
  'lift the catch': [[0, 0, 0, 0, 0, 0, 1], [0.2, 0.05, 0.18, -0.02, 0.45, 0.1, 0.5], [0.4, 0.12, 0.3, -0.06, 0.86, 0.2, 0], [0.8, 0.12, 0.3, -0.06, 0.84, 0.2, 0], [1, 0, 0, 0, 0, 0, 0.5]],
} as Record<string, Rodding[]>)).map(([g, rows]) => [g, [1, 2, 3, 4, 5, 6].map((i) => new Track(rows.map((r) => r[0]), rows.map((r) => r[i])))]));
/** How long a gesture takes by itself, in seconds. */
export const naturally = (g: Gesture): number => GESTURE[g].seconds;
/** How far through a gesture the thing itself happens, 0 to 1: the palm meets the desk, the paper leaves the hand. */
export const momentOf = (g: Gesture): number => GESTURE[g].moment;

// ————— feelings —————
/** much: what a feeling does at full strength. talk: how much they use their hands. jolt: what happens in the first instant. at: where hands go of their own accord. */
interface Felt { s: Partial<Stance>; talk: number; /** How fast it arrives. */ quick?: number; jolt?: Partial<Stance>; hands?: Rest[] }
/** How arms rest. The first seven are ways of standing (puppet.ts); the rest only come with a feeling. */
export type Rest = 'own' | 'sides' | 'pockets' | 'clasped' | 'behind' | 'folded' | 'hip' | 'fists' | 'hug' | 'wring';
const FELT: Record<Feeling, Felt> = {
  calm: { s: {}, talk: 0.8 },
  angry: { s: { brow: 1.2, lids: 0.3, under: 0.32, mouth: -0.32, press: 0.75, wide: 0.15, lift: -0.2, head: 0.08, neck: 0.1, up: 0.07, fwd: 0.02, bend: 0.05, curve: -0.03, breath: 1.7, rate: 1.7, flush: 0.55 }, talk: 1.6, jolt: { head: -0.08, bend: -0.04, up: 0.06 }, hands: ['fists', 'hip', 'fists'] },
  grief: { s: { brow: -1.35, lift: 0.2, lids: 0.5, under: 0.4, mouth: -0.75, press: 0.15, part: 0.08, wide: 0.2, head: 0.1, tilt: 0.05, curve: 0.2, up: 0.05, fwd: 0.12, breath: 1.4, rate: 0.9, shake: 0.55, flush: 0.2, wet: 1, avert: 0.55, lookY: -0.28, sink: 0.008 }, talk: 0.35, hands: ['hug', 'clasped', 'wring'] },
  fear: { s: { brow: -1.15, lift: 0.85, lids: -0.4, under: 0.12, mouth: -0.4, part: 0.2, wide: 0.45, up: 0.13, fwd: 0.09, bend: -0.05, curve: 0.07, head: -0.02, breath: 1.2, rate: 2.4, shake: 0.22 }, talk: 0.7, quick: 1.6, jolt: { bend: -0.05, up: 0.08 }, hands: ['wring', 'hug'] },
  contempt: { s: { brow: 0.25, quirk: 0.6, lids: 0.62, lift: 0.1, mouth: -0.22, side: -0.4, press: 0.3, under: 0.2, head: -0.1, turn: 0.07, curve: -0.06, up: -0.02 }, talk: 0.6, hands: ['folded', 'own', 'pockets'] },
  shock: { s: { brow: -0.35, lift: 1.25, lids: -0.5, mouth: -0.12, part: 0.72, wide: -0.6, head: -0.04, up: 0.09, bend: -0.07, breath: 0.4, rate: 0.7 }, talk: 0.7, quick: 3, jolt: { bend: -0.1, up: 0.16, head: -0.1, breath: 1 }, hands: ['sides', 'own'] },
  relief: { s: { brow: -0.6, lift: 0.15, lids: 0.45, mouth: 0.5, under: 0.42, part: 0.1, up: -0.09, curve: 0.07, head: -0.02, breath: 2.4, rate: 0.75, wet: 0.25 }, talk: 0.8, jolt: { up: 0.12, head: -0.1, curve: -0.08 } },
  pleading: { s: { brow: -1.3, lift: 0.4, lids: -0.12, mouth: -0.25, part: 0.12, tilt: 0.07, bend: 0.09, curve: 0.05, neck: 0.06, up: 0.06, fwd: 0.05, rate: 1.4, breath: 0.8, wet: 0.45 }, talk: 1.35, hands: ['wring', 'clasped'] },
  smug: { s: { mouth: 0.32, side: 0.3, lids: 0.5, lift: 0.22, quirk: 0.25, under: 0.32, press: 0.3, head: -0.07, curve: -0.09, up: -0.03, tilt: 0.02 }, talk: 0.8, hands: ['folded', 'pockets', 'hip'] },
  weary: { s: { lids: 0.72, brow: -0.36, lift: -0.1, mouth: -0.24, head: 0.12, curve: 0.15, up: -0.06, fwd: 0.04, breath: 1.3, rate: 0.65, sink: 0.006 }, talk: 0.4, quick: 0.6, hands: ['own', 'sides'] },
  amused: { s: { mouth: 0.6, under: 0.5, lids: 0.22, lift: 0.2, side: 0.12, head: -0.02, tilt: 0.03, breath: 0.8, rate: 1.2 }, talk: 1 },
  tense: { s: { brow: 0.7, press: 0.8, lids: -0.05, under: 0.26, mouth: -0.12, wide: -0.1, up: 0.11, fwd: 0.03, neck: 0.03, breath: 0.4, rate: 1.7 }, talk: 0.6, hands: ['wring', 'folded', 'clasped'] },
  triumph: { s: { mouth: 0.8, under: 0.6, lift: 0.45, lids: 0.05, part: 0.16, wide: 0.2, head: -0.11, curve: -0.14, up: 0.02, breath: 1.5, rate: 1.5, flush: 0.25 }, talk: 1.4, quick: 1.5, jolt: { curve: -0.08, up: 0.08 }, hands: ['hip', 'fists', 'own'] },
  shame: { s: { brow: -0.8, lids: 0.6, mouth: -0.4, press: 0.45, head: 0.2, curve: 0.16, fwd: 0.1, up: 0.03, avert: 0.9, lookY: -0.5, lookX: 0.12, tilt: 0.04, flush: 0.75, rate: 1.1 }, talk: 0.25, quick: 0.8, hands: ['clasped', 'hug', 'behind'] },
};
/** The feelings themselves, for the tests. */
export const feltAs = (f: Feeling): Partial<Stance> => FELT[f].s;

// ————— whatever is in their hands —————
type State = 'stand' | 'walk' | 'sit';
/** How each thing is carried: the hand that has it, the other hand if it helps, and what it does when they speak. */
const CARRY: Record<Thing, (s: State) => [Reach, Reach?]> = {
  folder: (s) => (s === 'sit' ? [{ at: [0.1, -0.62, 0.5], palm: [-0.35, 0.9, -0.1], f: 'plate' }] : [{ at: [0.38, -0.9, s === 'walk' ? 0.22 : 0.15], palm: [-1, 0, 0], dir: [-0.06, -1, 0.12], pole: [0.35, -0.1, -1], f: 'plate' }]),
  papers: (s) => [{ at: s === 'walk' ? [0.36, -0.66, 0.42] : [0.22, -0.56, 0.5], palm: [-0.62, 0.75, -0.15], f: 'plate' }],
  notebook: (s) => [{ at: [0.04, s === 'sit' ? -0.42 : -0.4, 0.46], palm: [-0.5, -0.6, -0.45], pole: [1, -0.7, 0], f: 'pen' }, { at: [0.06, s === 'sit' ? -0.52 : -0.52, 0.48], palm: [-0.1, 0.95, -0.35], pole: [0.8, -0.9, -0.1], f: 'under' }],
  microphone: (s) => [{ at: [0.14, s === 'sit' ? -0.34 : -0.34, 0.44], palm: [-0.95, 0.1, -0.15], flex: 0.05, pole: [0.8, -1, -0.1], f: 'grip' }],
  camera: () => [{ at: [0.12, -0.46, 0.44], palm: [-0.9, 0, -0.2], pole: [1, -0.8, 0], f: 'grip' }, { at: [0.02, -0.53, 0.52], palm: [-0.15, 1, 0], pole: [0.8, -1, 0], f: 'cup' }],
  phone: (s) => [{ at: s === 'walk' ? [0.34, -0.62, 0.4] : [0.14, -0.4, 0.5], palm: [-0.25, 0.75, -0.6], pole: [0.8, -1, -0.1], f: 'cup' }],
  coffee: (s) => [{ at: s === 'walk' ? [0.3, -0.5, 0.5] : [0.2, -0.46, 0.46], palm: [-1, 0, -0.05], pole: [0.7, -1, -0.3], f: 'cup' }],
  briefcase: () => [{ at: [0.36, -0.98, 0.02], palm: [-1, 0, 0], pole: [0.3, 0, -1], f: 'hook', w: 0 }],
  recorder: () => [{ at: [0.14, -0.3, 0.62], palm: [-0.85, 0.35, -0.2], pole: [0.8, -1, -0.1], f: 'grip' }],
  tissue: (s) => [{ at: s === 'walk' ? [0.34, -0.66, 0.36] : [0.06, s === 'sit' ? -0.55 : -0.62, 0.36], palm: [-0.6, 0.3, -0.7], pole: [0.8, -0.8, -0.2], f: 'pinch' }],
  // Over the right shoulder, with the hand low on the handles
  rods: (s) => [{ at: s === 'sit' ? [0.3, -0.36, 0.42] : [0.24, -0.34, 0.4], palm: [-0.55, 0.35, -0.75], dir: [-0.2, 0.75, 0.4], pole: [0.55, -1, -0.15], f: 'grip' }],
  'tackle box': (s) => HANGS(s, 0.4), 'cool box': (s) => HANGS(s, 0.47), bucket: (s) => HANGS(s, 0.42),
  // Held a little ahead and out, to see by
  lantern: (s) => (s === 'sit' ? [{ s: 'seat', at: [0.36, 0.36, 0.16], palm: [-1, 0, 0], f: 'hook' }] : [{ at: [0.44, -0.72, s === 'walk' ? 0.36 : 0.26], palm: [-0.92, -0.2, -0.2], dir: [0, -0.9, 0.5], pole: [0.45, -0.3, -1], f: 'hook' }]),
};
/** Something heavy with a handle: the arm hangs straight, out of the way of the legs. Sitting, it waits beside them. */
const HANGS = (s: State, out: number): [Reach] => [s === 'sit' ? { s: 'seat', at: [out, 0.4, 0.05], palm: [-1, 0, 0], f: 'hook' } : { at: [out, -0.965, s === 'walk' ? 0.06 : 0.03], palm: [-1, 0, 0], dir: [0, -1, 0.02], pole: [0.3, 0, -1], f: 'hook' }];
/** Things that hang from a hand, and can go in the other one as well as whatever the first is busy with. */
export const HANGING: readonly Thing[] = ['tackle box', 'cool box', 'lantern', 'bucket', 'briefcase'];
/** Things that take both hands, so nothing else can be carried. */
export const both2 = (t: Thing | null | undefined) => t === 'notebook' || t === 'camera';

// ————— talking hands —————
/** Where hands go while somebody speaks. Everyone has favourites. */
const SAYS: (Reach & { two?: boolean; hot?: boolean; stroke: number })[] = [
  { ...OFFER(0.42, -0.47, 0.5, 'soft'), stroke: 0.5 }, { ...OFFER(0.5, -0.46, 0.48, 'soft'), two: true, stroke: 0.4 }, { at: [0.27, -0.42, 0.52], palm: [-0.95, 0.15, 0.1], pole: [0.8, -1, -0.3], f: 'soft', two: true, stroke: 0.9 },
  { at: [0.2, -0.4, 0.54], palm: [-1, 0, 0], pole: [0.8, -1, -0.3], f: 'flat', stroke: 1.3 }, { at: [0.24, -0.32, 0.5], palm: [-0.4, -0.35, 0.85], pole: [0.8, -1, -0.2], f: 'pinch', stroke: 1.1 }, { at: [0.34, -0.46, 0.5], palm: [-0.1, -1, 0.2], pole: [1, -0.8, -0.3], f: 'soft', stroke: 0.9 },
  { at: [-0.02, -0.28, 0.06], palm: [-0.1, 0, -1], pole: [1, -0.6, 0.1], f: 'soft', stroke: 0.2 }, { at: [0.2, -0.26, 0.62], palm: [-0.6, -0.75, 0.2], pole: [0.8, -1, -0.1], f: 'point', hot: true, stroke: 1.5 }, { at: [0.6, -0.4, 0.4], palm: [0.35, 0.35, 0.8], pole: [0.8, -1, -0.3], f: 'open', stroke: 0.6 }, { at: [0.3, -0.38, 0.52], palm: [-0.9, -0.2, 0.2], pole: [0.9, -1, -0.2], f: 'fist', two: true, hot: true, stroke: 1.5 },
];
/** One hand on a spring, so it swings through its mark and never stops dead. */
class Swing { readonly l = new Limb(); private v = new Float64Array(20); private on = false;
  to(r: Reach, w: number, dt: number, f = 11, damp = 0.72, push = 0) { const t = numbers(r), x = this.l.v; if (!this.on || this.l.w < 0.02) { t.forEach((n, i) => (x[i] = n)); this.v.fill(0); this.on = true; } this.v[1] -= push; const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let k = 0; k < n; k++) for (let i = 0; i < 20; i++) { this.v[i] += (f * f * (t[i] - x[i]) - 2 * damp * f * this.v[i]) * h; x[i] += this.v[i] * h; } this.l.w += (w - this.l.w) * (1 - Math.exp(-dt * 6)); this.l.s = r.s ?? 'chest'; }
  fade(dt: number, k = 5) { this.l.w *= Math.exp(-dt * k); }
}

// ————— sitting —————
/** Where hands lie while somebody sits at a table: main hand, other hand. null is their lap. Everyone has favourites, and goes from one to another. */
const LIE = (x: number, y: number, z: number, palm: P3, f: HandShape, dir: P3 = [-0.35, 0, 1]): Reach => ({ s: 'table', at: [x, y, z], palm, dir, pole: [1, -0.1, -0.5], f });
const SITS: [Reach | null, Reach | null][] = [
  [LIE(0.045, 0.05, 0.375, [-0.35, -0.94, 0], 'easy', [-0.75, 0, 0.8]), LIE(0.06, 0.026, 0.365, [-0.3, -0.95, 0], 'easy', [-0.7, 0, 0.85])],   // one hand over the other
  [LIE(0.2, 0.024, 0.365, [-0.3, -0.95, 0], 'easy'), LIE(0.15, 0.024, 0.355, [-0.35, -0.94, 0], 'easy', [-0.6, 0, 0.9])], [LIE(0.12, 0.026, 0.37, [-0.5, -0.85, 0], 'soft'), null], [null, null], [null, LIE(0.13, 0.024, 0.36, [-0.3, -0.95, 0], 'easy', [-0.6, 0, 0.9])],
];
/** The same for somebody on an edge with their legs over it: hands on the wood either side, or behind them to lean back on. The number is how far they lean back. */
const EDGE: Reach = { s: 'seat', at: [0.23, 0.045, 0.015], palm: [0.05, -1, 0.1], dir: [0.08, -0.12, 1], pole: [0.75, 0.1, -1], f: 'cup' }, BACK: Reach = { s: 'seat', at: [0.27, 0.05, -0.25], palm: [0, -1, 0], dir: [0.5, -0.05, -0.8], pole: [0.5, 0, -1], f: 'open' };
const LEDGES: [Reach | null, Reach | null, number][] = [[null, null, 0], [EDGE, EDGE, -0.04], [EDGE, null, 0], [BACK, BACK, -0.22], [BACK, null, -0.12], [null, EDGE, 0]];
/** What a seated body drifts between, and how far each part goes. */
const LOLL: [Channel, number][] = [['list', 0.055], ['twist', 0.07], ['bend', 0.06], ['curve', 0.05], ['shift', 0.014], ['tilt', 0.05], ['up', 0.02]];

// ————— everything at once —————
export interface Now {
  feel?: { what: Feeling; much: number }; act?: { what: Gesture; k: number; hand?: 'left' | 'right' } | null; doing?: Doing | null; holds?: Thing | null; bound?: boolean; talk: number;
  /** 0 to 1 */ sit: number; walk: number; /** Something already in their right hand, from their outfit. */ laden: boolean; /** They can't let go of it: a cane, a briefcase. */ tied: boolean; /** Where whoever they're with is, seen from here: x to the left. */ mate?: { x: number; z: number } | null; /** Whether there's a table before them. */ table: boolean; /** Looking at somebody or something, and not the one talking. */ hears?: boolean;
  /** In their left hand as well. */ also?: Thing | null; /** 0 to 1: sitting on an edge, legs over it. */ ledge?: number; /** They have a rod: how hard it pulls, and whether they're winding. */ rod?: { pull: number; winding: boolean } | null;
}
const NOBODY = { x: 0.5, z: 0.1 };
/** One person's acting. Ask it once a frame; it answers with a stance and what each hand should do, in order: later ones win. */
export class Acting {
  /** The rod in their right hand: how much of one there is (0 to 1), where, how high and how far out it points, how much the left hand is on its crank, and how much it's on the line instead, holding up what they caught. */ readonly rod = { w: 0, x: 0, y: 0, z: 0, high: 0, out: 0, crank: 0, line: 0, spin: 0 }; private rodAt = [0, 0, 0, 0, 0]; private heave = 0; private perches = [new Swing(), new Swing()]; private lean = 0; private second = new Swing();
  readonly now = still(); /** Left hand, then right. */ readonly arms: [Limb[], Limb[]] = [[], []]; rest: { from: Rest; to: Rest; k: number } = { from: 'own', to: 'own', k: 1 }; /** How alive their hands are, 0 to 1: for the speech in their head and shoulders. */ stroke = 0; /** Which side holds things: 1 left, −1 right. */ side: 1 | -1 = -1;
  private t: number; private felt = still(); private jolt = 0; private feel: Feeling = 'calm'; private much = 0; private old: { what: Gesture; k: number; left: boolean; f: number } | null = null; private last: { what: Gesture; k: number; left: boolean } | null = null;
  private doing: { what: Doing; w: number; t: number; on: boolean }[] = []; private carry: Swing[] = [new Swing(), new Swing()]; private says: Swing[] = [new Swing(), new Swing()]; private say = 0; private sayTill = 0; private quiet = true; private bind = 0; private own = [0, 0]; private bonds = [new Swing(), new Swing()]; private pool: Limb[] = Array.from({ length: 24 }, () => new Limb()); private used = 0;
  private lies = [new Swing(), new Swing()]; private lie = 0; private moves = 0; private till = 0; private loll = LOLL.map(() => ({ x: 0, v: 0, to: 0 })); private voice = 0; private nodAt = 0; private nods = 0;
  constructor(private seed: number, private nature: { swing: number; nerves: number; proud: number; hands: string }) { this.t = this.r(9) * 40; if (nature.hands === 'folded') this.rest = { from: 'folded', to: 'folded', k: 1 }; this.say = Math.floor(this.r(5) * SAYS.length); }
  /** This person's own number for something, 0 to 1. */
  r(n: number) { return speck(this.seed % 100003, n, 77); }
  private limb() { return this.pool[this.used++ % this.pool.length]; }
  private give(left: boolean, l: Limb) { this.arms[left ? 0 : 1].push(l); }

  update(n: Now, dt: number): this {
    const T = (this.t += dt), S = this.now, state: State = n.sit > 0.5 ? 'sit' : n.walk > 0.5 ? 'walk' : 'stand'; this.arms[0].length = this.arms[1].length = 0; this.used = 0; this.stroke = 0; this.side = n.laden || n.rod ? 1 : -1;
    // Feelings arrive, breathe a little, and pass
    const what = n.feel?.what ?? 'calm', F = FELT[what]; if (what !== this.feel) { this.feel = what; this.jolt = 1; } this.much = n.feel?.much ?? 1; const wave = 1 + 0.12 * noise(T * 0.35, this.r(3) * 9, 0), quick = F.quick ?? 1;
    CHANNELS.forEach((c, i) => { const face = i >= 18, own = 0.84 + 0.32 * this.r(20 + i), to = (c === 'breath' || c === 'rate' ? (F.s[c] ?? 1) - 1 : F.s[c] ?? 0) * this.much * wave * own, k = (c === 'flush' || c === 'wet' ? 0.7 : c === 'rate' || c === 'breath' ? 1.2 : face ? 5 : 3) * quick; this.felt[c] += (to - this.felt[c]) * (1 - Math.exp(-dt * k)); S[c] = this.felt[c]; });
    if (F.jolt && this.jolt > 0) { const j = Math.sin(Math.PI * Math.min(1, (1 - this.jolt) * 1.15)) ** 2 * this.much; for (const c in F.jolt) S[c as Channel] += F.jolt[c as Channel]! * j; } this.jolt = Math.max(0, this.jolt - dt / 0.8);

    // Where hands rest while they feel it: each person has their own way
    const way: Rest = this.much > 0.35 && F.hands ? F.hands[Math.floor(this.r(11) * F.hands.length)] : 'own', usual = (w: Rest): Rest => (w === 'own' && this.nature.hands === 'folded' ? 'folded' : w), R = this.rest; if (R.k >= 1 && usual(way) !== usual(R.to)) this.rest = { from: R.to, to: usual(way), k: 0 }; else R.k = Math.min(1, R.k + dt / 0.9);
    const e = smooth(0, 1, this.rest.k), resting = (w: Rest) => (this.rest.to === w ? e : 0) + (this.rest.from === w ? 1 - e : 0), idle = 1 - n.walk, both = (q: Reach, w: number) => { if (w > 0.003) for (const left of [true, false]) this.give(left, this.limb().set(q, w)); };
    { const w = resting('folded') * idle * (1 - n.sit); if (w > 0.003) { this.give(false, this.limb().set(CROSSED[0], w)); this.give(true, this.limb().set(CROSSED[1], w)); } }
    both({ at: [0.4, -0.93, 0.13], palm: [-0.85, 0, -0.5], pole: [0.75, 0, -1], f: 'fist' }, resting('fists') * (1 - n.sit) * (0.35 + 0.65 * idle));
    { const w = resting('wring') * idle * (1 - n.sit), rub = Math.sin(T * 2.3) * 0.02 + 0.015 * noise(T * 1.1, 4, 1); if (w > 0.003) { this.give(false, this.limb().set({ at: [0.07, -0.66 + rub, 0.34], palm: [-0.7, 0.15, -0.7], pole: [1, -0.4, -0.4], f: 'grip' }, w)); this.give(true, this.limb().set({ at: [0.05, -0.7 - rub * 0.6, 0.4], palm: [-0.6, 0.25, -0.75], pole: [1, -0.4, -0.4], f: 'cup' }, w)); } }
    { const w = resting('hug') * idle; if (w > 0.003) { this.give(false, this.limb().set({ at: [-0.3, -0.44, 0.24], palm: [-0.3, 0, -1], pole: [1, -0.8, 0], f: 'cup' }, w)); this.give(true, this.limb().set(this.r(13) > 0.5 ? { at: [-0.28, -0.52, 0.3], palm: [-0.3, 0, -1], pole: [1, -0.8, 0], f: 'cup' } : { at: [0.32, -0.94, 0.12], palm: [-0.9, 0, -0.3], pole: [0.6, 0, -1], f: 'easy' }, w * (n.sit > 0.5 && this.r(13) <= 0.5 ? 0 : 1))); } }

    this.live(n, dt);
    // Speaking hands
    const mood = mix(1, F.talk, this.much), life = clamp((0.3 + 0.35 * this.r(12) + 0.22 * Math.min(1.6, this.nature.swing) + 0.15 * this.nature.nerves) * mood, 0, 1.5); this.speak(n, dt, life, state);

    // Whatever they have in their hands
    const c = this.side > 0 ? 0 : 1; if (n.holds) { const [a, b] = CARRY[n.holds](state); let main = a; if ((n.holds === 'microphone' || n.holds === 'recorder') && n.talk > 0.4) main = { s: 'face', at: [0.015, -0.135, 0.135], palm: [-0.9, 0, -0.35], pole: [0.8, -1, -0.1], f: 'grip' }; else if (n.holds === 'microphone' && state !== 'walk') main = { ...a, at: [0.14, -0.2, 0.72] }; const s = this.carry[c]; if (s.l.s !== (main.s ?? 'chest') && s.l.w > 0.05) s.fade(dt, 14); else s.to(main, main.w ?? 1, dt, 9, 0.85); if (b) this.carry[1 - c].to(b, 1, dt, 9, 0.85); else this.carry[1 - c].fade(dt); } else this.carry.forEach((s) => s.fade(dt, 7));
    this.carry.forEach((s, i) => { if (s.l.w > 0.003) this.give(i === 0, s.l); });
    if (n.also) { const q = CARRY[n.also](state)[0]; this.second.to(q, q.w ?? 1, dt, 9, 0.85); } else this.second.fade(dt, 7); if (this.second.l.w > 0.003) this.give(true, this.second.l);

    this.own = [this.arms[0].length, this.arms[1].length];
    // Things that go on, coming and going
    for (const d of this.doing) d.on = d.what === n.doing; if (n.doing && !this.doing.some((d) => d.what === n.doing)) this.doing.push({ what: n.doing, w: 0, t: 0, on: true });
    this.doing = this.doing.filter((d) => { d.t += dt; d.w = clamp(d.w + (d.on ? dt : -dt) / (d.what === 'slump' ? 1.3 : 0.6)); if (d.w > 0) this.goOn(d.what, d.t, d.w * d.w * (3 - 2 * d.w), n, state); return d.on || d.w > 0; });

    // A gesture. One cut short lets go gently
    const a = n.act, left = a ? (a.hand ? a.hand === 'left' : a.what === 'check-watch' ? true : a.what === 'stow' ? (this.last?.what === 'stow' && a.k >= this.last.k ? this.last.left : !!n.also || this.side > 0) : n.rod || n.also ? !n.also : a.what === 'hand-over' ? this.side > 0 : !!n.holds || n.laden ? this.side < 0 : false) : false;
    if (this.last && (!a || a.what !== this.last.what || a.k < this.last.k - 0.2)) this.old = this.last.k < 0.97 ? { ...this.last, f: 1 } : null; this.last = a ? { what: a.what, k: a.k, left } : null;
    if (this.old) { this.old.f -= dt / 0.28; if (this.old.f <= 0) this.old = null; else this.gesture(this.old.what, this.old.k, this.old.left, smooth(0, 1, this.old.f), n); } if (a) this.gesture(a.what, a.k, left, 1, n);
    this.angle(n, dt, state);

    // Handcuffs: whatever one hand wants, both do
    this.bind = clamp(this.bind + (n.bound ? dt : -dt) / 0.3); if (this.bind > 0) this.cuffed(n, dt, state); return this;
  }

  /** Nobody is ever quite still. Sitting, they shift from one hip to the other, lean in and back, and put their hands somewhere else; talking moves the whole back; listening is small nods. */
  private live(n: Now, dt: number) {
    const T = this.t, S = this.now, sit = n.sit, nerves = this.nature.nerves, any = (k: number) => this.r(200 + this.moves * 11 + k);
    if (sit < 0.01) this.till = 0; else if (T > this.till) {
      const first = !this.till; this.moves++; this.till = T + (3 + 5 * any(0)) / (0.75 + 0.6 * nerves); this.loll.forEach((l, i) => (l.to = (any(i + 1) * 2 - 1) * LOLL[i][1]));
      if (first || any(9) < 0.45) { const best = SITS.map((_, i) => 1.1 * this.r(80 + i) + speck(this.moves, i, this.seed % 983) - (!first && i === this.lie ? 9 : 0)); this.lie = best.indexOf(Math.max(...best)); }
    }
    this.loll.forEach((l, i) => { for (let left = dt; left > 1e-6; left -= 0.02) { const h = Math.min(0.02, left); l.v += (14 * ((sit > 0.5 ? l.to : 0) - l.x) - 6.4 * l.v) * h; l.x += l.v * h; } S[LOLL[i][0]] += l.x * sit; }); S.list += 0.012 * noise(T * 0.31, 5, 0) * sit; S.bend += 0.014 * noise(T * 0.27, 6, 0) * sit; S.breath += 0.55 * sit;
    const free = sit * (1 - (this.rest.to === 'hug' ? smooth(0, 1, this.rest.k) : 0)), way = SITS[this.lie], lefty = this.r(8) > 0.72; [0, 1].forEach((i) => { const q = n.table && !n.bound && !n.laden ? way[i === (lefty ? 0 : 1) ? 0 : 1] : null, L = this.lies[i]; if (q && free > 0.5) { const s = i ? -1 : 1, d = 0.016 * noise(T * 0.23, 8, 0) * s, on = 4 * L.l.w * (1 - L.l.w); L.to({ ...q, at: [q.at[0] + d, q.at[1] + 0.05 * on, q.at[2] + 0.02 * noise(T * 0.19, 9, i)] }, 1, dt, 6, 0.9); } else L.fade(dt, 4); if (L.l.w > 0.003) this.give(i === 0, L.l); });
    if (n.ledge || this.lean || this.perches[0].l.w > 0 || this.perches[1].l.w > 0) this.dangle(n, dt, any);
    this.voice += (n.talk - this.voice) * (1 - Math.exp(-dt * 3.5)); const v = this.voice * (0.7 + 0.4 * Math.min(1.5, this.nature.swing)) * (1 - 0.35 * n.walk); if (v > 0.002) { S.bend += v * (0.03 + 0.085 * noise(T * 0.8, 11, 1)); S.twist += v * 0.15 * noise(T * 0.7, 12, 1); S.list += v * 0.075 * noise(T * 0.62, 13, 1); S.head += v * 0.13 * noise(T * 1.6, 14, 1); S.turn += v * 0.13 * noise(T * 1.1, 15, 1); S.up += v * 0.03 * noise(T * 0.9, 16, 1); }
    if (T > this.nodAt) { this.nods = this.nodAt && n.hears && n.talk < 0.1 && n.walk < 0.1 ? 1 : 0; this.nodAt = T + 2.2 + 5.5 * speck(Math.floor(T * 3), 21, this.seed % 971); } if (this.nods > 0) { const u = 1 - this.nods; S.head += 0.13 * (0.6 + 0.7 * this.r(72)) * Math.sin(Math.PI * u) ** 2 * (1 + 0.4 * Math.sin(u * 12)); this.nods = Math.max(0, this.nods - dt / 0.75); }
  }

  /** On an edge, hands go to the wood on either side of them, or behind. On the way down, one of them takes the weight. */
  private dangle(n: Now, dt: number, any: (k: number) => number) {
    const on = n.ledge ?? 0, S = this.now, own = [0, 1, 2, 3, 4, 5].map((i) => 0.8 * this.r(90 + i) + any(30 + i)), way = LEDGES[own.indexOf(Math.max(...own))], lefty = this.r(8) > 0.72, down = smooth(0.08, 0.35, on) * smooth(1, 0.8, on); let lean = 0;
    [0, 1].forEach((i) => { const L = this.perches[i], s = i ? -1 : 1, lead = i === (lefty ? 0 : 1), busy = (!!n.holds && (both2(n.holds) || (this.side > 0) === !i)) || (!!n.also && !i) || (!!n.rod && !!i) || !!n.bound || n.laden && !!i, q = busy ? null : down > 0.35 && !lead ? BACK : on > 0.9 ? way[lead ? 0 : 1] : null; if (q) { lean = Math.min(lean, on > 0.9 ? way[2] : 0); const step = 4 * L.l.w * (1 - L.l.w); L.to({ ...q, at: [q.at[0] + 0.012 * noise(this.t * 0.2, 8, s), q.at[1] + 0.07 * step, q.at[2] + 0.02 * noise(this.t * 0.17, 9, i)] }, 1, dt, 7, 0.95); } else { L.fade(dt, on < 0.25 ? 10 : 4); if (!on && L.l.w < 0.003) L.l.w = 0; } if (L.l.w > 0.003) this.give(!i, L.l); });
    this.lean += (lean - this.lean) * (1 - Math.exp(-dt * 2.5)); if (!on && this.lean > -1e-3) this.lean = 0; S.bend += this.lean; S.head -= this.lean * 0.5;
  }
  /** A rod: resting, or being swung, or with something heavy on the end of it. */
  private angle(n: Now, dt: number, state: State) {
    const R = this.rod, a = n.act, g = a && RODDING[a.what], had = R.w > 0.002, T = this.t, S = this.now; R.w += ((n.rod ? 1 : g ? smooth(0, 0.12, a!.k) * smooth(1, 0.88, a!.k) : 0) - R.w) * (n.rod || !g ? 1 - Math.exp(-dt * 8) : 1); if (R.w < 0.002) { R.w = 0; this.heave = 0; return; }
    const e = 1 - Math.exp(-dt * (had ? 5 : 1e4)), own = AT_REST[state], pull = n.rod?.pull ?? 0; this.heave += (pull - this.heave) * (1 - Math.exp(-dt * (pull > this.heave ? 9 : 3.5))); own.forEach((v, i) => (this.rodAt[i] += (v + (i === 3 ? 0.12 * (this.r(95) - 0.5) : i === 0 ? 0.05 * (this.r(96) - 0.5) : 0) - this.rodAt[i]) * e));
    const [x, y, z, high, out] = this.rodAt, h = this.heave, d = g ? g.map((t) => t.at(a!.k)) : [0, 0, 0, 0, 0, 0], jerk = h * (0.05 * noise(T * 3.1, 41, 0) + 0.03 * noise(T * 7, 42, 0));
    R.x = x + d[0] + 0.012 * noise(T * 0.4, 43, 0); R.y = y + d[1] + 0.26 * h + 0.014 * noise(T * 0.33, 44, 0) + jerk; R.z = z + d[2] - 0.16 * h; R.high = high + d[3] + 0.5 * h + 0.022 * noise(T * 0.37, 45, 0) + jerk; R.out = out + d[4] + 0.03 * noise(T * 0.29, 46, 0) + 0.16 * h * noise(T * 0.6, 47, 0);
    S.bend -= 0.2 * h; S.up += 0.05 * h; S.press += 0.55 * h; S.brow += 0.4 * h; S.lift -= 0.1 * h; S.under += 0.3 * h; S.breath += h; S.twist += 0.1 * h * noise(T * 0.6, 47, 0);
    // The left hand stays by the crank much of the time, comes back to wind, and goes wherever else it's needed
    let else_ = Math.max(this.says[0].l.w, n.also ? 1 : 0); if (a && !g) for (const l of GESTURE[a.what].main) else_ = Math.max(else_, l.w.at(clamp(a.k))); const idle = n.doing ? 0 : speck(this.moves, 51, this.seed % 977) > 0.35 ? 1 : 0, want = (g ? d[5] : n.rod?.winding || h > 0.12 ? 1 : idle) * (1 - else_);
    R.crank += (want - R.crank) * (1 - Math.exp(-dt * (n.rod?.winding ? 12 : 5))); R.line = a?.what === 'lift the catch' ? smooth(0.16, 0.4, a.k) * smooth(0.98, 0.84, a.k) : R.line * Math.exp(-dt * 8); if (a?.what === 'reel in') R.spin += dt * 8.5 * smooth(0, 0.1, a.k) * smooth(1, 0.9, a.k);
  }

  private gesture(what: Gesture, k: number, left: boolean, w: number, n: Now) {
    const g = GESTURE[what], S = this.now, big = what === 'cast' ? 1 : 0.88 + 0.26 * this.r(30 + GESTURES.indexOf(what)), beside = what === 'glance' ? (n.mate ? Math.atan2(n.mate.x, n.mate.z) : 1.3 * (left ? 1 : -1)) : 0, m = beside ? Math.sign(beside) : left ? -1 : 1, x = clamp(k); for (const [c, t] of g.ch) S[c] += t.at(x) * w * (what === 'glance' && (c === 'lookX' || c === 'avert') ? 1 : big) * (c === 'lookX' && beside ? Math.abs(beside) : 1) * (c === 'turn' || c === 'twist' || c === 'lookX' || c === 'tilt' || c === 'list' ? m : 1);
    for (const [arm, l] of [...g.main.map((a) => [a, left] as const), ...g.other.map((a) => [a, !left] as const)]) { const busy = n.holds && (both2(n.holds) || (this.side > 0) === l); if (busy && what !== 'hand-over' && what !== 'slam' && what !== 'stow' && !(n.holds === 'tissue' && what === 'wipe-eyes')) continue; if ((n.tied || n.rod) && !l || n.also && l && what !== 'stow') continue; const q = this.limb(); q.s = arm.s; q.w = arm.w.at(x) * w; arm.v.forEach((t, i) => (q.v[i] = t.at(x))); if (q.s === 'chest' && l === left) { q.v[1] += 0.03 * (this.r(60) - 0.5); q.v[0] += 0.04 * (this.r(61) - 0.5) * (q.v[2] > 0.1 ? 1 : 0); } if (busy) for (let i = 10; i < 17; i++) if (what === 'stow') { if (x < g.moment) q.v[i] = SHAPES.cup[i - 10]; } else if (what !== 'hand-over' || x < g.moment) q.v[i] = SHAPES.plate[i - 10]; if (q.w > 0.002) this.give(l, q); }
  }

  /** Hands that keep company with a voice: phrases of gesture with rests between, each stroke landing on a stressed word. */
  private speak(n: Now, dt: number, life: number, state: State) {
    const T = this.t, on = n.talk > 0.25 && !n.bound && this.bind <= 0, L = this.says; if (T > this.sayTill) { this.quiet = !on || speck(Math.floor(T * 7), this.seed % 991, 5) > 0.42 + 0.5 * life; const hot = this.feel === 'angry' || this.feel === 'triumph', mine = SAYS.map((s, i) => ({ s, k: speck(this.seed % 9973, i, 31) + 0.55 * speck(Math.floor(T * 5), i, this.seed % 97) + (s.hot ? (hot ? 0.5 : -9) : 0) })).sort((a, b) => b.k - a.k), was = this.say; this.say = SAYS.indexOf(mine[0].s); if (this.say === was) this.say = SAYS.indexOf(mine[1].s); this.sayTill = T + (this.quiet ? 0.7 + 1.6 * this.r(T * 3) : 0.75 + 0.9 * speck(Math.floor(T * 11), 3, this.seed % 13)) / (0.75 + 0.4 * life); if (!this.quiet && on) this.stroke = 1; }
    const s = SAYS[this.say], w = on && !this.quiet ? clamp(0.62 + 0.4 * life) : 0, lefty = this.r(8) > 0.72; [0, 1].forEach((i) => { const lead = i === (lefty ? 0 : 1), use = w > 0 && (s.two || lead), up = state === 'sit' ? 0.13 : 0, d = noise(T * 1.3, i * 7, this.r(2) * 5) * 0.035; if (use) L[i].to({ ...s, at: [s.at[0] * (0.92 + 0.14 * this.r(7)) + d, s.at[1] + up + d * 0.6 - 0.06 * (1 - life), s.at[2] * (0.9 + 0.14 * Math.min(1, life))] }, w * (lead ? 1 : 0.94), dt, 9.5 + 3 * life, 0.62, this.stroke * s.stroke * (0.8 + life) * 0.9); else L[i].fade(dt, 3.4); if (L[i].l.w > 0.003) this.give(i === 0, L[i].l); });
  }

  private goOn(what: Doing, t: number, w: number, n: Now, state: State) {
    const S = this.now, r = (i: number) => this.r(40 + i), add = (o: Partial<Stance>) => { for (const c in o) S[c as Channel] += o[c as Channel]! * w; }, hand = (left: boolean, q: Reach) => { if (n.holds && (both2(n.holds) || (this.side > 0) === left) && what !== 'film' && what !== 'write' && what !== 'embrace') return; if (n.tied && !left) return; const l = this.limb().set(q); l.w *= w; this.give(left, l); }, two = (q: Reach) => { hand(true, q); hand(false, q); }, sit = state === 'sit', T = this.t;
    switch (what) {
      case 'applaud': { const f = 2.6 + 1.5 * r(1), p = Math.sin(t * f * Math.PI * 2), gap = 0.5 + 0.5 * p, high = -0.4 + 0.16 * r(2) + (sit ? 0.08 : 0), e = 0.6 + 0.6 * r(3), tilt = 0.25 + 0.4 * r(4); /* Wide apart between claps, with the elbows down: from across a room, anything less looks like folded arms */ hand(false, { at: [0.012 + 0.3 * gap * e, high + 0.17 + 0.05 * gap, 0.5], palm: [-1, -tilt, 0], pole: [0.45, -1, -0.1], f: 'flat' }); hand(true, { at: [0.012 + 0.2 * gap * e, high + 0.1, 0.48], palm: [-1, tilt, 0], pole: [0.45, -1, -0.1], f: 'flat' }); add({ mouth: 0.3 * r(5), under: 0.2, head: -0.02 + 0.012 * p, up: 0.02 }); break; }
      case 'cheer': { const f = 1.5 + 0.5 * r(1), p = Math.sin(t * f * Math.PI * 2), b = Math.abs(Math.sin(t * f * Math.PI)), style = Math.floor(r(2) * 3), up: Reach = { at: [0.44, 0.72 + 0.1 * p, 0.18], palm: [-0.35, 0, 1], pole: [1, -0.2, 0.15], f: style === 1 ? 'open' : 'fist' }; if (style === 0) { const L = n.laden; hand(L, up); if (!L) hand(true, { at: [0.3, -0.42 + 0.05 * p, 0.42], palm: [-1, 0, 0], f: 'fist' }); } else if (style === 1) two(up); else { hand(false, { ...up, at: [0.36, 0.3 + 0.18 * p, 0.42] }); hand(true, { ...up, at: [0.36, 0.3 + 0.18 * p, 0.42] }); } add({ mouth: 1, under: 0.6, lift: 0.5, part: 0.55 + 0.2 * p, wide: 0.3, head: -0.12, curve: -0.12, up: 0.08, sink: sit ? 0 : 0.03 * (1 - b), breath: 1 }); break; }
      case 'slump': add(sit ? { curve: 0.36, bend: 0.16, head: 0.36, neck: 0.1, up: -0.06, fwd: 0.08, sink: 0, lids: 0.4, avert: 0.85, lookY: -0.5, breath: 1.2 } : { curve: 0.28, bend: 0.06, head: 0.36, neck: 0.1, up: -0.07, fwd: 0.09, sink: 0.022, lids: 0.4, avert: 0.85, lookY: -0.5, breath: 1.2 }); if (sit && !n.table) two({ at: [0.2, -0.78, 0.62], palm: [-0.5, -0.5, -0.4], pole: [1, -0.3, -0.5], f: 'easy' }); break;
      case 'head-in-hands': { const b = 0.01 * Math.sin(T * 0.9); add({ bend: sit ? (n.table ? 0.42 : 0.62) : 0.14, curve: 0.3, head: 0.3 + b, neck: 0.08, up: 0.1, fwd: 0.08, avert: 1, lookY: -0.6, lids: 0.9, breath: 1.4, press: 0.3 }); const q: Reach = { s: 'face', at: [0.07, -0.07, 0.085], palm: [-0.62, 0, -0.78], dir: [-0.02, 1, -0.3], pole: [0.25, -1, 0.5], f: 'soft' }; two(q); break; }
      case 'whisper': { const m = n.mate ?? { ...NOBODY, x: r(1) > 0.5 ? 0.5 : -0.5 }, s = Math.sign(m.x) || 1; add({ list: 0.17 * s, twist: 0.2 * s, turn: 0.28 * s, tilt: 0.12 * s, head: 0.05, neck: 0.04, shift: 0.02 * s, lids: 0.25, lookX: 0.8 * s, avert: 0.8 }); hand(s > 0, { s: 'face', at: [0.065, -0.185, 0.13], palm: [-0.8, 0, -0.6], dir: [-0.12, 1, -0.05], pole: [0.7, -1, 0.2], f: 'flat' }); break; }
      case 'write': { const line = (t * 0.32) % 1, up = smooth(0.35, 0.6, noise(t * 0.33, 3, r(1) * 9)), jig = Math.sin(t * 19) * 0.006, jag = Math.sin(t * 31 + 1) * 0.004, book = n.holds === 'notebook', L = this.side > 0; add({ head: 0.3 * (1 - up) + 0.02, neck: 0.05, curve: 0.07, avert: 1 - up, lookY: -0.62, lookX: L ? 0.1 : -0.06, lids: 0.12, bend: n.table && !book ? 0.16 : 0.02 });
        if (n.table && !book) { hand(L, { s: 'table', at: [0.1 - 0.12 * line + jig, 0.035 + jag * (1 - up), 0.42 + jag], palm: [-0.55, -0.8, 0.1], pole: [1, -0.1, -0.6], f: 'pen' }); hand(!L, { s: 'table', at: [0.17, 0.016, 0.42], palm: DOWN, f: 'flat' }); } else { hand(L, { at: [0.03 - 0.1 * (line - 0.5) + jig * 1.5, -0.385 + jag * 2 + up * 0.03, 0.5], palm: [-0.5, -0.7, -0.35], pole: [1, -0.7, 0], f: 'pen' }); hand(!L, { at: [0.05, -0.52, 0.5], palm: [-0.1, 0.95, -0.35], pole: [0.8, -0.9, -0.1], f: 'under' }); } break; }
      case 'film': { const L = this.side > 0, sway = 0.004 * Math.sin(t * 1.1); if (n.holds === 'camera') { add({ head: 0.03, neck: 0.05, up: 0.03, lids: 0.1 }); hand(L, { s: 'face', at: [0.075, -0.055 + sway, 0.15], palm: [-0.95, 0, -0.2], pole: [0.6, -1, 0.2], f: 'grip' }); hand(!L, { s: 'face', at: [-0.005, -0.105 + sway, 0.225], palm: [0, 1, -0.25], pole: [0.5, -1, 0.2], f: 'cup' }); } else { add({ head: 0.02, up: 0.02 }); hand(L, { at: [0.12, 0.0 + sway * 2, 0.8], palm: [-0.55, 0, 0.85], pole: [0.7, -1, 0], f: 'cup' }); hand(!L, { at: [-0.02, -0.06 + sway * 2, 0.78], palm: [-0.55, 0.3, 0.6], pole: [0.7, -1, 0], f: 'cup' }); } break; }
      case 'lean-on': add({ bend: 0.34, curve: -0.02, head: -0.28, neck: 0.06, up: 0.13, shift: 0.012 * Math.sin(T * 0.4) }); two({ s: 'table', at: [0.3, 0.014, 0.46], palm: DOWN, pole: [1, 0.1, -0.5], f: 'flat' }); break;
      case 'comfort': { const m = n.mate ?? NOBODY, s = Math.sign(m.x) || 1, rub = Math.sin(t * 2.2); add({ list: 0.05 * s, tilt: 0.1 * s, head: 0.12, turn: 0.1 * s, brow: -0.6, lids: 0.2, curve: 0.05, lift: 0.1 }); hand(s > 0, { s: 'other', at: [0.085 + 0.006 * rub, 0.836, -0.75], palm: [0, -0.9, 0.35], dir: [-0.25, -0.12, 1], pole: [0.8, -0.6, -0.4], f: 'soft' }); break; }
      case 'embrace': { const s = 1, pat = Math.max(0, Math.sin(t * 5)) * smooth(0.3, 0.8, noise(t * 0.5, 1, r(1) * 9)) * 0.02; add({ bend: 0.1, curve: 0.1, tilt: 0.16 * s, turn: 0.12 * s, head: 0.08, up: 0.06, fwd: 0.12, lids: 1, avert: 1, lookY: -0.3, brow: -0.5, breath: 1.4 }); hand(true, { s: 'other', at: [0.066, 0.745 - pat, -1], palm: [-0.1, 0.1, 1], dir: [-1, 0.12, 0.06], pole: [1, -0.15, 0], f: 'flat' }); hand(false, { s: 'other', at: [0.072, 0.675 + pat, -1], palm: [-0.1, -0.1, 1], dir: [-1, 0.25, 0.06], pole: [1, -0.35, 0], f: 'flat' }); break; }
    }
  }

  private cuffed(n: Now, dt: number, state: State) {
    // The latest wish of either hand becomes the wish of both, wrist by wrist; otherwise they lie in front
    let lead: Limb | null = null; for (const i of [0, 1]) for (const l of this.arms[i].slice(this.own[i])) if (l.w > 0.05 && l.s !== 'other' && l.s !== 'aim' && (!lead || l.w >= lead.w)) lead = l; const mine: Reach = state === 'sit' ? (n.table ? { s: 'table', at: [0.068, 0.032, 0.4], palm: [-0.45, -0.9, 0], dir: [0, -0.08, 1], pole: [1, 0, -0.5], f: 'easy' } : { at: [0.125, -0.74, 0.54], palm: [-0.8, -0.6, 0], dir: [0, -0.25, 1], pole: [1, -0.4, -0.6], f: 'easy' }) : { at: [0.125, -0.84, 0.32], palm: [-0.95, 0, -0.35], dir: [0.02, -1, 0.35], pole: [1, -0.25, -0.5], f: 'easy' };
    const T = this.t, talk = this.voice, up = smooth(-0.15, 0.5, noise(T * 0.75, 3, this.r(1) * 9)) * talk, d = 0.02 * noise(T * 0.24, 8, 0) + 0.035 * talk * noise(T * 0.8, 9, 0); mine.at = [mine.at[0], mine.at[1] + 0.085 * up + 0.012 * talk * Math.abs(noise(T * 2.6, 4, 0)), mine.at[2] + 0.02 * noise(T * 0.2, 5, 0) + 0.03 * up]; if (talk > 0.3) mine.f = 'soft';
    [0, 1].forEach((i) => { const s = this.bonds[i]; s.to({ ...mine, at: [mine.at[0] + (i ? -d : d), mine.at[1], mine.at[2]] }, 1, dt, 9, 0.8); const l = this.limb().copy(s.l); l.w = this.bind; this.arms[i].length = 0; this.arms[i].push(l); if (lead) { const q = this.limb().copy(lead); q.v[0] = lead.s === 'chest' ? 0.12 : 0.06; q.v[3] = Math.min(-0.4, q.v[3]); this.arms[i].push(q); } });
  }
}
export { AHEAD, IN, UP };
