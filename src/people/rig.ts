// The skeleton, and every way a person can hold themselves. All turns here are measured from the body's own rest pose with
// bones unturned, in world directions, so a pose fits anybody. +z is forward, +x is the person's left.
import * as THREE from 'three';
import type { Bin } from './kit';
import type { Pts } from './shape';
const SIDE = ['Left', 'Right'] as const, FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
/** Ours, its parent, and the joint it turns about. The source has 163 bones; most of them are single face muscles. */
export const BONES: [string, string | null, string][] = [
  ['Hips', null, 'spine05'], ['Spine', 'Hips', 'spine04'], ['Spine1', 'Spine', 'spine03'], ['Spine2', 'Spine1', 'spine02'], ['Neck', 'Spine2', 'neck01'], ['Neck1', 'Neck', 'neck02'], ['Head', 'Neck1', 'head'], ['EyeL', 'Head', 'eye.L'], ['EyeR', 'Head', 'eye.R'],
  ...SIDE.flatMap((s): [string, string, string][] => { const e = s === 'Left' ? 'L' : 'R'; return [[`${s}Shoulder`, 'Spine2', `clavicle.${e}`], [`${s}Cap`, `${s}Shoulder`, `upperarm01.${e}`], [`${s}Arm`, `${s}Shoulder`, `upperarm01.${e}`], [`${s}ForeArm`, `${s}Arm`, `lowerarm01.${e}`], [`${s}Twist`, `${s}ForeArm`, `lowerarm02.${e}`], [`${s}Hand`, `${s}ForeArm`, `wrist.${e}`],
    ...FINGERS.flatMap((f, i) => [1, 2, 3].map((k): [string, string, string] => [`${s}${f}${k}`, k === 1 ? `${s}Hand` : `${s}${f}${k - 1}`, `finger${i + 1}-${k}.${e}`])), [`${s}UpLeg`, 'Hips', `upperleg01.${e}`], [`${s}Leg`, `${s}UpLeg`, `lowerleg01.${e}`], [`${s}Foot`, `${s}Leg`, `foot.${e}`], [`${s}Toe`, `${s}Foot`, `toe1-1.${e}`]]; }),
];
export const AT = Object.fromEntries(BONES.map((b, i) => [b[0], i])) as Record<string, number>;
const PARENT = BONES.map((b) => (b[1] ? AT[b[1]] : -1));
function ours(n: string): string {
  const s = n.endsWith('.L') ? 'Left' : n.endsWith('.R') ? 'Right' : '', b = n.replace(/\.[LR]$/, ''), f = /^finger(\d)-(\d)$/.exec(b);
  if (f) return `${s}${FINGERS[+f[1] - 1]}${f[2]}`; if (b === 'eye') return s === 'Left' ? 'EyeL' : 'EyeR';
  if (/^(root|pelvis)$/.test(b)) return 'Hips'; if (b === 'spine05') return 'Hips'; if (b === 'spine04') return 'Spine'; if (b === 'spine03') return 'Spine1'; if (/^(spine0[12]|breast)$/.test(b)) return 'Spine2'; if (b === 'neck01') return 'Neck'; if (/^neck0/.test(b)) return 'Neck1';
  if (b === 'clavicle') return `${s}Shoulder`; if (b === 'shoulder01') return `${s}Cap`; if (b.startsWith('upperarm')) return `${s}Arm`; if (b === 'lowerarm01') return `${s}ForeArm`; if (b === 'lowerarm02') return `${s}Twist`; if (/^(wrist|metacarpal)/.test(b)) return `${s}Hand`;
  if (b.startsWith('upperleg')) return `${s}UpLeg`; if (b.startsWith('lowerleg')) return `${s}Leg`; if (b === 'foot') return `${s}Foot`; if (b.startsWith('toe')) return `${s}Toe`; return 'Head';
}
let table: Uint8Array | null = null;
export const boneTable = (body: Bin) => (table ??= Uint8Array.from((body.meta.bones as [string][]).map((b) => AT[ours(b[0])])));

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), turn = (ax: THREE.Vector3, deg: number) => Q().setFromAxisAngle(ax, deg * Math.PI / 180), X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
export interface Pose { q: THREE.Quaternion[]; hips: THREE.Vector3 }
export const blankPose = (): Pose => ({ q: BONES.map(Q), hips: V() });
export const copyPose = (a: Pose, b: Pose) => { a.q.forEach((q, i) => q.copy(b.q[i])); a.hips.copy(b.hips); return a; };
export const mixPose = (a: Pose, b: Pose, k: number) => { if (k <= 0) return a; a.q.forEach((q, i) => q.slerp(b.q[i], k)); a.hips.lerp(b.hips, k); return a; };

