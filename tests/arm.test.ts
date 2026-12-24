// The judge's arm: the hand stays shut round the handle whatever the gavel does, the arm behind it follows, and the wrist gives a little when it lands.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PART, sculptArm, WRIST } from '../src/people/arm';
import { Wielding } from '../src/people/wielding';
import type { Place } from '../src/voxel/place';

const S = sculptArm(), HOME: [number, number, number] = [0.56, 1.9475, -0.645], DT = 1 / 60;
const V = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);
/** Holding a gavel in a room with nothing in it. */
function scene() {
  const gavel = new THREE.Object3D(); gavel.rotation.order = 'YXZ'; const arm = new Wielding(S, gavel, HOME), inside = arm as unknown as { place: Place; U: { uBones: { value: THREE.Vector4[] } } };
  const hold = (k: number) => { gavel.position.set(HOME[0], HOME[1] + k * 0.085, HOME[2]); gavel.rotation.set(k * 0.42, 0, 0); };
  hold(0); inside.place = { kind: 'room', stale: false, room: { lightAt: (_p: unknown, six: THREE.Vector3[]) => six.forEach((v) => v.set(1, 1, 1)) } } as unknown as Place;
  const bone = (n: number) => { const [a, b, c] = inside.U.uBones.value.slice(n * 3, n * 3 + 3); return new THREE.Matrix4().set(a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w, c.x, c.y, c.z, c.w, 0, 0, 0, 1); };
  /** Degrees the wrist is bent from how it lies at rest. */
  const bend = () => { const r = bone(PART.hand).invert().multiply(bone(PART.fore)); return (new THREE.Quaternion().setFromRotationMatrix(r.setPosition(0, 0, 0)).angleTo(new THREE.Quaternion()) * 180) / Math.PI; };
  return { gavel, arm, hold, bone, bend, tick: (dt = DT) => arm.tick(dt) };
}
/** How high the gavel is through a strike, as court.ts moves it. */
const strike = (t: number) => (t < 0.34 ? 1 + 0.55 * (t / 0.34) : t < 0.425 ? 1.55 * (1 - ((t - 0.34) / 0.085) ** 2) : Math.sin(Math.min(1, (t - 0.425) / 0.3) * Math.PI) * 0.1 * (1 - Math.min(1, (t - 0.425) / 0.3)));

describe("the judge's arm", () => {
  it('is fine enough for a close-up, and light enough for a laptop', () => { const h = S.built.hulls[0]; expect(h.index.length / 3).toBeLessThan(90000); expect(h.index.length / 3).toBeGreaterThan(5000); expect(S.built.blocks.byteLength + S.built.bricks.byteLength + S.built.index.byteLength).toBeLessThan(8e6); });
  it('never lets go: the hand is exactly where the gavel is, at any height, tilt or turn', () => {
    const s = scene(); for (const [k, yaw] of [[0, 0], [0.5, 0], [1.55, 0], [1, 0.6], [0.2, -0.8]]) { s.hold(k); s.gavel.rotation.y = yaw; s.tick(); const at = V([0.01, 0.02, -0.03]), g = at.clone().applyMatrix4(s.gavel.matrix); expect(at.applyMatrix4(s.bone(PART.hand)).distanceTo(g)).toBeLessThan(1e-6); }
  });
  it('keeps the wrist in one piece: hand and forearm meet at the same spot through a whole strike', () => {
    const s = scene(); for (let i = 0; i < 90; i++) { s.hold(strike(i * DT)); s.tick(); const a = V(WRIST).applyMatrix4(s.bone(PART.hand)), b = V(WRIST).applyMatrix4(s.bone(PART.fore)); expect(a.distanceTo(b)).toBeLessThan(1e-6); expect(s.bend()).toBeLessThan(40); }
  });
  it('gives at the wrist when it lands, then settles', () => {
    const s = scene(); for (let i = 0; i < 60; i++) { s.hold(1); s.tick(); } let most = 0; for (let i = 0; i <= 120; i++) { const t = i * DT; s.hold(strike(t)); s.tick(); if (t >= 0.425 && t < 0.6) most = Math.max(most, s.bend()); }
    expect(most).toBeGreaterThan(3); expect(most).toBeLessThan(22); for (let i = 0; i < 120; i++) { s.hold(0); s.tick(); } expect(s.bend()).toBeLessThan(0.5);
  });
  it('moves the same however fast the screen is', () => {
    const run = (fps: number) => { const s = scene(), out: number[] = []; for (let i = 0; i <= fps; i++) { s.hold(strike(i / fps)); s.tick(1 / fps); if (i % (fps / 10) === 0) out.push(s.bend()); } return out; }, a = run(60), b = run(120); a.forEach((x, i) => expect(Math.abs(x - b[i])).toBeLessThan(2.5));
  });
  it('survives a hiccup, and stays finite', () => { const s = scene(); s.hold(1.5); s.tick(); s.hold(0); s.tick(2); s.tick(0); s.bone(PART.hem).elements.forEach((v) => expect(Number.isFinite(v)).toBe(true)); });
});
