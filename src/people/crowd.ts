// A room full of people, drawn as one thing. Everybody is somebody: their own body, face, clothes and habits, sculpted in bigger blocks because they're seen from six metres or more.
// All their blocks share one set of tables and all their bones another, so forty-five people are a single draw. They move with the same puppet and the same acting as everyone else.
import * as THREE from 'three';
import { bodyMaterial, moveBody } from '../voxel/material';
import type { Place } from '../voxel/place';
import { HEIGHTS, type Pose } from '../voxel/walkers';
import type { World } from '../world';
import { naturally, type Doing, type Feeling, type Gesture, type Partner, type Thing } from './acting';
import { COUNT } from './bones';
import { MAKE, PAINT, Pile } from './held';
import { Puppet } from './puppet';
import type { Person, Sculpt } from './sculpt';
import { clamp, noise, speck } from './sdf';
import { faceUniforms, FRAG, LOOK, MOVE, paints, PAINTS, table, VERT, type SkinUniforms } from './skin';
import { commission } from './studio';
import { party, seated } from './stylist';

/** How many people are drawn together. */
const HUDDLE = 7;

export type Side = 'state' | 'defence' | 'press';
export type Mood = 'cheer' | 'dismay' | 'murmur' | 'hush' | 'stand';
/** Somewhere for one person. at: x, y, z and which way they face, in degrees as in a place's marks. */
export interface Spot { at: readonly [number, number, number, number]; sits: boolean; side: Side }

