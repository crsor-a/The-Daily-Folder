// How people move. Nothing is recorded: every step, turn and breath is worked out from where the body is going.
// Feet are put on the floor first and the legs bend to reach them, so nobody ever slides.
import * as THREE from 'three';
import type { Pose } from '../voxel/walkers';
import { MOODS, type Mood } from './mood';
import { B, BONES, PARENT, type Bone, type Bones } from './bones';
import type { Shape } from './body';
import { clamp, mix, noise, smooth, type P3 } from './sdf';
import type { SkinUniforms } from './skin';

export const HANDS = ['sides', 'pockets', 'clasped', 'behind', 'folded', 'hip', 'lapel'] as const;
export type Hands = (typeof HANDS)[number];
type Hold = Hands | 'lap' | 'cane' | 'clutch';
/** How someone carries themselves. Most run 0 to 1. */
export interface Manner { /** Bent forward from the top of the back. */ stoop: number; /** Chest out and chin up; below 0 is slouched. */ proud: number; /** Hips from side to side. */ sway: number; /** Arms swinging: 1 is ordinary. */ swing: number; bounce: number; /** Length of a step, and speed: 1 is ordinary. */ stride: number; pace: number; /** Feet barely leave the floor. */ shuffle: number; /** Feet apart. */ wide: number; hands: Hands; /** Which leg takes the weight: −1 right, 1 left. */ lean: number; /** How much they fidget. */ nerves: number; /** What their face does at rest. */ mood: Mood }
export const EASY: Manner = { stoop: 0, proud: 0, sway: 0.25, swing: 1, bounce: 0.3, stride: 1, pace: 1, shuffle: 0, wide: 0, hands: 'sides', lean: 0.4, nerves: 0.3, mood: 'composed' };

