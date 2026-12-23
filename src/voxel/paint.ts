// Gives every block its own flat colour and shine, once, while the room loads. The recipe follows docs/graphical-style.md:
// a colour per unit (board, tile), a little per block, a grime map over everything, a few odd ones, and wear on the edges.
import * as THREE from 'three';
import { FIELDS, type Raw } from './load';

const VERT = /* glsl */`
in vec3 position; in vec4 ra, rb, rc; uniform vec2 uAtlas;
flat out ivec4 vA; flat out ivec4 vB; out vec2 vCell; flat out vec2 vSize; flat out int vFlags;
void main() { vec2 q = position.xy; vec2 at = rc.xy + q * (vec2(rb.x, rb.y) + 2.); vCell = q * (rb.xy + 2.) - 1.; vA = ivec4(ra); vB = ivec4(rb); vSize = rb.xy; vFlags = int(rc.z); gl_Position = vec4(at / uAtlas * 2. - 1., 0., 1.); }`;

const FRAG = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
flat in ivec4 vA; flat in ivec4 vB; in vec2 vCell; flat in vec2 vSize; flat in int vFlags; out vec4 o;
uniform sampler2D uPalette, uPictures; uniform highp sampler2D uVols; uniform float uPics;
uint ih(ivec3 p, int s) { uint h = uint(p.x) * 374761393u + uint(p.y) * 668265263u + uint(p.z) * 2147483647u + uint(s) * 1274126177u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; h *= 2246822519u; return h ^ (h >> 13); }
float h1(ivec3 p, int s) { return float(ih(p, s) & 0xffffffu) / 16777216.; }
float h1(ivec2 p, int s) { return h1(ivec3(p, 7), s); }
float n3(vec3 p, int s) { ivec3 i = ivec3(floor(p)); vec3 f = fract(p); f = f * f * (3. - 2. * f);
  #define H(a,b,c) h1(i + ivec3(a,b,c), s)
  return mix(mix(mix(H(0,0,0), H(1,0,0), f.x), mix(H(0,1,0), H(1,1,0), f.x), f.y), mix(mix(H(0,0,1), H(1,0,1), f.x), mix(H(0,1,1), H(1,1,1), f.x), f.y), f.z); }
