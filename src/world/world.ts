// The environment every Graphical and 3D game stands in. A game makes one, adds its own objects, and gets the sky,
// weather, light, time of day, reflections, shadows, air, sound and picture quality for free.
//
//   const world = await createWorld(host, { weather: day.weather, seed: day.date });
//   world.add(myThings);  world.camera.position.set(0, 1.7, 6);  world.onFrame((t, dt) => { … });  …  world.dispose();
//
// Light is measured in fractions of full sunlight (1 = noon sun, about 100,000 lux) and exposed like a camera would.
import * as THREE from 'three';
import { Ambience } from './ambience';
import { heavens, type Heavens } from './almanac';
import { mixConditions, type Conditions, type WeatherId } from './conditions';
import { Falling } from './falling';
import { Finish, type AirLight } from './finish';
import { parseWeather, seasonalWeather, weatherAt, weatherOn } from './forecast';
import { dayKey } from '../core/time';
import { AIR, AMBIENT, NOISE, SKY_READ } from './glsl';
import { Lightning } from './lightning';
import { Memory, type Ground } from './memory';
import { CUT, OwnClock, pace, rushAt, skyGlow, type Moment } from './passage';
import type { Uniforms } from './pass';
import { Governor, LEVELS, guessLevel, type Level } from './quality';
import { Sky } from './sky';
import { StillShadow } from './still';
import { Terrain, type TerrainOptions } from './terrain';
import { repatch, weatherize, type PatchState } from './surfaces';
import { seeded } from '../games/tickets';

export interface WorldOptions {
  /** The day file's weather line. Left out, the date decides. */
  weather?: unknown;
  /** Same seed, same clouds and wind for everyone. Usually the day key. */
  seed?: string;
  /** Which way a new camera faces, in degrees: 0 north, 180 south (into the noon sun), 270 west (into the sunset). */
  facing?: number;
  /** Where "now" comes from. The player's own clock unless a test or preview says otherwise. */
  clock?: () => Date;
  /** Holds the clock at one time of day, "21:30". The date, moon and weather stay real. Only for a game whose theme needs it. */
  hour?: string;
  /** For a game with a clock of its own (`at`): the moment it opens at, so the first picture is already right. */
  starts?: Moment;
  /** Snow, ice, puddles and frost come and go with what the day has really done, instead of belonging to the kind of weather it is now. */
  remembers?: boolean;
  /** Fixed picture quality, for tests. Left out, it adapts to the computer. */
  quality?: Level;
  /** Softer lightning, no flicker, calmer swaying. */
  gentle?: boolean;
  /** Whether sound is allowed right now. */
  sound?: () => boolean;
  /** The graphics driver restarted and everything drawn is gone: throw this world away and make another. */
  onLost?(): void;
  onProgress?: (n: number) => void;
}
/** A room to look out from. The sky, clouds and weather carry on outside; none of them come in. */
export interface Room {
  /** What keeps the rain off: the building's own footprint, in metres. */
  roof: { x: [number, number]; z: [number, number]; y: number };
  /** How far the real ground is below this floor, in metres: fog and haze lie on the ground, not on the carpet. */
  above?: number;
  /** Brightens (+) or darkens (−) everything seen through the glass, in stops. */
  view?: number;
  /** A city's light on the clouds and in the fog: a colour, in the same units the room is drawn in. */
  city?: [number, number, number];
  /** Lets sunlight in through the windows: the middle of the room and how far its walls are from there. Materials marked `sunny` receive it, with shadows. Left out, no sun comes in. */
  sun?: { x: number; y: number; z: number; r: number };
  /** The room's own light falling out through the windows, up to four places: rain and snow passing there light up. */
  spill?: { at: [number, number, number]; colour: [number, number, number] }[];
}
export interface Lamp { light: THREE.PointLight; candela: number; auto: boolean; on: number; /** As it looks to someone standing there; the light itself is tinted against the camera's white balance. */ colour: THREE.Color }
/** The light on a place right now, in lux. */
export interface Daylight { sky: THREE.Vector3; sun: THREE.Vector3 }
export interface Reading { weather: WeatherId; conditions: Conditions; time: Date; heavens: Heavens; lux: number; dark: number; level: Level; fps: number; gpuMs: number | null; pixels: [number, number]; /** What the day has done to the ground, when the world `remembers`. */ ground?: Ground }

/** How much of a lamp's glow in fog the camera's own brightness allows for. */
const FOG_GLOW = 6;

export class WorldUnsupported extends Error { name = 'WorldUnsupported'; constructor() { super('This computer’s browser can’t draw 3D.'); } }

const LUX = 1e5;          // one unit of light
const MOON = 4.5e-5;      // full moon: brighter than life, the way films light a night
const FLOOR = 1.5e-6;     // starlight and glow when there's no moon
const V = () => new THREE.Vector3();
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const luma = (v: THREE.Vector3) => v.x * 0.2126 + v.y * 0.7152 + v.z * 0.0722;

/** Sunlight left after the air at ground level, by colour. The same sum the shaders do, for the one ray the scene needs. */
function sunThroughAir(sinAlt: number, haze: number, dust: number): THREE.Vector3 {
  const RG = 6360, RT = 6460, r = RG + 0.05, end = -r * sinAlt + Math.sqrt(Math.max(0, r * r * (sinAlt * sinAlt - 1) + RT * RT)), hor = -Math.sqrt(1 - (RG * RG) / (r * r)); const od = [0, 0, 0];
  if (sinAlt < hor - 0.005) return V();
  const mu = Math.max(sinAlt, hor + 0.0005);
  for (let i = 0; i < 48; i++) { const a = i / 48, b = (i + 1) / 48, t = end * ((a * a + b * b) / 2), dt = end * (b * b - a * a), h = Math.max(0, Math.sqrt(r * r + t * t + 2 * r * mu * t) - RG), R = Math.exp(-h / 8), M = Math.exp(-h / 1.2) * haze, O = Math.max(0, 1 - Math.abs(h - 25) / 15);
    const ab = [0.5e-3, 1.7e-3, 4e-3], sc = [1, 0.8, 0.54]; [5.802, 13.558, 33.1].forEach((x, k) => { od[k] += dt * (x * 1e-3 * R + M * (3.996e-3 * (1 + (sc[k] - 1) * dust) + 0.6e-3 * (1 - dust) + ab[k] * dust) + [0.65, 1.881, 0.085][k] * 1e-3 * O); }); }
  return new THREE.Vector3(...(od.map((x) => Math.exp(-x)) as [number, number, number])).multiplyScalar(smooth(-0.0047, 0.0047, sinAlt - hor));
}

/** "21:30" → today at half past nine, always. */
/** For a game that is always the same time of day: tonight's date, moon and weather, at that hour. */
export function fixed(hour?: string) { const m = /^(\d{1,2}):(\d\d)$/.exec(hour ?? ''); if (!m) return; const d = new Date(); d.setHours(+m[1], +m[2], 0, 0); return () => d; }

export async function createWorld(host: HTMLElement, opts: WorldOptions = {}): Promise<World> {
  const w = new World(host, opts); await w.build(); return w;
}

