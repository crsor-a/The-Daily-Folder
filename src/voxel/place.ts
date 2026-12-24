// A finished place, indoors or out: blocks, windows, clear glass, flames, reflections, and light that answers to the real sky.
// Everything it needs to know was written into the packed file by the room's script (tools/voxel/scene.py), so a game only says what is outside the windows.
//
//   const kitchen = await loadPlace(world, { base: `${import.meta.env.BASE_URL}mygame/`, name: 'kitchen' });
//   kitchen.enter(); world.step(0); kitchen.shine();              // on screen, then photographed for its own reflections
//   world.onFrame((t, dt) => kitchen.tick(t, dt));
import * as THREE from 'three';
import { pane, type World } from '../world';
import { clearMaterial, roomReads } from './clear';
import { breath, buildFire, FLAME, flicker, stutter, type Fire } from './fx';
import { grow, growSplit } from './grown';
import type { Glass, How } from './load';
import { ROOM_READ } from './material';
import { Mirror } from './mirror';
import { loadRoom, picture, Room } from './room';
import type { Blocks } from './palette';

export interface PlaceOptions {
  /** Where the files are, with a slash on the end, and which one. */
  base: string; name: string;
  /** Materials only this game has: its own materials.json. */
  own?: unknown;
  /** The game's pictures (for materials of kind "picture"): a file with them stacked in a column, and how many. */
  pictures?: string; pics?: number;
  /** What's outside the windows, as shader code (see world/glass.ts), and the uniforms it reads. Left out, there is only the sky. */
  outside?: { code: string; uniforms?: Record<string, { value: unknown }> };
  /** The player asked for less movement: candles hold still. */
  calm?: boolean;
  /** Draw it in pieces, leaving out whatever the camera can't see. The picture is the same; worth it for a big place. */
  split?: boolean;
}
const V = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]), smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, luma = (v: THREE.Vector3) => v.x * 0.2126 + v.y * 0.7152 + v.z * 0.0722;
/** Which way a sheet of glass faces the world outside. */
export const outward = (w: Glass) => { const n = new THREE.Vector3(-Math.sin((w.turn * Math.PI) / 180), 0, -Math.cos((w.turn * Math.PI) / 180)); if (!w.lean) return n; const a = (w.lean * Math.PI) / 180; return n.multiplyScalar(Math.cos(a)).setY(Math.sin(a)); };
const NOTHING = 'vec4 outside(vec3 eye, vec3 d, float blur) { return vec4(0.); }';
const DIMMED = 0.62, HOT = 13;   // how far the camera follows a dark room down, and the brightest a patch of sun may look

export class Place {
  readonly group = new THREE.Group(); readonly kind: 'room' | 'open'; readonly box: THREE.Box3; readonly eye: THREE.Vector3;
  /** Set when something in the room moved, so the floor's reflection is drawn again. */
  stale = true;
  /** Air stirred by someone passing: makes the candles lean for a moment. */
  stir = 0;
  /** Whether it is drawn in pieces, which also asks people in it to go easy on the graphics card. */
  get split() { return !!this.o.split; }
  /** Fades the whole room: 1 is as it should be. */
  dim = 1;
  /** Takes over the exposure: how bright the camera sees the room's own light. Normally the room's script says, or it follows the light by itself. */
  exposure: number | 'auto';
  private stirred = 0; private mirror: Mirror | null = null; private cam = new THREE.Matrix4(); private warm = { value: 1 }; private fires: Fire[] = []; private stops: (() => void)[] = []; private dials: Record<string, number> = {}; private how: Record<string, How> = {}; private sunny: boolean; private k = 0; private lights: THREE.PointLight[] = [];
  private inside: Parameters<World['indoors']>[0] | null = null; private six = Array.from({ length: 6 }, () => new THREE.Vector3());