export class Rig {
  readonly joint: THREE.Vector3[]; readonly tip: THREE.Vector3[]; readonly bones: THREE.Bone[]; readonly skeleton: THREE.Skeleton; readonly pos: THREE.Vector3[] = BONES.map(() => V()); readonly sole: number; readonly scale: number;
  private aligned = new Map<string, THREE.Quaternion[]>(); private grounds = new Map<string, number>();
  constructor(body: Bin, pts: Pts, lift = 0) {
    const mid = (k: string) => { const l = body.meta.joints[k] as number[], o = V(); for (const v of l) o.add(V(pts[v * 3], pts[v * 3 + 1], pts[v * 3 + 2])); return o.divideScalar(l.length); }, src = new Map((body.meta.bones as [string, number, string, string][]).map((b) => [b[0], b]));
    this.joint = BONES.map((b) => mid(src.get(b[2])![2])); this.tip = BONES.map((b, i) => { const kids = BONES.filter((c) => c[1] === b[0]); if (/Hand$/.test(b[0])) return this.joint[AT[b[0].replace('Hand', 'Middle1')]].clone(); if (/Arm$|Leg$|Neck/.test(b[0]) && !b[0].endsWith('Cap')) return this.joint[AT[({ Arm: b[0].replace('Arm', 'ForeArm'), ForeArm: b[0].replace('ForeArm', 'Hand'), UpLeg: b[0].replace('UpLeg', 'Leg'), Leg: b[0].replace('Leg', 'Foot') } as Record<string, string>)[b[0].replace(/Left|Right/, '')] ?? kids[0]?.[0] ?? b[0]]].clone(); return i === AT.Head || !kids.length ? mid(src.get(b[2])![3]) : this.joint[AT[kids[0][0]]].clone(); });
    this.bones = BONES.map((b) => { const o = new THREE.Bone(); o.name = b[0]; return o; }); this.bones.forEach((o, i) => { const p = PARENT[i]; if (p >= 0) { this.bones[p].add(o); o.position.copy(this.joint[i]).sub(this.joint[p]); } else o.position.copy(this.joint[i]); });
    this.skeleton = new THREE.Skeleton(this.bones, this.joint.map((j) => new THREE.Matrix4().makeTranslation(-j.x, -j.y, -j.z))); this.sole = lift; this.scale = this.joint[AT.Hips].y;
  }
  dir(i: number) { return this.tip[i].clone().sub(this.joint[i]).normalize(); }
  /** Which way a palm faces in the rest pose. */
  palm(s: 'Left' | 'Right') { const w = this.joint[AT[`${s}Hand`]], f = this.joint[AT[`${s}Middle1`]].clone().sub(w).normalize(); return f.cross(this.joint[AT[`${s}Pinky1`]].clone().sub(this.joint[AT[`${s}Index1`]])).multiplyScalar(s === 'Left' ? -1 : 1).normalize(); }
  /** Turns that take this body's rest pose to the one a motion clip was measured from. */
  private align(id: string, clip: Clip) {
    let a = this.aligned.get(id); if (a) return a;
    a = BONES.map((b, i) => { const d = clip.dir[b[0]], q = Q(); if (d) q.setFromUnitVectors(this.dir(i), V(...d).normalize()); const w = clip.bias[b[0]]; if (w) q.premultiply(new THREE.Quaternion(...w as [number, number, number, number]).normalize());
      const s = /^(Left|Right)(UpLeg|Leg)$/.exec(b[0]); if (s) { const l = s[1] === 'Left' ? 1 : -1, h = this.joint[AT[`${s[1]}UpLeg`]], f = this.joint[AT[`${s[1]}Foot`]], deg = Math.atan2((f.x - h.x) * l, h.y - f.y) * 180 / Math.PI; q.premultiply(turn(Z, l * (deg - THREE.MathUtils.clamp(deg, 2.5, 5)))); } return q; });
    // A clip starts with palms facing the floor; ours face forward, so roll the hand, and the forearm part of the way
    for (const [s, l] of [['Left', 1], ['Right', -1]] as const) { const h = AT[`${s}Hand`], n = this.palm(s).applyQuaternion(a[h]), ax = V(l, 0, 0), roll = Math.atan2(V(0, -1, 0).cross(n).dot(ax), -n.y); a[h].premultiply(Q().setFromAxisAngle(ax, -roll)); a[AT[`${s}ForeArm`]].premultiply(Q().setFromAxisAngle(ax, -roll * 0.4)); a[AT[`${s}Arm`]].premultiply(Q().setFromAxisAngle(ax, -roll * 0.12)); }
    this.aligned.set(id, a); return a;
  }
  /** One moment of a motion clip. */
  sample(id: string, clips: Bin, t: number, out: Pose, ground = true): Pose {
    const c = clips.meta[id] as Clip, data = clips.data as Int16Array, n = c.bones.length, base = c.at / 2, f = THREE.MathUtils.clamp(c.loop ? ((t % c.seconds) + c.seconds) % c.seconds : t, 0, c.seconds) / c.seconds * (c.frames - 1), a = Math.floor(f), b = Math.min(a + 1, c.frames - 1), k = f - a, al = this.align(id, c), q2 = Q(); out.q.forEach((q) => q.identity()); const got = new Set<number>();
    c.bones.forEach((name, j) => { const i = AT[name], r = (fr: number, q: THREE.Quaternion) => q.fromArray(data as unknown as number[], base + (fr * n + j) * 4); r(a, out.q[i]); r(b, q2); out.q[i].slerp(q2, k).normalize().multiply(al[i]); got.add(i); });
    const h = base + c.frames * n * 4, H = this.joint[AT.Hips], g = (q: number) => (data[h + a * 3 + q] * (1 - k) + data[h + b * 3 + q] * k) / 1e4 * H.y; out.hips.set(H.x + g(0), g(1), H.z + g(2)); this.fill(out, got);
    if (ground) { let y = this.grounds.get(id); if (y === undefined) { y = Infinity; const p = blankPose(); for (let i = 0; i <= 24; i++) { this.sample(id, clips, i / 24 * c.seconds, p, false); this.place(p); for (const s of SIDE) y = Math.min(y, this.pos[AT[`${s}Foot`]].y - this.joint[AT[`${s}Foot`]].y, this.pos[AT[`${s}Toe`]].y - this.joint[AT[`${s}Toe`]].y); } this.grounds.set(id, y); } out.hips.y -= y; }
    return out;
  }
  /** Bones a clip doesn't mention follow the one above, or share the turn of two neighbours. */
  fill(p: Pose, given: Set<number>) {
    const q = p.q; BONES.forEach((_, i) => { if (!given.has(i) && PARENT[i] >= 0) q[i].copy(q[PARENT[i]]); });
    q[AT.Neck1].copy(q[AT.Neck]).slerp(q[AT.Head], 0.5); for (const s of SIDE) { q[AT[`${s}Cap`]].copy(q[AT[`${s}Shoulder`]]).slerp(q[AT[`${s}Arm`]], 0.2); q[AT[`${s}Twist`]].copy(q[AT[`${s}ForeArm`]]).slerp(q[AT[`${s}Hand`]], 0.5); }
    return p;
  }
  /** Works out where every joint is, without drawing anything. */
  place(p: Pose) { this.joint.forEach((j, i) => { const r = PARENT[i]; if (r < 0) this.pos[i].copy(p.hips); else this.pos[i].copy(j).sub(this.joint[r]).applyQuaternion(p.q[r]).add(this.pos[r]); }); return this.pos; }
  /** Bends an arm or leg so its end reaches a point. `hint` is which way the elbow or knee sticks out. */
  reach(p: Pose, top: string, mid: string, end: string, to: THREE.Vector3, hint: THREE.Vector3, k = 1) {
    this.place(p); const a = AT[top], b = AT[mid], c = AT[end], A = this.pos[a], l1 = this.joint[b].distanceTo(this.joint[a]), l2 = this.joint[c].distanceTo(this.joint[b]), d = to.clone().sub(A), len = THREE.MathUtils.clamp(d.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.996); d.normalize();
    const cos = (l1 * l1 + len * len - l2 * l2) / (2 * l1 * len), sin = Math.sqrt(Math.max(0, 1 - cos * cos)), side = hint.clone().addScaledVector(d, -hint.dot(d)).normalize(), elbow = A.clone().addScaledVector(d, l1 * cos).addScaledVector(side, l1 * sin), wrist = A.clone().addScaledVector(d, len);
    const aim = (i: number, from: THREE.Vector3, dest: THREE.Vector3) => { const rest = i === a ? this.joint[b].clone().sub(this.joint[a]) : this.joint[c].clone().sub(this.joint[b]), cur = rest.normalize().applyQuaternion(p.q[i]), q = Q().setFromUnitVectors(cur, dest.clone().sub(from).normalize()).multiply(p.q[i]); p.q[i].slerp(q, k); }; aim(a, A, elbow); aim(b, elbow, wrist); return p;
  }
  /** Curls the fingers: 0 flat, 1 a fist. */
  fingers(p: Pose, s: 'Left' | 'Right', curl: number, spread = 0) {
    const l = s === 'Left' ? 1 : -1, hand = p.q[AT[`${s}Hand`]], along = this.joint[AT[`${s}Middle1`]].clone().sub(this.joint[AT[`${s}Hand`]]).normalize(), across = this.joint[AT[`${s}Pinky1`]].clone().sub(this.joint[AT[`${s}Index1`]]).normalize(), palm = this.palm(s);
    FINGERS.forEach((f, i) => { let q = hand.clone(); for (const k of [1, 2, 3]) { const ax = i ? across : along.clone().multiplyScalar(-0.4).add(palm.clone().multiplyScalar(0.6)).normalize(), deg = i ? (k === 1 ? 26 : k === 2 ? 44 : 30) * curl * (0.85 + i * 0.09) : (k === 1 ? 8 : 20) * curl; q = q.multiply(turn(ax, l * deg)); if (k === 1 && i && spread) q.multiply(turn(palm, -l * (i - 2.5) * spread * 4)); p.q[AT[`${s}${f}${k}`]].copy(q); } });
  }
  show(p: Pose) { const inv = Q(); this.bones.forEach((b, i) => { const r = PARENT[i]; if (r < 0) { b.position.copy(p.hips); b.quaternion.copy(p.q[i]); } else b.quaternion.copy(inv.copy(p.q[r]).invert()).multiply(p.q[i]); }); }
}
interface Clip { seconds: number; loop: boolean; frames: number; travel: number[] | null; bones: string[]; dir: Record<string, [number, number, number]>; bias: Record<string, number[]>; at: number }
export const along = { X, Y, Z, turn, V };
