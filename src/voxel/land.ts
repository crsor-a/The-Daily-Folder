// The land itself: mountains, valleys, shores, roads and trails, many kilometres of them, in blocks that stay about the same size on screen however far away they are.
// The shape is real (tools/flyby/land.py wears it down with rivers) and the light falls smoothly on it. What makes it blocks is the colour: each one has a single flat colour,
// chosen from what would really lie at that height, on that slope, that near the water. The Environment Engine's rain, frost and snow change whole blocks at a time.
//
//   const land = await Land.load(world, { url: `${base}land.bin`, near: (x, z) => metres from the nearest place the camera ever goes, paths });
//   world.add(land.group);  land.height(x, z);  land.tick();
import * as THREE from 'three';
import type { World } from '../world';

export interface Paths { /** Flat places and lines somebody has made, each a function giving metres from its edge: less than nothing is on it. */ trail(x: number, z: number): number; road(x: number, z: number): number; lot(x: number, z: number): number }
export interface LandOptions {
  url: string;
  /** Metres to the nearest place a camera ever stands: it decides how finely each part is made. */
  near(x: number, z: number): number;
  paths: Paths;
  /** How thickly trees may stand, 0 to 1, where the ground allows it. */
  woods?(x: number, z: number, y: number, up: number): number;
  /** The finest block, in metres. */
  block?: number;
}
interface Level { n: number; x: number; z: number; half: number; cell: number; h: Float32Array }
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