export class World {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly canvas: HTMLCanvasElement;
  readonly gl: THREE.WebGLRenderer;
  /** Wind right now, for anything a game wants blown about: direction in the scene, speed in m/s including gusts. */
  readonly wind = { x: 1, z: 0, speed: 0 };
  /** Nudges the exposure, in stops. */
  exposure = 0;
  /** How much of the night comes from everywhere at once, moon or no moon. 1 is a real one. More, and a night under cloud is still a place you can see, and lamps don't bleach what's beside them. */
  starlight = 1;
  now!: Reading;
  private U: Uniforms; private sky: Sky; private falling: Falling; private lightning: Lightning; private finish: Finish; private ambience: Ambience; private governor: Governor;
  private key = new THREE.DirectionalLight(0xffffff, 1); private state: PatchState = { ssr: false, taps: 3, extra: '' };
  private kept: StillShadow; private shelter: THREE.WebGLRenderTarget; private shelterCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 70); private shelterMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  private thin: [THREE.InstancedMesh, number][] = []; private lamps: Lamp[] = []; private glows: { m: THREE.MeshStandardMaterial; nits: number; auto: boolean }[] = []; private frames = new Set<(t: number, dt: number) => void>();
  private spot = { x: 0, y: 0, z: 0, r: 34 }; private t = 0; private count = 0; private raf = 0; private last = 0; private running = false; private dead = false; private jumped = true; private size: [number, number] = [0, 0];
  private pre = 1; private rays = { now: new THREE.Matrix4(), was: new THREE.Matrix4(), vp: new THREE.Matrix4(), vpWas: new THREE.Matrix4() }; private clock: () => Date; private line: unknown; private override: Conditions | null = null; private felt: Conditions | null = null; private slide = 10;
  private own: OwnClock | null = null; private aim: Moment | null = null; private shown: Moment | null = null; private aimWas = 0; private spells: ReturnType<typeof parseWeather> = null; private still = 0; private stills = false; private calmed = 9; private fading: [number, number] | null = null;
  private windAim: number; private watch: ResizeObserver; private rand: () => number; private ridge = new Float32Array(180); private ridgePic = new THREE.DataTexture(this.ridge, 180, 1, THREE.RedFormat, THREE.FloatType); private sunG = V(); private sunKey = ''; private flashShadow = false; private facing: number; private lampOn = 0; private lampGlow = 0; private room: Room | null = null; private roof: THREE.Mesh | null = null;

  constructor(private host: HTMLElement, private opts: WorldOptions) {
    const canvas = this.canvas = document.createElement('canvas'); canvas.style.cssText = 'display:block;width:100%;height:100%;outline:none'; canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!ctx || !ctx.getExtension('EXT_color_buffer_float')) throw new WorldUnsupported();
    ctx.getExtension('OES_texture_float_linear');
    const gl = this.gl = new THREE.WebGLRenderer({ canvas, context: ctx }); gl.autoClear = false; gl.toneMapping = THREE.NoToneMapping; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.info.autoReset = false;
    host.append(canvas); this.ridgePic.wrapS = THREE.RepeatWrapping; this.ridgePic.needsUpdate = true;
    this.camera = new THREE.PerspectiveCamera(50, 1.5, 0.15, 9000); this.clock = opts.clock ?? fixed(opts.hour) ?? (() => new Date()); this.line = opts.weather; this.minds = !!opts.remembers; if (opts.starts) this.at(opts.starts.day, opts.starts.hour); this.facing = ((opts.facing ?? 0) * Math.PI) / 180;
    const rand = this.rand = seeded(`world:${opts.seed ?? 'any'}`); this.windAim = rand() * Math.PI * 2; const drift = [rand() * 46, rand() * 46];
    const level = opts.quality ?? guessLevel(ctx), v2 = () => ({ value: new THREE.Vector2() }), v3 = () => ({ value: V() }), v4 = () => ({ value: new THREE.Vector4() }), n = (value = 0) => ({ value }), m4 = () => ({ value: new THREE.Matrix4() });
    this.U = {
      uTime: n(), uPre: n(1), uDpr: n(1), uNightAmt: n(), uDusk: n(), uStarFog: n(1), uHaze: n(1), uDust: n(), uDustV: n(), uSteps: n(30),
      uSunDir: v3(), uSunE: v3(), uMoonDir: v3(), uMoonE: v3(), uGlow: v3(), uKeyDir: v3(), uKeyE: v3(), uKeyVis: n(1), uCloudDir: v3(), uCloudE: v3(),
      uCloud: v4(), uCloudMore: v3(), uDrift: { value: new THREE.Vector3(drift[0], drift[1], 0) }, uAurora: n(), uCurl: n(rand() * 900), uFlash: v3(), uRainbow: n(), uHeat: n(), uGrey: n(), uCloudy: n(1), uEnvTint: { value: new THREE.Vector3(1, 1, 1) }, uGate: n(1), uOpen: v3(), uWB: { value: new THREE.Vector3(1, 1, 1) }, uLampTone: { value: new THREE.Vector3(1, 1, 1) }, uSkyline: { value: this.ridgePic },
      uFog: { value: new THREE.Vector4(0, 50, 0, 0) }, uHazeB: v3(), uFogDrift: v2(), uDustTint: { value: new THREE.Vector3(1, 1, 1) }, uCity: v4(), uSH: { value: Array.from({ length: 9 }, V) }, uLampP: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uLampC: { value: Array.from({ length: 4 }, V) },
      uShelter: { value: null }, uShelterAt: v4(), uShelterDeep: n(70), uWet: n(), uPuddles: n(), uSettled: n(), uFrost: n(), uIce: n(), uRain: n(), uWindV: { value: new THREE.Vector4(1, 0, 0, 0) }, uBlown: v3(), uFallTime: n(), uSwayFree: n(1), uMotes: v2(), uLeafA: { value: new THREE.Vector3(0.42, 0.13, 0.03) }, uLeafB: { value: new THREE.Vector3(0.5, 0.33, 0.06) }, uSunIn: n(),
      uAO: { value: null }, uAOon: n(), uPrevVP: m4(), uPrevColor: { value: null }, uPrevDepth: { value: null }, uNearFar: v2(), uLens: v4(), uSkyView: m4(), uViewM: m4(), uProj: m4(), uCamPos: v3(),
    };
    this.sky = new Sky(gl, this.U, { noise: level === 'low' ? 64 : 96, cube: 64 });
    this.falling = new Falling(this.U); this.ambience = new Ambience(opts.sound ?? (() => false)); this.lightning = new Lightning(this.U, rand, (km) => this.ambience.thunder(km));
    this.finish = this.makeFinish(level); this.governor = new Governor(ctx, level, !!opts.quality, () => this.requality());
    this.shelter = new THREE.WebGLRenderTarget(512, 512, { depthTexture: new THREE.DepthTexture(512, 512, THREE.UnsignedIntType), type: THREE.UnsignedByteType }); this.shelterCam.up.set(0, 0, -1); this.shelterCam.layers.set(9); this.U.uShelter.value = this.shelter.depthTexture;
    const k = this.key; k.castShadow = true; k.shadow.autoUpdate = false; k.shadow.bias = -0.0004; k.shadow.normalBias = 0.035; k.shadow.radius = 1.6; k.shadow.camera.near = 1; k.shadow.camera.far = 260; this.kept = new StillShadow(gl, k);
    this.scene.add(k, k.target, this.sky.dome, this.sky.stars, this.sky.trails, this.falling.group, this.lightning.bolt);
    this.requality(true); this.watch = new ResizeObserver(() => this.fit()); this.watch.observe(host); this.fit();
    canvas.addEventListener('webglcontextlost', () => { if (this.dead) return; this.pause(); opts.onLost?.(); });
    // The picture only exists while it's being drawn, so anything that copies it (the Dock's shrinking window) gets a fresh one
    canvas.toDataURL = (...a) => { if (this.count) this.step(0); return HTMLCanvasElement.prototype.toDataURL.apply(canvas, a); };
    document.addEventListener('visibilitychange', this.away);
  }
  private away = () => { if (document.hidden) this.ambience.hush(); };
  private makeFinish(level: Level) { return new Finish(this.gl, this.U, LEVELS[level].samples, LEVELS[level].mirror); }
  async build() { await this.sky.build((n) => this.opts.onProgress?.(n)); if (this.dead) return; this.step(0); this.jump(); this.opts.onProgress?.(1); }

  // ————— what a game uses —————
  add(...o: THREE.Object3D[]) { this.scene.add(...o); return this; }
  onFrame(fn: (t: number, dt: number) => void) { this.frames.add(fn); return () => { this.frames.delete(fn); }; }
  /** The part of the scene that gets shadows and shelter from rain: usually around the player. */
  focus(x: number, z: number, radius = this.spot.r, ground = this.spot.y) { const o = this.spot; if (o.x === x && o.z === z && o.r === radius && o.y === ground) return; this.spot = { x, y: ground, z, r: radius }; this.kept.changed(); }
  /** Puts the camera indoors. The room must bring its own light (materials marked `baked`): see docs/environment-engine.md. Call it from `build`. */
  indoors(room: Room) {
    if (this.room !== room) this.kept.changed(); this.room = room; this.key.castShadow = !!room.sun; this.U.uSunIn.value = 0; const { x, z, y } = room.roof, c = room.city ?? [0, 0, 0]; this.U.uCity.value.set(c[0], c[1], c[2], 0.5);
    if (this.roof) { this.scene.remove(this.roof); this.roof.geometry.dispose(); }   // moving to another room of the same building
    const roof = this.roof = new THREE.Mesh(new THREE.BoxGeometry(x[1] - x[0], 0.5, z[1] - z[0]), new THREE.MeshBasicMaterial()); roof.position.set((x[0] + x[1]) / 2, y, (z[0] + z[1]) / 2); roof.layers.set(9); roof.layers.enable(StillShadow.layer); roof.userData.wx = true; this.scene.add(roof); this.ambience.inside = true;
    if (this.spot.r < 30) this.focus((x[0] + x[1]) / 2, (z[0] + z[1]) / 2, 30, y - 3);
  }
  /** Back out of doors, after `indoors`. */
  outdoors() { this.kept.changed(); if (!this.room) return; this.room = null; this.key.castShadow = true; this.U.uCity.value.set(0, 0, 0, 0); if (this.roof) { this.scene.remove(this.roof); this.roof.geometry.dispose(); this.roof = null; } this.ambience.inside = false; this.count = 0; this.jump(); }
  /** Multiply the colour of anything lit up outdoors by this, or the camera's white balance turns it olive at dusk. 1 at night and indoors. */
  get lampTone() { return this.U.uLampTone.value; }
  /** What one lux looks like at the camera's exposure right now. For light a game has worked out itself. */
  get perLux() { return this.pre / LUX; }
  /** Whether lamps that come on at dusk are on, 0 to 1. Dark weather counts. */
  evening = 0;
  /** Daylight falling on a flat thing facing this way, in lux: the sky's part and the sun's (or moon's), before anything stands in the way. */
  daylight(n: THREE.Vector3, out: Daylight = { sky: V(), sun: V() }): Daylight {
    const s = this.U.uSH.value as THREE.Vector3[], k = LUX / this.pre, { x, y, z } = n, w = [0.886227, 1.023328 * y, 1.023328 * z, 1.023328 * x, 0.858086 * x * y, 0.858086 * y * z, 0.743125 * z * z - 0.247708, 0.858086 * x * z, 0.429043 * (x * x - y * y)]; out.sky.set(0, 0, 0); s.forEach((c, i) => out.sky.addScaledVector(c, w[i])); out.sky.multiplyScalar(k).max(V());
    out.sun.copy(this.U.uKeyE.value).multiplyScalar(k * this.U.uKeyVis.value * Math.max(0, n.dot(this.U.uKeyDir.value))); return out;
  }
  /** Where the main light is: the sun, or at night the moon. */
  get sunward(): THREE.Vector3 { return this.U.uKeyDir.value; }
  /** How much of the sun (or moon, or a flash) gets past the clouds and hills, 0 to 1. */
  get sunOut(): number { return this.U.uKeyVis.value; }
  /** For a room with `sun`: how strongly sunlight shows on `sunny` materials, as a share of how it looks outside. */
  set sunIn(k: number) { this.U.uSunIn.value = k; }
  /** How strongly lightning is lighting things right now, 0–1, and where from (degrees clockwise from −z). For a room's own window light. */
  get flash(): { level: number; bearing: number } { const s = this.lightning.current; return { level: s ? Math.min(1, this.lightning.level * (s.bolt ? 1 : 0.6) * (1.6 / (1 + s.km * 0.3))) : 0, bearing: s?.bearing ?? 0 }; }
  /** A shader of your own that sits in the same air: it can call skyLight, shRadiance, shIrradiance, throughAir and the noise functions, and read every world uniform it declares. Write `outColor`. */
  shader(o: { uniforms?: Uniforms; vertex: string; fragment: string } & Omit<THREE.ShaderMaterialParameters, 'uniforms' | 'vertexShader' | 'fragmentShader'>): THREE.ShaderMaterial {
    const { uniforms, vertex, fragment, ...rest } = o, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...this.U, ...uniforms }, vertexShader: vertex, fragmentShader: `precision highp sampler2D;\n${NOISE}${SKY_READ}${AMBIENT}${AIR}\nlayout(location = 0) out vec4 outColor;\n${fragment}`, ...rest });
    for (const f of this.worn) m.defines[f] = 1; this.shaders.add(m); m.addEventListener('dispose', () => this.shaders.delete(m)); return m;
  }
  /** Mountains that throw their shadows across everything here, at whatever height it is. Takes the place of the outline `far` meshes make. */
  terrain(o: TerrainOptions) {
    this.land?.dispose(); const t = this.land = new Terrain(this.gl, o, this.governor.level); this.wear('WX_TERRAIN', t.uniforms); for (const [k, v] of Object.entries(t.uniforms)) this.U[k].value = v.value; t.outline(this.spot.x, this.spot.y + 2, this.spot.z, this.ridge); this.ridgePic.needsUpdate = true; this.jump();
  }
  private land: Terrain | null = null; private shone = 1;
  /** Mountains higher than the clouds go up into them, and after rain low cloud clings to their sides. */
  get peaks() { return this.high; }
  set peaks(on: boolean) { if (on === this.high) return; this.high = on; if (on) this.wear('WX_PEAKS', { uPeaks: { value: new THREE.Vector2(1, 0) } }); this.U.uPeaks.value.x = +on; }
  private high = false; private cling = 0;
  // ————— what the engine's own parts use (lake.ts, terrain.ts, slide.ts): never games —————
  /** What they share with the world. */
  get parts() { return { U: this.U, sky: this.sky, key: this.key, ambience: this.ambience, level: this.governor.level, size: this.size, spot: this.spot, seed: this.opts.seed ?? 'any', count: this.count, jumped: this.jumped }; }
  /** Runs once the light and weather of this moment are known, just before the scene is drawn. */
  early(fn: (dt: number) => void) { this.earlies.add(fn); return () => { this.earlies.delete(fn); }; }
  /** Switches on a piece of shader in everything there is and everything still to come. Until something calls this, not a line of it is compiled. */
  wear(flag: string, uniforms: Uniforms = {}) {
    Object.assign(this.U, uniforms); const all = [...this.shaders, this.sky.dome.material as THREE.RawShaderMaterial]; for (const m of all) for (const [k, v] of Object.entries(uniforms)) m.uniforms[k] ??= v;
    if (this.worn.has(flag)) return; this.worn.add(flag); this.state.extra = [...this.worn].map((f) => `#define ${f}\n`).join(''); for (const m of all) { m.defines = { ...m.defines, [flag]: 1 }; m.needsUpdate = true; } this.scene.traverse((o: any) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(repatch); });
  }
  private worn = new Set<string>(); private shaders = new Set<THREE.ShaderMaterial>(); private earlies = new Set<(dt: number) => void>();
  /** Changes the weather. The day file does this normally; a cutscene might too. `seconds` lets it roll in instead of cutting to it. */
  setWeather(line: unknown, seconds = 0) { this.line = line; this.spells = this.memory = null; this.override = null; if (seconds > 0) this.slide = seconds / 3; else this.jump(); }
  /** Exact conditions, for previews. */
  setConditions(c: Conditions | null) { this.override = c; }
  /** Whether the ground remembers the day: see `WorldOptions`. */
  get remembers() { return this.minds; }
  set remembers(on: boolean) { if (on === this.minds) return; this.minds = on; this.memory = null; this.jump(); }
  private minds = false; private memory: Memory | null = null; private iced = 0;
  /** What the day has done to the ground by now. The same whether you ask once or have been here since morning. */
  private recall(time: Date): Ground | null {
    if (!this.minds || this.override) return null; const own = this.own && this.shown, day = own ? this.own!.day : dayKey(time); if (this.memory?.day !== day) this.memory = null;
    this.memory ??= new Memory(parseWeather(this.line) ?? parseWeather(own ? this.own!.weather : seasonalWeather(day))!, day);
    return this.memory.at(own ? this.shown!.day * 24 + this.shown!.hour : time.getHours() + time.getMinutes() / 60 + time.getSeconds() / 3600);
  }
  setClock(clock: () => Date) { this.clock = clock; this.own = this.aim = this.shown = null; this.aimWas = 0; this.jump(); }
  /** For a game with a clock of its own. day: 0 is the day being played, 1 the day after. hour: 0 to 24, with fractions. Call it every frame to run time forwards, at any speed: the sky, light, shadows, clouds and
   *  lamps all follow. A step of more than 25 minutes in one frame, or backwards, is a cut. The weather follows the clock, and day 1 has the same weather line as day 0. For a whole night, see `overnight` in passage.ts.
   *  Under reduced motion a fast clock becomes a few still moments, each dissolving into the next. */
  at(day: number, hour: number) { this.own ??= OwnClock.of(this.opts.seed, new Date()); this.aim = { day, hour }; if (!this.shown) { this.show(this.aim); this.jump(); } }
  /** How fast time is running, × real time: 1 unless `at` is winding it on. */
  speed = 1;
  /** 0 at any ordinary pace, 1 when hours pass in seconds. For anything that should blur, stream or quieten while they do. */
  rush = 0;
  /** Fades from the picture on screen now to whatever comes next: move the camera, the clock or the scene straight after. */
  dissolve(seconds = 1.6) { if (this.count) this.finish.hold(); this.fading = [seconds, seconds]; }
  /** Call after moving the camera somewhere else in one go. */
  cut() { this.sky.cut(); this.count = 0; }
  strike(km?: number, bearing?: number) { this.lightning.strike(this.t, km, bearing); }
  /** A light in the scene, in candela (a street lamp is about 2,000). `auto` switches it on at dusk and in dark weather.
      `baked`: its light is already in the scene's own picture, so this one only glows in the air, sparkles in the rain and counts towards the exposure. */
  lamp(position: THREE.Vector3Like, candela: number, color: THREE.ColorRepresentation = 0xffc98a, auto = true, baked = false): THREE.PointLight {
    const light = new THREE.PointLight(color, 0, 45, 2); light.position.copy(position); if (!baked) this.scene.add(light);
    this.lamps.push({ light, candela, auto, on: 0, colour: light.color.clone() }); return light;
  }
  /** Makes a material shine by itself, in nits (a window at night is about 300, a bulb 20,000). */
  glow(m: THREE.MeshStandardMaterial, nits: number, auto = true) { this.glows.push({ m, nits, auto }); return m; }
  /** Adds light that hangs in the air (src/voxel/beams.ts), drawn over the finished scene where it can tell how far away everything is and what the sun reaches. Give back what this returns to take it away. */
  air(f: AirLight) { this.airs.add(f); return () => { this.airs.delete(f); }; }
  private airs = new Set<AirLight>();
  start() { if (this.running || this.dead) return this; this.running = true; this.last = performance.now(); const loop = (ms: number) => { if (!this.running) return; this.raf = requestAnimationFrame(loop); const dt = (ms - this.last) / 1000; this.last = ms; if (document.hidden || !this.size[0]) return; if (!this.rush) this.governor.frame(dt); this.step(Math.min(0.05, Math.max(0, dt))); }; this.raf = requestAnimationFrame(loop); return this; }
  /** Stops drawing entirely: minimized, covered, or paused. */
  /** What passing cars sound like from here: how loud (0 to 1), how far to the right (-1 to 1), and their pitch. Traffic calls this. */
  passing(loud: number, side = 0, pitch = 1) { Object.assign(this.ambience.road, { loud, side, pitch }); }
  /** How loud close thunder may be, 0 to 1, for a game with a louder moment of its own. */
  set thunder(k: number) { this.ambience.storm = k; }
  pause() { this.running = false; cancelAnimationFrame(this.raf); this.ambience.hush(); }
  /** Draws a finished still: enough frames for the clouds to come together. */
  settle(frames = 20, dt = 1 / 30) { for (let i = 0; i < frames; i++) this.step(dt); }
  /** One frame at a size worth keeping, however modestly the game itself is running. Draw from the canvas inside `use`; the next frame is back to normal. */
  picture(w: number, h: number, use: (canvas: HTMLCanvasElement) => void) {
    const W = this.host.clientWidth, H = this.host.clientHeight; if (this.dead || !W || !H) return; this.big = Math.min(2400 / Math.max(W, H), Math.max(w / W, h / H)); this.size = [0, 0]; this.fit(); this.settle(6, 0); use(this.canvas); this.big = 0; this.size = [0, 0]; this.fit();
  }
  set quality(l: Level | 'auto') { (this.governor as any).fixed = l !== 'auto'; if (l !== 'auto') this.governor.set(l); }
  dispose() {
    this.dead = true; this.pause(); this.sky.stop = true; document.removeEventListener('visibilitychange', this.away); this.watch.disconnect(); this.ambience.dispose(); this.sky.dispose(); this.falling.dispose(); this.lightning.dispose(); this.finish.dispose(); this.land?.dispose(); this.shelter.depthTexture?.dispose(); this.shelter.dispose(); this.kept.dispose(); this.shelterMat.dispose(); this.key.dispose();
    const kill = (m: any) => { for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose(); m.dispose(); };
    this.scene.traverse((o: any) => { o.geometry?.dispose(); o.customDepthMaterial?.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(kill); if (o.isInstancedMesh) o.dispose(); });
    this.gl.dispose(); this.gl.forceContextLoss(); this.canvas.remove();
  }

  // ————— inside —————
  private jump() { this.jumped = true; }
  /** Puts the game's own clock at a moment. */
  private show(m: Moment) { this.shown = { ...m }; const t = this.own!.time(m); this.clock = () => new Date(t); }
  /** Works out how fast the game's own clock is being wound, and moves it. */
  private wound(dt: number) {
    if (this.fading) { this.fading[0] -= dt; const x = Math.max(0, this.fading[0] / this.fading[1]); this.finish.fade = x * x * (3 - 2 * x); if (x <= 0) this.fading = null; }
    if (!this.own || !this.aim) { this.speed = 1; this.rush = 0; return; }
    const to = this.own.time(this.aim), was = this.aimWas || to, by = (to - was) / 1000; this.aimWas = to;
    if (by < -1 || by > CUT) { this.show(this.aim); this.speed = 1; this.rush = 0; this.stills = false; this.jump(); return; }
    if (dt <= 0) { if (by && !this.stills) this.show(this.aim); return; }
    const raw = by / dt;
    if (this.opts.gentle && (this.stills || raw > 60)) {   // a few held moments, each long enough to look at
      this.speed = 1; this.rush = 0; if (!this.stills) { this.stills = true; this.still = 1.4; } this.still += dt;
      const over = raw <= 60; if (this.still > 2.6 || (over && this.still > 1.8)) { this.dissolve(1.7); this.show(this.aim); this.jump(); this.still = 0; if (over) this.stills = false; } return;
    }
    this.show(this.aim); this.speed = Math.max(1, this.jumped ? raw : this.speed + (raw - this.speed) * (1 - Math.exp(-dt * 14))); if (raw <= 1.01 && this.speed < 1.5) this.speed = 1; this.rush = rushAt(this.speed);
  }
  /** Weather never snaps: even at midnight, when one day's line gives way to the next, it slides over about half a minute. */
  private settleTo(goal: Conditions, dt: number) { this.eased = 1 - Math.exp(-dt / Math.max(Math.min(this.slide, 0.4), this.slide / this.speed)); return this.felt = this.jumped || !this.felt ? goal : mixConditions(this.felt, goal, this.eased); }
  private eased = 1;
  private requality(first = false) {
    const level = this.governor.level, q = LEVELS[level]; this.U.uSteps.value = q.steps; this.state.ssr = q.mirror; this.state.taps = q.taps;
    if (this.key.shadow.mapSize.x !== q.shadow) { this.key.shadow.mapSize.set(q.shadow, q.shadow); this.key.shadow.map?.dispose(); this.key.shadow.map = null; }
    if (!first) { this.finish.dispose(); this.finish = this.makeFinish(level); this.scene.traverse((o: any) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(repatch); }); }
    for (const [m, n] of this.thin) m.count = Math.ceil(n * q.share);
    this.size = [0, 0]; if (!first) this.fit();
  }
  private big = 0;
  private fit() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) { this.size = [0, 0]; return; }
    const q = LEVELS[this.governor.level], ratio = this.big || Math.min(devicePixelRatio || 1, Math.sqrt(q.pixels / (w * h))) * this.governor.scale, pw = Math.max(16, Math.round(w * ratio)), ph = Math.max(16, Math.round(h * ratio));
    if (pw === this.size[0] && ph === this.size[1]) return; this.size = [pw, ph];
    this.gl.setSize(pw, ph, false); this.finish.resize(pw, ph); this.sky.resize(pw, ph); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.U.uRes.value.set(pw, ph); this.U.uDpr.value = ph / h; this.count = 0;
  }
  private turn(v: { x: number; y: number; z: number }, out: THREE.Vector3) { const c = Math.cos(this.facing), s = Math.sin(this.facing); return out.set(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); }

  /** Weather, sun, moon and light for this moment, on the processor: a few dozen sums. */
  private read(dt: number) {
    const U = this.U, time = this.clock(), at = this.own && this.shown ? weatherOn(this.spells ??= parseWeather(this.line) ?? parseWeather(this.own.weather)!, this.shown.hour * 60, this.shown.day > 0) : weatherAt(this.line, time), land = this.recall(time), c = this.settleTo(this.override ?? (land ? { ...at.conditions, settled: land.settled, wet: land.wet, puddles: land.puddles, frost: land.frost } : at.conditions), dt), h = heavens(time), f = this.facing; const sun = this.turn(h.sun, U.uSunDir.value), moon = this.turn(h.moon, U.uMoonDir.value);
    const st = h.stars, cf = Math.cos(f), sf = Math.sin(f), R = U.uStars.value as THREE.Matrix3; R.fromArray([0, 3, 6].flatMap((i) => [st[i] * cf + st[i + 2] * sf, st[i + 1], -st[i] * sf + st[i + 2] * cf]));
    const night = smooth(-5, -11, h.sunAlt), k = `${sun.y.toFixed(5)}|${c.haze.toFixed(2)}|${c.dust.toFixed(2)}`; if (k !== this.sunKey) { this.sunKey = k; this.sunG = sunThroughAir(sun.y, c.haze, c.dust); }
    const moonE = MOON * (0.06 + 0.94 * h.moonLit ** 1.4) * smooth(-4, -9, h.sunAlt) * smooth(-1, 6, h.moonAlt), sky = this.sky, rush = this.rush;
    // Time running fast: the sky's light is measured as a share of what it ought to be, so it can be smoothed without ever lagging behind the sun
    if (this.speed > 1 || (sky.flow && this.calmed < 3)) {
      this.calmed = this.speed > 1 ? 0 : this.calmed + dt; sky.glow.all = skyGlow(h.sunAlt, smooth(0.5, 0.96, c.cover), moonE); sky.glow.clear = skyGlow(h.sunAlt, 0, moonE); sky.run(true); const F = sky.flow!, strong = LEVELS[this.governor.level].mirror;
      F.faces = this.speed > 100 ? 6 : 1; F.gap = Math.max(strong ? 0.03 : 0.045, 2.5 / (1 + this.speed / 60)); F.ease = 1 - Math.exp(-dt * 2 / 0.4); sky.follow(1 - Math.exp(-dt / (0.5 - 0.4 * rush)), 1 - Math.exp(-dt / 0.4));
      const h0 = heavens(new Date(time.getTime() - this.speed * 1000 * 0.16)).stars, a = Math.cos(this.facing), b = Math.sin(this.facing); (U.uStarsWas.value as THREE.Matrix3).fromArray([0, 3, 6].flatMap((i) => [h0[i] * a + h0[i + 2] * b, h0[i + 1], -h0[i] * b + h0[i + 2] * a]));
    } else if (sky.flow) sky.run(false);
    sky.trails.visible = rush > 0; sky.stars.visible = !rush;
    // How bright is it, measured from the sky itself? Expose for that, but let night stay darker than day.
    const useMoon = luma(this.sunG) * Math.max(sun.y, 0) < 1e-7 && h.sunAlt < -3, dir = useMoon ? moon : sun, keyG = useMoon ? sunThroughAir(moon.y, c.haze, c.dust).multiplyScalar(moonE) : this.sunG.clone(), over = sky.overhead, sink = 1 - smooth(-0.5, 7, useMoon ? h.moonAlt : h.sunAlt), warm1 = luma(keyG); keyG.lerp(new THREE.Vector3(warm1, warm1, warm1), 0.3 * sink).multiplyScalar(1 - 0.72 * sink * sink); keyG.multiplyScalar(Math.exp(-0.32 * Math.min(12, ((c.fog / 1000) * c.fogTop) / Math.max(dir.y, 0.15)))); // fog swallows direct light
    const skyE = Math.max(0, luma(sky.sh[0]) * 0.886 + luma(sky.sh[1]) * 1.023), total = Math.max(skyE, 1e-7) + luma(keyG) * Math.max(dir.y, 0.05) * over * (this.land ? 0.3 + 0.7 * this.shone : 1) + FLOOR * this.starlight * 0.8, seen = total + this.lampGlow, want = Math.PI * 1.45 * Math.pow(seen, -0.885) * Math.min(1, seen / 4e-5) ** 0.42 * 2 ** (this.exposure + (this.room?.view ?? 0)) * (1 - 0.5 * smooth(0.6, 1, c.cover) * smooth(0.8, 3, c.deep * c.thick)) * (1 - 0.3 * c.settled) * (1 + 0.28 * smooth(8, 30, h.sunAlt) * smooth(0.7, 0.3, c.cover) + 0.22 * c.heat) * (1 - 0.58 * smooth(9, 0, h.sunAlt) * smooth(-13, -5, h.sunAlt));
    this.pre = this.jumped || !Number.isFinite(this.pre) ? want : this.pre * Math.pow(want / this.pre, 1 - Math.exp(-dt * (1.6 + 30 * rush))); const pre = U.uPre.value = this.pre;
    U.uSunE.value.set(1, 0.97, 0.93).multiplyScalar(pre); U.uMoonE.value.set(0.78, 0.88, 1).multiplyScalar(moonE * pre); U.uGlow.value.set(0.55, 0.78, 1.15).multiplyScalar(FLOOR * this.starlight * night * pre);
    const cloudMoon = h.sunAlt < -5; U.uCloudDir.value.copy(cloudMoon ? moon : sun); if (cloudMoon) U.uCloudE.value.copy(U.uMoonE.value); else {
      // Light that has bounced around inside a cloud deck loses the sunset's red: a grey dusk is grey, only broken cloud blushes
      const low = 1 - smooth(1, 14, h.sunAlt), solid = smooth(0.55, 0.95, c.cover), t = sunThroughAir(Math.max(sun.y, 0.03), c.haze, c.dust), l = luma(t), k = low * (0.25 + 0.6 * solid), fix = (x: number) => Math.min(9 + 36 * solid, Math.max(0.2, (l / Math.max(x, 1e-9)) ** k));
      U.uCloudE.value.copy(U.uSunE.value).multiply(new THREE.Vector3(fix(t.x), fix(t.y), fix(t.z))).multiplyScalar(1 - 0.45 * low * solid);
    }
    U.uAmbTop.value.copy(sky.clearTop).multiplyScalar(pre); U.uAmbLow.value.copy(sky.clearLow).multiplyScalar(pre); const alb = 0.17 + 0.5 * c.settled; U.uGroundUp.value.set(0.96, 0.97, 0.94).lerp(new THREE.Vector3(1, 1, 1), c.settled).multiplyScalar((alb * total * pre) / Math.PI);
    // White balance, like a camera left on auto: grey days come out neutral and a little cool, sunsets keep their colour
    const lit = new THREE.Vector3(sky.sh[0].x * 0.886 + sky.sh[1].x * 1.023, sky.sh[0].y * 0.886 + sky.sh[1].y * 1.023, sky.sh[0].z * 0.886 + sky.sh[1].z * 1.023).addScaledVector(keyG, Math.max(dir.y, 0) * over), l1 = Math.max(luma(lit), 1e-9), grey = smooth(0.42, 0.95, c.cover), kw = (0.42 + 0.5 * grey) * smooth(-7, 4, h.sunAlt), cool = grey * 0.05 + c.settled * 0.03; U.uOpen.value.copy(lit).multiplyScalar(pre / Math.PI);
    const bal = (x: number) => Math.min(1.6, Math.max(0.65, (l1 / Math.max(x, 1e-9)) ** kw)); U.uWB.value.set(bal(lit.x) * (1 - cool), bal(lit.y), bal(lit.z) * (1 + cool * 1.4)); if (c.dust > 0.3) U.uWB.value.lerp(new THREE.Vector3(1, 1, 1), c.dust);
    if (this.room) U.uWB.value.set(1, 1, 1);
    // Balancing for a violet dusk would turn orange lamps olive: lamplight is made in the opposite tint, so the picture shows it as it looks at night (when this is exactly 1)
    if (this.room) U.uLampTone.value.set(1, 1, 1); else { const off = c.dust > 0.3 ? 1 - c.dust : 1, un = (x: number) => 1 / (1 + (bal(x) - 1) * off); U.uLampTone.value.set(un(lit.x), un(lit.y), un(lit.z)); }
    // Wind: one gust curve that the grass, rain, snow, water and sound all share
    const gust = 0.5 + 0.5 * Math.sin(this.t * 0.23) * Math.sin(this.t * 0.61 + 1.3) + 0.22 * Math.sin(this.t * 1.7), speed = Math.max(0, c.wind * (1 + (gust - 0.5) * c.gusts * 1.1)), aim = this.windAim + 0.25 * Math.sin(this.t * 0.07) * c.gusts, wx = Math.cos(aim), wz = Math.sin(aim);
    Object.assign(this.wind, { x: wx, z: wz, speed }); U.uWindV.value.set(wx, wz, speed, c.gusts); const hurry = dt * (1 + 1.6 * rush), roll = dt * (1 + 24 * rush); U.uBlown.value.x += wx * speed * hurry; U.uBlown.value.z += wz * speed * hurry; U.uFallTime.value += hurry; U.uFogDrift.value.x += wx * (speed + 0.5) * roll * 0.0006; U.uFogDrift.value.y += wz * (speed + 0.5) * roll * 0.0006;
    const go = 0.006 + c.wind * 0.0022, churn = 0.0009 + c.build * 0.0016 + c.wind * 0.0001, drift = go * dt * pace(this.speed, go, 1.3); U.uDrift.value.x -= wx * drift; U.uDrift.value.y -= wz * drift; U.uDrift.value.z += dt * churn * pace(this.speed, churn, 0.05); U.uCurl.value += dt * 0.12 * rush;
    sky.local.uMoved.value.set(this.speed > 1 ? -wx * drift : 0, this.speed > 1 ? -wz * drift : 0); sky.local.uFlow.value = smooth(4, 300, this.speed) * (1 - Math.exp(-dt * 34));
    if (this.high) { const left = Math.min(1, c.wet * 1.1) * smooth(0.3, 0.05, c.rain) * smooth(0.02, 0.25, c.cover) * smooth(9, 4, c.wind), k = 1 - Math.exp(-dt * this.speed / 400); this.cling = this.jumped ? left : this.cling + (left - this.cling) * k; U.uPeaks.value.y = this.cling; }
    U.uCloud.value.set(c.base, c.deep, c.cover, c.build); U.uCloudMore.value.set(c.thick, c.wisps, 0); U.uHaze.value = c.haze; U.uDust.value = U.uDustV.value = c.dust; U.uGrey.value = smooth(0.6, 0.98, c.cover);
    U.uFog.value.set(c.fog / 1000, c.fogTop, this.spot.y - (this.room?.above ?? 0), smooth(60, 12, c.fogTop) * 0.9 + c.dust * 0.5); U.uHazeB.value.set(5.8, 13.5, 33.1).multiplyScalar(1.5e-6).addScalar(4.4e-6 * 1.5 * c.haze); U.uDustTint.value.set(1, 1 - 0.3 * c.dust, 1 - 0.6 * c.dust);
    const dawn = 1 - smooth(0, 14, Math.abs(h.sunAlt)); U.uWet.value = Math.max(c.wet, c.frost < 0.1 && c.settled < 0.1 ? dawn * 0.08 : 0); U.uPuddles.value = c.puddles; U.uSettled.value = c.settled; U.uFrost.value = c.frost; U.uIce.value = land ? (this.iced = this.jumped ? land.ice : this.iced + (land.ice - this.iced) * this.eased) : Math.max(c.frost * 0.9, c.settled > 0.6 && c.rain < 0.05 ? (c.settled - 0.6) * 2.4 : 0); U.uRain.value = c.rain;
    U.uNightAmt.value = night; U.uDusk.value = this.room ? 0 : smooth(3e-3, 3e-5, total); U.uAurora.value = c.aurora * pre * 5e-5 * night; U.uHeat.value = c.heat * smooth(-2, 25, h.sunAlt); U.uStarFog.value = Math.exp(-c.fog * 0.35 * Math.min(1, c.fogTop / 60)) * (1 - 0.8 * c.dust);
    U.uRainbow.value = c.rainbow * smooth(1, 6, h.sunAlt) * smooth(46, 34, h.sunAlt) * Math.max(over, 0.55); U.uSwayFree.value = this.opts.gentle ? 0.35 : 1;
    // Lightning borrows the main light for an instant, so it throws true shadows at no extra cost
    this.lightning.tick(this.t, c.lightning, !!this.opts.gentle || rush > 0.02); const L = this.lightning, s = L.current; let flash = 0;
    if (s && L.level > 0.002) { flash = Math.min(0.05 / (1 + s.km * 0.6), total * 7 + 1e-4) * L.level * (s.bolt ? 1 : 0.55); const a = (s.bearing * Math.PI) / 180; U.uFlash.value.set(flash * pre * 1.2, Math.sin(a), -Math.cos(a)); } else U.uFlash.value.set(0, 1, 0);
    const keyE = luma(keyG) * over; this.flashShadow = flash > keyE * 0.6 && !!s;
    if (this.flashShadow) { const a = (s!.bearing * Math.PI) / 180; U.uKeyDir.value.set(Math.sin(a), 0.75, -Math.cos(a)).normalize(); U.uKeyE.value.set(0.76, 0.84, 1).multiplyScalar(flash * pre * 1.5); U.uKeyVis.value = 1; U.uCloudy.value = 0; U.uGate.value = 1; }
    else { U.uKeyDir.value.copy(dir); U.uKeyE.value.copy(keyG).multiplyScalar(pre * (useMoon ? 1 : smooth(-0.6, 0.8, h.sunAlt))); const gate = U.uGate.value = this.land ? this.land.lit(U.uCamPos.value.x, U.uCamPos.value.y, U.uCamPos.value.z, dir) : smooth(-0.004, 0.012, dir.y - this.ridgeAt(dir)); if (this.land) this.shone = this.jumped || !this.count ? gate : this.shone + (gate - this.shone) * (1 - Math.exp(-dt * (0.7 + 12 * rush))); U.uKeyVis.value = over * gate; U.uCloudy.value = c.cover > 0.01 ? 1 : 0; }
    for (let i = 0; i < 9; i++) U.uSH.value[i].copy(sky.sh[i]).multiplyScalar(pre); U.uSH.value[0].x += flash * pre * 0.5; U.uSH.value[0].y += flash * pre * 0.56; U.uSH.value[0].z += flash * pre * 0.68;
    this.key.color.setRGB(1, 1, 1); const e = U.uKeyE.value, m = Math.max(e.x, e.y, e.z, 1e-9); this.key.color.setRGB(e.x / m, e.y / m, e.z / m); this.key.intensity = m;
    // Lamps
    const wantOn = total < 0.011 ? 1 : total > 0.02 ? 0 : this.lampOn; this.lampOn = wantOn; this.evening = this.jumped ? wantOn : this.evening + (wantOn - this.evening) * Math.min(1, dt * 2.5); const near = [...this.lamps].filter((l) => l.light.visible).sort((a, b) => a.light.position.distanceToSquared(this.camera.position) - b.light.position.distanceToSquared(this.camera.position));
    for (const l of this.lamps) { const goal = l.auto ? wantOn : 1; l.on = this.jumped ? goal : l.on + (goal - l.on) * Math.min(1, dt * 2.5); const flick = !rush && l.on > 0.05 && l.on < 0.9 ? 0.6 + 0.4 * Math.sin(this.t * 41) : 1; l.light.intensity = (l.candela / LUX) * pre * l.on * flick; l.light.color.setRGB(l.colour.r * U.uLampTone.value.x, l.colour.g * U.uLampTone.value.y, l.colour.b * U.uLampTone.value.z); }
    const ahead = this.camera.getWorldDirection(V()); // a lamp you're looking at fools the camera more than one behind you
    this.lampGlow = near.slice(0, 4).reduce((n, l) => { const q = l.light.getWorldPosition(V()).sub(this.camera.position), d2 = q.lengthSq(); return n + ((l.on * l.candela) / LUX / (d2 + 16)) * (0.25 + 0.75 * smooth(-0.1, 0.75, q.dot(ahead) / Math.sqrt(d2 + 1e-6))); }, 0) * (this.room ? 0 : 0.4);
    // In thick fog the air round a lamp shines too, and a camera takes that in as well
    if (!this.room) this.lampGlow += smooth(4, 14, c.fog) * (c.fog / 1000) * near.slice(0, 4).reduce((n, l) => n + (l.on * l.candela) / LUX / (l.light.getWorldPosition(V()).distanceTo(this.camera.position) + 3), 0) * FOG_GLOW;
    for (let i = 0; i < 4; i++) { const l = near[i]; if (!l || l.on < 0.01) { U.uLampP.value[i].w = 0; continue; } const p = l.light.getWorldPosition(V()); U.uLampP.value[i].set(p.x, p.y, p.z, 1); U.uLampC.value[i].set(l.light.color.r, l.light.color.g, l.light.color.b).multiplyScalar(l.light.intensity * 4 * Math.PI * 0.32); }
    this.room?.spill?.slice(0, 4).forEach((s, i) => { U.uLampP.value[i].set(...s.at, 1); U.uLampC.value[i].set(...s.colour); });
    for (const g of this.glows) g.m.emissiveIntensity = (g.nits / LUX) * pre * (g.auto ? (this.lamps.find((l) => l.auto)?.on ?? wantOn) : 1);
    const autumn = [8, 9, 10].includes(time.getMonth()), a = U.uLeafA.value, b = U.uLeafB.value; if (autumn) { a.set(0.42, 0.13, 0.03); b.set(0.5, 0.33, 0.06); } else { a.set(0.1, 0.16, 0.04); b.set(0.26, 0.24, 0.08); }
    const warm = time.getMonth() >= 4 && time.getMonth() <= 8 && c.rain < 0.02 && c.settled < 0.05 && c.frost < 0.1 && c.wind < 6; U.uMotes.value.set(warm ? 1 : 0, warm && night > 0.3 ? night * pre * 1.2e-3 : 0);
    const out = this.room ? 0 : 1; // through a window: only what falls past it
    this.falling.set({ rain: c.rain, splash: c.rain * out, snow: c.snow, hail: c.hail * out, leaves: c.leaves * out * Math.max(0, 1 - 2.2 * c.settled), grit: c.dust * out, motes: warm ? out : 0 }, LEVELS[this.governor.level].share);
    this.ambience.tick(c, gust, time.getMonth() >= 4 && time.getMonth() <= 8 ? night : 0, dt);
    this.now = { weather: at.id, conditions: c, time, heavens: h, lux: total * LUX, dark: night, level: this.governor.level, fps: this.governor.fps, gpuMs: this.governor.gpuMs, pixels: this.size, ...(land && { ground: land }) };
  }
  private aimLight() {
    this.key.shadow.radius = 1.6 + 2.4 * this.rush;   // shadows on the move are seen as a blur
    const { x, y, z, r } = this.room?.sun ?? this.spot, k = this.key, d = this.U.uKeyDir.value as THREE.Vector3, cam = k.shadow.camera; const lift = d.clone(); if (lift.y < 0.06) { lift.y = 0.06; lift.normalize(); }
    if (cam.right !== r) { cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.updateProjectionMatrix(); }
    const cell = (2 * r) / k.shadow.mapSize.x, right = new THREE.Vector3(0, 1, 0).cross(lift).normalize(), up = lift.clone().cross(right), c = new THREE.Vector3(x, y, z), a = c.dot(right), b = c.dot(up); c.addScaledVector(right, Math.round(a / cell) * cell - a).addScaledVector(up, Math.round(b / cell) * cell - b);
    k.target.position.copy(c); k.position.copy(c).addScaledVector(lift, 130); k.target.updateMatrixWorld(); k.updateMatrixWorld();
  }
  private drawShelter() {
    const { x, y, z, r } = this.spot, s = r * 1.15, c = this.shelterCam; c.layers.set(this.kept.on ? StillShadow.layer : 9); this.kept.bare = false; c.left = c.bottom = -s; c.right = c.top = s; c.position.set(x, y + 45, z); c.lookAt(x, y, z); c.near = 0; c.far = 70; c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.U.uShelterAt.value.set(x, z, s, y + 45); this.U.uShelterDeep.value = 70; const env = this.scene.environment, vis = this.key.visible; this.scene.overrideMaterial = this.shelterMat; this.scene.environment = null; this.gl.shadowMap.enabled = false; this.key.visible = vis;
    this.gl.setRenderTarget(this.shelter); this.gl.clear(); this.gl.render(this.scene, c); this.scene.overrideMaterial = null; this.scene.environment = env; this.gl.shadowMap.enabled = true;
  }
  /** The mountains' outline as seen from the middle of the scene, so the sun can set behind it. */
  private skyline(o: THREE.Mesh) {
    const p = o.geometry.attributes.position, v = V(), n = this.ridge.length; o.updateWorldMatrix(true, false);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const x = v.x - this.spot.x, z = v.z - this.spot.z, e = Math.sin(Math.atan2(v.y - this.spot.y - 2, Math.hypot(x, z))), a = Math.floor((Math.atan2(x, -z) / (2 * Math.PI) + 0.5) * n); for (const k of [a, a + 1]) { const q = ((k % n) + n) % n; if (e > this.ridge[q]) this.ridge[q] = e; } } this.ridgePic.needsUpdate = true;
  }
  private ridgeAt(d: THREE.Vector3) { const n = this.ridge.length, a = (Math.atan2(d.x, -d.z) / (2 * Math.PI) + 0.5) * n - 0.5, i = Math.floor(a), f = a - i, g = (k: number) => this.ridge[((k % n) + n) % n]; return g(i) * (1 - f) + g(i + 1) * f; }
  private adopt() {
    this.scene.traverse((o: any) => { if (!o.isMesh || o.userData.wx) return; o.userData.wx = true; this.kept.sort(o); if (o.material.userData?.far && !o.isInstancedMesh && !this.land) this.skyline(o); if (o.userData.weather?.shelter !== false && (o.castShadow || o.receiveShadow)) o.layers.enable(9); if (o.isInstancedMesh && o.userData.weather?.thin) { this.thin.push([o, o.count]); o.count = Math.ceil(o.count * LEVELS[this.governor.level].share); } (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: THREE.Material) => weatherize(m, o, this.U, this.state)); });
  }

  /** One frame. */
  step(dt: number) {
    if (this.dead || !this.size[0]) { this.fit(); if (!this.size[0]) return; }
    const { gl, U, sky, camera: cam } = this, q = LEVELS[this.governor.level]; this.t += dt; U.uTime.value = this.t; for (const f of this.frames) f(this.t, dt); this.wound(dt);
    cam.updateMatrixWorld(); const rot = cam.matrixWorldInverse.clone().setPosition(0, 0, 0); U.uProj.value.copy(cam.projectionMatrix); U.uViewM.value.copy(cam.matrixWorldInverse); U.uCamPos.value.setFromMatrixPosition(cam.matrixWorld); U.uSkyView.value.multiplyMatrices(cam.projectionMatrix, rot); U.uRay.value.copy(U.uSkyView.value).invert(); U.uNearFar.value.set(cam.near, cam.far); const ty = Math.tan((cam.fov * Math.PI) / 360) / cam.zoom; U.uLens.value.set(ty * cam.aspect, ty, 0, 0);
    this.rays.now.copy(U.uSkyView.value); this.rays.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.finish.local.uViewInv.value.copy(cam.matrixWorld);
    this.adopt();
    gl.info.reset(); this.governor.begin();
    const was = this.pre; if (this.jumped) { sky.run(false); for (let i = 0; i < 4; i++) { this.read(0); sky.cut(); sky.prepare(this.t, true); } this.jumped = false; this.count = 0; }
    this.read(dt); sky.prepare(this.t); sky.clouds(this.count ? this.rays.was : this.rays.now, this.count ? this.pre / was : 1);
    if (this.land) { U.uPeakOn.value = this.flashShadow ? 0 : 1; U.uKeyOver.value = this.flashShadow ? 1 : sky.overhead; U.uPeakRays.value = q.rays; if (!this.flashShadow) this.land.draw(U.uKeyDir.value, this.rush, this.count === 0); U.uPeakShade.value = this.land.uniforms.uPeakShade.value; }
    if (sky.environment) { this.scene.environment = sky.environment.texture; this.scene.environmentIntensity = (this.pre / sky.envPre) * sky.sinceEnv; sky.tint(U.uEnvTint.value); }
    this.aimLight(); if (this.kept.on ? this.kept.bare : this.count % 40 === 0) this.drawShelter();   // where nothing moves but people, cover from the rain stays where it is
     if (this.count % (this.rush ? (this.kept.on ? 2 : Math.min(2, q.shadowEvery)) : q.shadowEvery) === 0 || this.flashShadow) this.key.shadow.needsUpdate = true;
    if (this.finish.prev) { this.finish.swap(); U.uPrevColor.value = this.finish.prev.texture; U.uPrevDepth.value = this.finish.prev.depthTexture; }
    U.uPrevVP.value.copy(this.count ? this.rays.vpWas : this.rays.vp); U.uAO.value = this.finish.ao[0].texture; U.uAOon.value = q.ao && !this.room && this.count > 0 ? 1 : 0;
    for (const f of this.earlies) f(dt);
    gl.setRenderTarget(this.finish.scene); gl.clear(); gl.render(this.scene, cam);
    const map = this.key.shadow.map; this.finish.local.uKeyShadowM.value.copy(this.key.shadow.matrix);
    this.finish.run(null, { ao: q.ao && !this.room, shafts: q.shafts && !this.room && U.uFog.value.x > 2e-4 && this.U.uKeyVis.value > 0.03, shadow: map?.depthTexture ?? null, airs: this.airs });
    this.governor.end(); this.rays.was.copy(this.rays.now); this.rays.vpWas.copy(this.rays.vp); this.count++;
  }
}
