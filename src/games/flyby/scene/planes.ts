// The aeroplanes over Lake Willow: the fifteen that tow a banner, the swarm they first arrive in, and the one that turns back.
//
//   const air = new Airfield(world, { base: `${import.meta.env.BASE_URL}flyby/`, seed: `flyby:${day}`, calm }); await air.ready;
//   const t = air.tow(3, { lines: ['FOR LAKE WILLOW'] }, eye);     // eye: where your eyes are on the dock. Nothing else has to be placed
//   every frame: air.tick(t, dt); towed.tick(t, dt);               // towed.gaze is a good place to look; towed.middle is the middle of the cloth
//   when towed.gone: towed.dispose();
//   await air.swarm(reel, 14);  await air.turnBack(reel, 12);      // both are over the dock at (0, 0), and both can be skipped. Look at air.gaze during either
//
// The swarm. Forty-five of them (thirty, higher and slower, under reduced motion) come from behind you, low, and away over the lake, climbing over the mountains. The first is alone, low and very loud; then all of them at once; then the stragglers.
// The promise is kept after `seconds`, when the last has gone over: what's left of them carries on shrinking into the distance by itself for another ten seconds, and their trails hang there for about a minute, drifting on the wind.
// Every path is worked out from the time alone (`flights`), so a skipped swarm leaves an empty sky with the smoke it would have left. `air.loud` is how much engine is overhead, 0 to 1, and `air.pan` where, −1 left to 1 right.
//
// How a banner goes by. The aeroplane comes in over the trees on your right, and flies a long bend round you about 94 m away, so the cloth is always side-on to you and every letter is the same size.
// It does 13 m/s. `age` counts from when the first letter comes into the picture of somebody already looking at the aeroplane; a second later the whole message is in view, and stays there for the full fifteen
// (tests/flyby-machines.test.ts flies every length of banner past to be sure). Then it opens its throttle and climbs away to the left. `leave()` does that sooner.
//
// planes.bin holds nine kinds. Each kind is one draw however many are flying: a close model with ailerons, elevators and a rudder that move, and a plainer one for anything past about 100 m.
import * as THREE from 'three';
import type { World } from '../../../world';
import type { Reel } from '../../../voxel/film';
import { blockMaterial } from '../../../voxel/material';
import { loadRoom, type Room } from '../../../voxel/room';
import { seeded } from '../../tickets';
import { AHEAD, Banner, designs, PAST, type BannerJob } from './banner';
import { ACROSS, liveries, paintLivery, TILE, TILE_H, type Livery } from './livery';
import { DOCK, EYE } from './layout';
import { SMOKE, SOOT, Trails, VAPOUR, type Lot, type Trail } from './trails';

export type { BannerJob };
interface Kind { props: number[][]; lamps: { tip: number[]; tail: number[]; front: number[] }; hinges: Record<string, number[]>; block: number; smoke: number[]; hook: number[] }
export const KINDS = ['biplane', 'bush', 'floats', 'duster', 'twin', 'racer', 'ultra', 'boat', 'tri'];
export const FLEET = 45, BANNERS = 15;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, UP = V(0, 1, 0);

/** One aeroplane in the air, wherever it is and whatever it's doing. */
export interface Craft { kind: string; tile: number; at: THREE.Vector3; turn: THREE.Quaternion; /** −1 to 1. */ roll: number; pitch: number; yaw: number; /** 0 to 1. */ power: number; /** Its own number, for anything that shouldn't happen to them all at once. */ own: number; shown: boolean }

/** Tonight's forty-five: what kind each is and how it's painted. The first fifteen tow the banners, and no kind comes twice running. */
export function fleet(seed: string): { kind: string; livery: Livery }[] {
  const r = seeded(`${seed}:fleet`), paint = liveries(seed, FLEET), out: string[] = []; let deck: string[] = [];
  while (out.length < FLEET) { if (!deck.length) deck = [...KINDS]; const ok = deck.filter((k) => k !== out[out.length - 1]), k = (ok.length ? ok : deck)[Math.floor(r() * (ok.length || deck.length))]; deck.splice(deck.indexOf(k), 1); out.push(k); }
  return out.map((kind, i) => ({ kind, livery: paint[i] }));
}

