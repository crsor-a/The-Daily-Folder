// How a person is drawn. The skin is a few thousand triangles; for every pixel this looks along the line of sight for the block it lands on, and gives that block one flat colour.
// Light, reflections, weather and fog come from the same code as every other block (voxel/material.ts), so people belong to the room they stand in.
import * as THREE from 'three';
import { bodyMaterial, type RoomUniforms } from '../voxel/material';
import type { Built } from './build';
import { COUNT } from './bones';
import type { Live } from './head';

/** One material on a person. Colours are 0…1, as you'd pick them on screen. */
export interface Paint { a: [number, number, number]; b?: [number, number, number]; /** Roughness. */ r?: number; metal?: number; /** How much neighbouring blocks differ. */ grain?: number; /** Tiny bumps, for cloth and fur. */ relief?: number; /** Light caught along the edges: velvet, wool, fur. */ rim?: number; /** Skin: light goes in a little way. */ soft?: number }
export const PAINTS = 40;
import { HEIGHTS } from '../voxel/walkers';
export interface SkinUniforms { uIndex: { value: THREE.Texture }; uBrick: { value: THREE.Texture }; uBlock: { value: THREE.Texture }; uAt: { value: THREE.Vector4[] }; uDim: { value: THREE.Vector4[] }; uPaints: { value: THREE.Vector4[] }; uBones: { value: THREE.Vector4[] }; uAir: { value: THREE.Vector3[] }; uAirY: { value: THREE.Vector3 }; uHere: { value: THREE.Vector3 }; uFace: { value: THREE.Vector4[] }; uTints: { value: THREE.Vector3[] }; /** Which way loose cloth is blown, and how far the hem flares. */ uSway: { value: THREE.Vector4 } }

