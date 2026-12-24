// Cars on a road and, when time runs fast, the streaks of light and the ghosts of a crowd they turn into.
// Cars keep their distance, slow and stop, switch their lamps on when it gets dark or thick, throw up spray, and are lit by the street they're in. As the clock is wound on
// they melt into ribbons, like a photograph with the shutter left open, and come back as cars when it slows. All of that follows world.rush by itself.
//
//   const traffic = new Traffic(world, street, { lanes: [{ points: [[-60, 0, 2.75], [60, 0, 2.75]], stops: [36] }], walks: [{ points: [[-46, .12, -7.5], [46, .12, -7.5]] }] });
//   await traffic.ready;
//   world.onFrame((t, dt) => { street.tick(t, dt); traffic.tick(dt); });      traffic.hold = true;  // everyone waits at their line
import * as THREE from 'three';
import type { World } from '../world';
import { seeded } from '../games/tickets';
import { busy, Lane, onFoot, Path, type Car, type Point } from './drive';
import { blockMaterial } from './material';
import type { Place } from './place';
import { loadRoom, type Room } from './room';

export interface LaneOptions {
  /** The middle of the lane, along the road's surface. Start and end it out of sight. */
  points: Point[];
  /** Metres a second. 10 is an ordinary town street. */
  speed?: number;
  /** 1 drives along the points in order, -1 the other way. */
  way?: 1 | -1;
  /** Where cars wait while `hold` is on: metres from where this lane's cars come in. */
  stops?: number[];
}
export interface TrafficOptions {
  lanes: LaneOptions[];
  /** Where people walk. They're only drawn as a blur, while time runs fast: real people come from the Character Engine. */
  walks?: { points: Point[]; /** How many, 1 is a busy pavement. */ crowd?: number }[];
  /** 1 is an ordinary street, which is already quieter at night than at eight in the morning. */
  density?: number;
  /** Same seed, same cars. */
  seed?: string;
  /** Where cars.bin is, with a slash on the end. */
  base?: string;
}
interface Model { long: number; wide: number; tall: number; axles: number[]; track: number; belt: number; head: Point; tail: Point }

const PAINTS: [string, number][] = [['#c9ccce', 5], ['#e6e5e0', 4], ['#4b4f54', 5], ['#141618', 4], ['#1f3350', 3], ['#5d1c22', 2], ['#7d8a7c', 1.5], ['#a8937a', 1.5], ['#2f4a45', 1], ['#8a4a2c', 0.8]], VANS: [string, number][] = [['#e4e3dd', 5], ['#c9ccce', 2], ['#23364f', 1.5], ['#45604c', 1]];
const KINDS: [string, number][] = [['saloon', 4.6], ['estate', 2.6], ['van', 1.6], ['taxi', 1.8], ['official', 0.6]], MOST = 9, FLARES = 260;
const pick = (row: [string, number][], r: number) => { let x = r * row.reduce((a, b) => a + b[1], 0); for (const [n, w] of row) if ((x -= w) <= 0) return n; return row[0][0]; };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, luma = (v: THREE.Vector3) => v.x * 0.2126 + v.y * 0.7152 + v.z * 0.0722;
const UP = [0.12, 0.12, 0, 0.52, 0.12, 0.12], WHITE = [1, 0.91, 0.74], RED = [1, 0.075, 0.03];

/** Many of one shape in one draw, each with its own place, paint, lamps and light. */
class Many {
  readonly mesh: THREE.InstancedMesh; private n = 0; private a: THREE.InstancedBufferAttribute[];
  constructor(shape: THREE.BufferGeometry, m: THREE.Material, readonly most: number) {
    const g = shape.clone(); this.a = ['iPaint', 'iState', 'iLamp'].map((k) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; g.setAttribute(k, x); return x; });
    this.mesh = new THREE.InstancedMesh(g, m, most); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.userData.weather = { shelter: false }; this.mesh.visible = false;
  }
  start() { this.n = 0; }
  put(m: THREE.Matrix4, paint: number[], state: number[], lamp: number[]) { if (this.n >= this.most) return; this.mesh.setMatrixAt(this.n, m); this.a[0].setXYZW(this.n, paint[0], paint[1], paint[2], paint[3]); this.a[1].setXYZW(this.n, state[0], state[1], state[2], state[3]); this.a[2].setXYZW(this.n, lamp[0], lamp[1], lamp[2], lamp[3]); this.n++; }
  done() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.a.forEach((x) => { x.needsUpdate = true; }); } }
  dispose() { this.mesh.geometry.dispose(); this.mesh.dispose(); }
}