// ————— the way it flies —————
export const SPEED = 13, NEAR = 92, MIDDLE = 24, ROPE = 17;
const BEND = 1 / 130, FROM = 420;
/** The line a towing aeroplane follows, a point every metre, laid just ahead of it as it goes. Distances are measured from the point nearest you: minus on the way in from the right, plus going off to the left. */
export class Course {
  readonly p: number[] = []; private x: number; private y: number; private z: number; private h: number; private k: number; private climb = 0; private n = 0; private off = -1;
  constructor(eye: THREE.Vector3, private seed = 0) {
    // Backwards from the nearest point to where it comes in, so that point is exactly where it should be
    let x = eye.x, z = eye.z - NEAR, h = 0; const back: number[][] = []; for (let s = 0; s < FROM; s++) { back.push([x, z, h]); const k = this.bend(-s); h += k; x += Math.cos(h - k / 2); z += Math.sin(h - k / 2); }
    [this.x, this.z, this.h] = back[back.length - 1]; this.y = this.height(-FROM); this.k = 0;
    for (let i = back.length - 1; i >= 0; i--) { const s = -i; this.p.push(back[i][0], this.height(s) + this.sway(s), back[i][1]); } this.n = back.length; [this.x, this.z, this.h] = back[0]; this.y = this.height(0); this.k = this.bend(0);
  }
  private bend(s: number) { return BEND * smooth(-215, -150, s) * (1 - 0.55 * smooth(45, 120, s)); }
  private height(s: number) { return MIDDLE + 40 * smooth(-125, -FROM, s); }
  private sway(s: number) { return 0.5 * Math.sin(s * 0.043 + this.seed) + 0.22 * Math.sin(s * 0.097 + this.seed * 2.3); }
  /** From here on it's leaving: it straightens, turns away from you and climbs. */
  leave() { if (this.off < 0) this.off = this.n; }
  private lay() {
    const s = this.n - FROM + 1, gone = this.off < 0 ? 0 : this.n - this.off, k = this.off < 0 ? this.bend(s) : -BEND * 0.8 * smooth(30, 120, gone) * (1 - smooth(230, 330, gone)); this.k += (k - this.k) * 0.06; this.climb += ((this.off < 0 ? 0 : 0.19 * smooth(0, 110, gone)) - this.climb) * 0.05;
    this.h -= this.k; this.x -= Math.cos(this.h + this.k / 2); this.z -= Math.sin(this.h + this.k / 2); this.y += this.climb; this.p.push(this.x, this.y + this.sway(s), this.z); this.n++;
  }
  /** Where it is s metres along. */
  at(s: number, to: { x: number; y: number; z: number }) { const f = Math.max(0, s + FROM - 1), i = Math.floor(f), t = f - i; while (this.n < i + 2) this.lay(); const p = this.p, j = i * 3; to.x = p[j] + (p[j + 3] - p[j]) * t; to.y = p[j + 1] + (p[j + 4] - p[j + 1]) * t; to.z = p[j + 2] + (p[j + 5] - p[j + 2]) * t; return to; }
}
/** How far along the aeroplane is when `age` is 0: its first letter is just coming into a picture 74° wide that has already turned `EARLY` degrees towards it. */
const EARLY = 16, SIDE = 36.9, NOSE_ = 1.4;
/** Metres a second at each moment: it comes in briskly and settles. */
const pacing = (age: number) => SPEED + 9 * (1 - smooth(-0.5, 2.6, age));
export function entry(course: Course, eye: THREE.Vector3): number { const q = V(); for (let s = -FROM + 60; s < 0; s += 0.25) { course.at(s, q); if ((Math.atan2(q.x - eye.x, -(q.z - eye.z)) * 180) / Math.PI < SIDE + EARLY && q.z < eye.z) return s; } return -120; }

/** How a banner goes by, with nothing drawn: where the aeroplane and its cloth are at each moment, and where to look. No graphics, so a test can fly it. */
export class Pass {
  /** Seconds since the first letter came into the picture. Negative before that. */ age = -7.5; readonly middle = V(); readonly gaze = V(); /** Metres along the course: the aeroplane, and its speed. */ s: number; v = SPEED; /** Seconds since it opened its throttle, or −1. */ going = -1; gone = false; readonly course: Course; private eye: THREE.Vector3; private a = V();
  /** long: the cloth. lead: from the aeroplane back to the cloth's pole. */
  constructor(eye: THREE.Vector3, readonly long: number, readonly lead: number, n = 0) { this.eye = eye.clone(); this.course = new Course(eye, n * 1.7); this.s = entry(this.course, eye) + lead + NOSE_; for (let a = this.age; a < -0.005; a += 0.01) this.s -= pacing(a + 0.005) * 0.01; this.v = pacing(this.age); this.look(); }
  tick(dt: number) { this.age += dt; if (this.going < 0 && this.age > 16.6) this.leave(); if (this.going >= 0) { this.going += dt; this.v += (30 - this.v) * (1 - Math.exp(-dt * 0.3)); if (this.going > 24 || this.middle.distanceTo(this.eye) > 620) this.gone = true; } else this.v = pacing(this.age); this.s += this.v * dt; this.look(); }
  leave() { if (this.going < 0) { this.going = 0; this.course.leave(); } }
  /** The line the cloth hangs on, m metres back from its pole. */
  line(m: number, to: { x: number; y: number; z: number }) { return this.course.at(this.s - this.lead - m, to); }
  /** Where to look: a little to the right, where the aeroplane will appear; still, until the first letter crosses the edge of the picture; then quickly round to the middle of the message, and along with it. */
  private look() {
    this.line(this.long / 2, this.middle); this.line(NOSE_, this.a); const eye = this.eye, rad = Math.PI / 180, w = smooth(-4.5, -1.2, this.age), q = smooth(0, 1.12, this.age), yaw = (p: THREE.Vector3) => Math.atan2(p.x - eye.x, -(p.z - eye.z)), end = this.going >= 0 ? smooth(1.5, 6, this.going) : 0, low = MIDDLE - eye.y;
    let g = EARLY * rad * w; if (this.age < 0 && this.a.z < eye.z) g = Math.min(g, yaw(this.a) - SIDE * rad); g += (yaw(this.middle) - g) * q; g *= 1 - end; this.gaze.set(eye.x + Math.sin(g) * NEAR, eye.y + low * (0.35 + 0.65 * q) * (1 - 0.6 * end), eye.z - Math.cos(g) * NEAR);
  }
}