const REGIONS = 8, ROWS = COUNT * 3;
export const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export function paints(list: Paint[]): THREE.Vector4[] { return Array.from({ length: PAINTS * 3 }, (_, i) => { const p = list[Math.floor(i / 3)]; if (!p) return new THREE.Vector4(); const b = p.b ?? p.a; return i % 3 === 0 ? new THREE.Vector4(...p.a.map(linear), p.r ?? 0.8) as THREE.Vector4 : i % 3 === 1 ? new THREE.Vector4(...b.map(linear), p.metal ?? 0) as THREE.Vector4 : new THREE.Vector4(p.grain ?? 0.04, p.relief ?? 0, p.rim ?? 0, p.soft ?? 0); }); }
export function table(d: Uint16Array | Uint32Array, wide: number, format: THREE.PixelFormat, internal: string, n: number): THREE.DataTexture {
  const h = Math.max(1, Math.ceil(d.length / n / wide)), full = d instanceof Uint16Array ? new Uint16Array(wide * h * n) : new Uint32Array(wide * h * n); full.set(d as never); const t = new THREE.DataTexture(full, wide, h, format, d instanceof Uint16Array ? THREE.UnsignedShortType : THREE.UnsignedIntType); t.internalFormat = internal as THREE.PixelFormatGPU; t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export function skinUniforms(b: Built, list: Paint[]): SkinUniforms {
  const four = <T>(f: (i: number) => T) => Array.from({ length: REGIONS }, (_, i) => f(i));
  return {
    uIndex: { value: table(b.index, 1024, THREE.RedIntegerFormat, 'R16UI', 1) }, uBrick: { value: table(b.bricks, 512, THREE.RGBAIntegerFormat, 'RGBA32UI', 4) }, uBlock: { value: table(b.blocks, 1024, THREE.RGBAIntegerFormat, 'RGBA16UI', 4) },
    uAt: { value: four((i) => { const r = b.regions[i]; return r ? new THREE.Vector4(...r.lo, r.size) : new THREE.Vector4(0, 0, 0, 1); }) }, uDim: { value: four((i) => { const r = b.regions[i]; return r ? new THREE.Vector4(...r.n, r.at) : new THREE.Vector4(); }) },
    uPaints: { value: paints(list) }, uBones: { value: Array.from({ length: ROWS }, (_, i) => new THREE.Vector4(i % 3 === 0 ? 1 : 0, i % 3 === 1 ? 1 : 0, i % 3 === 2 ? 1 : 0, 0)) }, uAir: { value: Array.from({ length: 18 }, () => new THREE.Vector3(1, 1, 1)) }, uAirY: { value: new THREE.Vector3(...HEIGHTS) }, uHere: { value: new THREE.Vector3(1, 1, 1) }, uFace: { value: Array.from({ length: 11 }, () => new THREE.Vector4()) }, uTints: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uSway: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
}
/** Tells the shader where the live parts of the face are. */
export function faceUniforms(U: SkinUniforms, l: Live, c: { white: [number, number, number]; iris: [number, number, number]; lash: [number, number, number]; brow: [number, number, number]; lip: [number, number, number]; inside: [number, number, number] }, made = 0) {
  const F = U.uFace.value; F[0].set(...l.eye, l.eyeW); F[1].set(l.eyeH, l.tilt, l.lid, l.unit); F[2].set(...l.mouth, l.mouthW); F[3].set(l.lipU, l.lipL, l.corners, 0); F[4].set(...l.brow, l.browW); F[5].set(l.browT, l.browArch, 0, 0); F[6].set(0, 0, 1, 1); F[7].set(0, 0, 0, 0); F[8].set(l.iris, l.eyeL, l.fold, made); F[9].set(0, 0, 0, made);
  [c.white, c.iris, c.lash, c.brow, c.lip, c.inside].forEach((v, i) => U.uTints.value[i].set(...(v.map(linear) as [number, number, number])));
}

export const VERT = /* glsl */`
attribute vec4 bone, hold; attribute float region; attribute float nearest; uniform vec4 uBones[${ROWS}]; uniform vec4 uAt[${REGIONS}], uSway; varying vec3 vRest, vRay; varying mat3 vTurn; flat varying int vRegion; flat varying int vNear;
mat4 bonesHere() { vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.); for (int i = 0; i < 4; i++) { int k = int(bone[i] + .5) * 3; float w = hold[i]; a += uBones[k] * w; b += uBones[k + 1] * w; c += uBones[k + 2] * w; } return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.); }
`;
export const MOVE = /* glsl */`
  { mat4 K = bonesHere(); vRest = position; transformed = (K * vec4(position, 1.)).xyz; int part = int(region + .5); if (part > 15) { float free = float(part >> 4) / 15.; vec2 out_ = normalize(position.xz + 1e-5); float with_ = dot(uSway.xz, out_); free *= free; transformed += free * (vec3(uSway.xz, 0.).xzy * (with_ < 0. ? .22 : 1.) + vec3(out_ * uSway.w, uSway.y).xzy); } vTurn = mat3(modelMatrix) * mat3(K); vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; vRay = inverse(mat3(K)) * (transformed - eye); vRegion = part & 15; vNear = int(nearest + .5); }
`;
export const FRAG = /* glsl */`
varying vec3 vRest, vRay; varying mat3 vTurn; flat varying int vRegion; flat varying int vNear;
uniform highp usampler2D uIndex, uBrick, uBlock; uniform vec4 uAt[${REGIONS}], uDim[${REGIONS}], uPaints[${PAINTS * 3}], uFace[11]; uniform vec3 uAir[18], uTints[6], uAirY;
int ones(uint v) { v = v - ((v >> 1u) & 0x55555555u); v = (v & 0x33333333u) + ((v >> 2u) & 0x33333333u); return int((((v + (v >> 4u)) & 0x0F0F0F0Fu) * 0x01010101u) >> 24u); }
vec3 unfold(uint v) { vec2 e = vec2(float(v >> 8u), float(v & 255u)) / 255. * 2. - 1.; vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.); n.x += n.x >= 0. ? -t : t; n.y += n.y >= 0. ? -t : t; return normalize(n); }
/** Steps from block to block along the ray until it meets one. */
int march(vec3 o, vec3 d, vec4 dim, out ivec3 cell, out vec3 face) {
  ivec3 c = ivec3(floor(o)), st = ivec3(sign(d)), n = ivec3(dim.xyz); vec3 iv = 1. / (abs(d) + 1e-6), t = (vec3(greaterThan(d, vec3(0.))) * (floor(o) + 1. - o) + vec3(lessThanEqual(d, vec3(0.))) * (o - floor(o))) * iv; ivec3 had = ivec3(-9999); uvec4 k = uvec4(0u); face = vec3(0.);
  for (int i = 0; i < 22; i++) {
    ivec3 b = c >> 2; if (b != had) { had = b; k = uvec4(0u); if (all(greaterThanEqual(b, ivec3(0))) && all(lessThan(b, n))) { int a = int(dim.w + .5) + b.x + n.x * (b.y + n.y * b.z); int id = int(texelFetch(uIndex, ivec2(a & 1023, a >> 10), 0).r); if (id > 0) k = texelFetch(uBrick, ivec2(id & 511, id >> 9), 0); } }
    ivec3 q = c & 3; int bit = q.x + 4 * q.y + 16 * q.z; uint word = bit < 32 ? k.x : k.y, one = 1u << uint(bit & 31);
    if ((word & one) != 0u) { cell = c; return int(k.z) + (bit < 32 ? ones(k.x & (one - 1u)) : ones(k.x) + ones(k.y & (one - 1u))); }
    if (t.x < t.y && t.x < t.z) { t.x += iv.x; c.x += st.x; face = vec3(-float(st.x), 0., 0.); } else if (t.y < t.z) { t.y += iv.y; c.y += st.y; face = vec3(0., -float(st.y), 0.); } else { t.z += iv.z; c.z += st.z; face = vec3(0., 0., -float(st.z)); }
  }
  return -1;
}
vec3 dice3(ivec3 c) { uvec3 v = uvec3(c + 8192); v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return vec3(v & 0xffffu) / 65535.; }
/** Light from six sides where they stand, at their feet, middle and head. */
vec3 air(vec3 n, float y, float up) { vec3 k = n * n; float f = y < uAirY.y ? clamp((y - uAirY.x) / (uAirY.y - uAirY.x), 0., 1.) : 1. + clamp((y - uAirY.y) / (uAirY.z - uAirY.y), 0., 1.); int i = int(min(f, 1.999)) * 6; f = f > 1. ? min(f - 1., 1.) : f; vec3 o = vec3(0.); int a = n.x > 0. ? 1 : 0, b = n.y > 0. ? 3 : 2, c = n.z > 0. ? 5 : 4; o += k.x * mix(uAir[i + a], uAir[i + 6 + a], f); o += k.y * mix(uAir[i + b], uAir[i + 6 + b], f) * (n.y > 0. ? up : 1.); o += k.z * mix(uAir[i + c], uAir[i + 6 + c], f); return o; }
vec3 bodyN, bodyF; float bodyRim, bodySoft, bodyGleam;
/** Colour that comes and goes with what they feel: cheeks and nose that flush, and wet under the eyes. */
void feltSkin(vec3 p, vec3 warm, inout vec3 c, inout float r) {
  float U = uFace[1].w; vec2 e = vec2(abs(p.x), p.y - uFace[0].y) / U; float front = smoothstep(.0, .05 * U, p.z - uFace[4].z + .06 * U), cheek = exp(-pow((e.x - .041) / .022, 2.) - pow((e.y + .026) / .019, 2.)), nose = exp(-pow(e.x / .013, 2.) - pow((e.y + .032) / .013, 2.)), rim = exp(-pow((e.x - uFace[0].x / U) / .02, 2.) - pow((e.y + .0075) / .0062, 2.));
  c = mix(c, c * vec3(1.02, .72, .68), front * clamp(uFace[10].x * (.62 * cheek + .5 * nose + .1) + uFace[10].y * (.5 * rim + .42 * nose), 0., .7)); float run = uFace[10].y * front * exp(-pow((e.x - uFace[0].x / U + .004) / .0034, 2.)) * smoothstep(-.052, -.03, e.y) * smoothstep(-.006, -.011, e.y); r = mix(r, .2, run * .85); c *= 1. + run * .1;
}
/** Paints the live parts of a face. p: the middle of a tile, half a block across. s: that tile. aa: how soft an edge is, so nothing is ever a hard line. */
void features(int what, vec3 p, float s, float aa, float grain, inout vec3 c, inout float r, inout float gleam) {
  float U = uFace[1].w; vec3 skin = c;
  if (what == 1 || what == 2) {   // an eye
    float side = what == 1 ? 1. : -1.; vec2 q = vec2(p.x * side - uFace[0].x, p.y - uFace[0].y); float w = uFace[0].w, u = q.x / w; q.y -= uFace[1].y * q.x; if (abs(u) > 1.3) return;
    float a = max(0., 1. - u * u), look = uFace[6].y, full = uFace[1].x * pow(a, .56) * (1. - .1 * u), hi = full * (1. - uFace[1].z * .62) + look * .0011 * U * a, lo = -uFace[8].y * pow(a, .8) * (1. + .1 * u) * (1. - uFace[9].x * .42) + look * .0005 * U * a, open = what == 1 ? uFace[6].z : uFace[6].w, top = mix(lo, hi, open);
    // The lid: a shade warmer than the skin round it, up to a soft fold
    float fold = full + uFace[8].z * (.55 + .45 * a), wide = smoothstep(1.12, .72, abs(u)); c = mix(c, c * vec3(.9, .83, .81), smoothstep(-aa, aa, q.y - top) * smoothstep(aa, -aa, q.y - fold) * wide * .75);
    c *= 1. - .2 * wide * exp(-pow((q.y - fold) / (aa * .8 + .0003 * U), 2.)); c = mix(c, c * vec3(.94, .87, .86), .6 * wide * exp(-pow((q.y - lo + .0016 * U) / (.0022 * U), 2.)));
    // The eye itself
    float in_ = smoothstep(-aa, aa, top - q.y) * smoothstep(-aa, aa, q.y - lo) * smoothstep(1.02, .97, abs(u));
    if (in_ > .003) {
      vec2 e = q - vec2(uFace[6].x * side * w * .3 - .0003 * U, look * .0021 * U); float ir = uFace[8].x, d = length(e) / ir, k = aa / ir; float under = smoothstep(0., .0075 * U, top - q.y);
      vec3 ball = uTints[0] * mix(.52, .92, under) * (1. - .2 * u * u); ball = mix(ball, skin * vec3(.95, .66, .62), .6 * smoothstep(-.74, -.98, u) + .22 * smoothstep(.8, 1., u));
      vec3 iris = uTints[1] * mix(1.2, .5, smoothstep(-.75, .6, e.y / ir)) * mix(1., .5, smoothstep(.66, .98, d)); iris = mix(iris, vec3(.006, .005, .005), smoothstep(.46 + k, .46 - k, d));
      ball = mix(ball, iris, smoothstep(1. + k, 1. - k, d)); vec2 l = abs(e - vec2(-.3 * side, .3) * ir); float spark = smoothstep(.2 * ir + aa, .2 * ir - aa * .4, max(l.x, l.y)); ball = mix(ball, vec3(.8), spark * mix(.85, .34, smoothstep(.0007 * U, .0018 * U, aa)));
      c = mix(c, ball, in_); r = mix(r, .34, in_); gleam = mix(1., .7 + spark * 1.2, in_);
    }
    // Lashes: a soft line along the upper lid, thicker towards the outside. The lower one is barely there
    float th = mix(.0009, .0019, smoothstep(-.8, .9, u)) * U * (1. + .35 * uFace[9].w), line = smoothstep(th + aa, th - aa * .6, abs(q.y - top - th * .35)) * smoothstep(1.12, 1.02, abs(u)); c = mix(c, uTints[2], line * .86); r = mix(r, .7, line);
    c = mix(c, uTints[2], .16 * smoothstep(.0004 * U + aa, 0., abs(q.y - lo)) * smoothstep(-.7, .7, u) * smoothstep(1.08, .96, abs(u)));
  } else if (what == 3) {   // the mouth
    vec2 q = vec2(p.x - uFace[2].x, p.y - uFace[2].y); float smile = uFace[7].y, w = uFace[2].w * (1. + .09 * smile + .16 * uFace[5].w), u = q.x / w; if (abs(u) > 1.25) return; float a = max(0., 1. - u * u), bow = exp(-u * u * 38.);
    float line = (uFace[3].z + .0006 * U + smile * .0034 * U + uFace[9].y * u * .0026 * U) * pow(abs(u), 2.3) - smile * .0006 * U - .00045 * U * bow, open = uFace[7].x * .0072 * U * sqrt(a), y = q.y - line, up = uFace[3].x * pow(a, .72) * (1. - .2 * bow) * (1. - .42 * uFace[5].z) + open * .3, dn = -uFace[3].y * pow(a, .85) * (1. - .42 * uFace[5].z) - open;
    float ends = smoothstep(1.03, .9, abs(u)), in_ = smoothstep(-aa, aa, up - y) * smoothstep(-aa, aa, y - dn) * ends; vec3 lip = uTints[4] * mix(.98, .84, smoothstep(-aa, aa, y)); c = mix(c, lip, in_ * mix(.74, .93, uFace[8].w)); r = mix(r, mix(.6, .45, uFace[8].w), in_);
    float mid = (open * .3 - open) * .5, half_ = open * .65, seam = smoothstep(half_ + .0004 * U + aa, half_ - aa * .3, abs(y - mid)) * smoothstep(1.04, .8, abs(u)); vec3 dark = mix(lip * .36, uTints[5], smoothstep(.0008, .003, open / U)); if (open > .0026 * U) dark = mix(dark, uTints[0] * .72, smoothstep(aa, -aa, open * .3 - .0021 * U - y) * smoothstep(.78, .6, abs(u)));
    c = mix(c, dark, seam * mix(.86 - .3 * abs(u), 1., smoothstep(.0008, .003, open / U)));
  } else if (what == 4 || what == 5) {   // a brow
    float side = what == 4 ? 1. : -1.; vec2 q = vec2(p.x * side - uFace[4].x, p.y - uFace[4].y); float w = uFace[4].w, u = q.x / w; if (abs(u) > 1.05) return; float mood = uFace[7].z, lift = (uFace[7].w + max(0., uFace[9].z * side)) * .0042 * U, line = uFace[5].y * (1. - (u - .2) * (u - .2) * (u < .2 ? .72 : 1.7)) + lift - mood * .0034 * U * (.5 - u), th = uFace[5].x * (1. - .62 * smoothstep(-.1, 1., u)) * smoothstep(-1.12, -.62, u);
    float on = smoothstep(th + aa, th - aa * 1.2, abs(q.y - line)) * smoothstep(1.02, .82, u); c = mix(c, uTints[3], on * (.78 + .16 * grain)); r = mix(r, .85, on);
  }
}
`;
export const LOOK = /* glsl */`
  vxTint = vec4(0.); vxHair = 0.; vxRelief = 0.; float bodyAO = 1., bodyUp = 1.; vec4 vxC; vec4 vxM = vec4(0.);
  { vec4 at = uAt[vRegion & 7]; int part = vRegion & 7; bool sewn = vRegion > 7; vec3 d = normalize(vRay), o = (vRest - at.xyz) / at.w; ivec3 cell; vec3 face; int id = sewn ? -1 : march(o - d * 2.6, d, uDim[part], cell, face); if (id < 0 || distance(vec3(cell) + .5, o) > 6.5) { id = vNear; cell = ivec3(floor(o)); face = vec3(0.); }
    uvec4 k = texelFetch(uBlock, ivec2(id & 1023, id >> 10), 0); int m = int(k.x >> 8u) * 3; float sh = float(k.x & 255u) / 255.; vec4 A = uPaints[m], C = uPaints[m + 1], P = uPaints[m + 2]; vec3 h = dice3(cell); float px = length(fwidth(vRest)) / at.w, near = smoothstep(1.3, .45, px);
    vxC = vec4(mix(A.rgb, C.rgb, sh), A.a); bodyGleam = 1.; if (part == 1 && P.w > .95 && uFace[10].x + uFace[10].y > 0.) feltSkin(at.xyz + (vec3(cell) + .5) * at.w, C.rgb, vxC.rgb, vxC.a); if (k.w > 0u) { vec3 hit = o; float ahead = dot(d, face); if (abs(ahead) > 1e-4) hit += d * dot(vec3(cell) + .5 + .5 * face - o, face) / ahead; hit = (floor(clamp(hit, vec3(cell) + .01, vec3(cell) + .99) * 2.) + .5) * .5; features(int(k.w), at.xyz + hit * at.w, at.w * .5, at.w * max(.24, px * .55), h.z, vxC.rgb, vxC.a, bodyGleam); }
    vxC.rgb *= 1. + (h.x - .5) * 2. * P.x * mix(.35, 1., near); vxC.a = clamp(vxC.a + (h.y - .5) * P.x * .8, .05, 1.); vxM.a = C.a;
    vec3 n = unfold(k.y), f = dot(face, face) > 0. ? face : n; n = normalize(n + (h - .5) * P.y * near + f * .16 * near * (1. - P.w)); bodyN = normalize(vTurn * n); bodyF = normalize(vTurn * f); bodyAO = .14 + .86 * float(k.z >> 8u) / 255.; bodyUp = float(k.z & 255u) / 255.; if (sewn) { bodyAO = .55; bodyUp = .4; } bodyRim = P.z; bodySoft = P.w; if (at.w < .0036) { bodyAO = max(bodyAO, .46); bodyUp = max(bodyUp, .34); }   /* no soot along a hairline */ bodyAO = mix(bodyAO, 1., .3 * bodySoft); bodyUp = mix(bodyUp, 1., .24 * bodySoft); if (k.w == 1u || k.w == 2u) { bodyAO = mix(bodyAO, 1., .45); bodyUp = mix(bodyUp, 1., .35); } }   // end of the block
  if (!gl_FrontFacing) { bodyN = -bodyN; bodyF = -bodyF; bodyAO *= .45; bodyUp = 0.; bodyRim = 0.; vxC.rgb *= .6; }   // the inside of a skirt, a coat or a trouser seat is in the dark
  vWN = bodyN; vec3 vxAO = pow(vec3(max(bodyAO, .02)), mix(vec3(1.), vec3(.8, 1.02, 1.08), bodySoft));
  vec3 vxB = vxAO; vxBaked = air(bodyN, vWP.y - vFoot, bodyUp); if (bodySoft > 0.) { vec3 r = air(normalize(bodyN + vec3(0., .35, 0.)), vWP.y - vFoot, mix(bodyUp, 1., .3)); vxBaked = mix(vxBaked, r, vec3(.32, .24, .21) * bodySoft); }
  { vec3 v = normalize(cameraPosition - vWP); float e = pow(1. - max(dot(bodyN, v), 0.), 3.); vxBaked *= 1. + bodyRim * e * 1.6; }
  vxBaked *= vxB; vxSky = vxB * uHere * mix(1., bodyUp, .5); diffuseColor.rgb = vxC.rgb;
`;
/** The material for one person. weather: they are outdoors. */
export function skinMaterial(R: RoomUniforms, U: SkinUniforms, o: { weather?: boolean; sunny?: boolean } = {}): THREE.MeshStandardMaterial { const m = bodyMaterial(R, U as unknown as Record<string, { value: unknown }>, { vertex: VERT, move: MOVE, fragment: FRAG, look: LOOK }, o); m.side = THREE.DoubleSide; return m; }
/** For smooth things thinner than a block: jewellery, spectacles, buttons. */
export function trimMaterial(R: RoomUniforms, U: SkinUniforms, o: { weather?: boolean; sunny?: boolean; glass?: boolean } = {}): THREE.MeshStandardMaterial {
  const m = bodyMaterial(R, U as unknown as Record<string, { value: unknown }>, { vertex: `${VERT}\nvarying vec3 vSmooth;`, move: `{ mat4 K = bonesHere(); transformed = (K * vec4(position, 1.)).xyz; vSmooth = mat3(modelMatrix) * mat3(K) * normal; vNear = int(nearest + .5); }`, fragment: `${FRAG}\nvarying vec3 vSmooth;`, look: LOOK.replace(/\{ vec4 at = uAt[\s\S]*?\/\/ end of the block\n/, `{ int m = vNear * 3; vec4 A = uPaints[m], C = uPaints[m + 1], P = uPaints[m + 2]; vxC = A; vxM.a = C.a; bodyN = normalize(vSmooth) * (gl_FrontFacing ? 1. : -1.); bodyF = bodyN; bodyUp = .85; bodyAO = .9; bodyRim = 0.; bodySoft = 0.; diffuseColor.a = ${o.glass ? 'P.w' : '1.'}; }`) }, o);
  const key = m.customProgramCacheKey; m.customProgramCacheKey = () => `${key()}|trim${o.glass ? 'glass' : ''}`; if (o.glass) { m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; } return m;
}
/** For the sun's shadow: the same bones, nothing else. */
export function shadowMaterial(U: SkinUniforms): THREE.MeshDepthMaterial { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uBones: U.uBones, uAt: U.uAt, uSway: U.uSway }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${MOVE}`); }; return m; }
