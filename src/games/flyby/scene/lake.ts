// Lake Willow, put together: the land, the road and the car park on it, the woods, the water, and everything somebody has built there.
import * as THREE from 'three';
import { Land, type Paths } from '../../../voxel/land';
import { Forest } from '../../../voxel/forest';
import { Undergrowth } from '../../../voxel/undergrowth';
import { loadPlace, type Place } from '../../../voxel/place';
import { Lake, type World } from '../../../world';
import own from './materials.json';
import { beside, DOCK, line, LOT, onLot, ROAD, ROAD_WIDE, TRAIL, TRAIL_WIDE } from './layout';

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A patchy number from 0 to 1 that is the same for everybody. */
const lattice = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export function patchy(x: number, z: number, wave: number, seed = 0) { const u = x / wave + seed * 17.3, v = z / wave - seed * 9.1, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (lattice(i, j) * (1 - a) + lattice(i + 1, j) * a) * (1 - b) + (lattice(i, j + 1) * (1 - a) + lattice(i + 1, j + 1) * a) * b; }

/** Where the rowing boat is tied up: lake.py puts it there. */
const BOAT = [-3.35, 8.2];
export interface LakeOptions { base: string; day: string; calm: boolean }
export class LakeWillow {
  readonly group = new THREE.Group(); private stops: (() => void)[] = []; private each: ((t: number, dt: number) => void)[] = [];
  private constructor(readonly world: World, readonly land: Land, readonly o: LakeOptions) {}

  static async load(world: World, o: LakeOptions): Promise<LakeWillow> {
    const road = line(ROAD, 4), trail = line(TRAIL, 0.6), byRoad = beside(road), byTrail = beside(trail, 24), paths = { road: (x: number, z: number) => byRoad(x, z) - ROAD_WIDE / 2, trail: (x: number, z: number) => Math.max(0, byTrail(x, z) - TRAIL_WIDE * 0.32), lot: onLot };
    const away = (l: [number, number, number][]) => (x: number, z: number) => { let r = 1e18; for (const p of l) { const u = p[0] - x, v = p[2] - z, d = u * u + v * v; if (d < r) r = d; } return Math.sqrt(r); }, toRoad = away(line(ROAD, 30)), toTrail = away(line(TRAIL, 6)), near = (x: number, z: number) => Math.min(Math.hypot(x, z < 0 ? z : z > 16 ? z - 16 : 0, 1.2), Math.hypot(toTrail(x, z), 20), Math.hypot(Math.max(0, toRoad(x, z) - 15), 38));
    // Trees stand on ground that isn't too steep or too high or too near the water, in patches, and never where somebody has cleared them
    const woods = (x: number, z: number, y: number, up: number) => {
      if (y < 0.7) return 0; const clear = Math.min(paths.road(x, z) - 4.6, paths.trail(x, z) - 1.5, paths.lot(x, z) - 4.2); if (clear < 0) return 0; const line_ = 1010 + (patchy(x, z, 420, 1) - 0.5) * 420, thin = patchy(x, z, 60, 2) * 0.55 + patchy(x, z, 260, 3) * 0.45, dock = Math.hypot(x, z - 13);
      return smooth(0.66, 0.8, up) * smooth(line_ + 60, line_ - 240, y) * smooth(0.7, 1.8, y) * smooth(0.18, 0.4, thin + (dock < 60 ? 0.12 : 0)) * (0.12 + 0.88 * smooth(0, 9, clear)) * smooth(5, 9, dock);
    };
    const land = await Land.load(world, { url: `${o.base}land.bin`, near, paths, woods }), me = new LakeWillow(world, land, o); me.group.add(land.group); me.lay(line(ROAD, 1.6)); me.season(); me.plant(paths); me.fill(); me.place = await loadPlace(world, { base: o.base, own, name: 'lake', calm: o.calm, split: true }); me.group.add(me.place.group); me.place.enter(); world.add(me.group); return me;
  }
  height(x: number, z: number) { return this.land.height(x, z); }

