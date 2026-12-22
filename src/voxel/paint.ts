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
uniform sampler2D uPalette, uPictures; uniform vec4 uVols[64]; uniform float uPics;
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
void main() {
  int dir = vA.x, a = dir >> 1, vol = vB.w; ivec2 c = ivec2(floor(vCell + 1e-4)); vec4 V = uVols[vol]; float vx = V.w;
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
  const vols = Array.from({ length: 64 }, (_, i) => { const v = raw.head.vols[i]; return v ? new THREE.Vector4(v.lo[0], v.lo[1], v.lo[2], v.vx) : new THREE.Vector4(); });
  const m = new THREE.RawShaderMaterial({ name: 'block-paint', glslVersion: THREE.GLSL3, vertexShader: `precision highp float; precision highp int;\n${VERT}`, fragmentShader: FRAG, depthTest: false, depthWrite: false, blending: THREE.NoBlending, side: THREE.DoubleSide, uniforms: { uAtlas: { value: new THREE.Vector2(W, H) }, uPalette: { value: palette }, uPictures: { value: pictures }, uPics: { value: pics }, uVols: { value: vols } } });
  const t = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false }); t.texture.anisotropy = 8;
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; const was = gl.getRenderTarget(), clear = gl.autoClear; gl.autoClear = false; gl.setRenderTarget(t); gl.clear(); gl.render(mesh, new THREE.Camera()); gl.setRenderTarget(was); gl.autoClear = clear; g.dispose(); m.dispose(); return t;
}