export class Towed {
  /** The aeroplane itself, for its sound: where it is, and how hard it's working (0 to 1). */ readonly craft: Craft;
  readonly banner: Banner; readonly long: number; readonly pass: Pass;
  private b = V(); private c = V(); private hook = V(); private dead = false;
  constructor(private air: Airfield, readonly n: number, readonly design: string, job: BannerJob, eye: THREE.Vector3) {
    this.craft = air.craft(n); this.craft.shown = true; this.banner = new Banner(air.world, { job, design, seed: `${air.seed}:${n}`, calm: air.calm }); this.long = this.banner.size.long;
    this.pass = new Pass(eye, this.long, ROPE + (air.kind(this.craft.kind)?.hook[2] ?? -3.5) * -1 + 4, n); air.world.add(this.banner.group); air.towing.add(this); this.place(0);
  }
  /** Seconds since the first letter came into the picture. Negative before that. */ get age() { return this.pass.age; }
  /** The middle of the cloth. */ get middle() { return this.pass.middle; }
  /** A good place to look: the aeroplane as it comes in, then the middle of the cloth, turned to gently. */ get gaze() { return this.pass.gaze; }
  /** Out of sight, and ready for dispose(). */ get gone() { return this.dead || this.pass.gone; }
  tick(t: number, dt: number) { if (this.dead) return; const k = Math.min(dt, 0.1); this.pass.tick(k); this.place(k); this.banner.tick(t, k); }
  /** Opens the throttle and clears off. */
  leave() { this.pass.leave(); }
  private place(dt: number) {
    const c = this.craft, P = this.pass, { b, c: d } = this, C = P.course, going = P.going; C.at(P.s, c.at); C.at(P.s + 2.5, b); d.subVectors(b, c.at).normalize(); C.at(P.s + 6, this.hook); const e = this.hook.sub(b).normalize(), curve = (d.x * e.z - d.z * e.x) / 3.5;   // plus: turning right
    steer(c, d, clamp(-Math.atan((P.v * P.v * curve) / 9.8) * 1.5, -0.6, 0.6) + 0.02 * Math.sin(P.s * 0.11 + c.own * 7), 0.05, dt, P.s, curve); c.at.y += 1.5; c.power = going >= 0 ? Math.min(1, 0.62 + going * 0.4) : 0.62;
    const h = this.air.kind(c.kind)?.hook ?? [0, 0, -3.5]; this.hook.set(h[0], h[1], h[2]).applyQuaternion(c.turn).add(c.at); this.banner.hang((m, to) => { P.line(m, to); to.w = 0; }, this.hook);
  }
  dispose() { if (this.dead) return; this.dead = true; this.banner.dispose(); this.craft.shown = false; this.air.towing.delete(this); }
}
/** Points an aeroplane along d, banked (plus is left wing up, turning right) and nose up by `lift`. */
function pose(q: THREE.Quaternion, d: THREE.Vector3, bank: number, lift = 0) { const x = V().crossVectors(UP, d).normalize(), y = V().crossVectors(d, x); q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, d)); q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), bank)); if (lift) q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -lift)); return q; }

/** Turns an aeroplane to fly along d, and moves its ailerons, elevators and rudder the way that would do it. far: metres flown, so its small corrections come as it goes. */
function steer(c: Craft, d: THREE.Vector3, bank: number, lift: number, dt: number, far: number, curve = 0) {
  const was = c.turn.clone(); pose(c.turn, d, bank, lift); if (dt <= 0) return; const w = was.invert().multiply(c.turn), go = (now: number, to: number, quick: number) => now + (clamp(to, -1, 1) - now) * Math.min(1, dt * quick);
  c.roll = go(c.roll, (-w.z / dt) * 1.4 + 0.18 * Math.sin(far * 0.31 + c.own * 9), 5); c.pitch = go(c.pitch, (-w.x / dt) * 2 + 0.12 * Math.sin(far * 0.23), 5); c.yaw = go(c.yaw, curve * 30, 3);
}