  /** The road and the car park: thin skins on the ground made for them. */
  private lay(road: [number, number, number][]) {
    const half = ROAD_WIDE / 2, ACROSS = [-half - 0.7, -half, -half / 2, 0, half / 2, half, half + 0.7], pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []; let along = 0; const n = ACROSS.length, add = (from: number) => { for (let i = from; i < pos.length / 3 - n; i += n) for (let k = 0; k < n - 1; k++) idx.push(i + k, i + k + 1, i + k + n, i + k + 1, i + k + n + 1, i + k + n); };
    const put = (l: [number, number, number][]) => { const from = pos.length / 3; along = 0; l.forEach((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz) || 1, rx = -dz / len, rz = dx / len; if (i) along += Math.hypot(p[0] - l[i - 1][0], p[2] - l[i - 1][2]); for (const u of ACROSS) { const e = Math.abs(u) / half, y = p[1] + 0.05 * (1 - e * e) - (e > 1.01 ? 0.22 : 0); pos.push(p[0] + rx * u, y, p[2] + rz * u); nor.push(rx * e * 0.03 * Math.sign(u), 1, rz * e * 0.03 * Math.sign(u)); uv.push(u, along); } }); add(from); };
    put(road); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('road', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const mat = this.land.material('road', { uRoadHalf: { value: half }, uRoadLine: { value: 1 } }); mat.side = THREE.DoubleSide;
    const w = LOT.x[1] - LOT.x[0], d = LOT.z[1] - LOT.z[0], cx = (LOT.x[0] + LOT.x[1]) / 2, cz = (LOT.z[0] + LOT.z[1]) / 2, lot = new THREE.PlaneGeometry(w + 1.2, d + 1.2, 12, 9).rotateX(-Math.PI / 2).translate(cx, LOT.y + 0.03, cz), lm = this.land.material('lot', { uLot: { value: new THREE.Vector4(cx, cz, w / 2, d / 2) } });
    for (const [geo, m] of [[g, mat], [lot, lm]] as const) { const q = new THREE.Mesh(geo, m); q.receiveShadow = true; q.userData.weather = { shelter: false }; q.userData.still = true; this.group.add(q); }
  }
  /** Where the lasting snow lies and what colour the grass is, from the date. */
  private season() { const d = new Date(`${this.o.day}T12:00:00`), m = d.getMonth() + d.getDate() / 31, cold = 0.5 + 0.5 * Math.cos(((m - 0.9) / 12) * Math.PI * 2), U = this.land.U; U.uLandLine.value = 1620 - 1050 * cold; U.uLandAutumn.value = smooth(8.4, 9.6, m) * (1 - smooth(10.4, 11.4, m)); U.uLandBare.value = m > 10.4 || m < 3.2 ? 1 - smooth(2.2, 3.6, m < 6 ? m : 0) : 0; }
  place!: Place; water!: Lake; /** For things not worth drawing twice, once in the lake as well: called with whether they may show. */ unseen: ((show: boolean) => void) | null = null;
  private fill() { const at: [number, number, number] = [340, -2245, 3400]; this.water = new Lake(this.world, { at, depth: this.land.depths(at), far: 6500, block: 0.05, near: { at: [0, 0, 64], depth: this.land.depths([0, 0, 64], 768) }, lids: [[-DOCK.wide, DOCK.wide, 0, DOCK.platform, DOCK.deck], [-DOCK.half, DOCK.half, DOCK.platform, DOCK.shore, DOCK.deck]], mirror: (on) => { this.floor.group.visible = !on; this.unseen?.(!on); } }); this.stops.push(() => this.water.dispose()); }
  forest!: Forest; floor!: Undergrowth;
  private plant(paths: Paths) {
    const U = this.land.U; this.forest = new Forest(this.world, this.land, { seed: this.o.day, autumn: U.uLandAutumn.value, bare: U.uLandBare.value, middle: [30, 260], reach: 820, far: 5200, clear: (x, z) => z < 24 && Math.abs(x) < 7, leafy: (x, z) => smooth(0.56, 0.74, patchy(x, z, 90, 5)) * 0.75 + (this.land.height(x, z) < 5 ? 0.08 : 0) });
    const m = Number(this.o.day.slice(5, 7)); this.floor = new Undergrowth(this.land, { autumn: U.uLandAutumn.value, bare: U.uLandBare.value, flowers: m > 4 && m < 9 ? 1 : 0, patchy, clear: (x, z) => Math.min(paths.road(x, z) - 0.9, paths.trail(x, z) - 0.25, paths.lot(x, z) - 0.9, Math.max(Math.abs(x) - DOCK.half - 0.2, z - DOCK.shore - 0.6)) });
    this.group.add(this.forest.group, this.floor.group);
  }
  tick(t: number, dt: number) { this.land.tick(); this.forest.tick(); this.floor.tick(this.world.camera, this.world.now.conditions.settled); this.place.tick(t, dt); this.moor(dt); this.each.forEach((f) => f(t, dt)); }
  private rides = [0, 0, 0];
  /** The rowing boat rides the waves on its rope, slower than the water because it's heavy. Ice holds it still. */
  private moor(dt: number) {
    const boat = this.place.parts.boat; if (!boat) return; const w = this.water, still = this.o.calm || w.iceAt(BOAT[0], BOAT[1]) > 0.3, h = (z: number, x = 0) => (still ? 0 : w.height(BOAT[0] + x, BOAT[1] + z)), bow = h(1.4), stern = h(-1.4), k = 1 - Math.exp(-Math.min(dt, 0.1) * 2.2), r = this.rides;
    [(bow + stern) / 2 - (still ? 0 : w.level), (stern - bow) / 2.8, (h(0, 0.55) - h(0, -0.55)) / 1.1].forEach((v, i) => { r[i] += (v * [0.8, 0.7, 0.8][i] - r[i]) * k; }); boat.position.y = r[0]; boat.rotation.set(r[1], 0, r[2]);
  }
  dispose() { this.stops.forEach((f) => f()); this.forest.dispose(); this.floor.dispose(); this.place.dispose(); this.land.dispose(); }
}
export { DOCK };