  constructor(readonly world: World, readonly room: Room, clear: ReturnType<typeof Room.clear>, private o: PlaceOptions) {
    const h = room.head, U = room.U, g = this.group, p = h.place ?? {}, windows = h.windows ?? []; g.name = h.name; g.add(room.group); g.visible = false; this.kind = h.kind === 'open' ? 'open' : 'room'; this.exposure = p.exposure ?? 'auto'; this.sunny = this.kind === 'room' && h.groups.includes('day');
    room.group.updateMatrixWorld(true); this.box = p.box ? new THREE.Box3(V(p.box[0]), V(p.box[1])) : new THREE.Box3().setFromObject(room.group); this.eye = p.eye ? V(p.eye) : this.box.getCenter(new THREE.Vector3()).setY(this.box.min.y + 1.5);
    for (const n of h.groups) { const w = h.how?.[n] ?? { like: 'steady', colour: [1, 1, 1], level: 1, phase: 0 }; this.how[n] = w as How; this.dials[n] = w.level; }

    // Windows: rain, frost, the room mirrored in them, and whatever the game says is out there
    const out = o.outside, see = out?.code ?? NOTHING, uniforms = { ...out?.uniforms, ...roomReads(U) };
    for (const w of windows) { const m = pane(world, { width: w.w, height: w.h, bay: w.bay, first: w.first, outside: see, inside: `${ROOM_READ}\nvec3 inside(vec3 p, vec3 r) { return roomSeen(p, r, .04); }`, uniforms, mirror: w.mirror ?? 0.8 }); m.position.copy(V(w.at)); m.rotation.y = (w.turn * Math.PI) / 180; if (w.lean) { m.rotation.order = 'YXZ'; m.rotation.x = (w.lean * Math.PI) / 180; } g.add(m); }
    // Shop windows and the like, seen from the street: dark glass with the sky in it
    for (const w of h.panes ?? []) { const m = world.shader({ name: 'shopfront', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true, uniforms: roomReads(U), vertex: 'out vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }', fragment: `in vec3 vP, vN; ${ROOM_READ} void main() { vec3 d = normalize(vP - cameraPosition), n = dot(d, vN) < 0. ? normalize(vN) : -normalize(vN), r = reflect(d, n); float f = .06 + .94 * pow(1. - abs(dot(d, n)), 5.); vec3 k = uBoxHi.x < 900. ? roomSeen(vP, r, .05) : skyLight(vec3(r.x, max(r.y, .02), r.z)); outColor = vec4(throughAir(k * f, cameraPosition, vP), f + .04); }` }), q = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.h), m); q.position.copy(V(w.at)); q.rotation.y = (w.turn * Math.PI) / 180; q.renderOrder = 945; q.userData.weather = { shelter: false }; g.add(q); }

    // The thickness of the walls, for the sun's shadow only: what you see of a wall is a thin skin, and light would creep in where two of them meet
    if (h.shades?.length && (this.sunny || this.kind === 'open')) {
      const one = new THREE.BoxGeometry(), solid = new THREE.InstancedMesh(one, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.FrontSide }), h.shades.length), m = new THREE.Matrix4(), at = new THREE.Vector3(), size = new THREE.Vector3(), q = new THREE.Quaternion();
      h.shades.forEach(([a, b], i) => solid.setMatrixAt(i, m.compose(at.set(a[0] + b[0], a[1] + b[1], a[2] + b[2]).multiplyScalar(0.5), q, size.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])))); solid.castShadow = true; solid.frustumCulled = false; solid.name = 'shades'; solid.userData.weather = false; if (o.split) solid.userData.still = true; g.add(solid);
    }
    // Outdoors, the same bit of code that fills a window paints the far distance: a town, hills, the sea
    if (this.kind === 'open' && out) {
      const far = world.shader({ name: 'horizon', transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { ...out.uniforms }, vertex: 'out vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); gl_Position = p; }', fragment: `in vec3 vD; uniform float uTime, uRain, uFrost, uSettled, uWet; uniform vec4 uWindV; ${see} void main() { vec4 c = outside(cameraPosition, normalize(vD), 0.); if (c.a < .004) discard; outColor = c; }` });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), far); dome.frustumCulled = false; dome.renderOrder = -5; dome.name = 'horizon'; dome.userData.weather = false; g.add(dome);
    }

    if (this.kind === 'room') {
      // Nothing behind the walls: without this, the sky shows through the gap under a door. Sides with a window are left off
      const lo = this.box.min.clone().addScalar(-0.35), hi = this.box.max.clone().addScalar(0.35), open = [false, false, false, false, false, false], sides = new THREE.Vector4(0, 0, 0, 0);   // the box's faces: +x −x +y −y +z −z
      for (const w of windows) {
        if (w.lean) { [0, 1, 2, 4, 5].forEach((i) => { open[i] = true; }); continue; }   // a glass roof looks out on every side: nothing black but under the floor
        const n = outward(w), f = Math.abs(n.x) > Math.abs(n.z) ? (n.x > 0 ? 0 : 1) : n.z > 0 ? 4 : 5; open[f] = true; const at = V(w.at); if (f === 0) hi.x = Math.min(hi.x, at.x); else if (f === 1) lo.x = Math.max(lo.x, at.x); else if (f === 4) hi.z = Math.min(hi.z, at.z); else lo.z = Math.max(lo.z, at.z);
        const size = this.box.getSize(new THREE.Vector3()), wall = (f < 2 ? size.z : size.x) * size.y; if (w.w * w.h > wall * 0.6) sides.setComponent([3, 2, 0, 0, 1, 0][f], 1);
      }
      const d = hi.clone().sub(lo), shell = new THREE.BoxGeometry(d.x, d.y, d.z).translate((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (lo.z + hi.z) / 2), all = Array.from(shell.index!.array); shell.setIndex(all.filter((_, i) => !open[Math.floor(i / 6)]));
      const dark = new THREE.Mesh(shell, new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, fog: false })); dark.userData.weather = false; g.add(dark); this.sides = sides;
      const spill = windows.filter((w) => w.spill !== false), n = spill.length === 1 ? 3 : 1, at = spill.flatMap((w) => Array.from({ length: n }, (_, i) => { const t = (w.turn * Math.PI) / 180, k = n === 1 ? 0 : (i - 1) * 0.3 * w.w; return V(w.at).add(new THREE.Vector3(Math.cos(t) * k, 0, -Math.sin(t) * k)).addScaledVector(outward(w), 1.6); })), roof = p.roof ?? { x: [this.box.min.x - 0.5, this.box.max.x + 0.5], z: [this.box.min.z - 0.1, this.box.max.z + 0.5], y: this.box.max.y + 0.7 }, mid = this.box.getCenter(new THREE.Vector3());
      this.inside = { roof: { x: [...roof.x], z: [...roof.z], y: roof.y }, above: p.above, view: p.view, city: p.city, spill: at.slice(0, 4).map((a) => ({ at: [a.x, a.y, a.z], colour: [3.4, 2.5, 1.5] })), sun: this.sunny ? { x: mid.x, y: mid.y, z: mid.z, r: this.box.getSize(new THREE.Vector3()).length() / 2 + 0.5 } : undefined };
    }
    clear.forEach(({ name, block: b, geometry }, i) => { const m = new THREE.Mesh(geometry, clearMaterial(world, U, { tint: b.tint, body: b.body, glow: b.warm ? this.warm : undefined })); m.name = name; m.renderOrder = 955 + i; m.userData.weather = { shelter: false }; g.add(m); });
    for (const f of Object.values(room.flames)) (f.material as THREE.MeshBasicMaterial).color.copy(FLAME);
    for (const f of h.fires ?? []) { const x = buildFire(world, V(f.a), V(f.b), f.h); this.fires.push(x); g.add(x.group); }
    for (const x of h.grown ?? []) for (const m of o.split ? growSplit(x) : [grow(x)]) { g.add(m); this.stops.push(() => m.dispose()); }
    for (const b of h.beacons ?? []) { const l = world.lamp(V(b.at), b.cd, new THREE.Color(...(b.colour as [number, number, number])), this.how[b.group]?.like !== 'steady', true); l.visible = false; this.lights.push(l); }
    if (p.mirror !== undefined) { this.mirror = new Mirror(world.gl, new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, p.mirror, 0), 0.5, ['weather']); U.uMirrorAt.value.set(0, p.mirror, 0, 1); }
    if (typeof this.exposure === 'number') U.uRoomK.value = this.exposure; for (const n of h.groups) room.lamps[n].level = this.dials[n];
  }
  private sides = new THREE.Vector4(0, 0, 0, 0);
  /** Screens in the place, by name: lay HTML on them with layOver() from screens.ts. */
  get screens() { return this.room.head.screens ?? {}; }
  get shots() { return this.room.head.shots ?? {}; }
  /** Pieces that move, by name. Set `stale` after moving one if the floor is polished. */
  get parts() { return this.room.parts; }
  /** Turns lamp groups up or down. A flickering group still flickers. */
  level(l: Record<string, number>) { for (const [k, v] of Object.entries(l)) if (k in this.dials) this.dials[k] = v; }
  /** Makes this the place the camera is in. */
  enter() {
    this.group.visible = true; this.lights.forEach((l) => { l.visible = true; }); this.stale = true;
    if (this.inside) this.world.indoors(this.inside); else { const [x, z, r] = this.room.head.place?.focus ?? [this.eye.x, this.eye.z, 34]; this.world.outdoors(); this.world.focus(x, z, r, this.box.min.y); }
  }
  leave() { this.group.visible = false; this.lights.forEach((l) => { l.visible = false; }); }
  /** Photographs the room so shiny things have something to reflect. Call once it is on screen and lit, and again after a big change of light. Outdoors, shiny things reflect the sky and this does nothing. */
  shine(size = 256, times = 2) { if (this.kind === 'open') return; this.room.capture(this.world.scene, this.eye, this.box, this.sides, size, times); this.stale = true; this.shone = this.k; }
  private shone = 0;

  tick(t: number, dt = 1 / 60) {
    const r = this.room, U = r.U, w = this.world, calm = !!this.o.calm; if (!this.group.visible) return; this.stirred += (this.stir - this.stirred) * Math.min(1, dt * 6); this.stir *= Math.exp(-dt * 2.5); const s = this.stirred;
    let first = true; for (const [n, h] of Object.entries(this.how)) {
      const l = r.lamps[n], d = this.dials[n]; if (h.like === 'candle') { const b = calm ? 1 : breath(t, h.phase, s); l.level = d * b; if (first) { this.warm.value = d * b; first = false; } }
      else if (h.like === 'fire') { l.level = d * (calm ? 1 : flicker(t)); this.fires.forEach((f) => { f.level.value = d; f.group.visible = d > 0.01; }); } else if (h.like === 'flash') l.level = d * w.flash.level; else if (h.like === 'dusk') l.level = d * w.evening; else if (h.like === 'broken') l.level = d * (calm ? 1 : stutter(t, h.phase)); else if (h.like === 'steady') l.level = d;
      else if (h.like === 'day') { const c = this.sky(); const k = Math.max(luma(c), 1e-9); l.level = (d * k) / 1000; l.colour.setRGB(c.x / k, c.y / k, c.z / k); }
      if (this.kind === 'open' && h.like !== 'day') { const q = w.lampTone; l.colour.setRGB(h.colour[0] * q.x, h.colour[1] * q.y, h.colour[2] * q.z); }
    }
    for (const [n, f] of Object.entries(r.flames)) { const h = this.how[n], d = this.dials[n] ?? 1; f.visible = d > 0.01; (f.material as THREE.MeshBasicMaterial).color.copy(FLAME).multiplyScalar(calm ? 1 : breath(t, h?.phase ?? 1.3, s)); }
    if (this.kind === 'open') { U.uLampK.value = w.perLux * this.dim; U.uGlowK.value = this.glows() * this.dim; } else { this.adapt(dt); U.uRoomK.value = this.k * this.dim; }
    if (this.sunny) { const e = w.daylight(w.sunward, day).sun, lit = luma(e) * w.perLux; w.sunIn = lit > 1e-6 ? Math.min(this.k / w.perLux, HOT / lit) * this.dim : 0; if (this.inside && this.room.head.place?.view === undefined) this.inside.view = -1.4 + 1.9 * smooth(20, 2500, luma(day.sky) + luma(e)); }
    r.tick();
    if (this.mirror) { const e = w.camera; e.updateMatrixWorld(); const moved = !this.cam.equals(e.matrixWorld); if (moved || this.stale) { this.mirror.draw(w.scene, e, U.uMirror); U.uMirrorM.value.copy(this.mirror.matrix); this.cam.copy(e.matrixWorld); this.stale = false; } }
  }
  /** Whether the sun could reach any part of something this big, through any window. Where it can't, nobody needs a shadow. */
  sunlit(p: THREE.Vector3, r: number): boolean {
    const w = this.room.head.windows; if (this.kind === 'open' || !w?.length) return true; if (this.world.sunOut < 0.005) return false; const d = ray.copy(this.world.sunward); if (d.y < 0.06) d.setY(0.06).normalize();   // as the light itself is aimed (world.ts)
    return w.some((x) => { if (x.lean) return true; const n = outward(x), c = d.dot(n); if (c < 0.01) return false; const t = (n.x * (x.at[0] - p.x) + n.z * (x.at[2] - p.z)) / c, wide = r / c; if (t < -wide) return false; const a = (x.turn * Math.PI) / 180, dx = p.x + d.x * t - x.at[0], dz = p.z + d.z * t - x.at[2]; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < x.w / 2 + wide && Math.abs(p.y + d.y * t - x.at[1]) < x.h / 2 + wide; });
  }
  /** Lit windows across the street come on in the evening. */
  private glows() { const l = this.how.lamps ? this.dials.lamps : 1; return 0.02 + 0.98 * this.world.evening * l; }
  /** The daylight coming in: the sky over each window, and some of the sun after it has bounced off the floor. */
  private sky(): THREE.Vector3 {
    const o = new THREE.Vector3(); let area = 0; for (const w of this.room.head.windows ?? []) { const a = w.w * w.h, d = this.world.daylight(outward(w), day); o.addScaledVector(d.sky, a).addScaledVector(d.sun, a * 0.3); area += a; } return area ? o.multiplyScalar(1 / area) : o;
  }
  /** The next picture is exposed for the light there is, at once: for a cut, where an eye getting used to it would look like a mistake. */
  snap() { this.k = 0; }
  /** The camera's exposure: fixed, or following how much light there is, as an eye would. A dark room still looks darker than a bright one. */
  private adapt(dt: number) {
    if (this.exposure !== 'auto') { this.k = this.exposure; return; } const m = this.room.lightAt(this.eye, this.six, 'all', 1).reduce((a, v) => a + luma(v), 0) / 6, want = 0.4 * Math.pow(Math.max(m, 0.02), -DIMMED) * 2 ** (this.world.exposure + (this.room.head.place?.stops ?? 0));
    this.k = this.k ? this.k * Math.pow(want / this.k, 1 - Math.exp(-dt * 1.2)) : want; if (this.shone && Math.abs(Math.log(this.k / this.shone)) > 0.5) this.dirty = true;
  }
  /** The light has changed so much that the reflections are out of date: call shine() at the next quiet moment, such as a cut. */
  dirty = false;
  dispose() { this.stops.forEach((f) => f()); this.fires.forEach((f) => f.dispose()); this.lights.forEach((l) => { l.visible = false; }); this.mirror?.dispose(); this.room.dispose(); this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); } }); }
}
const day = { sky: new THREE.Vector3(), sun: new THREE.Vector3() }, ray = new THREE.Vector3();

const pics = new Map<string, Promise<THREE.Texture>>();
export async function loadPlace(world: World, o: PlaceOptions): Promise<Place> {
  const own = o.own as Blocks | undefined, url = o.pictures ? o.base + o.pictures : '', art = url ? await (pics.get(url) ?? pics.set(url, picture(url, true)).get(url)!) : undefined;
  const { room, raw } = await loadRoom(world.gl, { base: o.base, name: o.name, own, pictures: art, pics: o.pics, split: o.split, look: (h) => (h.kind === 'open' ? { weather: true } : { sunny: h.groups.includes('day') }) }); const p = new Place(world, room, Room.clear(raw, own), o); world.add(p.group); return p;
}