async function read(url: string) {
  const r = await fetch(url); if (!r.ok || !r.body) throw new Error(`No land at ${url}`); const raw = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), size = new DataView(raw.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + size))) as { far: { n: number; at: number[]; step: number }; near: { n: number; at: number[]; step: number }[] };
  let at = 4 + size; const levels: Level[] = [head.far, ...head.near].map(({ n, at: [x, z, half], step }) => {
    const N = n * n, a = raw.subarray(at, at + N), b = raw.subarray(at + N, at + 2 * N), c = raw.subarray(at + 2 * N, at + 3 * N), q = new Int32Array(N), h = new Float32Array(N); at += 3 * N;
    for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) { const v = a[i] | (b[i] << 8) | (c[i] << 16), d = v & 1 ? -((v + 1) >> 1) : v >> 1, p = j ? (k ? q[i - 1] + q[i - n] - q[i - n - 1] : q[i - n]) : k ? q[i - 1] : 0; q[i] = p + d; h[i] = q[i] * step; }
    return { n, x, z, half, cell: (2 * half) / (n - 1), h };
  });
  const N = levels[0].n ** 2, small = () => { const o = new Float32Array(N), n = levels[0].n; for (let j = 0, i = 0; j < n; j++) { let v = 0; for (let k = 0; k < n; k++, i++) { v += (raw[at + i] << 24) >> 24; o[i] = v / 63; } } at += N; return o; }; const see = small(), flow = small(); return { levels, see, flow };
}
/** A value from one of the pictures, smoothly. */
function sample(l: Level, d: Float32Array, x: number, z: number) { const u = Math.min(l.n - 1.001, Math.max(0, (x - l.x + l.half) / l.cell)), v = Math.min(l.n - 1.001, Math.max(0, (z - l.z + l.half) / l.cell)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * l.n + i; return (d[k] * (1 - f) + d[k + 1] * f) * (1 - g) + (d[k + l.n] * (1 - f) + d[k + l.n + 1] * f) * g; }

/** Four shades of each kind of ground, as they look in even light. */
const GROUND: Record<string, string[]> = {
  needles: ['#4a3a26', '#5b482f', '#3d3221', '#54502f'], moss: ['#3f4f24', '#4f5f2b', '#35431f', '#5d6a33'], grass: ['#5f7433', '#708540', '#52662d', '#84914a'], alpine: ['#7b8048', '#8d8d55', '#6a7140', '#9b9360'],
  sand: ['#a3967c', '#b5a88d', '#8d826c', '#c2b69c'], pebble: ['#7f7c76', '#98948b', '#66645f', '#aca598'], rock: ['#7d7a74', '#8f8b83', '#6a6863', '#a09a8f'], rust: ['#8a7762', '#9b856c', '#776755', '#a8957c'], scree: ['#948f86', '#a5a096', '#827e76', '#b3ada1'],
  dirt: ['#7a6446', '#8b7352', '#69563c', '#98805d'], silt: ['#6d6a54', '#7d795f', '#5e5c49', '#8b866b'], tar: ['#47474a', '#525255', '#3d3d40', '#5e5d5e'], paint: ['#c9c5b4', '#bbb7a7', '#d6d2c2', '#aca898'], gravel: ['#8a8377', '#9b9487', '#777167', '#aba495'],
};
const lin = (hex: string) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const PICKS = Object.entries(GROUND).map(([n, c]) => `vec3 g_${n}(float h) { return h < .25 ? ${lin(c[0])} : h < .5 ? ${lin(c[1])} : h < .75 ? ${lin(c[2])} : ${lin(c[3])}; }`).join('\n');
/** The land's two pictures, with its three levels side by side in each: everything else that wants to know the ground reads them through this. The woods' height is the green of `uLandB`'s level 1, in sixths of a metre. */
export const LAND_SHEET = /* glsl */`uniform sampler2D uLandA, uLandB; uniform vec3 uLandAt0, uLandAt1, uLandAt2; uniform vec4 uLandOn[3];
vec2 landUv(vec2 p, int i) { vec3 at = i == 0 ? uLandAt0 : i == 1 ? uLandAt1 : uLandAt2; vec4 o = uLandOn[i]; return o.xy + clamp((p - at.xy) / at.z * .5 + .5, 0., 1.) * o.zw; }`;
const PARS = /* glsl */`
${LAND_SHEET} uniform float uLandPx, uLandFine, uLandLine, uLandAutumn, uLandBare;
vec3 wxCell; float wxHigh, landSee, landTreeLit; vec3 landN; float landRough, landMetal;
${PICKS}
float landIn(vec2 p, vec3 at) { vec2 q = abs(p - at.xy) / at.z; return smoothstep(.985, .88, max(q.x, q.y)); }
void landRead(vec2 p, out vec4 a, out vec4 b) {   // a: slope east, slope south, height, sky seen. b: trees, streams, trail, road and lot
  float k2 = landIn(p, uLandAt2), k1 = landIn(p, uLandAt1); a = b = vec4(0.);
  if (k2 < 1.) { if (k1 < 1.) { vec2 u = landUv(p, 0); a = textureLod(uLandA, u, 0.); b = textureLod(uLandB, u, 0.); } if (k1 > 0.) { vec2 u = landUv(p, 1); a = mix(a, textureLod(uLandA, u, 0.), k1); vec4 m = textureLod(uLandB, u, 0.); b = mix(b, vec4(m.r, 0., m.ba), k1); } }
  if (k2 > 0.) { vec2 u = landUv(p, 2); a = mix(a, textureLod(uLandA, u, 0.), k2); b = mix(b, textureLod(uLandB, u, 0.), k2); }
}
/** Whether trees stand between here and the sun: walks up the ray through a picture of how high the woods are. */
float landWoods(vec3 p) {
  if (landIn(p.xz, uLandAt1) < .5 || uKeyDir.y < .015) return 1.; float lit = 1., step_ = 2.2 / max(.35, length(uKeyDir.xz)), t = step_ * (.6 + .5 * ign(gl_FragCoord.xy));
  for (int i = 0; i < 9; i++) { vec3 q = p + uKeyDir * t; vec2 u = landUv(q.xz, 1); float top = textureLod(uLandB, u, 0.).g * 42.5, g = textureLod(uLandA, u, 0.).b; lit *= 1. - .62 * smoothstep(-1.5, 2.5, g + top - q.y) * smoothstep(.5, 3., top); t *= 1.42; } return lit;
}
`;
const LOOK = /* glsl */`
{
  vec3 P = wxBent(vWxP), V_ = cameraPosition - vWxP; float far_ = length(V_); vec4 A, B; landRead(P.xz, A, B); vec3 N0 = normalize(vec3(-A.x, 1., -A.y));
  // Blocks double in size as they get further off, so one is always two to four pixels
  float want = far_ * uLandPx * 1.7 / sqrt(clamp(dot(N0, V_) / far_, .07, 1.)), lv = max(0., log2(want / uLandFine)), L = floor(lv), F = lv - L, S = uLandFine * exp2(L);
  float steepy = step(N0.y, .82); vec3 id = floor(P / S), id2 = floor(P / (S * 2.)); id.y *= steepy; id2.y *= steepy; wxCell = vec3((id.xz + .5) * S, P.y).xzy;
  float h1 = h12(id.xz * vec2(.731, 1.137) + id.y * 3.17), h2 = h12(id2.xz * vec2(.731, 1.137) + id2.y * 3.17), h3 = h12(id.zx * 1.93 + id.y * 1.7 + 41.); float hh = F > .85 ? mix(h1, h2, (F - .85) / .15) : h1;
  landRead(wxCell.xz, A, B); vec3 N = normalize(vec3(-A.x, 1., -A.y)); vec2 q = wxCell.xz; float y = wxCell.y, n1 = textureLod(uMap, q * .0031, 0.).r, n2 = textureLod(uMap, q * .017, 0.).a, n3 = textureLod(uMap, q * .083, 0.).r;
  // Crags: the rock is rougher than any picture of its shape could hold
  float crag = smoothstep(.86, .7, N.y) * smoothstep(20., 90., y); if (crag > 0.) { vec2 e = vec2(.004, 0.); vec2 u = q * .0021 + vec2(0., y * .0013); vec2 u2 = q * .0083 + vec2(y * .006, 0.); vec2 g = vec2(textureLod(uMap, u + e, 0.).r - textureLod(uMap, u - e, 0.).r, textureLod(uMap, u + e.yx, 0.).r - textureLod(uMap, u - e.yx, 0.).r) * 1.5 + vec2(textureLod(uMap, u2 + e, 0.).a - textureLod(uMap, u2 - e, 0.).a, textureLod(uMap, u2 + e.yx, 0.).a - textureLod(uMap, u2 - e.yx, 0.).a) * .8; N = normalize(N - vec3(g.x, 0., g.y) * crag * 1.6); }
  float up = N.y + (h3 - .5) * .07, treeLine = 1020. + (n1 - .5) * 420., high = y + (n1 - .5) * 260. + (n2 - .5) * 120.;
  // What lies here
  vec3 floor_ = mix(g_needles(hh), g_moss(hh), smoothstep(.42, .62, n2 * .7 + n3 * .3 + (h3 - .5) * .3)), open_ = mix(g_grass(hh), g_alpine(hh), clamp(smoothstep(250., 800., high) + uLandAutumn * .7 + uLandBare * .85, 0., 1.)), c = mix(open_, floor_, step(.38, B.r + (h3 - .5) * .25));
  float strata = textureLod(uMap, vec2(y * .012 + q.x * .0006, .37), 0.).r; vec3 rock = mix(g_rock(hh), g_rust(hh), smoothstep(.5, .68, n1 * .55 + strata * .45)) * (.82 + .36 * strata); vec3 scree = g_scree(hh);
  float bare = smoothstep(treeLine - 120., treeLine + 420., high); c = mix(c, scree, step(.5, bare * .85 + (h3 - .5) * .7 + smoothstep(.9, .78, N.y) * .35)); float stony = step(up, .76 - .05 * bare); c = mix(c, rock, stony);
  landRough = .94 - .1 * stony;
  // Down by the water, and under it
  float beach = 1. - smoothstep(.45, .95, y + (n3 - .5) * .7 + (h3 - .5) * .35); if (y < 1.4) { vec3 peb = mix(g_pebble(h12(floor(q / max(S, .09)) * 1.31)), g_sand(hh), step(.56, n2 + (h3 - .5) * .25)); c = mix(c, peb, step(.5, beach)); float deep = smoothstep(-.3, -3.5, y); c = mix(c, g_silt(hh), deep * .85); c *= mix(1., .62, smoothstep(.16, -.02, y)); landRough = mix(landRough, .55, smoothstep(.12, 0., y)); }
  // Where people have been
  float trail = B.b * 4. + (h3 - .5) * .28 + (n3 - .5) * .5; if (trail < .95) { c = mix(g_dirt(hh), c, step(.78, trail + (h1 - .5) * .3)); landRough = .92; }
  float side = B.a * 16. - 4. + (n3 - .5) * .9 + (h3 - .5) * .4; if (side < 1.1) c = mix(c, g_gravel(hh), step(side, .75));
  #ifdef LAND_ROAD
  { vec2 r = vRoad; vec2 b = floor(r / max(S, .04)) + .5, m = b * max(S, .04); float w = textureLod(uMap, m * vec2(.021, .13), 0.).r, edge = abs(m.x) - uRoadHalf + (w - .5) * .55 + (h3 - .5) * .12; if (edge > .32) discard; float rut = exp(-pow((abs(abs(m.x) - 1.55) - .38) / .3, 2.));
    c = mix(g_tar(hh) * (1.12 - .2 * rut) * (.86 + .3 * textureLod(uMap, m * .03, 0.).a), g_gravel(hh), step(-.04, edge)); float seam = abs(vn(m * .55) - .5) + abs(vn(m * 1.9) - .5) * .3; c *= seam < .018 ? .6 : 1.; float line = step(abs(m.x), .065) * step(fract(m.y / 9.), .42) * step(.36, w + (h1 - .5) * .5); if (uRoadLine > .5) c = mix(c, g_paint(hh), line * .8); landRough = .88 - .1 * rut; }
  #endif
  #ifdef LAND_LOT
  { vec2 m = q; vec2 d = abs(m - uLot.xy) - uLot.zw; float w = n3, edge = max(d.x, d.y) + (w - .5) * .7 + (h3 - .5) * .14; if (edge > .4) discard; c = mix(g_tar(hh) * (.9 + .25 * textureLod(uMap, m * .03, 0.).a), g_gravel(hh), step(-.05, edge)); float seam = abs(vn(m * .5 + 7.) - .5) + abs(vn(m * 1.7) - .5) * .3; c *= seam < .02 ? .62 : 1.;
    vec2 k = m - uLot.xy; float bay = abs(mod(k.x + 1.5, 3.) - 1.5); bool rows = k.y < -uLot.w + 6.1 && k.y > -uLot.w + 1. && abs(k.x) < uLot.z - 2.4; if (rows && bay < .055 && w + (h1 - .5) * .55 > .38) c = mix(c, g_paint(hh), .85); landRough = .88; }
  #endif
  // The snow that never goes, or goes only in August: high up, in the gullies, and on the side away from the sun
  float keep = smoothstep(uLandLine - 160., uLandLine + 260., high + B.g * 260. + N.z * -90.); wxHigh = step(.5, keep * smoothstep(.36, .7, up) + (h3 - .5) * .42 * keep) * smoothstep(0., .12, keep);
  // Woods seen from too far away to be trees
  float woods = smoothstep(500., 1100., far_) * B.r; if (woods > 0.) { c = mix(c, vec3(.018, .034, .016) * (.6 + .9 * h1), woods * .85); N = normalize(N + vec3(h1 - .5, 0., h3 - .5) * .9 * woods); wxHigh *= 1. - .55 * woods; }
  float jit = (hh - .5) * .16; diffuseColor.rgb = c * (1. + jit); landN = normalize(N + vec3(h1 - .5, 0., h2 - .5) * .1 * smoothstep(400., 40., far_)); landSee = mix(1., A.a, .92) * mix(1., .62, B.r * smoothstep(30., 90., far_) * (1. - woods)); landTreeLit = landWoods(P);
}
`;

const timed = <T>(what: string, f: () => T): T => { const t = performance.now(), r = f(); if ((globalThis as any).__landTimes) console.log(what, Math.round(performance.now() - t), 'ms'); return r; };
export class Land {
  readonly group = new THREE.Group(); readonly U: Record<string, { value: any }>; readonly triangles: number;
  /** How high the ground is all over, for anything that needs to know: metres in the red channel. */
  readonly tall: THREE.DataTexture; readonly far: Level; private made: { dispose(): void }[] = [];
  static async load(world: World, o: LandOptions) { const d = await read(o.url); return new Land(world, o, d.levels, d.see, d.flow); }
  private constructor(readonly world: World, readonly o: LandOptions, readonly levels: Level[], private see: Float32Array, private flow: Float32Array) {
    this.far = levels[0]; const U: Record<string, { value: any }> = this.U = { uLandPx: { value: 0.001 }, uLandFine: { value: o.block ?? 0.03 }, uLandLine: { value: 1500 }, uLandAutumn: { value: 0 }, uLandBare: { value: 0 } };
    // One sheet for all three: the far level on top, the other two side by side under it
    const W = Math.max(levels[0].n, levels[1].n + levels[2].n), H = levels[0].n + Math.max(levels[1].n, levels[2].n), a = new Uint16Array(W * H * 4), b = new Uint8Array(W * H * 4), on: THREE.Vector4[] = [];
    levels.forEach((l, i) => { const [p, q] = timed(`pictures ${i}`, () => this.pictures(l, i)), x = i === 2 ? levels[1].n : 0, y = i ? levels[0].n : 0; for (let j = 0; j < l.n; j++) { a.set(p.subarray(j * l.n * 4, (j + 1) * l.n * 4), ((y + j) * W + x) * 4); b.set(q.subarray(j * l.n * 4, (j + 1) * l.n * 4), ((y + j) * W + x) * 4); } on.push(new THREE.Vector4((x + 0.5) / W, (y + 0.5) / H, (l.n - 1) / W, (l.n - 1) / H)); U[`uLandAt${i}`] = { value: new THREE.Vector3(l.x, l.z, l.half) }; });
    this.sheet = { b, W, y: levels[0].n }; const A = new THREE.DataTexture(a, W, H, THREE.RGBAFormat, THREE.HalfFloatType), B = new THREE.DataTexture(b, W, H, THREE.RGBAFormat, THREE.UnsignedByteType); for (const t of [A, B]) { t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; this.made.push(t); } U.uLandA = { value: A }; U.uLandB = { value: B }; U.uLandOn = { value: on };
    const t = this.tall = new THREE.DataTexture(Uint16Array.from(this.far.h, (v) => THREE.DataUtils.toHalfFloat(v)), this.far.n, this.far.n, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.made.push(t);
    this.triangles = timed('mesh', () => this.mesh()); this.group.name = 'land';
  }
  /** Metres above the lake, at the finest the land is known. */
  height(x: number, z: number): number { const [f, m, n] = this.levels, k = (l: Level) => smooth(0.985, 0.88, Math.max(Math.abs(x - l.x), Math.abs(z - l.z)) / l.half), a = k(n), b = a < 1 ? k(m) : 0; let y = 0; if (a < 1) { if (b < 1) y = sample(f, f.h, x, z); if (b > 0) y += (sample(m, m.h, x, z) - y) * b; } if (a > 0) y += (sample(n, n.h, x, z) - y) * a; return y; }
  /** Which way the ground faces. */
  up(x: number, z: number, e = 1.5, out = new THREE.Vector3()) { return out.set(this.height(x - e, z) - this.height(x + e, z), 2 * e, this.height(x, z - e) - this.height(x, z + e)).normalize(); }
  /** How thickly trees stand, 0 to 1. */
  woods(x: number, z: number, y = this.height(x, z), up = this.up(x, z, 6).y) { return this.o.woods ? this.o.woods(x, z, y, up) : 0; }
  private sheet!: { b: Uint8Array; W: number; y: number };
  private pictures(l: Level, which: number): [Uint16Array, Uint8Array] {
    const { n, h, cell } = l, a = new Uint16Array(n * n * 4), b = new Uint8Array(n * n * 4), H = THREE.DataUtils.toHalfFloat, P = this.o.paths, f = this.levels[0], near = which > 0, byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) {
      const x = l.x - l.half + k * cell, z = l.z - l.half + j * cell, y = h[i], gx = (h[j * n + Math.min(n - 1, k + 1)] - h[j * n + Math.max(0, k - 1)]) / (2 * cell), gz = (h[Math.min(n - 1, j + 1) * n + k] - h[Math.max(0, j - 1) * n + k]) / (2 * cell);
      a[i * 4] = H(gx); a[i * 4 + 1] = H(gz); a[i * 4 + 2] = H(y); a[i * 4 + 3] = H(near ? sample(f, this.see, x, z) : this.see[i]);
      b[i * 4] = y > 0.5 ? byte(this.o.woods?.(x, z, y, 1 / Math.sqrt(1 + gx * gx + gz * gz)) ?? 0) : 0; b[i * 4 + 1] = byte(near ? 0 : this.flow[i]); b[i * 4 + 2] = near ? byte(P.trail(x, z) / 4 + 0.0) : 255; b[i * 4 + 3] = near ? byte((Math.min(P.road(x, z), P.lot(x, z)) + 4) / 16) : 255;
    }
    return [a, b];
  }
  /** Where the woods stand and how high, so they throw their shade a long way at a low sun. */
shade(sixths: Uint8Array) { const { b, W, y } = this.sheet, n = this.levels[1].n; for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) b[((y + j) * W + k) * 4 + 1] = sixths[j * n + k]; (this.U.uLandB.value as THREE.DataTexture).needsUpdate = true; }
  /** How deep the water is, as a picture for the Environment Engine's Lake: metres, less than nothing on dry land. */
  depths(at: [number, number, number], n = 2048) { const d = new Uint16Array(n * n), c = (2 * at[2]) / (n - 1), H = THREE.DataUtils.toHalfFloat; for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) d[i] = H(-this.height(at[0] - at[2] + k * c, at[1] - at[2] + j * c)); const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.made.push(t); return t; }

  /** The ground's own look, for anything lying on it: a road (its geometry carries `road`: metres across and along) or a car park. */
  material(kind: '' | 'road' | 'lot' = '', extra: Record<string, { value: unknown }> = {}): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial({ name: `land${kind}` }), U = this.U, def = kind === 'road' ? '#define LAND_ROAD\n' : kind === 'lot' ? '#define LAND_LOT\n' : ''; m.userData.weather = { land: true, puddles: kind ? 1 : 0.25, soak: 0.75 }; if (kind) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, extra);
      s.vertexShader = def + s.vertexShader.replace('#include <common>', '#include <common>\n#ifdef LAND_ROAD\nattribute vec2 road; varying vec2 vRoad;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef LAND_ROAD\nvRoad = road;\n#endif');
      s.fragmentShader = def + s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n#ifdef LAND_ROAD\nvarying vec2 vRoad; uniform float uRoadHalf, uRoadLine;\n#endif\n#ifdef LAND_LOT\nuniform vec4 uLot;\n#endif\n${PARS}`)
        .replace('#include <map_fragment>', LOOK).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = landRough;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize((viewMatrix * vec4(landN, 0.)).xyz); vec3 nonPerturbedNormal = normal;').replace('#include <normal_fragment_maps>', '')
        .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\nwxLit *= landTreeLit;').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= landSee; reflectedLight.indirectSpecular *= mix(landSee, 1., wxPool * .6);');
    };
    m.customProgramCacheKey = () => `land|${def}`; this.made.push(m); return m;
  }
  private mesh(): number {
    // A tree of squares: each is split until it's fine enough for how far off it will ever be, and no square has a neighbour less than half its size
    const near = this.o.near, F = this.far, LIM = 0.0034, FLOOR = 0.5, SIZE = 2 * F.half, key = (l: number, i: number, j: number) => l * 4294967296 + i * 65536 + j, leaf = new Map<number, 1>(), split = new Set<number>(), top = Math.round(Math.log2(SIZE / FLOOR)), x0 = F.x - F.half, z0 = F.z - F.half, H = (x: number, z: number) => this.height(x, z);
    const wants = (l: number, i: number, j: number) => {
      const s = SIZE / 2 ** l, x = x0 + (i + 0.5) * s, z = z0 + (j + 0.5) * s, d = Math.max(0.9, near(x, z) - s * 0.72); if (l < 4) return true; if (s > d * 0.75 + 1) return true; if (l >= top || s < d * 0.012) return false;
      const a = H(x - s / 2, z - s / 2), b = H(x + s / 2, z - s / 2), c = H(x - s / 2, z + s / 2), e = H(x + s / 2, z + s / 2), m = H(x, z); if (Math.max(a, b, c, e, m) < -3.5 && d > 40) return false;
      const lim = LIM * d; if (Math.abs(m - (a + b + c + e) / 4) > lim) return true; const q = s / 4; for (const [u, v] of [[0, -s / 2], [0, s / 2], [-s / 2, 0], [s / 2, 0]]) if (Math.abs(H(x + u, z + v) - (u ? (u < 0 ? a + c : b + e) : v < 0 ? a + b : c + e) / 2) > lim) return true;
      for (const [u, v] of [[-q, -q], [q, -q], [-q, q], [q, q]]) { const f = u / s + 0.5, g = v / s + 0.5; if (Math.abs(H(x + u, z + v) - ((a * (1 - f) + b * f) * (1 - g) + (c * (1 - f) + e * f) * g)) > lim * 1.4) return true; } return false;
    };
    const cut = (l: number, i: number, j: number) => { const k = key(l, i, j); if (split.has(k)) return; if (l > 0 && !split.has(key(l - 1, i >> 1, j >> 1))) cut(l - 1, i >> 1, j >> 1); split.add(k); leaf.delete(k); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) leaf.set(key(l + 1, i * 2 + a, j * 2 + b), 1);
      // neighbours may be one size bigger at most
      const n = 2 ** l; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (l > 0 && u >= 0 && v >= 0 && u < n && v < n && !split.has(key(l - 1, u >> 1, v >> 1))) cut(l - 1, u >> 1, v >> 1); } };
    leaf.set(key(0, 0, 0), 1); const grow = (l: number, i: number, j: number) => { if (!split.has(key(l, i, j)) && !wants(l, i, j)) return; cut(l, i, j); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) grow(l + 1, i * 2 + a, j * 2 + b); }; timed('squares', () => grow(0, 0, 0));
    // Too deep to see the bottom, one dark sheet stands in for it
    const DEEP = -8, deep = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2).translate(F.x, DEEP - 3, F.z), new THREE.MeshStandardMaterial({ color: 0x5e5c49, roughness: 1 })); deep.material.userData.weather = { puddles: 0, soak: 0 }; deep.userData.weather = { shelter: false }; deep.name = 'the deep'; this.group.add(deep); this.made.push(deep.geometry, deep.material);
    // Pieces small enough to leave out when they're behind you
    let all = 0; const mat = this.material(), cost = new Map<number, number>(); const count = (l: number, i: number, j: number): number => { const k = key(l, i, j); if (!split.has(k)) return 1; let c = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) c += count(l + 1, i * 2 + a, j * 2 + b); cost.set(k, c); return c; }; count(0, 0, 0);
    const piece = (l0: number, i0: number, j0: number) => {
      const pos: number[] = [], nor: number[] = [], idx: number[] = [], seen = new Map<string, number>(), v = new THREE.Vector3(), at = (x: number, z: number) => { const k = `${x},${z}`, o = seen.get(k); if (o !== undefined) return o; const n = pos.length / 3; pos.push(x, H(x, z), z); this.up(x, z, 2, v); nor.push(v.x * 127, v.y * 127, v.z * 127, 0); seen.set(k, n); return n; };
      const walk = (l: number, i: number, j: number) => {
        if (split.has(key(l, i, j))) { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) walk(l + 1, i * 2 + a, j * 2 + b); return; }
        const s = SIZE / 2 ** l, x = x0 + i * s, z = z0 + j * s, n = 2 ** l; if (H(x + s / 2, z + s / 2) < DEEP && H(x, z) < DEEP && H(x + s, z) < DEEP && H(x, z + s) < DEEP && H(x + s, z + s) < DEEP && near(x + s / 2, z + s / 2) > 45) return;
        const finer = (a: number, b: number) => a >= 0 && b >= 0 && a < n && b < n && split.has(key(l, a, b)), N = finer(i, j - 1), S = finer(i, j + 1), W = finer(i - 1, j), E = finer(i + 1, j), ring: number[] = [at(x, z)]; if (W) ring.push(at(x, z + s / 2)); ring.push(at(x, z + s)); if (S) ring.push(at(x + s / 2, z + s)); ring.push(at(x + s, z + s)); if (E) ring.push(at(x + s, z + s / 2)); ring.push(at(x + s, z)); if (N) ring.push(at(x + s / 2, z));
        if (ring.length === 4) { const a = H(x, z) + H(x + s, z + s), b = H(x + s, z) + H(x, z + s), m = 2 * H(x + s / 2, z + s / 2); if (Math.abs(a - m) < Math.abs(b - m)) idx.push(ring[0], ring[1], ring[2], ring[0], ring[2], ring[3]); else idx.push(ring[0], ring[1], ring[3], ring[1], ring[2], ring[3]); }
        else { const c = at(x + s / 2, z + s / 2); ring.forEach((r, k) => idx.push(c, r, ring[(k + 1) % ring.length])); }
      };
      walk(l0, i0, j0); if (!idx.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 4, true)); g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.weather = { shelter: false }; m.userData.still = true; this.group.add(m); all += idx.length / 3;
    };
    const parts = (l: number, i: number, j: number) => { const k = key(l, i, j); if (l >= 2 && (cost.get(k) ?? 1) < 5200) return piece(l, i, j); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) parts(l + 1, i * 2 + a, j * 2 + b); }; parts(0, 0, 0); return all;
  }
  /** Every frame: blocks are sized for the lens and the window. */
  tick() { const w = this.world, c = w.camera, h = w.now?.pixels[1] || 700; this.U.uLandPx.value = (2 * Math.tan((c.fov * Math.PI) / 360)) / h; }
  dispose() { this.made.forEach((m) => m.dispose()); this.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }
}
