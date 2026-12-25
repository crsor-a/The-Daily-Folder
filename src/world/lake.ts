// A lake, or anything else with a flat top: true reflections broken up by real waves, a bottom you can see near the shore, wind crossing it,
// a path of light under a low sun or moon, rings from the rain, and ice that grows out from the shore.
//
//   const lake = new Lake(world, { at: [0, -900, 1400], depth });      // puts itself in the scene
//   lake.ring(x, z);  lake.height(x, z);  lake.iceAt(x, z);  lake.hole = { x, z, r: 0.14 };
//
// How it works, and what it costs, is in docs/environment-engine.md.
import * as THREE from 'three';
import { FROZEN, LAKE_FRAGMENT, LAKE_VERTEX, frozen } from './lake.glsl';
import { LEVELS, type Level } from './quality';
import { Pass, picture, type Uniforms } from './pass';
import { Reflection } from './reflection';
import { CAUSTIC, COUNT, RING_LIFE, TILE, TILES, Waves, lapping, ringAt, type Ring } from './waves';
import { Mist } from './mist';
import type { World } from './world';

export interface LakeOptions {
  /** Height of the surface. */
  level?: number;
  /** The square of ground the map covers: its middle, and half its width, in metres. */
  at: [x: number, z: number, half: number];
  /** R: metres of water, positive under the lake, negative on land. Linear filtering. The first row of the picture is the −z edge, the first column the −x edge. */
  depth: THREE.Texture;
  /** Flat things over the water that lamplight can't get through, such as a dock: x from, x to, z from, z to, and how high it is. At most two. */
  lids?: [x0: number, x1: number, z0: number, z1: number, y: number][];
  /** A second, finer map of the shore people stand on, for a lake kilometres across. The same kind of picture; it fades into the big one at its edges. */
  near?: { at: [x: number, z: number, half: number]; depth: THREE.Texture };
  /** How far out the water reaches from the camera, in metres. */
  far?: number;
  /** Called just before (true) and after (false) the reflection is drawn, so the game can leave small things out of it. */
  mirror?: (on: boolean) => void;
  /** For ground made of blocks: snow lying on the ice changes whole blocks of this size at a time, in metres. Left out, it lies smooth. */
  block?: number;
  /** The water's own colour, as the share of daylight it gives back when it's deep. Left out, a clear mountain lake. */
  tint?: [number, number, number];
}