const V = (a: P3) => new THREE.Vector3(...a), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const chase = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
/** The turn that takes one direction (and which way its bend points) to another. */
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), va = new THREE.Vector3(), vb = new THREE.Vector3();
function basis(m: THREE.Matrix4, d: THREE.Vector3, hint: THREE.Vector3) { const z = va.copy(d).normalize(), x = vb.crossVectors(hint, z).normalize(), y = z.clone().cross(x); return m.makeBasis(x.clone(), y, z.clone()); }
const turn = (out: THREE.Quaternion, d0: THREE.Vector3, h0: THREE.Vector3, d1: THREE.Vector3, h1: THREE.Vector3) => { basis(m1, d1, h1); basis(m2, d0, h0).transpose(); return out.setFromRotationMatrix(m1.multiply(m2)); };
/** Two bones reaching for a point: gives the middle joint. */
function reach(a: THREE.Vector3, c: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 { const d = c.clone().sub(a), L = clamp(d.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.9995); d.normalize(); c.copy(a).addScaledVector(d, L); const k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return out.copy(a).addScaledVector(d, k).addScaledVector(p, h); }

export interface Build { /** Half the width of everything they wear at the hips, for the arms to clear. */ girth: number; /** How far their front and back stick out at the waist. */ front: number; back: number; /** What they carry in their right hand. */ /** A long narrow skirt: small steps. */ tight?: boolean; bag?: string; /** From its handle to its base. */ bagTall?: number; /** Their arms are under a cape. */ cape?: boolean}
const STANCE = 0.61, HEEL = 0.075;
export class Puppet {
  readonly step: number; private small: number; private q = Object.fromEntries(BONES.map((b) => [b, new THREE.Quaternion()])) as Record<Bone, THREE.Quaternion>; private p = Object.fromEntries(BONES.map((b) => [b, new THREE.Vector3()])) as Record<Bone, THREE.Vector3>; private rest: Record<Bone, THREE.Vector3>;
  private t: number; private walk = 0; private sit = 0; private smile = 0; private talk = 0; private open = 0; private yaw = 0; private pitch = 0; private ex = 0; private ey = 0; private blink = 0; private nextBlink: number; private glance = { x: 0, y: 0, until: 0 }; private stride = 0; private out: number; private busy = 0; private first = true;
  constructor(private b: Bones, private s: Shape, private m: Manner, private o: Build, seed = 0) { this.rest = Object.fromEntries(BONES.map((n) => [n, V(b.at[n])])) as Record<Bone, THREE.Vector3>; this.t = (seed % 97) * 1.7; this.out = Math.atan2(b.at.foreL[0] - b.at.armL[0], b.at.armL[1] - b.at.foreL[1]); this.nextBlink = this.t + 1 + (seed % 5); const leg = b.at.thighL[1] - b.at.footL[1]; const free = o.tight ? 0.7 : 1; this.small = Math.min(1.2, (m.stride * free) ** 2); this.step = 1.6 * leg * m.stride * free * (s.heel > 0.05 ? 0.9 : 1) * (s.age > 70 ? 0.88 : 1) * (o.bag === 'cane' ? 0.85 : 1); }

  /** One foot, f of the way through its own step: where the ankle is, and how the foot tips (above 0 is heel up). */
  private foot(f: number, up: number): { z: number; y: number; tip: number; on: boolean } {
    const S = this.step, z0 = S * 0.25, z1 = S * (0.25 - STANCE), sh = 1 - this.m.shuffle * 0.7;
    if (f < STANCE) { const u = f / STANCE; return { z: z0 - S * f, y: 0, tip: u < 0.14 ? -0.3 * sh * (1 - smooth(0, 0.14, u)) : 0.85 * sh * smooth(0.62, 1, u) ** 1.4, on: true }; }
    const u = (f - STANCE) / (1 - STANCE), e = u * u * (3 - 2 * u) * 0.75 + u * 0.25; return { z: mix(z1, z0, e), y: (0.052 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.3 + 0.018 * Math.sin(Math.PI * u)) * sh * up, tip: mix(0.85 * sh, -0.3 * sh, smooth(0.05, 0.92, u)), on: false };
  }
  update(pose: Pose, where: THREE.Object3D, dt: number, U: SkinUniforms) {
    dt = Math.min(dt, 0.1); const { q, p, rest: r, m, s, b, o } = this, T = (this.t += dt), H = s.height, L = s.heel, snap = this.first; this.first = false; const go = (a: number, c: number, k: number) => (snap ? c : chase(a, c, k, dt));
    this.walk = go(this.walk, pose.gait === 'walk' ? 1 : 0, pose.gait === 'walk' ? 7 : 6); this.sit = snap ? (pose.gait === 'sit' ? 1 : 0) : clamp(this.sit + (pose.gait === 'sit' ? dt : -dt) / 0.95); this.smile = go(this.smile, pose.smile, 5); this.talk = go(this.talk, pose.talk, 9); if (pose.gait === 'walk') this.stride = pose.stride;
    const w = this.walk * (1 - this.sit), sit = this.sit * this.sit * (3 - 2 * this.sit), idle = (1 - w) * (1 - sit), ph = this.stride, a = ph * Math.PI * 2, sw = m.sway, sl = Math.sin(a), breath = Math.sin(T * 1.35);

    // Hips: they drop, roll and turn with each step
    const lean = m.lean * idle, drift = noise(T * 0.22, 3, 1) * (0.4 + m.nerves), hip = p.hips.copy(r.hips), legL = r.thighL.y - r.footL.y; hip.x += lean * 0.026 * H * 0.6 + drift * 0.006 * idle + Math.cos(a) * -(0.008 + 0.012 * sw) * w; hip.y += w * (-0.027 * this.small + (0.017 + 0.006 * m.bounce) * this.small * -Math.cos(a * 2 - 0.69)) - Math.abs(lean) * 0.007 * H - m.stoop * 0.012 * H * (1 - sit);
    const seat = 0.46 + 0.05 * H + 0.012 * Math.max(0, s.weight), hy = seat + (r.hips.y - r.thighL.y); hip.y = mix(hip.y, hy, sit); hip.z = mix(hip.z - 0.02 * m.stoop, -0.075, sit) - Math.sin(Math.PI * this.sit) * 0.06;
    const e = new THREE.Euler(), roll = (sl * (0.035 + 0.055 * sw) * w + lean * 0.05 * (0.6 + sw)) * 1, hipTurn = Math.cos(a) * (0.08 + 0.05 * sw) * w; q.hips.setFromEuler(e.set(-0.06 * sit, hipTurn, -roll));
    // The back: a curve for the old, a lift for the proud, and a bow as they sit down
    const bow = Math.sin(Math.PI * this.sit) * 0.42, up = 1 - 0.9 * Math.min(1, Math.abs(this.twist) / 0.6), st = m.stoop * up, pr = m.proud * up, k = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(e.set(x, y, z));
    // Where they are looking
    let gy = 0, gp = 0; const eye = V([0, b.at.head[1] + 0.045 * (H / 1.7), 0.08]), look = pose.gaze ? where.worldToLocal(pose.gaze.clone()) : null; if (look) { eye.y += hip.y - r.hips.y; const dx = look.x - eye.x, dz = look.z - eye.z + 0.08; gy = Math.atan2(dx, dz); gp = Math.atan2(look.y - eye.y, Math.hypot(dx, dz)); if (Math.abs(gy) > (sit > 0.5 ? 2.1 : 1.9)) { gy = Math.sign(gy) * 0.5; gp = 0; } }
    else { if (T > this.glance.until) { const n = (v: number) => noise(T * 3.1, v, 7); this.glance = { x: n(1) * (0.35 + 0.3 * m.nerves), y: n(5) * 0.1 - 0.03, until: T + 1.6 + 3 * Math.abs(n(9)) }; } gy = this.glance.x * (1 - 0.7 * w); gp = this.glance.y; }
    const far = sit * clamp(Math.abs(gy) - 1.1, 0, 0.9) * Math.sign(gy); this.twist = go(this.twist, far, 4); gy = clamp(gy - far, -1.25, 1.25);   // sitting down, they turn from the waist to look behind them, and sit up to do it: a stoop turned sideways looks like falling over
    gp = clamp(gp, -0.55, 0.45); this.yaw = go(this.yaw, clamp(gy * 0.86, -1.1, 1.1), 5); this.pitch = go(this.pitch, gp * 0.8, 5); this.ex = go(this.ex, clamp((gy - this.yaw) / 0.45, -1, 1), 22); this.ey = go(this.ey, clamp((gp - this.pitch) / 0.35, -1, 1), 22);
    const M0 = MOODS[m.mood], nod = this.talk * (noise(T * 2.3, 11, 0) * 0.055) - M0.chin, tilt = M0.tilt * (1 - w) + noise(T * 0.35, 21, 0) * 0.026 + this.talk * noise(T * 1.7, 31, 0) * 0.05, yw = this.yaw, pt = this.pitch;
    const bend: Partial<Record<Bone, THREE.Quaternion>> = {
      belly: k(0.05 * st + 0.03 * w - 0.03 * pr + bow * 0.5 + 0.04 * sit, yw * 0.07 + this.twist * 0.45 - hipTurn * 0.9, roll * 0.75 * up), chest: k(0.3 * st - 0.07 * pr + bow * 0.5 + 0.006 * breath + (s.age > 60 ? 0.03 : 0), yw * 0.11 + this.twist * 0.55 - hipTurn * 0.8 * m.swing, (roll * 0.45 - lean * 0.012) * up), neck: k(0.24 * st + 0.02 - 0.02 * pr - bow * 0.3 - pt * 0.3, yw * 0.34, tilt * 0.4), head: k(-0.5 * st - bow * 0.35 + 0.02 * pr * -1 - pt * 0.7 + nod, yw * 0.48, tilt - roll * 0.25),
      jaw: k(this.open * 0.09, 0, 0),
    };
    const put = (n: Bone, l?: THREE.Quaternion) => { const f = PARENT[n]!; q[n].copy(q[f]); if (l) q[n].multiply(l); p[n].copy(r[n]).sub(r[f]).applyQuaternion(q[f]).add(p[f]); };
    for (const n of ['belly', 'chest', 'neck', 'head', 'jaw'] as const) put(n, bend[n]); for (const n of ['clavL', 'clavR'] as const) put(n, k(0, 0, (n === 'clavL' ? 1 : -1) * (0.012 * breath - 0.02 * pr + 0.05 * st)));

    // Legs
    const hh = new THREE.Quaternion(); for (const [side, thigh, shin, foot, toes] of [[1, 'thighL', 'shinL', 'footL', 'toesL'], [-1, 'thighR', 'shinR', 'footR', 'toesR']] as const) {
      put(thigh); const f = this.foot((ph + (side > 0 ? 0 : 0.5)) % 1, 1), free = side * m.lean < 0 ? 1 : 0, ax = side * b.ankle * (1 - 0.18 * w * (1 - m.wide)) + side * (0.02 * m.wide * H + 0.018 * free * idle), az = r[foot].z + 0.045 * H * free * idle * Math.abs(m.lean), an = new THREE.Vector3(ax, r[foot].y + f.y * w, mix(az, r[foot].z + f.z, w)), tip = f.tip * w * (L > 0.05 ? 0.55 : 1);
      // rolling over the ball of the foot, or back onto the heel
      if (tip > 0) { const d = r[toes].clone().sub(r[foot]), c = Math.cos(tip), n = Math.sin(tip); an.z += d.z - (d.z * c - -d.y * n); an.y += d.y - (d.y * c - d.z * n) - (f.on ? 0 : 0); } else if (tip < 0) { an.y += HEEL * 0.55 * Math.sin(-tip); }
      const kneeZ = -0.075 + (r.thighL.y - r.shinL.y) * 0.98, sx = side * (0.075 * H * 0.6 + 0.03 + 0.03 * m.wide + 0.02 * Math.max(0, s.weight)), sf = new THREE.Vector3(sx * (s.frame > 0.5 ? 1.15 : 0.7), r[foot].y, kneeZ + 0.03 + (free ? 0.07 : -0.02)); an.lerp(sf, sit); if (sit > 0 && sit < 1) an.z = mix(az, sf.z, smooth(0, 0.5, sit));
      const hipAt = p[thigh], pole = new THREE.Vector3(side * (0.1 + 0.16 * m.wide + (s.frame > 0.5 ? 0.06 : 0)) * (1 - 0.6 * w), 0.25 * sit, 1), l1 = r[shin].distanceTo(r[thigh]), l2 = r[foot].distanceTo(r[shin]); reach(hipAt, an, l1, l2, pole, p[shin]); p[foot].copy(an);
      const d0 = r[shin].clone().sub(r[thigh]), d1 = r[foot].clone().sub(r[shin]); turn(q[thigh], d0, Z, p[shin].clone().sub(hipAt), pole); turn(q[shin], d1, Z, an.clone().sub(p[shin]), pole); q[foot].setFromAxisAngle(X, tip).premultiply(hh.setFromAxisAngle(Y, side * (0.1 + 0.1 * m.wide) * (1 - 0.6 * w))); q[toes].copy(q[foot]); if (tip > 0) q[toes].multiply(hh.setFromAxisAngle(X, -tip * (f.on ? 1 : 0.4))); p[toes].copy(r[toes]).sub(r[foot]).applyQuaternion(q[foot]).add(p[foot]);
    }
    void legL;

    // Arms: swinging, or resting somewhere
    const uL = r.foreL.distanceTo(r.armL), fL = r.handL.distanceTo(r.foreL), cq = q.chest, chestAt = (v: THREE.Vector3) => v.sub(r.chest).applyQuaternion(cq).add(p.chest), carry = o.bag && o.bag !== 'cane' && o.bag !== 'clutch';
    for (const [side, arm, fore, hand, fing, clav] of [[1, 'armL', 'foreL', 'handL', 'fingL', 'clavL'], [-1, 'armR', 'foreR', 'handR', 'fingR', 'clavR']] as const) {
      put(arm); const S = r[arm].x * side, out = Math.asin(clamp((o.girth + 0.03 - S) / (uL + fL * 0.9), 0.05, 0.5)), right = side < 0, sv = Math.cos(a + (right ? Math.PI : 0) + 0.25), amp = m.swing * (right && carry ? 0.35 : 1) * (o.cape ? 0.3 : 1);
      const pitch = (0.3 * -sv * amp - 0.05) * -1 * w + 0.03 * idle, el = 0.16 + 0.05 * st + w * (0.08 + 0.2 * amp * Math.max(0, -sv)) + 0.05 * noise(T * 0.3, side, 4) * m.nerves, base = q[clav].clone().slerp(q.hips, 0.35 * (1 - sit)); q[arm].copy(base).multiply(k(pitch, 0, 0)).multiply(hh.setFromAxisAngle(Z, -side * (this.out - out))); q[fore].copy(q[arm]).multiply(k(-el, side * -0.1, side * -0.04)); q[hand].copy(q[fore]).multiply(hh.setFromAxisAngle(this.along(side), side * 0.55)).multiply(k(0.02, 0, side * -0.03));
      let how: Hold = m.hands, amt = 1 - smooth(0.05, 0.5, w) * (m.hands === 'pockets' || m.hands === 'behind' || m.hands === 'lapel' ? 0 : 1), grip = 0.25; if (right && (carry || o.bag === 'clutch')) { how = o.bag === 'clutch' ? 'clutch' : 'sides'; amt = o.bag === 'clutch' ? 1 : 0; grip = o.bag === 'clutch' ? 0.45 : 1.25; } if (right && o.bag === 'cane') { how = 'cane'; amt = 1; grip = 1.1; } if (!right && (o.bag && (how === 'clasped' || how === 'folded' || how === 'behind'))) { how = 'sides'; } if (o.cape && how !== 'cane') how = 'sides'; if (how === 'hip' && right) how = 'sides';
      const go2 = (kind: Hold, amount: number) => {
        if (kind === 'sides' || amount < 0.003) return; const B0 = b.at, waist = (B0.belly[1] + B0.hips[1]) / 2, c = (x: number, y: number, z: number) => chestAt(new THREE.Vector3(x * side, y, z)); let to: THREE.Vector3, pole = new THREE.Vector3(side * 0.7, -0.25, -1), palm: THREE.Quaternion | null = null, curl = grip;
        if (kind === 'clasped') { to = c(0.055, B0.hips[1] + 0.015 * H, o.front + 0.055); pole.set(side * 1, -0.2, -0.75); curl = 0.35; } else if (kind === 'behind') { to = c(0.045, B0.hips[1] + 0.02 * H, -o.back - 0.045); pole.set(side * 0.75, -0.1, -1); curl = 0.3; } else if (kind === 'folded') { to = c(-0.085 + (right ? 0.02 : 0), B0.chest[1] + (right ? 0.012 : -0.022) * H, o.front + (right ? 0.085 : 0.045)); pole.set(side * 1, -0.75, 0.1); curl = 0.25; } else if (kind === 'hip') { to = c(o.girth + 0.012, waist + 0.012 * H, 0.0); pole.set(side * 1, 0.1, -0.45); curl = 0.5; } else if (kind === 'pockets') { to = c(o.girth - 0.03, B0.hips[1] - 0.02 * H, 0.02); pole.set(side * 0.8, -0.1, -1); curl = 0.5; } else if (kind === 'lapel') { to = right ? c(o.girth, B0.hips[1], 0.04) : c(0.075, B0.chest[1] - 0.01 * H, o.front + 0.05); pole.set(side * 1, -0.5, -0.3); curl = 0.7; if (right) return; } else if (kind === 'clutch') { to = c(0.12, waist + 0.03 * H, o.front + 0.085); pole.set(side * 0.9, -0.3, -0.8); } else if (kind === 'cane') { const f = this.foot(ph, 0.8), z = mix(0.13, r.footL.z + f.z * 0.92 + 0.1, w), y = f.y * w * 0.8; to = new THREE.Vector3(-(o.girth + 0.075), b.at.bag[1] + y + 0.012, 0.12 + z * 0.22); this.cane.set(to.x - 0.01, y, z); pole.set(side * 0.5, 0, -1); } else { to = new THREE.Vector3(side * 0.085, p.thighL.y + 0.05 * H + 0.03, p.hips.z + 0.27); pole.set(side * 0.8, -0.4, -0.7); curl = 0.3; }
        if (kind === 'lap' && this.twist) { to.sub(p.hips).applyAxisAngle(Y, this.twist * 0.8).add(p.hips); to.y += 0.02 * Math.abs(this.twist); }   // hands stay in front of the chest
        pole.applyQuaternion(cq); const at = p[arm], el2 = new THREE.Vector3(); reach(at, to, uL, fL, pole, el2); const bent = new THREE.Vector3(0, 0, -1), qa = turn(new THREE.Quaternion(), r[fore].clone().sub(r[arm]), bent, el2.clone().sub(at), pole), qf = turn(new THREE.Quaternion(), r[hand].clone().sub(r[fore]), bent, to.clone().sub(el2), pole); q[arm].slerp(qa, amount); q[fore].slerp(qf, amount); const qh = q[fore].clone(); if (kind === 'clasped' || kind === 'lap') qh.multiply(k(-0.15, 0, side * 0.25)); else if (kind === 'hip') qh.multiply(k(0.2, 0, side * -0.7)); else if (kind === 'cane') qh.multiply(k(-0.35, 0, 0)); q[hand].slerp(palm ?? qh, amount); grip = mix(grip, curl, amount);
      };
      go2(how, amt * (1 - (how === 'cane' ? sit : sit))); go2('lap', sit); const near = (n: Bone, f: Bone) => p[n].copy(r[n]).sub(r[f]).applyQuaternion(q[f]).add(p[f]); near(fore, arm); near(hand, fore); near(fing, hand); if (right && this.talk > 0.05) grip *= 1 - 0.3 * this.talk; q[fing].copy(q[hand]).multiply(hh.setFromAxisAngle(this.bendAxis(side), grip * (1 + 0.15 * noise(T * 0.4, side, 9) * m.nerves)));
    }

    // Whatever they carry hangs from the hand, or waits on the floor
    if (o.bag) {
      const g = this.gripAt.set(0, 0, 0).copy(r.fingR).lerp(V(b.tip.handR), 0.2).sub(r.fingR).applyQuaternion(q.fingR).add(p.fingR), bagP = p.bag.copy(g); q.bag.identity(); if (o.bag === 'cane') { const d = g.clone().sub(this.cane); q.bag.setFromUnitVectors(Y, d.normalize()); if (sit > 0.5) p.bag.y = -50; } else if (o.bag === 'clutch') { q.bag.copy(q.chest).multiply(k(0, Math.PI / 2 - 0.25, 0)); bagP.y += 0.04; bagP.addScaledVector(Z.clone().applyQuaternion(q.chest), 0.012); } else q.bag.setFromEuler(e.set(0.12 * Math.sin(a - 0.6) * w, -0.12, 0)); if (o.bag === 'clutch' && sit > 0.5) p.bag.y = -50; else if (sit > 0 && o.bag !== 'cane') bagP.lerp(new THREE.Vector3(-0.36, (o.bagTall ?? 0.3) + 0.004, 0.02), sit);
    }
    // Into the shader: three rows for each bone
    const R = U.uBones.value, M = m1; for (const n of BONES) { const i = B[n] * 3, c = r[n], w2 = p[n]; M.makeRotationFromQuaternion(q[n]); const E = M.elements; for (let j = 0; j < 3; j++) R[i + j].set(E[j], E[4 + j], E[8 + j], w2.getComponent(j) - E[j] * c.x - E[4 + j] * c.y - E[8 + j] * c.z); }

    // The face
    if (T > this.nextBlink) { this.blink = 1; this.nextBlink = T + 1.8 + 4 * Math.abs(noise(T * 7, 2, 2)); } if (pose.still) this.blink = 0; this.blink = Math.max(0, this.blink - dt / 0.17); const shut = Math.sin(Math.PI * Math.min(1, this.blink)) ** 0.6 * (this.blink > 0 ? 1 : 0), F = U.uFace.value, lid = clamp(1 - shut) * clamp(1 - 0.3 * M0.lids - 0.05 * this.smile, 0, 1.12);
    const beat = Math.max(0, noise(T * 7.5, 41, 0) * 0.9 + 0.35) * smooth(-0.5, 0.1, noise(T * 1.6, 43, 0)); this.open = go(this.open, this.talk * beat, 24); this.busy = go(this.busy, this.talk * noise(T * 1.1, 51, 0), 6); F[6].set(this.ex, this.ey, lid, lid); F[7].set(this.open, M0.mouth * (1 - this.smile) + this.smile, M0.brow * (1 - 0.6 * this.smile), M0.lift + 0.18 * this.smile + 0.4 * this.busy); F[9].x = M0.under * (1 - this.smile) + 0.55 * this.smile; F[9].y = M0.side * (1 - 0.5 * this.smile); F[9].z = M0.quirk;
  }
  private twist = 0; private cane = new THREE.Vector3(); private gripAt = new THREE.Vector3(); private axes: Partial<Record<number, THREE.Vector3>> = {};
  private limbs: Partial<Record<number, THREE.Vector3>> = {}; private along(side: number) { return (this.limbs[side] ??= (side > 0 ? this.rest.handL.clone().sub(this.rest.foreL) : this.rest.handR.clone().sub(this.rest.foreR)).normalize()); }
  /** Fingers fold towards the palm. */
  private bendAxis(side: number): THREE.Vector3 { return (this.axes[side] ??= (() => { const d = V(side > 0 ? this.b.tip.handL : this.b.tip.handR).sub(side > 0 ? this.rest.handL : this.rest.handR).normalize(), palm = new THREE.Vector3(-side, 0, 0); return d.clone().cross(palm.addScaledVector(d, -palm.dot(d)).normalize()).normalize(); })()); }
}
