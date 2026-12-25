// A fish on the end of a line. It hangs from its mouth, flaps from the head down to the tail, goes quiet, and flaps again; it's wet, so it drips and shines.
//
//   const fish = new Fish(world, place, fishLook(`flyby:${day}:catch`));  await fish.ready;
//   await rod.land(reel, fish, 'hand');  rod.free();  fish.lay([x, y, z], yaw);                  // off the hook, and lying in a box or on the boards
//   fish.tick(t, dt);                                                                          // only once nobody's rod has it: a rod ticks the fish on its line
import * as THREE from 'three';
import type { Place } from '../voxel/place';
import type { World } from '../world';
import { Carved } from './carved';
import { JOINTS, KINDS, weightOf, type FishLook } from './fishes';
import { carve } from './studio';

export { fishLook, KINDS as FISHES, type FishKind, type FishLook } from './fishes';
const V = () => new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), DROPS = 48;
export class Fish {
  /** Settles once it has been carved. */ readonly ready: Promise<void>;
  /** Empty, at its mouth, turned as it is: for a camera to follow. */ readonly object = new THREE.Group();
  /** In kilograms, and metres from its snout to the fork of its tail. */ readonly weight: number; readonly long: number; /** What it's called. */ readonly name: string;
  private flesh: Carved | null = null; private gone = false; private place: Place | null = null; private t = 0; private vigour = 0; private phase = 0; private rest = 1.2; private wet = 0; private twist = 0.1; private twistV = 0; private turnTo = V(); private along = new THREE.Vector3(0, -1, 0); private body = new THREE.Matrix4(); private q = new THREE.Quaternion(); private x = V(); private y = V(); private z = V(); private m = new THREE.Matrix4(); private dice: number;
  private drops: THREE.InstancedMesh; private bead: { p: THREE.Vector3; v: THREE.Vector3; life: number; r: number }[] = Array.from({ length: DROPS }, () => ({ p: V(), v: V(), life: 0, r: 0 })); private due = 0; private seenAt = V(); private shown = false; private laid = false;
  constructor(readonly world: World, place: Place, readonly look: FishLook, readonly o: { /** The player asked for less movement: it hangs still and flaps gently. */ calm?: boolean } = {}) {
    this.weight = weightOf(look); this.long = look.long; this.name = KINDS[look.kind].name; this.dice = look.seed + 1; this.object.visible = false;
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xdfeaf0, roughness: 0.04, metalness: 0.35 }), DROPS); this.drops.frustumCulled = false; this.drops.visible = false; this.drops.userData.weather = { shelter: false }; this.drops.name = 'drops'; this.into(place);
    this.ready = carve({ what: 'fish', with: look }).then((s) => { if (this.gone) return; this.flesh = new Carved(s, `a ${this.name}`); if (this.place) this.flesh.into(this.place); this.flesh.object.visible = this.shown; });
  }
  get triangles() { return this.flesh?.triangles ?? [0, 0]; }
  private next() { this.dice = (this.dice * 16807) % 2147483647; return (this.dice % 10000) / 10000; }
  /** Moves it to another place, or out of sight. */
  into(p: Place | null) { this.place = p; this.object.removeFromParent(); this.drops.removeFromParent(); if (p) { p.group.add(this.object, this.drops); } this.flesh?.into(p); this.show(this.shown && !!p); }
  private show(on: boolean) { this.shown = on; this.object.visible = on; if (this.flesh) this.flesh.object.visible = on; if (!on) this.drops.visible = false; }
  /** Out of sight, until it surfaces, hangs or lies somewhere. */
  hide() { this.show(false); }
  /** A burst of flapping: 1 is all it has. */
  leap(k: number) { this.vigour = Math.max(this.vigour, k); this.rest = 0.5 + this.next() * 1.3; }
  /** Comes up out of the water: soaked, and throwing drops. */
  surface(at: THREE.Vector3) { this.show(true); this.wet = 1; this.laid = false; this.seenAt.copy(at); for (let i = 0; i < 34; i++) this.fling(at, 1.9 * (this.o.calm ? 0.5 : 1), true); this.leap(1); }
  private fling(at: THREE.Vector3, hard: number, ring = false) { const b = this.bead.find((d) => d.life <= 0); if (!b) return; const a = this.next() * Math.PI * 2, r = this.next(); b.p.copy(at); if (ring) b.p.add(this.x.set(Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07)); b.v.set(Math.cos(a) * hard * (0.2 + 0.5 * r), ring ? hard * (0.5 + this.next()) : hard * (this.next() - 0.3), Math.sin(a) * hard * (0.2 + 0.5 * r)); b.life = 1.6; b.r = 0.0028 + 0.0042 * this.next() ** 2; }
  /** On a line: where its mouth is, and which way the line pulls away from it. Call every frame while it hangs. */
  hang(at: THREE.Vector3, down: THREE.Vector3, dt: number) {
    if (!this.shown && this.flesh) this.show(true); const h = Math.min(dt, 0.05), calm = this.o.calm; this.laid = false; this.along.lerp(this.z.copy(down).lerp(DOWN, 0.55).normalize(), 1 - Math.exp(-h * 9)); this.z.copy(this.along).normalize();
    // It turns slowly on the line, mostly showing its side to whoever is looking
    const eye = this.world.camera.position; this.twistV += ((-this.twist * 1.4 + (calm ? 0.1 : 0.45) * Math.sin(this.t * 0.9 + this.look.seed) + this.vigour * (calm ? 0 : 5) * Math.sin(this.phase * 0.31)) - this.twistV * 0.9) * h; this.twist = clamp(this.twist + this.twistV * h, -1.2, 1.2);
    this.x.copy(eye).sub(at); this.x.addScaledVector(this.z, -this.x.dot(this.z)); if (this.x.lengthSq() < 1e-6) this.x.set(0, 0, 1); this.x.normalize(); if (this.turnTo.lengthSq() < 1e-6) this.turnTo.copy(this.x); else this.turnTo.lerp(this.x, 1 - Math.exp(-h * 1.5)).normalize(); this.x.copy(this.turnTo).addScaledVector(this.z, -this.turnTo.dot(this.z)).normalize().applyAxisAngle(this.z, 0.12 + this.twist); this.y.crossVectors(this.z, this.x);
    this.body.makeBasis(this.x, this.y, this.z).setPosition(at); this.pose(h);
  }
  /** Lies it down on its side: its mouth at `at`, its tail towards yaw (radians, 0 is +z). It lies there gasping, with a flap now and then. */
  lay(at: [number, number, number] | THREE.Vector3, yaw = 0) { this.laid = true; this.show(true); this.z.set(Math.sin(yaw), 0, Math.cos(yaw)); this.x.copy(UP); this.y.crossVectors(this.z, this.x); this.body.makeBasis(this.x, this.y, this.z); if (at instanceof THREE.Vector3) this.body.setPosition(at); else this.body.setPosition(...at); this.pose(0); }
  /** Once it's off the line. Does nothing while it hangs from a rod, which moves it itself. */
  tick(_t: number, dt: number) { if (this.laid) this.pose(Math.min(dt, 0.05)); }
  private pose(h: number) {
    const F = this.flesh; if (!F) return; const calm = this.o.calm, L = this.long; this.t += h; this.rest -= h; if (this.rest < 0) this.leap(this.laid ? 0.3 + 0.3 * this.next() : 0.55 + 0.45 * this.next()); if (this.rest < 0.4 || this.vigour < 0.05) this.rest = Math.max(this.rest, 0); if (this.vigour < 0.06 && this.rest < 0.05) this.rest = 0.9 + 2.2 * this.next();
    this.vigour *= Math.exp(-h * (calm ? 1.6 : 1.15)); const v = this.vigour * (calm ? 0.3 : 1), quick = (calm ? 7 : 13 + 12 * v) * clamp(0.55 / L, 0.75, 1.6); this.phase += h * quick; const idle = 0.035 * Math.sin(this.t * 1.7);
    // The beat starts behind the head and grows as it runs down to the tail
    const M = this.m.copy(this.body), turn = new THREE.Quaternion(), step = new THREE.Matrix4(), curl = 0.35 * v * Math.sin(this.phase * 0.21 + 1); F.bone(0, M); JOINTS.forEach((j, i) => { const a = (0.1 + 0.11 * i) * v * 1.1 * Math.sin(this.phase - i * 0.95) + idle * (0.3 + 0.25 * i) + curl * 0.17; turn.setFromAxisAngle(UP, a); step.compose(this.y.set(0, 0, j * L), turn, ONE); M.multiply(step).multiply(step.makeTranslation(0, 0, -j * L)); F.bone(i + 1, M); });
    this.object.position.setFromMatrixPosition(this.body); this.object.quaternion.copy(this.q.setFromRotationMatrix(this.body)); F.light(this.z.set(0, 0, L * 0.4).applyMatrix4(this.body));
    // Water runs off the tail, and flies off when it flaps
    this.wet *= Math.exp(-h * 0.16); if (!this.laid && h > 0) { this.due += h * this.wet * (2.5 + 26 * v); while (this.due > 1) { this.due--; this.fling(this.y.set(0, 0, L * (0.55 + 0.6 * this.next())).applyMatrix4(M), 0.25 + 1.5 * v); } }
    let any = false; this.bead.forEach((b, i) => { if (b.life > 0) { b.life -= h; b.v.y -= 9.8 * h; b.p.addScaledVector(b.v, h); if (b.p.y < 0) b.life = 0; else any = true; } this.drops.setMatrixAt(i, step.makeScale(b.life > 0 ? b.r : 0, b.life > 0 ? b.r * (1 + Math.min(1.2, Math.abs(b.v.y) * 0.25)) : 0, b.life > 0 ? b.r : 0).setPosition(b.p)); }); this.drops.visible = any; if (any) this.drops.instanceMatrix.needsUpdate = true; if (h > 0 && this.place) this.place.stale = true;
  }
  dispose() { this.gone = true; this.object.removeFromParent(); this.drops.removeFromParent(); this.drops.geometry.dispose(); (this.drops.material as THREE.Material).dispose(); this.drops.dispose(); this.flesh?.dispose(); }
}