/** Everything soft round a car, in one draw: its shadow, its lamps' glare, their light on the road and in fog, their smear on wet ground, and spray. */
class Flares {
  readonly mesh: THREE.Mesh; private g = new THREE.InstancedBufferGeometry(); private n = 0; private a: THREE.InstancedBufferAttribute[];
  constructor(world: World) {
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]); this.a = [['fAt', 4], ['fX', 3], ['fY', 3], ['fC', 4]].map(([k, s]) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(FLARES * (s as number)), s as number).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; this.g.setAttribute(k as string, x); return x; });
    this.mesh = new THREE.Mesh(this.g, world.shader({
      name: 'car lamps', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true,
      vertex: 'in vec4 fAt, fC; in vec3 fX, fY; out vec2 vU; out vec3 vP; flat out vec4 vC; flat out int vK; void main() { vU = position.xy; vC = fC; vK = int(fAt.w + .5); vP = fAt.xyz + fX * position.x + fY * position.y; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
      fragment: /* glsl */`in vec2 vU; in vec3 vP; flat in vec4 vC; flat in int vK; uniform float uTime;
        void main() { vec3 v = vP - cameraPosition; float t = length(v), clear = exp(-fogDepth(cameraPosition, v / t, t)), k = 0.; vec2 u = vU; float r = length(u);
          if (vK == 0) { vec2 q = max(abs(u) - vec2(.62, .8), 0.) / vec2(.38, .2); outColor = vec4(0., 0., 0., vC.a * clear * (1. - smoothstep(0., 1., length(q)))); return; }   // shadow
          else if (vK == 1) k = (exp(-r * r * 70.) * 1.2 + .16 * exp(-r * 7.) + .018 * exp(-r * 2.6)) * smoothstep(1., .55, r);   // glare
          else if (vK == 2) { float y = u.y * .5 + .5, w = mix(.3, .95, y); k = smoothstep(0., .1, y) * exp(-y * 2.7) * exp(-pow(abs(u.x) / w, 2.6) * 2.2) * smoothstep(1., .7, y) * smoothstep(1., .8, abs(u.x)); }   // light thrown on the road
          else if (vK == 3) { float y = u.y; float rip = .55 + .75 * vn(vec2(vP.x * 5., vP.z * 1.5 + uTime * .4)) ; k = exp(-u.x * u.x * 9.) * exp(-y * y * 3.2) * smoothstep(1., .7, abs(y)) * smoothstep(1., .7, abs(u.x)) * rip; }   // smeared in wet ground
          else if (vK == 4) { float y = u.y * .5 + .5, w = mix(.06, 1., y); k = exp(-pow(u.x / w, 2.) * 3.) / (.12 + y * 1.4) * exp(-y * 2.2) * smoothstep(1., .6, y) * smoothstep(0., .02, y) * .12 * smoothstep(1., .75, abs(u.x)); }   // a beam hanging in fog
          else { float n = vn(vP.xy * 3.1 + vec2(vP.z, uTime * -1.3)) * .6 + vn(vP.xy * 8.3 + vec2(uTime * 2.1, vP.z)) * .4, a = vC.a * smoothstep(1., .1, r) * smoothstep(.15, .8, n); vec3 c = (shIrradiance(vec3(0., 1., 0.)) * .28 + vC.rgb) * a; outColor = vec4(throughAir(c / max(a, 1e-4), cameraPosition, vP) * a, a); return; }   // spray
          outColor = vec4(vC.rgb * k * clear, 0.); }`,
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 952; this.mesh.userData.weather = { shelter: false }; this.mesh.name = 'car lamps';
  }
  start() { this.n = 0; }
  put(kind: number, at: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, c: number[], k: number, a = 0) { if (this.n >= FLARES) return; const i = this.n++; this.a[0].setXYZW(i, at.x, at.y, at.z, kind); this.a[1].setXYZ(i, x.x, x.y, x.z); this.a[2].setXYZ(i, y.x, y.y, y.z); this.a[3].setXYZW(i, c[0] * k, c[1] * k, c[2] * k, a); }
  done() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) this.a.forEach((x) => { x.needsUpdate = true; }); }
  dispose() { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

// What one lane, or one pavement, leaves behind on a long exposure. Each strip: what it is, how far to the side, how high, half its width, its number, and which way its lamps look
const CARS_: number[][] = [[0, 0, 0.72, 0.72, 0, 0], [3, 0, 0.02, 3.4, 0, 0], ...[0, 1, 2, 3, 4, 5].flatMap((i) => [[1, (i % 2 ? 0.66 : -0.66) + Math.sin(i * 5.1) * 0.12, 0.6 + [0, 0.05, 0.13, 0.09, 0.3, 0.42][i], 0.3, i, 1], [1, (i % 2 ? 0.7 : -0.7) + Math.sin(i * 3.7) * 0.12, 0.76 + [0, 0.07, 0.15, 0.25, 0.34, 0.75][i], 0.26, i, -1]]), [4, 0, 0.7, 1.5, 0, 1], [4, 0, 0.85, 1.5, 0, -1]], FEET_: number[][] = [[2, -0.7, 0.9, 0.92, 0, 0], [2, 0.6, 0.88, 0.9, 1, 0]];
function ribbon(path: Path, way: number, strips: number[][], own: Record<string, { value: unknown }>, world: World): THREE.Mesh {
  const N = Math.max(2, Math.min(56, Math.round(path.long / 1.8))), at: Point = [0, 0, 0], d: Point = [0, 0, 0], P: number[] = [], D: number[] = [], A: number[] = [], B: number[] = [], I: number[] = [];
  strips.forEach(([kind, side, high, wide, no, lamp], k) => { for (let i = 0; i <= N; i++) { const s = (i / N) * path.long; path.look(s, at, d); for (const e of [-1, 1]) { P.push(...at); D.push(d[0] * way, d[1] * way, d[2] * way, way > 0 ? s : path.long - s); A.push(kind, side, high, wide); B.push(e, no, lamp, Math.min(s, path.long - s)); } if (i < N) { const q = (k * (N + 1) + i) * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rD', new THREE.Float32BufferAttribute(D, 4)); g.setAttribute('rA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('rB', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I);
  const m = new THREE.Mesh(g, world.shader({
    name: 'streaks', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true, uniforms: own,
    vertex: /* glsl */`in vec4 rD, rA, rB; out vec3 vP; out vec4 vR; flat out vec4 vA; out float vFace, vEnd;
      void main() { vec3 T = rD.xyz, S = normalize(cross(T, vec3(0., 1., 0.))), p = position + S * rA.y; p.y += rA.z; vec3 to = cameraPosition - p; float w = rA.w, far = length(to); vec3 e;
        if (rA.x == 3.) e = S;
        else if (rA.x == 4.) { float t = rA.z / (rA.z + max(to.y, .3)); p += to * t; p.y = position.y + .025; e = normalize(vec3(to.x, 0., to.z)); }   // where the wet road shows the lamps to this camera
        else { e = normalize(cross(T, to)); if (e.y < 0.) e = -e; }
        vP = p + e * w * rB.x; vR = vec4(rB.x, rD.w, far, w); vA = vec4(rA.x, rB.y, rB.z, rA.z); vFace = dot(normalize(vec3(to.x, 0., to.z)), T) * rB.z; vEnd = rB.w; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragment: /* glsl */`in vec3 vP; in vec4 vR; flat in vec4 vA; in float vFace, vEnd; uniform float uShow, uFlow, uLit, uRun, uSeen, uWet, uTime;
      void main() { float v = vR.x, s = vR.y, k = uShow * smoothstep(0., 5., vEnd); int kind = int(vA.x + .5); vec3 d = vP - cameraPosition; float t = length(d), clear = exp(-fogDepth(cameraPosition, d / t, t));
        if (kind == 0 || kind == 2) {
          vec3 sky = shIrradiance(vec3(0., 1., 0.)) * .32 + uKeyE * uKeyVis * max(uKeyDir.y, 0.) * .22 + uSeen * vec3(1.3, .95, .55) * uLampTone * 7.;
          vec3 c; float a;
          if (kind == 0) { float h = v * .5 + .5, n = vn(vec2(s * .11 - uRun * 1.1, h * 5.)), m = vn(vec2(s * .045 - uRun * .7 + 9., h * 2.2 + 4.)), g = vn(vec2(s * .02 - uRun * .3, 7.));
            a = smoothstep(.02, .16, h) * smoothstep(1., .62, h + n * .16) * (.3 + .5 * m) * .82 * smoothstep(0., .55, uFlow + g * .35 - .12);
            c = mix(vec3(.035, .038, .042), mix(vec3(.36, .37, .38), mix(vec3(.05, .07, .12), vec3(.2, .05, .04), smoothstep(.52, .68, m)), smoothstep(.35, .75, n)), smoothstep(.12, .3, h) * smoothstep(.86, .5, h)); }
          else { float h = v * .5 + .5, a0 = 0., who = 0.; for (int i = 0; i < 3; i++) { float f = float(i), dir = i == 1 ? -1. : 1., x = s * (.42 + .1 * f) - uRun * dir * (.55 + .2 * f) + f * 17.3 + vA.y * 7.7, id = floor(x), q = fract(x), here = step(h12(vec2(id, f + vA.y * 3.)), uFlow * 1.1); float tall = .82 + .18 * h11(id + f * 9.);
              float across = smoothstep(0., .42, q) * smoothstep(1., .58, q), y = h / tall, body = smoothstep(.0, .3, y) * smoothstep(1.02, .93, y) * mix(1., .42, smoothstep(.8, .87, y)) * mix(.45, 1., smoothstep(.2, .55, y)); float o = here * across * body * .5; who = mix(who, h11(id * 1.7 + f), o / max(o + a0, 1e-3)); a0 = a0 + o * (1. - a0); }
            a = a0 * .85; c = mix(vec3(.04, .042, .05), mix(vec3(.16, .1, .07), vec3(.1, .13, .2), smoothstep(.35, .65, who)), smoothstep(.3, .9, who)); }
          a *= k * smoothstep(2., 6.5, t); outColor = vec4(throughAir(c * sky, cameraPosition, vP) * a, a); return; }
        float flow = smoothstep(vA.y / 6. - .04, vA.y / 6. + .22, uFlow + .05) * (.3 + 1.1 * smoothstep(.2, .85, vn(vec2(s * .05 - uRun * 1.1 + vA.y * 13., vA.y * 5. + vA.z)))); vec3 hue = vA.z > 0. ? vec3(1., .88, .68) : vec3(1., .07, .03);
        float face = smoothstep(-.35, .75, vFace), x;
        if (kind == 1) { float w = v * vR.w, thin = max(.016, vR.z * .0008); x = (exp(-w * w / (thin * thin)) * 1.9 * min(1., .03 / thin) + .1 * exp(-abs(w) * 15.) + .014 * exp(-abs(w) * 4.) * smoothstep(1., .6, abs(v))) * smoothstep(1., .85, abs(v)) * mix(.16, 1., face) * (vA.z > 0. ? 1. : .62); }
        else if (kind == 3) { hue = vec3(1., .8, .55); flow = smoothstep(0., .7, uFlow); x = uSeen * 3.2 * exp(-v * v * 3.); }
        else { flow = smoothstep(0., .6, uFlow) * (.5 + .7 * vn(vec2(s * .5, v * 2.))); x = uWet * .34 * exp(-v * v * 3.) * smoothstep(1., .7, abs(v)) * mix(.2, 1., face); }
        outColor = vec4(hue * uLampTone * x * flow * k * uLit * clear, 0.); }`,
  })); m.frustumCulled = false; m.renderOrder = 953; m.visible = false; m.userData.weather = { shelter: false }; m.name = 'streaks'; return m;
}

export class Traffic {
  readonly group = new THREE.Group(); readonly ready: Promise<void>;
  /** Every car stops at its lane's line and waits. */
  hold = false; density: number;
  private lanes: { path: Path; way: number; lane: Lane; streak: THREE.Mesh }[]; private walks: { mesh: THREE.Mesh; crowd: number; flow: { value: number } }[] = []; private room: Room | null = null; private models: Record<string, Model> = {}; private many: Record<string, Many> = {}; private wheels: Many | null = null; private wheelR = 0.34; private flares: Flares; private casts: THREE.InstancedMesh | null = null; private junk: { dispose(): void }[] = [];
  private own = { uShow: { value: 0 }, uFlow: { value: 1 }, uLit: { value: 0 }, uRun: { value: 0 }, uSeen: { value: 0 } }; private lit = -1; private last = 0; private gone = false; private colours = new Map<string, number[]>(); private stopped = false; private beat = 0; private heard = false;
  private at = new THREE.Vector3(); private to = new THREE.Vector3(); private side = new THREE.Vector3(); private m = new THREE.Matrix4(); private w = new THREE.Matrix4(); private q = new THREE.Vector3(); private x = new THREE.Vector3(); private y = new THREE.Vector3(); private six = Array.from({ length: 6 }, () => new THREE.Vector3()); private view = new THREE.Frustum(); private vp = new THREE.Matrix4(); private ball = new THREE.Sphere(); private cam = new THREE.Vector3(); private right = new THREE.Vector3(); private up = new THREE.Vector3();

  constructor(readonly world: World, readonly place: Place, o: TrafficOptions) {
    this.density = o.density ?? 1; const rand = seeded(`traffic:${o.seed ?? 'any'}`); this.group.name = 'traffic'; this.flares = new Flares(world); this.group.add(this.flares.mesh);
    const long = (k: string) => this.models[k]?.long ?? 4.8, showroom = (r: () => number) => { const kind = pick(KINDS, r()), p = r(); return { kind, long: long(kind), paint: kind === 'taxi' ? '#c9820f' : kind === 'official' ? '#0b0c0e' : pick(kind === 'van' ? VANS : PAINTS, p) }; };
    this.lanes = o.lanes.map((l) => { const path = new Path(l.points), way = l.way ?? 1, streak = ribbon(path, way, CARS_, this.own, world); this.group.add(streak); return { path, way, streak, lane: new Lane(path.long, l.speed ?? 10, l.stops ?? [], showroom, rand) }; });
    for (const w of o.walks ?? []) { const flow = { value: 1 }, mesh = ribbon(new Path(w.points), 1, FEET_, { ...this.own, uFlow: flow, uRun: { value: 0 } }, world); this.group.add(mesh); this.walks.push({ mesh, crowd: w.crowd ?? 1, flow }); }
    place.group.add(this.group); this.ready = this.load(o.base ?? `${import.meta.env.BASE_URL}gavel/`);
  }
  /** 0 while cars are cars, 1 when they have become ribbons. It follows the clock by itself. */
  get rush() { return this.world.rush; }
  private get hour() { const t = this.world.now?.time ?? new Date(); return t.getHours() + t.getMinutes() / 60; }

  private async load(base: string) {
    const { room } = await loadRoom(this.world.gl, { base, name: 'cars', look: { loose: true, weather: true } }); if (this.gone) { room.dispose(); return; } this.room = room; const h = room.head as unknown as { cars: Record<string, Model>; wheel: number; mats: string[] }; this.models = h.cars; this.wheelR = h.wheel;
    const id = h.mats.indexOf('carPaint') + 1, body = blockMaterial(room.U, { weather: true, loose: true, many: id }), round = blockMaterial(room.U, { weather: true, loose: true, smooth: true, many: id }); body.userData.weather = round.userData.weather = { known: true, puddles: 0, soak: 0.1, snow: 0.8 }; this.junk.push(body, round);
    const shapes = (n: string) => room.parts[n].children as THREE.Mesh[], smoothOne = (m: THREE.Mesh) => !!m.geometry.getAttribute('la');
    for (const n of Object.keys(this.models)) this.many[n] = new Many(shapes(n).find((x) => !smoothOne(x))!.geometry, body, MOST); this.wheels = new Many(shapes('wheel').find(smoothOne)!.geometry, round, MOST * 6);
    for (const x of [...Object.values(this.many), this.wheels]) this.group.add(x.mesh);
    // What throws the sun's shadow: a plain box with a smaller one on top, the size of each car
    const a = new THREE.BoxGeometry(0.98, 0.5, 0.98).translate(0, 0.37, 0), b = new THREE.BoxGeometry(0.74, 0.42, 0.52).translate(0, 0.78, -0.04), g = new THREE.BufferGeometry(), pos = [a, b].flatMap((q) => Array.from(q.toNonIndexed().attributes.position.array)); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); a.dispose(); b.dispose();
    const c = this.casts = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide }), MOST * 4); c.castShadow = true; c.frustumCulled = false; c.count = 0; c.userData.weather = { shelter: false }; this.group.add(c); this.junk.push(g, c.material as THREE.Material, c);
    this.fill();
  }
  /** Puts cars all along the road again, as many as the hour calls for. */
  fill() { const thick = this.density * busy(this.hour); for (const l of this.lanes) l.lane.fill(thick); }
  /** Whether everything on the road is waiting. */
  get waiting() { return this.stopped; }

  /** Whether the road is free to cross just past the lines. Turn `hold` on first, then wait for this. */
  clear(past = 11) { return this.lanes.every((l) => l.lane.clear(past)); }

  tick(dt: number) {
    const w = this.world, now = w.now; if (!now) return; if (!this.place.group.visible) { if (this.heard) w.passing(0); this.heard = false; return; } const rush = w.rush, hour = this.hour, c = now.conditions, thick = this.density * busy(hour), time = now.time.getTime();
    // After a cut to another time of day these are other cars
    if (this.last && (time < this.last - 2000 || time - this.last > 25 * 60e3) && !rush) this.fill(); this.last = time;
    const need = Math.max(w.evening, smooth(0.12, 0.45, c.rain), smooth(3, 12, c.fog), smooth(0.2, 0.6, c.snow), smooth(0.3, 0.7, c.dust)); this.lit = this.lit < 0 ? need : this.lit + (need - this.lit) * Math.min(1, dt * (1 + 5 * rush));
    // Cars hurry a little as time is wound on, and are gone before they'd look silly
    const show = 1 - smooth(0.12, 0.62, rush), blur = smooth(0.06, 0.5, rush); for (const l of this.lanes) l.lane.step(dt * (1 + 3.5 * rush), thick, this.hold); this.stopped = this.lanes.every((l) => l.lane.cars.every((x) => x.v < 0.2 || !l.lane.stops.some((s) => s > x.s)));
    const U = this.own; U.uShow.value = blur; U.uFlow.value = Math.min(1.15, thick); U.uLit.value = this.lit * (0.35 + 0.65 * w.evening); U.uSeen.value = w.perLux * w.evening; U.uRun.value = (U.uRun.value + dt * 1.0) % 4096; for (const l of this.lanes) l.streak.visible = blur > 0.004;
    for (const k of this.walks) { k.mesh.visible = blur > 0.004; k.flow.value = Math.min(1, onFoot(hour) * k.crowd * (1 - 0.55 * Math.min(1, c.rain * 1.6 + c.snow))); ((k.mesh.material as THREE.ShaderMaterial).uniforms.uRun as { value: number }).value = U.uRun.value; }
    this.draw(show, c.rain, c.fog); this.listen(blur, thick);
  }

  /** Whatever is close and moving is what you hear; in a hurry it all runs together into one steady rush. */
  private listen(blur: number, thick: number) {
    const ear = this.cam, right = this.right.setFromMatrixColumn(this.world.camera.matrixWorld, 0); let loud = 0, side = 0, pitch = 0;
    for (const l of this.lanes) for (const car of l.lane.cars) { l.path.look(l.way > 0 ? car.s : l.path.long - car.s, this.p, this.d); const to = this.q.fromArray(this.p).sub(ear), far = to.length(), e = (car.v / 10) ** 1.5 * 40 / (far * far + 40) * smooth(0, 6, Math.min(car.s, l.path.long - car.s)) + 0.02; loud += e; side += (e * to.dot(right)) / (far + 2); pitch += e * (1 - ((to.x * this.d[0] + to.z * this.d[2]) * l.way * car.v) / (far + 1) / 90); }
    const k = Math.max(loud, 1e-4); this.world.passing(Math.min(1, loud) * (1 - blur) + blur * 0.3 * Math.min(1, thick), (side / k) * (1 - blur), loud ? (pitch / k) * (1 - blur) + blur : 1); this.heard = true;
  }

  private colour(hex: string) { let v = this.colours.get(hex); if (!v) { const c = new THREE.Color(hex); v = [c.r / 0.69, c.g / 0.69, c.b / 0.69]; this.colours.set(hex, v); } return v; }
  private draw(show: number, rain: number, fog: number) {
    this.beat = (this.beat + 5.588238) % 64; const F = this.flares; F.start(); for (const m of Object.values(this.many)) m.start(); this.wheels?.start(); let cast = 0; const cam = this.world.camera; cam.updateMatrixWorld(); this.view.setFromProjectionMatrix(this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.cam.setFromMatrixPosition(cam.matrixWorld);
    if (this.room && show > 0.004) for (const l of this.lanes) for (const car of l.lane.cars) if (this.one(l.path, l.way, car, show, rain, fog, cast)) cast++;
    for (const m of Object.values(this.many)) m.done(); this.wheels?.done(); F.done(); if (this.casts) { this.casts.count = cast; this.casts.visible = cast > 0; if (cast) this.casts.instanceMatrix.needsUpdate = true; }
  }
  private p: Point = [0, 0, 0]; private d: Point = [0, 0, 0];
  private one(path: Path, way: number, car: Car, show: number, rain: number, fog: number, i: number): boolean {
    const M = this.models[car.kind], { at, to, side, x, y, q } = this, w = this.world, R = this.place.room, s = way > 0 ? car.s : path.long - car.s; path.look(s, this.p, this.d); at.fromArray(this.p); to.fromArray(this.d).multiplyScalar(way); side.crossVectors(to, y.set(0, 1, 0)).normalize().negate();   // to its left as you sit in it, +x of the model
    const up = y.crossVectors(to, side).normalize(); this.m.makeBasis(side, up, to).setPosition(at); const edge = Math.min(car.s, path.long - car.s), fade = show * smooth(-1, 4, edge); if (fade <= 0.002 || i >= MOST * 4) return false;
    // Everything in the shadow list, even out of view: its shadow may not be
    if (show > 0.5 && this.casts) this.casts.setMatrixAt(i, this.w.copy(this.m).scale(q.set(M.wide, M.tall, M.long)));
    this.ball.set(q.copy(at).setY(at.y + 0.8), M.long * 0.62); const seen = this.view.intersectsSphere(this.ball), lit = smooth(car.own * 0.35, car.own * 0.35 + 0.5, this.lit), dark = w.evening, U = R.U;
    this.six.forEach((v) => v.set(0, 0, 0)); R.lightAt(q, this.six, 'lamps', U.uLampK.value); const top = this.six[3], round = (luma(this.six[0]) + luma(this.six[1]) + luma(this.six[4]) + luma(this.six[5])) / 4, lamp = [top.x, top.y, top.z, Math.min(3, round / Math.max(luma(top), 1e-6))]; let sky = 1; if (R.head.probes) { R.lightAt(q, this.six, 'base', 1); sky = Math.min(1, this.six.reduce((a, v, k) => a + luma(v) * UP[k], 0)); }
    const head = lit * (0.4 + 0.6 * dark), tail = Math.min(1.5, lit * (0.3 + 0.35 * dark) + car.brake * 0.85), paint = [...this.colour(car.paint), fade], state = [head, tail, sky, this.beat];
    if (seen) {
      this.many[car.kind].put(this.m, paint, state, lamp); const turn = car.rolled / this.wheelR;
      for (const z of M.axles) for (const e of [1, -1]) { this.w.makeRotationX(e * turn); if (e < 0) this.w.premultiply(TURNED); this.w.setPosition(e * M.track, this.wheelR, z); this.w.premultiply(this.m); this.wheels!.put(this.w, paint, state, lamp); }
    }
    const F = this.flares, put = (px: number, py: number, pz: number) => q.copy(at).addScaledVector(side, px).addScaledVector(up, py).addScaledVector(to, pz), dry = 1 - Math.min(1, w.now.conditions.wet * 1.1);
    if (seen) F.put(0, put(0, 0.015, 0), x.copy(side).multiplyScalar(M.wide * 0.62), up.clone().copy(to).multiplyScalar(M.long * 0.56), [0, 0, 0], 0, 0.62 * fade); up.set(0, 1, 0);
    const wet = w.now.conditions.wet, toward = (v: THREE.Vector3) => this.x.subVectors(this.cam, v).normalize();
    // Lamps: glare facing the camera, brightest from in front
    for (const [P, c, k, forward] of [[M.head, WHITE, head, 1], [M.tail, RED, tail, -1]] as [Point, number[], number, number][]) {
      if (k < 0.01) continue; for (const e of [1, -1]) {
        put(P[0] * e, P[1], P[2]); const lampAt = this.right.copy(q), see = toward(lampAt).dot(to) * forward, face = smooth(-0.12, 0.35, see) * (0.25 + 0.75 * smooth(0.1, 0.95, see)); if (face <= 0.002) continue; const far = lampAt.distanceTo(this.cam), glare = (forward > 0 ? 2.4 : 1.1) * k * face * fade;
        const size = (forward > 0 ? 1.15 : 0.7) * (1 + Math.min(1.4, fog * 0.12)); lampAt.addScaledVector(this.x, Math.min(0.35, far * 0.2)); this.up.set(0, 1, 0); const r = new THREE.Vector3().crossVectors(this.up, this.x).normalize(), u = new THREE.Vector3().crossVectors(this.x, r);
        F.put(1, lampAt, r.multiplyScalar(size), u.multiplyScalar(size), c, glare * (1 + Math.min(2, fog * 0.2)));
        // The same lamp again, upside down in a wet road
        if (wet > 0.15) { const h = P[1], t = h / (h + Math.max(0.3, this.cam.y - at.y)), g = put(P[0] * e, 0.02, P[2]).clone().lerp(new THREE.Vector3(this.cam.x, q.y, this.cam.z), t); const out = new THREE.Vector3(this.cam.x - g.x, 0, this.cam.z - g.z).normalize(); F.put(3, g, new THREE.Vector3(out.z, 0, -out.x).multiplyScalar(0.34), out.multiplyScalar(1.5 + 1.2 * t), c, glare * 0.55 * wet); }
      }
    }
    if (head > 0.02 && dark > 0.02) {
      const lux = w.perLux * dark * head * fade; F.put(2, put(0, 0.022, M.long / 2 + 6.6), side.clone().multiplyScalar(2.7), to.clone().multiplyScalar(6.6), WHITE, lux * 7 * (0.45 + 0.55 * dry));
      if (fog > 0.8 || rain > 0.3) { const thick = Math.min(1, fog / 14 + rain * 0.18); put(0, M.head[1] - 0.06, M.long / 2 + 5); const flat = new THREE.Vector3().crossVectors(to, toward(q)).normalize(); F.put(4, q, flat.multiplyScalar(1.5), to.clone().multiplyScalar(5), WHITE, thick * head * fade * 1.5); }
    }
    // Spray hangs behind the wheels
    const mist = Math.min(1, rain * 1.5 + Math.max(0, wet - 0.5) * 0.3) * smooth(3, 10, car.v) * fade;
    if (mist > 0.03 && seen) for (const [z, a, b] of [[-M.long / 2 - 0.5, 0.75, 0.42], [-M.long / 2 - 1.7, 1.15, 0.24], [M.axles[1] - 0.55, 0.55, 0.3]]) { put(0, a * 0.55, z); const r = new THREE.Vector3().crossVectors(this.up.set(0, 1, 0), toward(q)).normalize(); F.put(5, q, r.multiplyScalar(a * 1.35), new THREE.Vector3(0, a * 0.62, 0), RED, tail * 0.05, mist * b); }
    return true;
  }
  dispose() { this.gone = true; if (this.heard) this.world.passing(0); this.group.removeFromParent(); for (const m of Object.values(this.many)) m.dispose(); this.wheels?.dispose(); this.flares.dispose(); for (const m of [...this.lanes.map((l) => l.streak), ...this.walks.map((k) => k.mesh)]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.junk.forEach((j) => j.dispose()); if (this.room) { this.room.group.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.room.dispose(); } }
}
const TURNED = new THREE.Matrix4().makeRotationY(Math.PI);