// ————— the swarm —————
/** x² / (x + w): nothing at first, then a straight line. */
const ramp = (x: number, w: number) => (x <= 0 ? 0 : (x * x) / (x + w));
/** One aeroplane's way through the swarm, from the time alone. */
export interface Flight { n: number; /** When it goes over the dock. */ over: number; /** Which side of you, and how high. */ side: number; low: number; smoke: number; vapour: boolean; own: number; at(t: number, to: THREE.Vector3): THREE.Vector3 }
export function flights(seed: string, seconds: number, calm = false): Flight[] {
  const r = seeded(`${seed}:swarm`), many = calm ? 30 : FLEET, slow = calm ? 0.62 : 1, order = Array.from({ length: FLEET }, (_, i) => i); for (let i = FLEET - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const who = [...order.filter((n) => n < BANNERS), ...order.filter((n) => n >= BANNERS)].slice(0, many); for (let i = many - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [who[i], who[j]] = [who[j], who[i]]; }
  return who.map((n, i) => {
    // One alone, then the crowd, then a few late ones
    const k = i / (many - 1), over = seconds * (i === 0 ? 0.09 : i < many * 0.84 ? 0.18 + 0.36 * ((i - 1) / (many * 0.84)) ** 0.85 + 0.02 * r() : 0.56 + 0.22 * ((k - 0.84) / 0.16)), wide = i === 0 ? 5 : (r() < 0.5 ? -1 : 1) * (7 + 150 * r() ** 1.5), low = (i === 0 ? 15 : 17 + Math.abs(wide) * 0.13 + 48 * r() ** 1.4) + (calm ? 24 : 0);
    const v = (40 + 15 * r()) * slow, gain = (7 + 4 * r()) * slow, turn = clamp(wide * 0.0016 + (r() - 0.5) * 0.7, -0.5, 0.5), climb = 0.3 + 0.3 * r() ** 1.3, w1 = (0.2 + 0.25 * r()) * slow, p1 = r() * 6.3, sway = calm ? 1.5 : 3 + 7 * r(), kind = r(), own = r();
    return { n, over, side: wide, low, own, smoke: kind < 0.6 ? SMOKE : kind < 0.76 ? SOOT : -1, vapour: r() < 0.75, at(t: number, to: THREE.Vector3) {
      const q = t - over, c = clamp(q, 0, 11), s = v * q + gain * (c * c * 0.5 + c * Math.max(0, q - 11)), bend = turn * ramp(s, 260), weave = sway * (Math.sin(q * w1 * 6.283 + p1) - Math.sin(p1)) * smooth(-9, 3, q);
      return to.set(wide + bend + weave + ramp(-s - 60, 200) * 0.25 * Math.sign(wide), low + climb * ramp(s - 25, 190) + 0.46 * ramp(-s - 28, 60) + 0.22 * weave * Math.cos(p1), -s);
    } };
  }).sort((a, b) => a.over - b.over);
}
/** The one that comes back: away over the lake, a hard climbing turn, then down the lake towards you and off behind the trees on your right, where banners come in from. */
export const BACK: [number, number, number][] = [[-70, 74, -230], [-74, 88, -300], [-56, 104, -362], [-12, 114, -392], [36, 110, -366], [56, 98, -300], [52, 82, -225], [54, 66, -150], [82, 54, -84], [160, 52, -30], [300, 60, 20]];

// ————— drawing them —————
const HINGE = /* glsl */`
  uniform vec4 uHingeAt[6]; uniform vec3 uHingeAxis[6]; varying vec3 vLP; flat varying vec3 vLN, vLS; vec3 hP, hN, hS, hG;
  vec3 swing(vec3 v, vec3 x, float a) { return v * cos(a) + cross(x, v) * sin(a) + x * dot(x, v) * (1. - cos(a)); }
`;
const LIVERY = /* glsl */`
  varying vec3 vLP; flat varying vec3 vLN; uniform sampler2D uSheet; uniform vec2 uSheetSize; uniform float uDot, uBlock;
  vec3 livery(float n) {
    vec3 s = normalize(vLS), face = vLN, p = vLP - face * uBlock * .5; p = (floor(p / uBlock) + .5) * uBlock; vec2 tile = vec2(mod(n, ${ACROSS}.), floor(n / ${ACROSS}.)) * vec2(${TILE.w}., ${TILE_H}.), q; bool top = abs(face.y) > .5 ? (abs(s.y) > .62 || abs(vLP.x) > .9) : abs(vLP.x) > 1.4 && abs(face.x) < .5;
    if (top) q = vec2(p.x / uDot + ${TILE.w / 2}., ${TILE.z}. - p.z / uDot); else { float side = vLP.x > 0. ? 0. : 1.; q = vec2(side < .5 ? 28. + ${TILE.z}. - p.z / uDot : ${TILE.w}. - 28. - ${TILE.z}. + p.z / uDot, ${TILE.y}. - p.y / uDot + ${TILE.top}. + side * ${TILE.side}.); }
    q = clamp(q, vec2(1.), vec2(${TILE.w - 1}., ${TILE_H - 1}.)); vec3 e = fwidth(vLP) / uDot; float lod = clamp(log2(max(max(e.x, e.y), max(e.z, uBlock / uDot))), 0., 3.); return textureLod(uSheet, (tile + q) / uSheetSize, lod).rgb / .69;
  }
`;
const CONTROLS: Record<string, [which: number, way: number]> = { ailL: [0, 1], ailR: [0, -1], elev: [1, 1], rud: [2, 1], rudB: [2, 1] };
/** All of one kind at one distance: one draw. */
class Pool {
  readonly mesh: THREE.InstancedMesh; private n = 0; private a: Record<string, THREE.InstancedBufferAttribute> = {};
  constructor(g: THREE.BufferGeometry, m: THREE.Material, readonly most: number) { for (const k of ['iPaint', 'iState', 'iLamp']) g.setAttribute(k, this.a[k] = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute); this.mesh = new THREE.InstancedMesh(g, m, most); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.userData.weather = { shelter: false }; }
  start() { this.n = 0; }
  /** Its three controls ride in spare numbers: sixteen to a corner is the most a graphics card must take, and the blocks need fifteen. */
  put(m: THREE.Matrix4, c: Craft, lamp: number[]) { if (this.n >= this.most) return false; const i = this.n++; this.mesh.setMatrixAt(i, m); this.a.iPaint.setXYZW(i, c.tile, c.roll * 0.42, c.pitch * 0.4, 1); this.a.iState.setXYZW(i, 1, 1, 1, c.yaw * 0.45); this.a.iLamp.setXYZW(i, lamp[0], lamp[1], lamp[2], lamp[3]); return true; }
  done() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; Object.values(this.a).forEach((x) => { x.needsUpdate = true; }); } }
  dispose() { this.mesh.geometry.dispose(); this.mesh.dispose(); }
}
/** Propellers seen as blurs, and lamps: red on the left wing, green on the right, white on the tail, and a beacon that blinks. One draw. */
const SPARKS = 420;
class Sparks {
  readonly mesh: THREE.Mesh; private g = new THREE.InstancedBufferGeometry(); private n = 0; private a: THREE.InstancedBufferAttribute[]; readonly u = { uTall: { value: 700 } };
  constructor(world: World) {
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]); this.a = [['fAt', 4], ['fX', 4], ['fY', 4], ['fC', 4]].map(([k, s]) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(SPARKS * (s as number)), s as number).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; this.g.setAttribute(k as string, x); return x; });
    this.mesh = new THREE.Mesh(this.g, world.shader({ name: 'propellers and lamps', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true, uniforms: this.u,
      vertex: /* glsl */`in vec4 fAt, fX, fY, fC; uniform float uTall; out vec2 vU; out vec3 vP; flat out vec4 vC, vD; flat out int vK;
        void main() { vU = position.xy; vC = fC; vK = int(fAt.w + .5); vD = vec4(fX.w, fY.w, 0., 0.); vec3 X = fX.xyz, Y = fY.xyz, p = fAt.xyz; if (vK == 1) { vec3 to = cameraPosition - p; float t = length(to), px = 2. * t / (projectionMatrix[1][1] * uTall), r = max(fX.w, px * 5.); to /= t; X = normalize(cross(vec3(0., 1., 0.), to)) * r; Y = cross(to, X); p += to * .25; vD.x = px / r; } vP = p + X * position.x + Y * position.y; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragment: /* glsl */`in vec2 vU; in vec3 vP; flat in vec4 vC, vD; flat in int vK;
        void main() { vec3 v = vP - cameraPosition; float t = length(v), r = length(vU); if (r > 1.) discard;
          if (vK == 0) {   // a propeller: a grey haze with the ghosts of its blades, and yellow tips that draw a ring
            float a = atan(vU.y, vU.x) - vD.x, n = vD.y, k = pow(.5 + .5 * cos(a * n), 5.) + .45 * pow(.5 + .5 * cos(a * n + 1.9), 9.), w = fwidth(r), edge = smoothstep(1., 1. - max(w, .02), r), tip = smoothstep(.86, .9, r) * edge; float al = (.10 + .34 * k * smoothstep(1.2, .2, r)) * edge * smoothstep(.02, .10, r) * (1. - .35 * smoothstep(.5, 1., r)) + tip * .12; vec3 e = shIrradiance(vec3(0., .6, .8)) + uKeyE * uKeyVis * .3; vec3 c = mix(vec3(.10), vec3(.75, .5, .08), tip * .8) * e * .3183 * 1.3; outColor = vec4(throughAir(c, cameraPosition, vP) * al * vC.a, al * vC.a); return; }
          float clear = exp(-fogDepth(cameraPosition, v / t, t)), px = vD.x, core = exp(-r * r / (px * px * 1.7)), halo = exp(-r * 7.) * .05 + exp(-r * 2.6) * .008; outColor = vec4(vC.rgb * (core + halo * smoothstep(1., .6, r)) * uLampTone * clear, 0.); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.name = 'propellers and lamps'; this.mesh.userData.weather = { shelter: false };
  }
  start() { this.n = 0; }
  disc(at: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, turn: number, blades: number, k: number) { if (this.n >= SPARKS) return; const i = this.n++; this.a[0].setXYZW(i, at.x, at.y, at.z, 0); this.a[1].setXYZW(i, x.x, x.y, x.z, turn); this.a[2].setXYZW(i, y.x, y.y, y.z, blades); this.a[3].setXYZW(i, 0, 0, 0, k); }
  lamp(at: THREE.Vector3, size: number, r: number, g: number, b: number) { if (this.n >= SPARKS || r + g + b < 0.02) return; const i = this.n++; this.a[0].setXYZW(i, at.x, at.y, at.z, 1); this.a[1].setXYZW(i, 0, 0, 0, size); this.a[2].setXYZW(i, 0, 0, 0, 0); this.a[3].setXYZW(i, r, g, b, 0); }
  done() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) this.a.forEach((x) => { x.needsUpdate = true; }); }
  dispose() { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

const CLOSE = 8;   // how many get the close model at once
export class Airfield {
  readonly ready: Promise<void>; readonly group = new THREE.Group(); readonly calm: boolean; readonly seed: string; readonly fleet: { kind: string; livery: Livery }[]; readonly towing = new Set<Towed>(); readonly trails: Trails;
  private kinds: Record<string, Kind> = {}; private near: Record<string, Pool> = {}; private far: Record<string, Pool> = {}; private room: Room | null = null; private junk: { dispose(): void }[] = []; private sparks: Sparks; private crafts: Craft[]; private plan: string[]; private dead = false; private spin = 0; private m = new THREE.Matrix4(); private q = V(); private x = V(); private y = V(); private one = V(1, 1, 1);
  constructor(readonly world: World, o: { base: string; seed: string; calm: boolean }) {
    this.calm = o.calm; this.seed = o.seed; this.fleet = fleet(o.seed); this.plan = designs(o.seed, BANNERS); const r = seeded(`${o.seed}:crafts`); this.group.name = 'aeroplanes'; this.crafts = this.fleet.map((f, i) => ({ kind: f.kind, tile: i, at: V(0, -500, 0), turn: new THREE.Quaternion(), roll: 0, pitch: 0, yaw: 0, power: 0.6, own: r(), shown: false })); this.sparks = new Sparks(world); this.trails = new Trails(world); this.group.add(this.sparks.mesh, this.trails.group); world.add(this.group); this.ready = this.load(o.base);
  }
  kind(n: string): Kind | undefined { return this.kinds[n]; }
  craft(n: number) { return this.crafts[n]; }
  /** Which design banner n has tonight. */
  design(n: number) { return this.plan[((n % BANNERS) + BANNERS) % BANNERS]; }
  private async load(base: string) {
    const { room } = await loadRoom(this.world.gl, { base, name: 'planes', look: { loose: true, weather: true } }); if (this.dead) { room.dispose(); return; } this.room = room; const h = room.head as unknown as { kinds: Record<string, Kind>; mats: string[]; far: number }; this.kinds = h.kinds; const id = h.mats.indexOf('carPaint') + 1;
    // Tonight's paint, all on one sheet
    const rows = Math.ceil(FLEET / ACROSS), canvas = document.createElement('canvas'); canvas.width = ACROSS * TILE.w; canvas.height = rows * TILE_H; const c = canvas.getContext('2d')!; this.fleet.forEach((f, i) => paintLivery(c, (i % ACROSS) * TILE.w, Math.floor(i / ACROSS) * TILE_H, f.livery, `${this.seed}:${i}`));
    const sheet = new THREE.CanvasTexture(canvas); sheet.colorSpace = THREE.SRGBColorSpace; sheet.flipY = false; sheet.magFilter = THREE.NearestFilter; sheet.minFilter = THREE.NearestMipmapLinearFilter; sheet.anisotropy = 1; this.junk.push(sheet);
    const geometry = (part: string) => { const m = (room.parts[part]?.children ?? []).find((x) => !(x as THREE.Mesh).geometry.getAttribute('la')) as THREE.Mesh; return m.geometry; };
    for (const name of KINDS) {
      const k = this.kinds[name], parts = [name, ...Object.keys(k.hinges).map((n) => `${name}_${n}`)].map(geometry), g = join(parts), g2 = join([geometry(`${name}_far`)]), pivots = [new THREE.Vector4(), ...Object.entries(k.hinges).map(([n, h]) => new THREE.Vector4(h[0], h[1], h[2], CONTROLS[n][0]))], axes = [new THREE.Vector3(), ...Object.entries(k.hinges).map(([n, h]) => new THREE.Vector3(h[3], h[4], h[5]).multiplyScalar(CONTROLS[n][1]))]; while (pivots.length < 6) { pivots.push(new THREE.Vector4()); axes.push(new THREE.Vector3()); }
      const mat = (block: number) => { const m = dress(blockMaterial(room.U, { weather: true, loose: true, many: id }), { uSheet: { value: sheet }, uSheetSize: { value: new THREE.Vector2(canvas.width, canvas.height) }, uDot: { value: k.block }, uBlock: { value: block }, uHingeAt: { value: pivots }, uHingeAxis: { value: axes } }); m.userData.weather = { known: true, puddles: 0, soak: 0.1, snow: 0 }; this.junk.push(m); return m; };
      this.near[name] = new Pool(g, mat(k.block), CLOSE); this.far[name] = new Pool(g2, mat(h.far), 16); this.group.add(this.near[name].mesh, this.far[name].mesh);
    }
  }
  /** Tonight's fifteenth of everything: which plane, which paint, which banner, for banner n (0 to 14). eye: where you're watching from. */
  tow(n: number, job: BannerJob, eye: THREE.Vector3): Towed { return new Towed(this, ((n % BANNERS) + BANNERS) % BANNERS, this.design(n), job, eye); }
  /** Forty or so aeroplanes tearing away over your head and off over the mountains, for about this long. The fifteen that tow banners are among them. */
  async swarm(reel: Reel, seconds: number): Promise<void> {
    await this.ready; if (this.dead) return; this.settle(); const list = flights(this.seed, seconds, this.calm), far = this.calm ? 34 : 24, lines: Trail[] = [];
    for (const f of list) { const k = this.kinds[this.crafts[f.n].kind], to = f.over + far * 0.75, size = 0.8 + 0.5 * f.own, back = k?.smoke[2] ?? -3, tip = (k?.lamps.tip[0] ?? 5) * 0.96, q = V(); if (f.smoke >= 0) lines.push({ from: Math.max(-2, f.over - 6), to, size, kind: f.smoke, at: (t, p) => { f.at(t, p); f.at(t + 0.05, q); q.sub(p).normalize(); return p.addScaledVector(q, back).addScaledVector(UP, k?.smoke[1] ?? 0); } }); if (f.vapour) for (const e of [1, -1]) lines.push({ from: f.over + 1.6 + 2 * f.own, to, size: 1, kind: VAPOUR, at: (t, p) => { f.at(t, p); f.at(t + 0.05, q); q.sub(p); const l = Math.hypot(q.x, q.z) || 1; p.x += (q.z / l) * tip * e; p.z -= (q.x / l) * tip * e; return p; } }); }
    const lot = this.trails.lay(lines, this.eye), S = this.flock = { list, t: 0, end: seconds + 11, lot, held: true as boolean, was: 0 };
    await reel.move(seconds, (k) => { if (this.flock === S) { S.t = k * seconds; lot.now = S.t; S.held = k < 1; } }, (x) => x); S.held = false; if (reel.rushing && this.flock === S) { lot.now = seconds + 9; this.settle(); }
  }
  /** One of them, small and far off, peels away from where the rest went and turns back. It ends out of sight on your right, which is where `tow(0)` comes from. */
  async turnBack(reel: Reel, seconds: number): Promise<void> {
    await this.ready; if (this.dead) return; const c = this.crafts[0]; if ([...this.towing].some((x) => x.craft === c)) return; const path = new THREE.CatmullRomCurve3(BACK.map((p) => V(...p)), false, 'centripetal'), long = path.getLength(), T = this.calm ? seconds * 1.25 : seconds, go = (t: number) => { const k = clamp(t / T); return k + 0.045 * Math.sin(k * 6.283); }, k = this.kinds[c.kind];
    const lot = this.trails.lay([{ from: 0, to: T, size: 0.9, kind: SMOKE, at: (t, p) => { path.getPointAt(clamp(go(t)), p); p.y += k?.smoke[1] ?? 0; return p; } }], this.eye), S = this.lone = { c, at: (t: number, p: THREE.Vector3) => path.getPointAt(clamp(go(t)), p), t: 0, was: 0, T, v: long / T, lot }; c.shown = true; c.power = 0.9;
    await reel.move(T, (x) => { if (this.lone === S) { S.t = x * T; lot.now = S.t; } }, (x) => x); if (this.lone === S) { this.lone = null; c.shown = false; } if (reel.rushing) lot.now = T + 6;
  }
  /** Empties the sky of everything but banners and smoke. */
  settle() { const kept = new Set([...this.towing].map((x) => x.craft)); for (const c of this.crafts) if (!kept.has(c)) c.shown = false; this.flock = null; this.lone = null; this.loud = 0; }
  /** A good place to look during the swarm and the turn back. */ readonly gaze = V(0, 60, -140);
  /** How much engine is overhead, 0 to 1, and where: −1 is left, 1 is right. */ loud = 0; pan = 0;
  private eye = V(0, DOCK.deck + EYE, 0.1); private flock: { list: Flight[]; t: number; was: number; end: number; lot: Lot; held: boolean } | null = null; private lone: { c: Craft; at(t: number, p: THREE.Vector3): THREE.Vector3; t: number; was: number; T: number; v: number; lot: Lot } | null = null;
  /** Flies whatever isn't towing a banner. */
  private fly(dt: number) {
    const a = this.x, b = this.y, e = V(), d = V(); let loud = 0, pan = 0;
    const along = (c: Craft, at: (t: number, p: THREE.Vector3) => unknown, t: number, step: number, most: number, more = 0) => { at(t, c.at); at(t + 0.12, a); at(t + 0.5, b); at(t + 0.62, e); d.subVectors(a, c.at); const v = d.length() / 0.12; d.normalize(); e.sub(b).normalize(); const curve = (d.x * e.z - d.z * e.x) / Math.max(0.5 * v, 1); steer(c, d, clamp(-Math.atan((v * v * curve) / 9.8) * 1.15, -most, most) + more, 0.03, step, v * t, curve); const far = c.at.distanceTo(this.eye), k = 1 / (1 + (far / 55) ** 2); loud += k; pan += (k * c.at.x) / (far + 1); };
    const F = this.flock; if (F) {
      if (!F.held) F.t += dt; const step = Math.max(0, F.t - F.was); F.was = F.t; const G = V(), P = V(); let sum = 0.001;
      for (const f of F.list) { const c = this.crafts[f.n]; if (this.lone?.c === c || [...this.towing].some((x) => x.craft === c)) continue; along(c, f.at, F.t, step, this.calm ? 0.45 : 0.95, (this.calm ? 0 : 0.05) * Math.sin(F.t * 3 + f.own * 40)); c.power = 1; const far = c.at.distanceTo(this.eye); c.shown = far < 2600 && c.at.z < 420; if (c.at.z < -30) { P.copy(c.at).sub(this.eye).normalize(); P.y = Math.max(P.y, 0.3); const w = smooth(1500, 200, far) + 0.05; G.addScaledVector(P, w); sum += w; } }
      if (sum > 0.01 && !this.lone) { G.multiplyScalar(1 / sum).normalize().multiplyScalar(140).add(this.eye); this.gaze.lerp(G, 1 - Math.exp(-dt * 1.1)); } if (F.t > F.end && !F.held) { for (const f of F.list) { const c = this.crafts[f.n]; if (c !== this.lone?.c && ![...this.towing].some((x) => x.craft === c)) c.shown = false; } this.flock = null; }
    }
    const L = this.lone; if (L) { const step = Math.max(0, L.t - L.was); L.was = L.t; const k = L.t / L.T; along(L.c, L.at, L.t, step, 1.15, 0.32 * Math.sin((k - 0.66) * 60) * smooth(0.64, 0.68, k) * smooth(0.82, 0.76, k)); d.copy(L.c.at).sub(this.eye).normalize().multiplyScalar(140).add(this.eye); this.gaze.lerp(d, L.t < 0.2 ? 1 : 1 - Math.exp(-dt * 3)); }
    const now = F || L ? Math.min(1, loud * 0.55) : 0; this.loud += (now - this.loud) * Math.min(1, dt * 8); this.pan = loud > 1e-4 ? clamp(pan / loud, -1, 1) : 0;
  }

  tick(t: number, dt: number) {
    this.fly(Math.min(dt, 0.1)); const w = this.world, cam = w.camera.getWorldPosition(this.q.clone()), night = w.evening, F = this.sparks, tall = w.canvas.height; if (tall) F.u.uTall.value = tall; this.spin += Math.min(dt, 0.1) * 7.3; F.start(); for (const p of [...Object.values(this.near), ...Object.values(this.far)]) p.start();
    const up = this.crafts.filter((c) => c.shown).map((c) => ({ c, d: c.at.distanceTo(cam) })).sort((a, b) => a.d - b.d), fog = w.now?.conditions.fog ?? 0; let close = 0;
    for (const { c, d } of up) {
      const k = this.kinds[c.kind]; if (!k) continue; this.m.compose(c.at, c.turn, this.one); const towing = [...this.towing].some((x) => x.craft === c), glow = night * (towing ? 0.26 : 0.10), lamp = [glow, glow * 0.86, glow * 0.7, 0.8]; if (d < 125 && close < CLOSE && this.near[c.kind].put(this.m, c, lamp)) close++; else this.far[c.kind].put(this.m, c, lamp);
      const at = (p: number[]) => this.q.set(p[0], p[1], p[2]).applyMatrix4(this.m); for (const p of k.props) { this.x.set(p[3], 0, 0).applyQuaternion(c.turn); this.y.set(0, p[3], 0).applyQuaternion(c.turn); F.disc(at(p), this.x, this.y, this.spin * (1 + c.own * 0.4) + c.own * 9, p[4], d > 900 ? 0 : 1); }
      const L = k.lamps, on = Math.max(night, Math.min(0.5, fog / 14)) * Math.min(1, (320 / d) ** 1.5), beat = (t * 0.9 + c.own) % 1, flash = beat < 0.05 || (beat > 0.12 && beat < 0.17) ? 1 : 0; if (on > 0.02) { const s = 0.9; F.lamp(at(L.tip), s, 7 * on, 0.35 * on, 0.2 * on); F.lamp(at([-L.tip[0], L.tip[1], L.tip[2]]), s, 0.3 * on, 6 * on, 1.4 * on); F.lamp(at(L.tail), s, 3 * on, 2.9 * on, 2.6 * on); F.lamp(at(L.front), s * 1.3, 5 * on, 4.4 * on, 3.4 * on); } if (flash) { const f = (1.2 + 14 * on) * Math.min(1, 500 / d); F.lamp(at([0, L.tip[1] + 0.1, L.tip[2]]), 1.6, f, f * 0.94, f * 0.9); }
    }
    for (const p of [...Object.values(this.near), ...Object.values(this.far)]) p.done(); F.done(); this.trails.tick(dt, this.flock?.held ? this.flock.lot : this.lone?.lot);
  }
  dispose() { this.dead = true; [...this.towing].forEach((x) => x.dispose()); this.group.removeFromParent(); [...Object.values(this.near), ...Object.values(this.far)].forEach((p) => p.dispose()); this.sparks.dispose(); this.trails.dispose(); this.junk.forEach((x) => x.dispose()); this.room?.dispose(); }
}
/** One geometry from several. The spare number beside each corner's material says which piece it came from: 0 is fixed, the rest hinge. */
function join(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry(), total = list.reduce((a, g) => a + g.attributes.position.count, 0); for (const k of Object.keys(list[0].attributes)) { const a0 = list[0].attributes[k] as THREE.BufferAttribute, T = a0.array.constructor as any, d = new T(total * a0.itemSize); let o = 0; list.forEach((g, i) => { d.set(g.attributes[k].array, o); if (k === 'info') for (let j = 0; j < g.attributes[k].count; j++) d[o + j * 4 + 3] = i; o += g.attributes[k].array.length; }); out.setAttribute(k, new THREE.BufferAttribute(d, a0.itemSize, a0.normalized)); }
  const idx: number[] = []; let base = 0; for (const g of list) { const I = g.index!.array; for (let i = 0; i < I.length; i++) idx.push(I[i] + base); base += g.attributes.position.count; } out.setIndex(idx); return out;
}
/** Teaches the kit's block material about hinges and paint. */
function dress(m: THREE.MeshStandardMaterial, own: Record<string, { value: unknown }>): THREE.MeshStandardMaterial {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => {
    was.call(m, s, r); Object.assign(s.uniforms, own); const put = (from: string, to: string) => { if (!s.vertexShader.includes(from)) throw new Error(`The block material has changed: planes.ts can't find "${from}".`); s.vertexShader = s.vertexShader.replace(from, to); };
    put('attribute vec3 grow, slope;', `attribute vec3 grow, slope;\n${HINGE}`); put('#include <beginnormal_vertex>', `int hI = int(info.w + .5); hP = position; hN = normal; hS = slope; hG = grow; if (hI > 0) { vec4 at = uHingeAt[hI]; vec3 x = uHingeAxis[hI]; float a = at.w < .5 ? iPaint.y : at.w < 1.5 ? iPaint.z : iState.w; hP = at.xyz + swing(position - at.xyz, x, a); hN = swing(normal, x, a); hS = swing(slope, x, a); hG = swing(grow, x, a); } vLP = position; vLN = normal; vLS = slope; vec3 objectNormal = hN;`);
    put('#include <begin_vertex>', 'vec3 transformed = hP;'); put('(VX_AT * vec4(position, 1.)).xyz', '(VX_AT * vec4(hP, 1.)).xyz'); put('mat3(VX_AT) * normal)', 'mat3(VX_AT) * hN)'); put('mat3(VX_AT) * slope)', 'mat3(VX_AT) * hS)'); put('transformed += grow *', 'transformed += hG *');
    s.fragmentShader = s.fragmentShader.replace('varying vec2 vCu, vLu;', 'varying vec2 vCu, vLu;\nflat varying vec3 vLS;').replace('if (vMat == uPaintId) vxC.rgb *= vPaint.rgb;', 'if (vMat == uPaintId) vxC.rgb *= livery(vPaint.r);').replace('void main()', `${LIVERY}\nvoid main()`);
  }; m.customProgramCacheKey = () => `${key}|flyby planes`; return m;
}
export { AHEAD, PAST };