const MAP = 512, RINGS = 10;
/** One of the maps, on the processor. */
type Chart = { x: number; z: number; half: number; d: Float32Array };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export class Lake {
  readonly mesh: THREE.Mesh;
  /** A drilled hole that stays open in the ice. */
  hole: { x: number; z: number; r: number } | null = null;
  /** How far the ice has got, 0 none, 1 right across. Follows the weather unless you set it. */
  ice: number | null = null;
  readonly level: number;
  /** What rises off it on a cold, still morning. `mist.amount` sets how much, 0 to 1; null follows the weather and the clock. */
  readonly mist: Mist;
  private U: Uniforms; private waves = new Waves(); private tiles: THREE.WebGLRenderTarget[]; private light: THREE.WebGLRenderTarget; private add: Pass; private gather: Pass; private seen: Reflection; private mat: THREE.ShaderMaterial; private rings: Ring[] = []; private maps: Chart[]; private off: (() => void)[]; private t = 0; private count = 0; private is: Level | null = null; private ownU: Uniforms;

  constructor(private world: World, private o: LakeOptions) {
    const level = this.level = o.level ?? 0, { U, sky } = world.parts, gl = world.gl; this.U = U;
    world.wear('WX_LAKE', { uMirrorAir: { value: new THREE.Vector4(0, level, 0, 0) }, uWaterLine: { value: new THREE.Vector4(level, 0, 0, 0) }, uCaustic: { value: null } });
    const tile = (n: number) => { const t = picture(n, n, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); t.texture.anisotropy = 8; return t; }, small = world.parts.level === 'high' || world.parts.level === 'rich' ? 256 : 128;
    this.tiles = [tile(128), tile(small), tile(small)]; this.light = tile(256); U.uCaustic.value = this.light.texture;
    const w = { uWave: { value: Array.from({ length: COUNT }, () => new THREE.Vector4()) }, uTile: { value: 1 } }; this.add = new Pass(gl, TILE, w, { name: 'waves' }); this.gather = new Pass(gl, CAUSTIC, w, { name: 'caustics' });
    this.seen = new Reflection(world, level, world.parts.level === 'low' ? 0 : 4); this.maps = [{ at: o.at, depth: o.depth }, ...(o.near ? [o.near] : [])].map((m) => ({ x: m.at[0], z: m.at[1], half: m.at[2], d: this.read(gl, m.depth) }));
    this.ownU = {
      uWaveA: { value: this.tiles[0].texture }, uWaveB: { value: this.tiles[1].texture }, uWaveC: { value: this.tiles[2].texture }, uGain: { value: new THREE.Vector4() }, uPawWay: { value: new THREE.Vector2(world.wind.x, world.wind.z) },
      uLakeMap: { value: o.depth }, uLakeAt: { value: new THREE.Vector4(o.at[0], o.at[1], o.at[2], level) }, uLakeFine: { value: o.near?.depth ?? o.depth }, uFineAt: { value: new THREE.Vector4(...(o.near?.at ?? [0, 0, 0]), 0) }, uIceOn: { value: 0 }, uHole: { value: new THREE.Vector3() }, uBlock: { value: o.block ?? 0 }, uLap: { value: 0.006 }, uLid: { value: [0, 1].map((i) => { const l = o.lids?.[i]; return l ? new THREE.Vector4((l[0] + l[1]) / 2, (l[2] + l[3]) / 2, (l[1] - l[0]) / 2, (l[3] - l[2]) / 2) : new THREE.Vector4(0, 0, -1, -1); }) }, uLidY: { value: new THREE.Vector2(o.lids?.[0]?.[4] ?? 0, o.lids?.[1]?.[4] ?? 0) }, uTint: { value: new THREE.Vector3(...(o.tint ?? [0.0075, 0.031, 0.037])) },
      uMirror: { value: this.seen.target.texture }, uMirrorZ: { value: this.seen.target.depthTexture }, uMirrorSees: { value: this.seen.sees }, uMirrorBack: { value: this.seen.back }, uMirrorDot: { value: 0 }, uSkyCube: { value: sky.around }, uCubeK: { value: 1 },
      uKeyShadow: { value: null }, uKeyShadowM: { value: new THREE.Matrix4() }, uRings: { value: Array.from({ length: RINGS }, () => new THREE.Vector4()) }, uRingN: { value: 0 }, uCalm: { value: 1 },
    };
    // Rings of squares round the camera, close together where they're near. It moves with the camera, a step at a time
    const spokes = 192, steps = 96, far = o.far ?? 7000, pos: number[] = [0, 0, 0], idx: number[] = []; for (let r = 0; r < steps; r++) { const R = 0.4 * Math.pow(far / 0.4, (r / (steps - 1)) ** 1.02); for (let a = 0; a < spokes; a++) { const A = ((a + (r % 2) / 2) / spokes) * Math.PI * 2; pos.push(Math.cos(A) * R, 0, Math.sin(A) * R); } }
    for (let a = 0; a < spokes; a++) idx.push(0, 1 + ((a + 1) % spokes), 1 + a); for (let r = 0; r < steps - 1; r++) for (let a = 0; a < spokes; a++) { const i = 1 + r * spokes + a, j = 1 + r * spokes + ((a + 1) % spokes); if (r % 2) idx.push(i, j, j + spokes, i, j + spokes, i + spokes); else idx.push(i, j, i + spokes, j, j + spokes, i + spokes); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    // Drawn after everything solid but before the sky, letting the bottom show through by as much as it doesn't reflect
    this.mat = world.shader({ name: 'lake', uniforms: this.ownU, vertex: LAKE_VERTEX, fragment: LAKE_FRAGMENT, defines: { RING_MAX: RINGS, LOOKS: 3 }, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation });
    const mesh = this.mesh = new THREE.Mesh(g, this.mat); mesh.name = 'lake'; mesh.position.y = level; mesh.frustumCulled = false; mesh.renderOrder = 800; mesh.receiveShadow = true; world.add(mesh);
    this.mist = new Mist(world, this.ownU.uLakeAt.value, o.depth);
    this.off = [world.onFrame((t, dt) => this.tick(t, dt)), world.early((dt) => this.early(dt))];
  }
  /** Called every frame by itself. Calling it as well does no harm. */
  tick(t: number, _dt: number) {
    if (t === this.t && this.count) return; const w = this.world, c = w.now?.conditions; this.t = t; this.waves.at(t); this.rings = this.rings.filter((r) => t - r.at < RING_LIFE); void c;
  }
  /** The surface here, with its waves: for floats, boats and posts. */
  height(x: number, z: number): number {
    const d = this.deep(x, z), ice = this.iceAt(x, z), k = 1 - ice; if (this.inHole(x, z)) return this.level - 0.07 + this.ringing(x, z); if (k <= 0) return this.level; const s = Math.min(1, Math.max(0, d / 0.9)), shoal = s * s * (3 - 2 * s);
    return this.level + k * (this.waves.height(x, z, shoal) + (d < 2.5 ? lapping(x, z, d, this.t, this.ownU.uLap.value) : 0) + this.ringing(x, z));
  }
  private ringing(x: number, z: number) { let h = 0; for (const r of this.rings) h += ringAt(Math.hypot(x - r.x, z - r.z), this.t - r.at, r.strength); return h; }
  private inHole(x: number, z: number) { return !!this.hole && Math.hypot(x - this.hole.x, z - this.hole.z) < this.hole.r; }
  /** A ripple spreading out. strength 1 is a float landing; a big fish is about 3. */
  ring(x: number, z: number, strength = 1) { if (this.iceAt(x, z) > 0.5 && !this.inHole(x, z)) return; if (this.rings.length >= RINGS) this.rings.shift(); this.rings.push({ x, z, at: this.t, strength }); }
  /** 0 open water, 1 ice you could stand on. A drilled hole is open water. */
  iceAt(x: number, z: number): number { if (this.inHole(x, z)) return 0; const k = Math.min(1, Math.max(0, frozen(x, z, this.deep(x, z), this.ownU.uIceOn.value) / 0.1)); return k * k * (3 - 2 * k); }
  /** Metres of water here, from the map. Negative on land. */
  deep(x: number, z: number): number {
    const [far, near] = this.maps, k = near ? smooth(0.98, 0.8, Math.max(Math.abs(x - near.x), Math.abs(z - near.z)) / near.half) : 0; if (k >= 1) return this.look(near, x, z); const d = this.look(far, x, z); return k > 0 ? d + (this.look(near, x, z) - d) * k : d;
  }
  private look({ x: cx, z: cz, half, d: m }: Chart, x: number, z: number): number {
    const u = Math.min(MAP - 1.001, Math.max(0, ((x - cx) / half * 0.5 + 0.5) * MAP - 0.5)), v = Math.min(MAP - 1.001, Math.max(0, ((z - cz) / half * 0.5 + 0.5) * MAP - 0.5)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = j * MAP + i;
    return (m[a] * (1 - f) + m[a + 1] * f) * (1 - g) + (m[a + MAP] * (1 - f) + m[a + MAP + 1] * f) * g;
  }
  /** Copies a map to the processor once, whatever kind of texture it is. */
  private read(gl: THREE.WebGLRenderer, depth: THREE.Texture): Float32Array {
    const t = new THREE.WebGLRenderTarget(MAP, MAP, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), p = new Pass(gl, 'uniform sampler2D uFrom; void main() { outColor = vec4(textureLod(uFrom, vUv, 0.).r, 0., 0., 1.); }', { uFrom: { value: depth } }), all = new Float32Array(MAP * MAP * 4), was = gl.getRenderTarget();
    p.run(t); gl.readRenderTargetPixels(t, 0, 0, MAP, MAP, all); gl.setRenderTarget(was); p.dispose(); t.dispose(); return Float32Array.from({ length: MAP * MAP }, (_, i) => all[i * 4]);
  }
  /** Everything that has to wait for this moment's light: the waves' pictures, and the reflection. */
  private early(dt: number) {
    const { world, U, ownU: u } = this, { sky, key, level, count, jumped } = world.parts, q = LEVELS[level], c = world.now?.conditions; if (!c) return;
    if (this.is !== level) { this.is = level; this.mat.defines.LOOKS = q.lake[2]; this.mat.needsUpdate = true; }
    const cam = new THREE.Vector3().setFromMatrixPosition(world.camera.matrixWorld), far = Math.hypot(cam.x - this.mesh.position.x, cam.z - this.mesh.position.z); if (far > 0.5) { this.mesh.position.set(Math.round(cam.x * 2) / 2, this.level, Math.round(cam.z * 2) / 2); this.mesh.updateMatrixWorld(); }
    // Waves
    this.waves.blow(c.wind, world.wind.x, world.wind.z, jumped || !this.count ? 0 : dt * (1 + 40 * world.rush)); this.waves.at(this.t); u.uGain.value.set(...this.waves.gain); u.uLap.value = 0.007 + 0.0022 * Math.min(12, c.wind); const uw = this.add.uniforms;
    this.waves.sets.forEach((set, i) => { set.forEach((w, k) => uw.uWave.value[k].set(w.m, w.n, w.slope, w.phase)); uw.uTile.value = TILES[i].size; this.add.run(this.tiles[i]); if (i === 1) this.gather.run(this.light); });
    this.rings.forEach((r, i) => u.uRings.value[i].set(r.x, r.z, this.t - r.at, r.strength)); u.uRingN.value = this.rings.length;
    // Ice
    u.uIceOn.value = this.ice ?? U.uIce.value; if (this.hole) u.uHole.value.set(this.hole.x, this.hole.z, this.hole.r); else u.uHole.value.z = 0;
    U.uWaterLine.value.set(this.level, u.uLap.value, Math.min(1, u.uIceOn.value * 1.6), this.waves.gain[1]);
    this.mist.tick(world.now.time, world.now.heavens.sunAlt, c, u.uIceOn.value, dt, jumped || count === 0 || !this.count);
    // What it mirrors. A new picture every few frames is enough: the old one still knows where everything was
    const [share, every] = q.lake; if (count === 0 || jumped || world.rush > 0 || this.seen.dot === 0 || this.count % every === 0) { const on = this.seen.draw(share, count === 0, [this.mesh], this.o.mirror); u.uMirrorDot.value = on ? this.seen.dot : 0; }
    const s = key.shadow; u.uKeyShadow.value = s.map?.depthTexture ?? null; u.uKeyShadowM.value.copy(s.matrix); u.uCubeK.value = (U.uPre.value / sky.envPre) * sky.sinceEnv; u.uSkyCube.value = sky.around; this.count++;
  }
  dispose() {
    this.off.forEach((f) => f()); this.mist.dispose(); this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mat.dispose(); this.seen.dispose(); this.add.dispose(); this.gather.dispose(); for (const t of [...this.tiles, this.light]) t.dispose(); this.U.uCaustic.value = null;
  }
}
export { FROZEN };