const V4 = () => new THREE.Vector4(0, 0, 0, 0), UPS = [0.12, 0.12, 0, 0.52, 0.12, 0.12], BRIGHT = 1.35, FACE = COUNT * 3, AIR = FACE + 11, LIVE = AIR + 18, TINT = 16, PAINT0 = 22, STILL = PAINT0 + (PAINTS + PAINT.length) * 3;
const mod = (s: string) => s.replace(/uAt\[([^\]]+)\]/g, 'still($1)').replace(/uDim\[([^\]]+)\]/g, 'still(8 + ($1))').replace(/uTints\[([^\]]+)\]/g, `still(${TINT} + $1).rgb`).replace(/uPaints\[([^\]]+)\]/g, `still(${PAINT0} + $1)`).replace(/uFace\[([^\]]+)\]/g, `live(${FACE} + $1)`).replace(/uAir\[([^\]]+)\]/g, `live(${AIR} + $1).rgb`);
/** Up close, the inside of a coat is in the dark. In a crowd, what shows through is where two legs or a leg and a hem were sculpted touching, and it should pass for cloth. */
const INSIDE = /if \(!gl_FrontFacing\) \{[^}]*\}/;
/** The ordinary skin shader, asking tables about the person it's drawing instead of being told. */
const CODE = (() => {
  if (!INSIDE.test(LOOK)) throw new Error('skin.ts no longer says how the inside of cloth is lit in the way crowd.ts looks for');
  const ask = 'uniform highp sampler2D uLiveT, uStillT; flat varying int vWho;\nvec4 live(int i) { return texelFetch(uLiveT, ivec2(i, vWho), 0); }\nvec4 still(int i) { return texelFetch(uStillT, ivec2(i, vWho), 0); }\n';
  const vertex = `attribute vec4 bone, hold; attribute vec2 part; attribute float nearest; varying vec3 vRest, vRay, vSmooth; varying mat3 vTurn; flat varying int vRegion, vNear; varying float vFootAt;\n${ask}
mat4 bonesHere() { vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.); for (int i = 0; i < 4; i++) { float w = hold[i]; if (w == 0.) continue; int k = int(bone[i] + .5) * 3; a += live(k) * w; b += live(k + 1) * w; c += live(k + 2) * w; } return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.); }\n`;
  const move = '{ vWho = int(part.y + .5); vRegion = int(part.x + .5); mat4 K = bonesHere(); vRest = position; transformed = (K * vec4(position, 1.)).xyz; vTurn = mat3(modelMatrix) * mat3(K); vSmooth = vTurn * normal; vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; vRay = inverse(mat3(K)) * (transformed - eye); vNear = int(nearest + .5); vFootAt = (modelMatrix * vec4(0., still(15).w, 0., 1.)).y; }';
  const lines = FRAG.split('\n').filter((l) => !l.startsWith('uniform ') && !l.startsWith('varying ')), fragment = `varying vec3 vRest, vRay, vSmooth; varying mat3 vTurn; flat varying int vRegion, vNear; varying float vFootAt; uniform highp usampler2D uIndex, uBrick, uBlock; uniform vec3 uAirY;\n${ask}${mod(lines.join('\n'))}`;
  const smooth = '{ int m = vNear * 3; vec4 A = uPaints[m], C = uPaints[m + 1]; vxC = A; vxM.a = C.a; bodyN = normalize(vSmooth) * (gl_FrontFacing ? 1. : -1.); bodyF = bodyN; bodyUp = .85; bodyAO = .9; bodyRim = 0.; bodySoft = 0.; }';
  const look = mod(LOOK.replace(/\{ vec4 at = uAt[\s\S]*?\/\/ end of the block\n/, (b) => `if (vRegion == 7) ${smooth} else ${b}`)).replace(/vFoot\b/g, 'vFootAt').replace(INSIDE, 'bodyAO = max(bodyAO, .5); bodyUp = max(bodyUp, .3); if (!gl_FrontFacing) { bodyN = -bodyN; bodyF = -bodyF; bodyAO = .8; bodyRim = 0.; }'); return { vertex, move, fragment, look };
})();
void VERT; void MOVE;
const sheet = (wide: number, high: number) => { const t = new THREE.DataTexture(new Float32Array(wide * high * 4), wide, high, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };

/** Whoever happened to turn up, dressed for court, or for work if they're press. */
function strangers(id: string, spots: readonly Spot[]): Person[] {
  const all: Person[] = []; for (const set of ['court', 'press'] as const) { const here = spots.flatMap((s, i) => ((s.side === 'press') === (set === 'press') ? [i] : [])); party(here.map((i) => ({ id: `${id}-crowd-${i}`, words: 'no cane' })), { set }).forEach((p, k) => { all[here[k]] = p; }); } return all;
}

interface One { /** How far they've risen: standing, they're over the feet that were in front of the seat. */ risen: number; spot: Spot; at: THREE.Vector3; yaw: number; home: number; box: THREE.Object3D; pose: Pose; r: (n: number) => number; s: Sculpt; pup: Puppet; U: SkinUniforms; due: number; /** Things they are about to do. */ next: { at: number; f: () => void }[]; mood: Mood | null; much: number; again: number; act: { what: Gesture; from: number } | null; near: One | null; mate: Partner; thing: Thing | null }
export class Crowd {
  /** Neighbours are drawn together, so whoever is out of the picture can be left out. */ readonly mesh = new THREE.Group(); private clumps: THREE.Mesh[] = []; readonly ready: Promise<void>; /** What it all costs. */ stats = { people: 0, triangles: 0, megabytes: 0 }; onReady: () => void = () => {};
  private who: One[] = []; private place: Place | null = null; private t = 0; private n = 0; private gone = false; private live: THREE.DataTexture | null = null; private textures: THREE.Texture[] = []; private material: THREE.MeshStandardMaterial | null = null; private depth: THREE.MeshDepthMaterial | null = null; private uniforms: Record<string, { value: unknown }> = {}; private sky = ''; private toLook: THREE.Vector3 | null = null; private six = Array.from({ length: 6 }, () => new THREE.Vector3()); private m = new THREE.Matrix4();
  /** people: who they are, one for each spot, from party(). Left out, they're strangers, the same ones every time for the same id. */
  constructor(readonly world: World | null, o: { id: string; spots: readonly Spot[]; people?: Person[] }) {
    const all = o.people ?? strangers(o.id, o.spots), people = o.spots.map((s, i) => (s.sits ? seated(all[i % all.length]) : all[i % all.length])); this.mesh.name = 'crowd'; this.mesh.visible = false;
    this.ready = Promise.all(o.spots.map((s, i) => commission(people[i % people.length], { only: 'crowd' }).then((made) => [s, people[i % people.length], made] as const))).then((all) => { if (!this.gone) this.gather(all, o.id); }); this.ready.catch(() => {});
  }
  private gather(all: (readonly [Spot, Person, Sculpt])[], id: string) {
    const N = all.length, sum = (f: (s: Sculpt) => number) => all.reduce((a, [, , s]) => a + f(s), 0), index = new Uint32Array(sum((s) => s.built.index.length)), bricks = new Uint32Array(sum((s) => s.built.bricks.length)), blocks = new Uint16Array(sum((s) => s.built.blocks.length)), fixed = sheet(STILL, N), F = fixed.image.data as Float32Array, live = this.live = sheet(LIVE, N); let ia = 0, br = 0, bl = 0;
    const at: number[] = [], normal: number[] = [], bone: number[] = [], hold: number[] = [], part: number[] = [], near: number[] = [], fine: number[][] = [], low: number[][] = [];
    all.forEach(([spot, person, s], w) => {
      const b = s.built, tri: number[] = [], rough: number[] = [], B0 = br / 4, X0 = bl / 4, put = (col: number, v: THREE.Vector4 | number[]) => F.set(Array.isArray(v) ? v : [v.x, v.y, v.z, v.w], (w * STILL + col) * 4);
      for (let i = 0; i < b.index.length; i++) index[ia + i] = b.index[i] ? b.index[i] + B0 : 0; for (let i = 0; i < b.bricks.length; i += 4) { bricks[br + i] = b.bricks[i]; bricks[br + i + 1] = b.bricks[i + 1]; bricks[br + i + 2] = b.bricks[i + 2] + X0; } blocks.set(b.blocks, bl);
      b.regions.forEach((r, i) => { put(i, [...r.lo, r.size]); put(8 + i, [...r.n, r.at + ia]); }); put(15, [0, 0, 0, spot.at[1]]); ia += b.index.length; br += b.bricks.length; bl += b.blocks.length;
      const U = { uBones: { value: Array.from({ length: COUNT * 3 }, V4) }, uFace: { value: Array.from({ length: 11 }, V4) }, uTints: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uSway: { value: V4() } } as unknown as SkinUniforms, T = s.tone; faceUniforms(U, s.live, { white: T.white, iris: T.iris, lash: T.lash, brow: T.brow, lip: T.lip, inside: [0.2, 0.075, 0.07] }, s.made); U.uTints.value.forEach((c, i) => put(TINT + i, [c.x, c.y, c.z, 0])); paints(s.paints).forEach((c, i) => put(PAINT0 + i, c)); paints(PAINT).slice(0, PAINT.length * 3).forEach((c, i) => put(PAINT0 + PAINTS * 3 + i, c));
      for (const [h, to] of [[b.hulls[0], tri], [b.hulls[2], rough]] as const) { const v0 = near.length; for (const v of h.at) at.push(v); for (const v of h.bone) bone.push(v); for (const v of h.hold) hold.push(v); for (let i = 0; i < h.near.length; i++) { normal.push(0, 0, 0); part.push(h.region[i], w); near.push(h.near[i] + X0); } for (const l of [h.index, h.patch, h.hems]) for (const i of l) to.push(i + v0); } fine.push(tri); low.push(rough);
      const r = (n: number) => speck(person.seed % 100003, n, 53 + w), thing: Thing | null = spot.side === 'press' ? (['camera', 'notebook', 'phone', 'notebook', 'camera', 'recorder'] as const)[w % 6] : null; if (thing) { const k = new Pile(true); MAKE[thing](k); const v1 = near.length; for (const v of k.at) at.push(v); for (const v of k.normal) normal.push(Math.round(v * 127)); for (const v of k.bone) bone.push(v); k.paint.forEach((c) => { hold.push(255, 0, 0, 0); part.push(7, w); near.push(c + PAINTS); }); for (const i of k.index) { tri.push(i + v1); rough.push(i + v1); } }
      const yaw = (spot.at[3] * Math.PI) / 180, box = new THREE.Object3D(), build = s.build.bag ? { ...s.build, bag: undefined } : s.build;
      this.who.push({ risen: 0, spot, at: new THREE.Vector3(spot.at[0], spot.at[1], spot.at[2]), yaw, home: yaw, box, r, s, pup: new Puppet(s.bones, s.shape, s.manner, build, person.seed), U, due: 0, next: [], mood: null, much: 0, again: 0, act: null, near: null, thing, mate: { at: box.position, yaw, tall: s.height, front: s.build.front, back: s.build.back, sits: spot.sits }, pose: { gait: spot.sits ? 'sit' : 'stand', stride: 0, speed: 0, gaze: null, talk: 0, smile: 0, lively: true, holds: thing } });
    });
    for (const a of this.who) { let best = 1.3; for (const b of this.who) { const d = a.at.distanceTo(b.at); if (b !== a && b.spot.side === a.spot.side && Math.abs(a.at.z - b.at.z) < 0.6 && d < best) { best = d; a.near = b; } } } void id;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(normal), 3, true)); g.setAttribute('bone', new THREE.BufferAttribute(Uint8Array.from(bone), 4)); g.setAttribute('hold', new THREE.BufferAttribute(Uint8Array.from(hold), 4, true)); g.setAttribute('part', new THREE.BufferAttribute(Uint8Array.from(part), 2)); g.setAttribute('nearest', new THREE.Float32BufferAttribute(near, 1));
    const near2 = (ids: number[]): number[][] => { if (ids.length <= HUDDLE) return [ids]; const p = ids.map((i) => all[i][0].at), wide = (a: number) => Math.max(...p.map((v) => v[a])) - Math.min(...p.map((v) => v[a])), a = wide(0) > wide(2) ? 0 : 2, s = [...ids].sort((x, y) => all[x][0].at[a] - all[y][0].at[a]), m = s.length >> 1; return [...near2(s.slice(0, m)), ...near2(s.slice(m))]; }; let triangles = 0;
    for (const ids of near2(all.map((_, i) => i))) {
      const q = new THREE.BufferGeometry(), one = ids.flatMap((i) => fine[i]), two = ids.flatMap((i) => low[i]), box = new THREE.Box3().setFromPoints(ids.map((i) => new THREE.Vector3(all[i][0].at[0], all[i][0].at[1] + 0.9, all[i][0].at[2]))); for (const [n, x] of Object.entries(g.attributes)) q.setAttribute(n, x); q.setIndex(new THREE.BufferAttribute(Uint32Array.from([...one, ...two]), 1)); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); q.boundingSphere.radius += 1.5; triangles += one.length / 3;
      const m = new THREE.Mesh(q), rough = (on: boolean) => q.setDrawRange(on ? one.length : 0, on ? two.length : one.length); m.name = 'crowd'; m.onBeforeRender = (_r, _s, cam) => rough(cam.name === 'mirror'); m.onBeforeShadow = () => { if (this.place!.sunlit(q.boundingSphere!.center, q.boundingSphere!.radius)) rough(true); else q.setDrawRange(0, 0); }; this.clumps.push(m); this.mesh.add(m);
    }
    this.textures = [table(index, 1024, THREE.RedIntegerFormat, 'R32UI', 1), table(bricks, 512, THREE.RGBAIntegerFormat, 'RGBA32UI', 4), table(blocks, 1024, THREE.RGBAIntegerFormat, 'RGBA16UI', 4), fixed, live]; this.uniforms = { uIndex: { value: this.textures[0] }, uBrick: { value: this.textures[1] }, uBlock: { value: this.textures[2] }, uStillT: { value: fixed }, uLiveT: { value: live }, uAirY: { value: new THREE.Vector3(...HEIGHTS) } };
    this.stats = { people: N, triangles, megabytes: +((index.byteLength + bricks.byteLength + blocks.byteLength + (F.byteLength + live.image.data!.byteLength) + near.length * 31 + triangles * 18) / 1e6).toFixed(1) };
    for (const o of this.who) for (let i = 0; i < 12; i++) this.move(o, 0.1); if (this.place) this.dress(this.place); this.onReady();
  }
  /** Seats everybody in a place, or takes them all away. */
  into(p: Place | null) { this.place = p; this.mesh.removeFromParent(); if (p) { p.group.add(this.mesh); if (this.live) this.dress(p); } }
  private dress(p: Place) {
    const o = { weather: p.kind === 'open', sunny: p.kind === 'room' && p.room.head.groups.includes('day') }, key = JSON.stringify(o); if (this.material && key === this.sky) moveBody(this.material, p.room.U); else { this.material?.dispose(); this.depth?.dispose(); this.sky = key; const m = this.material = bodyMaterial(p.room.U, this.uniforms, CODE, o); m.side = THREE.DoubleSide; const was = m.customProgramCacheKey; m.customProgramCacheKey = () => `${was()}|crowd`; m.onBeforeCompile = ((f) => (s: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) => { f.call(m, s, r); s.uniforms.uHere = { value: new THREE.Vector3(1, 1, 1) }; })(m.onBeforeCompile); for (const c of this.clumps) c.material = m;
      if (o.weather || o.sunny) { const d = this.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${CODE.vertex}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${CODE.move}`); }; d.customProgramCacheKey = () => 'crowd'; for (const c of this.clumps) { c.castShadow = c.receiveShadow = true; c.customDepthMaterial = d; } } else for (const c of this.clumps) c.castShadow = c.receiveShadow = false; }
    this.who.forEach((_, i) => this.sense(i)); this.mesh.visible = true; p.stale = true;
  }
  private sense(i: number) { const p = this.place!, o = this.who[i], D = this.live!.image.data as Float32Array, a = new THREE.Vector3(); for (let h = 0; h < 3; h++) { a.copy(o.at); a.y += HEIGHTS[h] * (o.spot.sits && h === 2 ? 0.75 : 1); if (p.kind === 'open') p.room.lightAt(a, this.six, 'lamps', p.room.U.uLampK.value); else p.room.lightAt(a, this.six); this.six.forEach((l, k) => { const b = l.x * 0.3 + l.y * 0.6 + l.z * 0.1, s = b > BRIGHT ? (BRIGHT + (b - BRIGHT) * 0.28) / b : 1; D.set([l.x * s, l.y * s, l.z * s, 0], (i * LIVE + AIR + h * 6 + k) * 4); }); } void UPS; }

  // ————— directing them —————
  private later(o: One, wait: number, f: () => void) { o.next.push({ at: this.t + wait, f }); }
  /** Every head turns towards something, each in its own time: the nearest first, and somebody always last. null lets them look where they like. */
  look(point: THREE.Vector3 | null) {
    this.toLook = point?.clone() ?? null; if (!this.who.length) return; const far = point ? Math.max(1, ...this.who.map((o) => o.at.distanceTo(point))) : 1;
    for (const o of this.who) { const quick = o.r(90 + (Math.floor(this.t * 3) % 17)), wait = point ? 0.05 + 0.5 * (o.at.distanceTo(point) / far) ** 1.5 + 0.75 * quick * quick * quick + 0.12 * quick : 0.9 * quick; this.later(o, wait, () => this.gaze(o, this.toLook)); }
  }
  private gaze(o: One, p: THREE.Vector3 | null) { o.pose.gaze = p ? p.clone().add(new THREE.Vector3((o.r(1) - 0.5) * 0.5, (o.r(2) - 0.5) * 0.3, 0)) : null; const free = !o.spot.sits || o.pose.gait === 'stand', d = p ? Math.atan2(p.x - o.at.x, p.z - o.at.z) : o.home, off = Math.atan2(Math.sin(d - o.home), Math.cos(d - o.home)); o.yaw = o.home + (free && Math.abs(off) > 1.3 ? Math.sign(off) * (Math.abs(off) - 0.9) * (o.spot.sits ? 0.4 : 1) : 0); }
  /** One side feels something, spreading from person to person. Whatever two sides are told at once is the same size and takes the same time, so it never says more than who won. */
  mood(side: Side, what: Mood, much = 1) {
    const mine = this.who.filter((o) => o.spot.side === side); if (!mine.length) return; const from = mine[Math.floor(speck(Math.floor(this.t * 10), mine.length, 9) * mine.length)].at, order = [...mine].sort((a, b) => a.r(70) - b.r(70));
    order.forEach((o, i) => { const rank = (i + 0.5) / order.length, together = what === 'stand', d = o.at.distanceTo(from), wait = together ? 0.08 + 0.55 * o.r(71) ** 2 + 0.03 * d : what === 'hush' ? 0.15 + 0.9 * o.r(71) : 0.05 + 0.11 * d + 0.5 * o.r(71) ** 2; this.later(o, wait, () => this.turn(o, what, much, rank)); });
  }
  /** rank: where this person comes among their side, 0 to 1, so the same share of people always do the same amount. */
  private turn(o: One, what: Mood, much: number, rank: number) {
    const P = o.pose, up = (on: boolean) => { P.gait = on || !o.spot.sits ? 'stand' : 'sit'; o.mate.sits = P.gait === 'sit'; }, feel = (f: Feeling, k = 1) => { P.feel = { what: f, much: clamp(k * (0.55 + 0.45 * much)) }; }, keep = (d: Doing | null) => { P.doing = d; P.mate = d === 'comfort' || d === 'whisper' ? o.near?.mate ?? null : null; }, big = rank < 0.86 * (0.35 + 0.65 * much), rises = rank < 0.5 * much; o.mood = what; o.much = much; o.again = this.t + 0.6 + 2 * o.r(72); P.talk = 0; o.act = null; P.act = null;
    if (o.spot.side === 'press' && what !== 'hush') { feel(what === 'murmur' ? 'calm' : 'tense', 0.6); P.doing = o.thing === 'camera' || o.thing === 'phone' ? 'film' : 'write'; return; }
    switch (what) {
      case 'cheer': up(rises); feel(big ? (rank < 0.6 ? 'triumph' : 'relief') : 'amused', big ? 1 : 0.6); keep(!big ? null : rank < 0.3 ? 'cheer' : rank < 0.62 ? 'applaud' : rank < 0.72 && o.near ? 'comfort' : 'applaud'); break;
      case 'dismay': up(rises); feel(rank < 0.3 ? 'angry' : rank < 0.5 ? 'shock' : rank < 0.72 ? 'grief' : big ? 'grief' : 'tense', 1); keep(!big || rank < 0.3 ? null : rank < 0.5 ? 'head-in-hands' : rank < 0.62 ? 'slump' : rank < 0.72 && o.near ? 'comfort' : rank < 0.8 ? 'head-in-hands' : 'slump'); if (rank < 0.3) { P.talk = 1; o.again = this.t + 0.25; } break;
      case 'murmur': up(false); feel(o.r(73) > 0.5 ? 'tense' : 'amused', 0.5); keep(o.near && rank < 0.4 * (0.4 + much) ? 'whisper' : null); break;
      case 'stand': up(true); keep(null); break;
      case 'hush': up(false); feel('calm'); keep(null); break;
    }
  }
  /** What people do while nobody tells them anything, and while a mood lasts. */
  private idle(o: One) {
    const P = o.pose, roll = speck(Math.floor(this.t * 13), Math.floor(o.r(4) * 9999), 3), act = (g: Gesture) => { o.act = { what: g, from: this.t }; }; o.again = this.t + 2.5 + 7 * speck(Math.floor(this.t * 7), Math.floor(o.r(5) * 9999), 1);
    if (o.spot.side === 'press') { if (o.mood === 'hush' || !o.mood) P.doing = roll < 0.55 ? (o.thing === 'camera' || o.thing === 'phone' ? 'film' : 'write') : null; return; }
    if (o.mood === 'dismay' && P.talk) { act((['point', 'open-hands', 'shake', 'dismiss'] as const)[Math.floor(roll * 4)]); o.again = this.t + 1.9 + 1.2 * o.r(6); return; }
    if (o.mood === 'dismay' && !P.doing) { act(roll < 0.4 ? 'cover-face' : roll < 0.7 ? 'shake' : 'wipe-eyes'); return; } if (o.mood === 'cheer') { if (!P.doing) act('nod'); return; }
    if (o.mood === 'murmur') { if (P.doing === 'whisper') { if (roll < 0.3) { P.doing = null; act('nod'); } } else if (o.near && roll < 0.35) { P.doing = 'whisper'; P.mate = o.near.mate; } else if (roll < 0.6) act(roll < 0.47 ? 'shake' : 'shrug'); P.talk = !P.doing && roll > 0.7 ? 1 : 0; return; }
    if (this.toLook) { if (roll < 0.05) act('cough'); return; }   // everybody is watching something
    if (roll < 0.07 && o.r(8) > 0.4) act('check-watch'); else if (roll < 0.12) act('cough'); else if (roll < 0.17) act('sigh'); else if (roll < 0.23) act('look-down'); else if (roll < 0.3 && o.near) { P.doing = 'whisper'; P.mate = o.near.mate; this.later(o, 2 + 2 * o.r(9), () => { if (P.doing === 'whisper') P.doing = null; }); }
  }
  private move(o: One, dt: number) { const P = o.pose, w = Math.atan2(Math.sin(o.yaw - o.box.rotation.y), Math.cos(o.yaw - o.box.rotation.y)); if (this.t > 0) o.box.rotation.y += w * (1 - Math.exp(-dt * 5)); else o.box.rotation.y = o.yaw; o.risen = o.spot.sits ? clamp(o.risen + (o.pose.gait === 'sit' ? -dt : dt) / 0.95) : 0; { const e = o.risen * o.risen * (3 - 2 * o.risen) * 0.3; o.box.position.set(o.at.x + Math.sin(o.home) * e, o.at.y, o.at.z + Math.cos(o.home) * e); } o.mate.yaw = o.box.rotation.y; if (o.act) { const k = (this.t - o.act.from) / naturally(o.act.what); P.act = k < 1 ? { what: o.act.what, k } : null; if (k >= 1) o.act = null; } o.box.updateMatrixWorld(); o.pup.update(P, o.box, dt, o.U); }
  tick(dt: number) {
    this.t += dt; const live = this.live; if (!live || !this.place || !this.who.length) return; const D = live.image.data as Float32Array, every = this.who.length > 24 ? 2 : 1; this.n++;
    this.who.forEach((o, i) => {
      o.due += dt; if ((this.n + i) % every) return; if (o.next.length) { const now = o.next.filter((x) => x.at <= this.t); if (now.length) { o.next = o.next.filter((x) => x.at > this.t); now.forEach((x) => x.f()); } } if (this.t > o.again) this.idle(o); this.move(o, o.due); o.due = 0; const E = o.box.matrixWorld.elements, B = o.U.uBones.value, base = i * LIVE * 4;
      for (let b = 0; b < COUNT * 3; b += 3) { const x = B[b], y = B[b + 1], z = B[b + 2]; for (let r = 0; r < 3; r++) { const a = E[r], c = E[r + 4], d = E[r + 8], q = base + (b + r) * 4; D[q] = a * x.x + c * y.x + d * z.x; D[q + 1] = a * x.y + c * y.y + d * z.y; D[q + 2] = a * x.z + c * y.z + d * z.z; D[q + 3] = a * x.w + c * y.w + d * z.w + E[r + 12]; } } o.U.uFace.value.forEach((f, k) => { const q = base + (FACE + k) * 4; D[q] = f.x; D[q + 1] = f.y; D[q + 2] = f.z; D[q + 3] = f.w; });
    });
    this.sense(this.n % this.who.length); live.needsUpdate = true; this.place.stale = true; void noise;
  }
  dispose() { this.gone = true; this.mesh.removeFromParent(); this.clumps.forEach((c) => c.geometry.dispose()); this.textures.forEach((t) => t.dispose()); this.material?.dispose(); this.depth?.dispose(); this.who = []; this.live = null; }
}