float fb(vec3 p, int s) { return n3(p, s) * .5 + n3(p * 2.1, s + 1) * .28 + n3(p * 4.3, s + 2) * .15 + n3(p * 9., s + 3) * .07; }
vec4 M(int k) { return texelFetch(uPalette, ivec2(k, vB.z), 0); }
// Veins: thin lines that keep one width however the stone bends them. Returns how much of this block a vein covers.
float veins(vec3 p, float freq, float wide, float vx, int s) {
  vec3 dir = normalize(s < 65 ? vec3(.62, .70, .36) : s < 75 ? vec3(.52, .80, -.30) : vec3(.80, .35, .48)); p *= freq;   // long wandering lines, roughly side by side, never closed loops
  #define F(q) (dot(q, dir) + 1.25 * (n3((q) * .8, s) - .5) + .42 * (n3((q) * 2.1 + 3., s + 1) - .5) + .13 * (n3((q) * 5.3, s + 2) - .5))
  float e = .02, f = F(p); vec3 g = vec3(F(p + vec3(e, 0., 0.)) - f, F(p + vec3(0., e, 0.)) - f, F(p + vec3(0., 0., e)) - f) / e; float d = abs(fract(f) - .5) / max(length(g), .25) / freq;
  return clamp((wide * .5 + vx * .5 - d) / vx, 0., 1.) * min(1., wide / vx);
}
// Stones packed together. x: how far in from its edge, in units; y: how near the middle. id: which stone.
vec2 stones(vec2 g, float loose, int s, out ivec2 id) {
  ivec2 c = ivec2(floor(g)); float a = 9., b = 9.; id = c;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 q = c + ivec2(i, j); float d = distance(g, vec2(q) + .5 + (vec2(h1(q, s), h1(q, s + 1)) - .5) * loose); if (d < a) { b = a; a = d; id = q; } else if (d < b) b = d; }
  return vec2(b - a, a);
}
void main() {
  int dir = vA.x, a = dir >> 1, vol = vB.w; ivec2 c = ivec2(floor(vCell + 1e-4)); vec4 V = texelFetch(uVols, ivec2(vol, 0), 0); float vx = V.w;
  ivec3 p; p[a] = vA.y; p[(a + 1) % 3] = vA.z + c.x; p[(a + 2) % 3] = vA.w + c.y; p += ivec3(V.xyz); vec3 w = (vec3(p) + .5) * vx;   // this block, and where it is in metres
  vec4 m0 = M(0), m1 = M(1), m2 = M(2), m3 = M(3), m4 = M(4), m6 = M(6); int kind = int(m1.w + .5); vec3 col = m0.rgb; float rough = m0.w, amount = m3.w, K = m6.w; int seed = vol * 17;
  float across = a == 0 ? w.z : w.x, up = a == 1 ? w.z : w.y, one = h1(p, seed); vec3 four[4] = vec3[4](m0.rgb, m1.rgb, m2.rgb, m3.rgb);
  if (kind == 1 || kind == 2) {                                // boards or veneer, grain running along them
    float x = across, y = up; if (kind == 2) { x = up; y = across; } if (a == 1) { x = w.z; y = w.x; }
    float b = floor(x / m6.x); ivec2 id = ivec2(b, floor(y / m6.y + h1(ivec2(b, 1), 3))); float k = h1(id, 11) * 3.99, z = b * 7.3 + float(id.y) * 3.1; col = mix(four[int(k)], four[(int(k) + 1) % 4], .5 * h1(id, 5));
    float lx = x - (b + .5) * m6.x, bend = n3(vec3(lx * 3., y * .5, z), 23) * 2.4 + n3(vec3(lx * 8., y * 1.4, z), 24) * .5, ring = sin((lx * 11. + bend) * 6.283), g1 = n3(vec3(lx * 42., y * 1.1, z), 21) - .5, g2 = n3(vec3(lx * 100., y * 3.2, z), 22) - .5;
    float g = g1 * .42 + g2 * .38 + ring * .09; col *= 1. + g * K * 1.5; if (n3(vec3(lx * 100., y * 11., z), 25) > .76) col *= 1. - .16 * K; rough += g * .1;
    if (m6.x < 1. && m6.x > .06 && abs(lx) > m6.x * .5 - vx) { col *= .72; rough += .1; }
  } else if (kind == 3) {                                      // polished stone. Veins run on from one tall slab to the next; floor slabs each come from a different block
    vec3 q = w; bool joint = false;
    if (m6.x < 5.) { float i = floor(across / m6.x); if (m6.y > 5.) { joint = mod(across, m6.x) < vx; q += 11.; }
      else { float j = floor(up / m6.y); vec2 l = vec2(across, up) - vec2(i, j) * m6.xy; ivec2 id = ivec2(i, j); joint = l.x < vx || l.y < vx; if (h1(id, 1) > .5) l = l.yx; if (h1(id, 2) > .5) l.x = -l.x; q = vec3(l.x, h1(id, 3) * 40., l.y + h1(id, 4) * 40.); } }
    float cl = fb(q * 1.4, 50), cl2 = fb(q * 4.7 + 3., 54); col = mix(m1.rgb, m2.rgb, smoothstep(.25, .75, cl * .65 + cl2 * .35)); col = mix(col, m0.rgb, .4);
    float big = veins(q, 1.05, .013, vx, 60) * smoothstep(.38, .62, n3(q * 1.1 + 2., 47)), mid = veins(q + 7., 2.3, .006, vx, 70) * smoothstep(.42, .7, n3(q * 1.7, 48)), fine = veins(q + 13., 5.2, .003, vx, 80) * smoothstep(.4, .75, n3(q * 2.3, 49)), mist = smoothstep(.62, .86, fb(q * vec3(1.9, 1.3, 1.9) + 5., 57));
    float v = clamp(big * (.55 + .45 * n3(q * 9., 58)) + mid * .7 + fine * .8 + mist * .16, 0., 1.) * K; col = mix(col, m4.rgb, v); rough += v * .06 + smoothstep(.5, .8, fb(w * .9, 51)) * .035; if (joint) { col *= .62; rough += .12; }
  } else if (kind == 4) {                                      // travertine: beds of colour, with little pits along them
    vec3 q = w; if (m6.x < 5.) { float i = floor(across / m6.x); q += vec3(i * 5.1, i * 3.3, i * 2.7); if (across - i * m6.x < vx) { col = m4.rgb * .8; } } float h = w.y + .05 * (n3(q * vec3(1.3, 2., 1.3), 91) - .5) + .012 * n3(q * 9., 92), z = floor(across / m6.x) * 3.7;
    float bed = n3(vec3(q.x * .5, h * 19. + z, q.z * .5), 93) * .5 + n3(vec3(q.x * 1.1, h * 47. + z, q.z * 1.1), 94) * .32 + n3(vec3(q.x * 3., h * 100., q.z * 3.), 95) * .18; vec3 cc = mix(m1.rgb, m2.rgb, smoothstep(.25, .75, bed)); cc = mix(cc, m0.rgb, .3); cc *= .93 + .14 * fb(q * 2.1, 96);
    float pit = n3(vec3(q.x * 24., h * 85., q.z * 24.), 97) * .75 + .25 * h1(p, 98); if (pit > .76 - .08 * smoothstep(.45, .7, n3(vec3(q.x, h * 14., q.z), 99))) { cc = mix(cc, m4.rgb, .3); rough += .25; } col = mod(across, m6.x) < vx && m6.x < 5. ? cc * .7 : cc; rough += (bed - .5) * .12;
  } else if (kind == 5) { float g = fb(w * 1.7, 101), h = fb(w * vec3(7., 5., 7.) + g * 2., 105); col = mix(m1.rgb, m0.rgb, smoothstep(.2, .8, g * .6 + h * .4)); col *= .96 + .08 * h; rough -= .06 * h; }   // lime plaster: slow clouds under the trowel
  else if (kind == 6) { float s = n3(vec3(across * 3., up * 100., w[a]), 111) * .6 + n3(vec3(across * 9., up * 240., w[a]), 112) * .4; col = mix(m0.rgb, m1.rgb, s); rough += (s - .5) * .09 + (fb(w * 2.3, 113) - .5) * .1; }   // brushed metal
  else if (kind == 7) { float s = n3(vec3(p) * .62, 121) * .5 + n3(vec3(p) * 1.3, 122) * .5; col = mix(m1.rgb, m2.rgb, smoothstep(.15, .85, s)); col = mix(col, m0.rgb, .4); col *= .97 + .06 * s; }   // looped wool
  else if (kind == 8) { float g = fb(w * 6., 71); col = mix(m1.rgb, m2.rgb, smoothstep(.25, .75, g)); col = mix(col, m0.rgb, .45); rough += (g - .5) * .16 + (n3(vec3(p) * .7, 72) - .5) * .06; }   // leather
  else if (kind == 9) { float s = n3(vec3(p) * .5, 131), l = .5 + .5 * sin(across * 157.); col = mix(m1.rgb, m0.rgb, s); col = mix(col, m4.rgb, .28 * smoothstep(.55, .95, l)); col *= .93 + .14 * fb(w * 1.1, 132); }   // a plain ribbed rug
  else if (kind == 10) { ivec3 id = ivec3(floor(w / vec3(m6.x, m6.y, m6.x) + 1e-3)); int k = int(h1(id + ivec3(0, int(floor(w.y / .3)), 0), 101) * 4.99); col = k < 4 ? four[k] : m0.rgb * 1.6; }
  else if (kind == 11) { vec2 q = (floor(vCell) + .5) / vSize; if (a == 0) q = q.yx; if (dir == 1) q.x = 1. - q.x; float lod = log2(float(textureSize(uPictures, 0).y) / max(a == 0 ? vSize.x : vSize.y, 1.)); vec2 e = vec2(.5 / float(textureSize(uPictures, 0).y)); q = clamp(q, e * 2., 1. - e * 2.); col = textureLod(uPictures, vec2((m6.x + q.x) / uPics, 1. - q.y), max(lod - .6, 0.)).rgb; col *= col; }
  else if (kind == 12) {                                       // bricks, tiles, slabs, slates: units in rows, each its own shade. K: how far every other row is shifted. Over 1: a checkerboard
    float row = floor(up / m6.y), sh = K > 1. ? 0. : K * mod(row, 2.) + (K > .3 && K < .45 ? h1(ivec2(int(row), 3), 9) : 0.), x = across / m6.x + sh, i = floor(x); vec2 l = vec2((x - i) * m6.x, up - row * m6.y); ivec2 id = ivec2(int(i), int(row)); float k = h1(id, 11) * 3.99, gap = max(vx, .006);
    col = K > 1. ? four[(id.x + id.y) & 1] : mix(four[int(k)], four[(int(k) + 1) % 4], .5 * h1(id, 5)); col *= .93 + .14 * n3(w * 38. + k * 9., 151); if (K < 1. && rough > .5 && h1(id, 8) > .94) col *= .74; rough += (h1(id, 6) - .5) * .08;
    if (l.x < gap || l.y < gap) { col = m4.rgb * (.88 + .24 * n3(w * 70., 152)); rough = max(rough, .8); }
  } else if (kind == 13) {                                     // cobbles and gravel
    ivec2 id; vec2 q = stones(vec2(across, up) / m6.xy, .62, 161, id); float k = h1(id, 12) * 3.99; col = mix(four[int(k)], four[(int(k) + 1) % 4], h1(id, 5)); col *= (.86 + .2 * smoothstep(.75, .1, q.y)) * (.92 + .16 * n3(w * 60., 163)); float in_ = smoothstep(.05, .2, q.x); col = mix(m4.rgb, col, in_); rough += .15 * (1. - in_) - .12 * smoothstep(.4, .1, q.y);
  } else if (kind == 14) {                                     // asphalt: small stones in tar, worn pale where wheels go, with a few cracks
    float s = h1(p, 171), wear = fb(w * .7, 172); col = mix(m1.rgb, m2.rgb, smoothstep(.3, .75, wear)); col = mix(col, m0.rgb, .3); if (s > .8) col = mix(col, m4.rgb, (s - .8) * (1.2 + wear)); else if (s < .12) col *= .72; float cr = veins(w + 5., .55, .008, vx, 60) * smoothstep(.52, .7, n3(w * .8, 176)); col *= 1. - .55 * cr; rough += .06 * (s - .5) - .05 * wear;
  } else if (kind == 15) {                                     // turf seen from above: clumps, thin places, dry ends
    float a_ = n3(w * 1.3, 181), b = n3(w * 6.5, 182), c_ = n3(w * 21., 183), dry = smoothstep(1. - K, 1.15 - K * .6, a_ * .55 + b * .25 + one * .35); col = mix(m1.rgb, m2.rgb, smoothstep(.2, .8, b * .5 + c_ * .5)); col = mix(col, m0.rgb, .3); col = mix(col, m3.rgb, smoothstep(.45, .8, a_) * .5); col = mix(col, m4.rgb, dry * .6); col *= .78 + .44 * c_;
  } else if (kind == 16) {                                     // earth, sand, rock: clouds of colour with stones in them
    float a_ = fb(w * 1.6, 191), b = fb(w * vec3(6., 9., 6.), 192); col = mix(m1.rgb, m2.rgb, smoothstep(.25, .75, a_ * .6 + b * .4)); col = mix(col, m0.rgb, .3); ivec2 id; vec2 q = stones(vec2(across, up) * 22., .9, 195, id); float st = step(1. - K, h1(id, 13)) * smoothstep(.42, .3, q.y); col = mix(col, m4.rgb * (.8 + .4 * h1(id, 14)), st * .8); col *= .92 + .16 * n3(w * 30., 197); rough -= .1 * st;
  } else if (kind == 17) {                                     // concrete cast in panels, with the marks of the boards' ties
    vec2 q = vec2(mod(across, m6.x), mod(up, m6.y)); ivec2 id = ivec2(floor(across / m6.x), floor(up / m6.y)); float a_ = fb(w * vec3(1.6, 1.1, 1.6), 201), run = n3(vec3(across * 9., up * .5, 3.), 205); col = mix(m1.rgb, m2.rgb, smoothstep(.25, .75, a_ * .7 + h1(id, 3) * .3)); col = mix(col, m0.rgb, .35); col *= .95 + .1 * run;
    if (h1(p, 206) > .992) { col *= .62; rough += .1; } vec2 t = abs(abs(q / m6.xy - .5) - .28) * m6.xy; if (a != 1 && length(t) < .018) col = m4.rgb; if (q.x < vx || q.y < vx) col = mix(col, m4.rgb, .55); rough += (a_ - .5) * .14;
  } else if (kind == 18) {                                     // terrazzo and granite: chips set in a ground
    ivec2 id; vec2 q = stones(vec2(across, up) / m6.xy, .95, 211, id); float k = h1(id, 12) * 3.99, big = h1(id, 15); col = m4.rgb * (.95 + .1 * n3(w * 25., 213)); if (big > .28) col = mix(col, four[int(k)], smoothstep(.04, .16, q.x)); rough += .04 * (k - 2.) * .3;
  } else if (kind == 19) {                                     // woven cloth: plain, striped (one size), or checked (two)
    bool S = m6.x < 5., C = m6.y < 5.; vec2 q = vec2(across, up) / max(m6.xy, vec2(1e-3)); float over = float((p.x + p.y + p.z) & 1); float s = S ? step(1., mod(q.x, 2.)) : 0., t = C ? step(1., mod(q.y, 2.)) : 0.;
    if (C) { col = mix(m0.rgb, m1.rgb, .5 * (s + t)); if (mod(s + t, 2.) > .5) col = mix(col, over > .5 ? m0.rgb : m1.rgb, .28); vec2 g = abs(fract(q * .5) - .25) * 2. * m6.xy; if (g.x < vx * .75 || g.y < vx * .75) col = mix(col, m4.rgb, .55); } else if (S) col = s > .5 ? m1.rgb : m0.rgb; else col = mix(m1.rgb, m2.rgb, n3(w * 5., 221)); col *= .965 + .07 * over;
  } else if (kind == 20) {                                     // bark: long plates with dark cracks between
    float tw = n3(w * vec3(3., 1.2, 3.), 231) * 2.6, r = n3(vec3(w.x / m6.x + tw, up / m6.y, w.z / m6.x + tw), 232), r2 = n3(vec3(w.x / m6.x * 2.4, up / m6.y * 3., w.z / m6.x * 2.4), 233); col = mix(m1.rgb, m2.rgb, smoothstep(.3, .8, r * .7 + r2 * .3)); col = mix(col, m0.rgb, .3); col = mix(col, m4.rgb, K * smoothstep(.42, .28, r));
  } else if (kind == 21) {                                     // painted steel, rusting from its flaws
    float a_ = fb(w * 3.1, 241) * .7 + fb(w * vec3(14., 5., 14.), 242) * .3, z = smoothstep(1. - K, 1.08 - K, a_ + .16 * one); col = mix(mix(m1.rgb, m2.rgb, a_), m4.rgb * (.65 + .7 * n3(w * 26., 245)), z); rough = mix(rough, .95, z);
  }
  else col = four[int(one * 3.99)];
  col *= 1. + (h1(p, seed + 5) - .5) * 2. * amount; rough += (h1(p, seed + 6) - .5) * .5 * amount;                 // a little per block
  float blot = fb(w * vec3(1.1, 1.3, 1.1) + float(vol) * 3.1, 141), grain = n3(w * 14., 142), g = (blot - .5) * 1.4 + (grain - .5) * .4; col *= 1. + g * m4.w * .5; rough += g * m4.w * .22;   // years of polish: seen in the shine more than the colour
  ivec2 s = ivec2(vSize) - 1; bool edge = ((vFlags & 1) != 0 && c.x == 0) || ((vFlags & 2) != 0 && c.x == s.x) || ((vFlags & 4) != 0 && c.y == 0) || ((vFlags & 8) != 0 && c.y == s.y);
  if (edge && (kind == 1 || kind == 2 || kind == 8 || kind == 6)) { col *= 1.06 + .06 * h1(p, seed + 12); rough -= .04; }
  o = vec4(sqrt(clamp(col, 0., 1.)), clamp(rough, .03, 1.));
}`;

export function paint(gl: THREE.WebGLRenderer, raw: Raw, palette: THREE.Texture, pictures: THREE.Texture | null, pics: number): THREE.WebGLRenderTarget {
  const [W, H] = raw.head.atlas, n = raw.count, A = new Int16Array(n * 4), B = new Int16Array(n * 4), C = new Int16Array(n * 4), r = raw.rects;
  for (let i = 0; i < n; i++) { const o = i * FIELDS; A.set([r[o + 1], r[o + 2], r[o + 3], r[o + 4]], i * 4); B.set([r[o + 5], r[o + 6], r[o + 7], r[o]], i * 4); C.set([r[o + 9], r[o + 10], r[o + 8], 0], i * 4); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); for (const [k, d] of [['ra', A], ['rb', B], ['rc', C]] as const) g.setAttribute(k, new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n;
  const vols = new THREE.DataTexture(new Float32Array(raw.head.vols.flatMap((v) => [v.lo[0], v.lo[1], v.lo[2], v.vx])), raw.head.vols.length, 1, THREE.RGBAFormat, THREE.FloatType); vols.needsUpdate = true;
  const m = new THREE.RawShaderMaterial({ name: 'block-paint', glslVersion: THREE.GLSL3, vertexShader: `precision highp float; precision highp int;\n${VERT}`, fragmentShader: FRAG, depthTest: false, depthWrite: false, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { uAtlas: { value: new THREE.Vector2(W, H) }, uPalette: { value: palette }, uPictures: { value: pictures }, uPics: { value: pics }, uVols: { value: vols } } });
  const t = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false }); t.texture.anisotropy = 8;
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; const was = gl.getRenderTarget(), clear = gl.autoClear; gl.autoClear = false; gl.setRenderTarget(t); gl.clear(); gl.render(mesh, new THREE.Camera()); gl.setRenderTarget(was); gl.autoClear = clear; g.dispose(); m.dispose(); vols.dispose(); return t;
}
