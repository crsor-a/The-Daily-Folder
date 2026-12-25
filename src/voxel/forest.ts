// Woods: tens of thousands of trees that stand on the land (land.ts), move in the Environment Engine's wind and wear its snow.
// Up close a tree is a trunk and a few hundred boughs made of small flat blocks. Further off it's a picture of that same tree, taken when the game opens from four heights,
// that turns to face you and still takes the sun, the snow and the fog like the real one. Miles away, one picture holds a whole stand.
//
//   const forest = new Forest(world, land, { seed: day, autumn: 0, bare: 0, middle: [40, 300], reach: 900 });  scene.add(forest.group);  forest.tick();
import * as THREE from 'three';
import { seeded } from '../games/tickets';
import type { World } from '../world';
import type { Land } from './land';

export interface ForestOptions {
  seed: string; /** How far autumn or winter has got with the trees that lose their leaves, 0 to 1. */ autumn: number; bare: number;
  /** Single trees grow this far from here; beyond it, whole stands. */ middle: [number, number]; reach: number; far: number;
  /** Trees put somewhere on purpose: x, z, height in metres and kind. */
  placed?: [number, number, number, Kind][];
  /** Ground where nothing may grow, besides what the land already knows. */
  clear?(x: number, z: number): boolean;
  /** How likely a leafy tree is here instead of a conifer, 0 to 1. */ leafy?(x: number, z: number): number;
}
export type Kind = 'spruce' | 'fir' | 'slim' | 'pine' | 'birch' | 'birchling';
const KINDS: Kind[] = ['spruce', 'fir', 'slim', 'pine', 'birch', 'birchling'], TALL: Record<Kind, number> = { spruce: 19, fir: 16, slim: 21, pine: 20, birch: 14, birchling: 8 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ————— the blocks a bough is made of —————
const SW = 128, SH = 256, BOUGH = { spruce: [0, 0, 96, 48], pine: [0, 48, 96, 48], leaf: [0, 96, 96, 48], twig: [0, 144, 96, 48], bark: [96, 0, 32, 64], white: [96, 64, 32, 64] } as const;
type Tile = keyof typeof BOUGH;
/** Little pictures drawn block by block: a spruce bough, a pine bough, leaves, bare twigs, bark. */
function paint(autumn: number): THREE.DataTexture {
  const d = new Uint8Array(SW * SH * 4), r = seeded('boughs'), put = (t: Tile, x: number, y: number, hex: string[]) => { const [a, b, w, h] = BOUGH[t]; x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return; const c = parseInt(hex[Math.floor(r() * hex.length)].slice(1), 16), i = ((b + y) * SW + a + x) * 4; d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255; };
  const stroke = (t: Tile, x: number, y: number, a: number, len: number, hex: string[], wide = 1) => { for (let s = 0; s <= len; s += 0.7) for (let k = 0; k < wide; k++) put(t, x + Math.cos(a) * s, y + Math.sin(a) * s + k, hex); };
  const G = ['#31502e', '#3c6036', '#294629', '#4a6e3d'], TIP = ['#64904b', '#76a058', '#587f45'], WOOD = ['#5a4632', '#4a3a2a'];
  // A spruce bough: side shoots with gaps between them, each with needles standing off it, longest a third of the way out
  stroke('spruce', 0, 24, 0, 90, WOOD, 1);
  for (let i = 4; i < 92; i += 3.7) for (const s of [-1, 1]) { const k = i / 94, l = (3 + 21 * Math.sin(Math.PI * Math.min(1, 0.22 + k * 0.8)) ** 1.1) * (0.6 + 0.55 * r()), a = s * (0.72 + r() * 0.3); if (r() < 0.06) continue; for (let q = 0; q < l; q += 0.7) { const x = i + Math.cos(a) * q, y = 24 + Math.sin(a) * q, tip = q > l - 3.5; put('spruce', x, y, tip ? TIP : G); put('spruce', x + 1, y, tip ? TIP : G); if (r() < 0.62) put('spruce', x, y + s, tip ? TIP : G); if (r() < 0.4) put('spruce', x - 1, y - s, G); if (r() < 0.16) stroke('spruce', x, y, a - s * 0.9, 3 + 2 * r(), G); } }
  for (let i = 0; i < 92; i += 1) if (r() < 0.5) put('spruce', i, 23 + Math.floor(r() * 3), i > 80 ? TIP : G); stroke('spruce', 88, 23, 0, 7, TIP, 3);
  const PN = ['#3f5a34', '#4b683b', '#35502f', '#5b7a45']; stroke('pine', 0, 24, 0, 84, WOOD, 2); for (let i = 0; i < 17; i++) { const x = 16 + r() * 72, y = 24 + (r() - 0.5) * 32 * (1 - Math.abs(x - 52) / 70); stroke('pine', x - 9, 24, Math.atan2(y - 24, 9), Math.hypot(9, y - 24), WOOD); for (let q = 0; q < 20; q++) stroke('pine', x, y, r() * 6.28, 4.5 + r() * 4.5, r() < 0.2 ? TIP : PN); }
  const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(), LV = ['#5f8238', '#6f9442', '#527332', '#84a64f'].map((c, i) => mix(c, ['#d9a326', '#e3b43a', '#c98a1f', '#ecc654'][i], autumn));
  for (const t of ['leaf', 'twig'] as const) { stroke(t, 0, 24, 0, 86, WOOD, 1); for (let i = 6; i < 90; i += 4) for (const s of [-1, 1]) { const a = s * (0.55 + r() * 0.4), l = 7 + 17 * r() * (1 - Math.abs(i - 48) / 80); stroke(t, i, 24, a, l, WOOD); if (t === 'twig') { stroke(t, i + Math.cos(a) * l * 0.5, 24 + Math.sin(a) * l * 0.5, a - s * 0.6, l * 0.5, WOOD); continue; } for (let q = 0; q < l * 0.75; q++) { const x = i + Math.cos(a) * q * 1.4 + (r() - 0.5) * 7, y = 24 + Math.sin(a) * q * 1.4 + (r() - 0.5) * 7; for (let u = 0; u < 2 + r(); u++) for (let v = 0; v < 2; v++) put(t, x + u, y + v, LV); } } }
  for (const [t, a, b] of [['bark', ['#5b4a3a', '#6b5846', '#4c3d30', '#76634f'], ['#3b2f25', '#443629']], ['white', ['#d6d2c6', '#e2dfd4', '#c6c1b3', '#ccc8bb'], ['#4c4740', '#3b3732']]] as const) { for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) put(t, x, y, [...a]); if (t === 'bark') for (let i = 0; i < 46; i++) { const x = r() * 32, y = r() * 64, l = 4 + r() * 10; for (let q = 0; q < l; q++) put(t, x + Math.sin(q * 0.5) * 0.8, (y + q) % 64, [...b]); } else for (let i = 0; i < 24; i++) { const x = r() * 32, y = r() * 64, l = 2 + r() * 8; for (let q = 0; q < l; q++) put(t, (x + q) % 32, y, [...b]); } }
  // See-through blocks take the colour of the ones beside them, so nothing gets a pale rim when it's small
  for (const [a, b, w, h] of Object.values(BOUGH)) { let R = 0, Gg = 0, B = 0, n = 0; for (let y = b; y < b + h; y++) for (let x = a; x < a + w; x++) { const i = (y * SW + x) * 4; if (d[i + 3]) { R += d[i]; Gg += d[i + 1]; B += d[i + 2]; n++; } } for (let y = b; y < b + h; y++) for (let x = a; x < a + w; x++) { const i = (y * SW + x) * 4; if (!d[i + 3]) { d[i] = R / n; d[i + 1] = Gg / n; d[i + 2] = B / n; } } }
  const t = new THREE.DataTexture(d, SW, SH, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// ————— growing one —————
class Grow {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; i: number[] = [];
  vert(at: THREE.Vector3, n: THREE.Vector3, t: Tile, u: number, v: number, dark: number) { const [a, b, w, h] = BOUGH[t]; this.p.push(at.x, at.y, at.z); this.n.push(n.x, n.y, n.z); this.u.push((a + u * w) / SW, (b + v * h) / SH); this.c.push(dark, dark, dark); return this.p.length / 3 - 1; }
  /** A bough: a ridge with a slope down each side, and more hanging under it. */
  bough(root: THREE.Vector3, a: number, len: number, rise: number, droop: number, wide: number, t: Tile, dark: number, full: boolean, hang = 0.5) {
    const out = V(Math.cos(a), 0, Math.sin(a)), side = V(-out.z, 0, out.x), n = full ? 2 : 1, rows: number[][] = [], at = (k: number) => root.clone().addScaledVector(out, len * k).setY(root.y + len * (rise * k - droop * k * k));
    for (let j = 0; j <= n; j++) { const k = j / n, m = at(k), shade = dark * (0.42 + 0.58 * k), row: number[] = []; for (const s of full ? [-1, 0, 1] : [-1, 1]) { const q = m.clone().addScaledVector(side, (s * wide) / 2); q.y -= Math.abs(s) * wide * 0.17; row.push(this.vert(q, out.clone().multiplyScalar(0.25 + 0.55 * k).addScaledVector(side, s * 0.45).setY(0.85).normalize(), t, 0.02 + 0.96 * k, 0.5 + s * 0.48, shade)); } rows.push(row); }
    for (let j = 0; j < n; j++) for (let k = 0; k < rows[0].length - 1; k++) { const [A, B, C, D] = [rows[j][k], rows[j][k + 1], rows[j + 1][k], rows[j + 1][k + 1]]; this.i.push(A, C, B, B, C, D); }
    if (hang > 0) { const h = wide * hang, a0 = at(0.12), a1 = at(1), q = [this.vert(a0.clone().setY(a0.y + h * 0.35), out.clone().multiplyScalar(0.6).setY(0.45).normalize(), t, 0.1, 0.12, dark * 0.5), this.vert(a1.clone().setY(a1.y + h * 0.3), out.clone().multiplyScalar(0.8).setY(0.5).normalize(), t, 0.98, 0.12, dark), this.vert(a1.clone().setY(a1.y - h * 0.65), out.clone().multiplyScalar(0.85).setY(0.12).normalize(), t, 0.98, 0.88, dark * 0.72), this.vert(a0.clone().setY(a0.y - h * 0.65), out.clone().multiplyScalar(0.6).setY(0.05).normalize(), t, 0.1, 0.88, dark * 0.34)]; this.i.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  }
  trunk(points: THREE.Vector3[], radii: number[], t: Tile, sides: number) {
    const rows: number[][] = []; let up = 0; points.forEach((p, j) => { if (j) up += p.distanceTo(points[j - 1]); const row: number[] = []; for (let k = 0; k <= sides; k++) { const a = (k / sides) * Math.PI * 2, n = V(Math.cos(a), 0.1, Math.sin(a)); row.push(this.vert(p.clone().addScaledVector(n, radii[j]), n.normalize(), t, 0.03 + 0.94 * (k / sides), 0.02 + 0.96 * ((up / 3.2) % 1), 0.75)); } rows.push(row); });
    for (let j = 0; j < rows.length - 1; j++) for (let k = 0; k < sides; k++) this.i.push(rows[j][k], rows[j + 1][k], rows[j][k + 1], rows[j][k + 1], rows[j + 1][k], rows[j + 1][k + 1]);
  }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingBox(); return g; }
}
function tree(kind: Kind, fine: boolean, bare: number): THREE.BufferGeometry {
  const r = seeded(`tree:${kind}`), g = new Grow(), H = TALL[kind];
  if (kind === 'spruce' || kind === 'fir' || kind === 'slim') {
    const [low, R, n, up, down] = kind === 'spruce' ? [0.8, 3.5, 230, 0.12, 0.5] : kind === 'fir' ? [0.4, 3.2, 210, 0.24, 0.34] : [2.2, 2.35, 230, 0, 0.55], N = fine ? n : Math.round(n * 0.5);
    const bend = (y: number) => V(Math.sin(y * 0.21) * 0.06, y, Math.cos(y * 0.17) * 0.06); g.trunk([0, 0.25, 0.5, 0.8, 0.985].map((k) => bend(H * k)), [0.3, 0.2, 0.15, 0.08, 0.02], 'bark', fine ? 7 : 4);
    for (let i = 0; i < N; i++) { const k = (i + r() * 0.8) / N, q = k ** 0.82, y = low + (H - low - 0.2) * q, odd = r(), gap = (odd < 0.12 ? 0.45 : 0.78) + 0.36 * r(), len = (R * (1 - q) ** 0.85 + 0.16) * gap * (q < 0.05 ? 0.7 : 1); g.bough(bend(y), i * 2.39996 + r() * 0.9, len, up + 0.5 * q * q + (r() - 0.5) * 0.16, down * (1.1 - 0.8 * q) + 0.12 * r(), len * (0.42 + 0.14 * r()) * (fine ? 1 : 1.3) + 0.16, 'spruce', (0.62 + 0.38 * q) * (0.72 + 0.5 * r()), fine, fine ? 0.7 : 0.8); }
    g.trunk([bend(H * 0.96), bend(H * 1.015)], [0.05, 0.03], 'bark', 4); for (let k = 0; k < 4; k++) g.bough(bend(H - 0.75 + k * 0.13), k * 1.7, 0.34 - k * 0.04, 0.9, 0.1, 0.2, 'spruce', 1.1, false, 0);
  } else if (kind === 'pine') {
    const at = (k: number) => V(Math.sin(k * 3) * 0.45, H * k, Math.cos(k * 2.4) * 0.35 - 0.35); g.trunk([0, 0.2, 0.4, 0.6, 0.8, 0.96].map(at), [0.34, 0.26, 0.22, 0.17, 0.1, 0.03], 'bark', fine ? 7 : 4); const N = fine ? 120 : 52;
    for (let i = 0; i < N; i++) { const q = (i + r()) / N, k = 0.4 + 0.585 * q, m = at(k), a = Math.floor(i / 5) * 2.4 + (r() - 0.5) * 1.6, l = (3.1 * Math.sin(Math.PI * (0.16 + 0.8 * q)) ** 0.8 + 0.5) * (0.6 + 0.6 * r()); m.addScaledVector(V(Math.cos(a), 0.2, Math.sin(a)), l * 0.35 * r()); g.bough(m, a + (r() - 0.5), l, 0.42, 0.2, l * 0.72 * (fine ? 1 : 1.35) + 0.3, 'pine', 0.6 + 0.42 * q * (0.8 + 0.4 * r()), fine, 0.7); }
  } else {
    const small = kind === 'birchling', at = (k: number) => V(Math.sin(k * 2.6) * 0.5, H * k, Math.sin(k * 3.7) * 0.4); g.trunk([0, 0.2, 0.45, 0.7, 0.95].map(at), small ? [0.07, 0.055, 0.045, 0.03, 0.01] : [0.16, 0.125, 0.1, 0.06, 0.015], 'white', fine ? 7 : 4); const N = Math.round((small ? 70 : 150) * (fine ? 1 : 0.42)), t: Tile = bare > 0.55 ? 'twig' : 'leaf';
    for (let i = 0; i < N; i++) { const q = (i + r()) / N, k = (small ? 0.18 : 0.28) + 0.7 * q, m = at(k), a = i * 2.39996 + r(), l = (small ? 1.25 : 2.5) * Math.sin(Math.PI * (0.14 + 0.76 * q)) ** 0.9 * (0.55 + 0.7 * r()) + 0.3; m.addScaledVector(V(Math.cos(a), 0.7, Math.sin(a)), l * 0.5 * r()); if (t === 'twig' && i % 3 === 0) continue; g.bough(m, a + (r() - 0.5) * 1.4, l, 0.55, 0.42, l * 0.72 * (fine ? 1 : 1.3) + 0.25, t, 0.72 + 0.36 * q * (0.7 + 0.6 * r()), fine, 0.85); }
  }
  return g.done();
}

// ————— the pictures of them —————
const VIEWS = [2, 20, 44, 74], TURNS = 3, TW = 128, TH = 256, MODELS = KINDS.length;   // degrees above level
interface Model { mesh: THREE.Object3D; wide: number; tall: number }
interface Album { colour: THREE.Texture; normal: THREE.Texture; size: THREE.Vector4[]; dispose(): void }
/** Photographs each model from every height: its colours in one picture, and which way each part faces in another. */
function photograph(gl: THREE.WebGLRenderer, models: Model[], map: THREE.Texture, tw: number, th: number): Album {
  const W = tw * VIEWS.length * TURNS, H = th * models.length, make = () => new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.NearestFilter }), A = make(), B = make(), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400), vert = 'varying vec2 vU; varying vec3 vC, vN; void main() { vU = uv; vC = color; mat4 m = modelMatrix;\n#ifdef USE_INSTANCING\nm = modelMatrix * instanceMatrix;\n#endif\nvN = normalize(mat3(viewMatrix) * mat3(m) * normal); gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.); }';
  const mat = (body: string) => new THREE.ShaderMaterial({ uniforms: { uMapT: { value: map } }, vertexColors: true, side: THREE.DoubleSide, vertexShader: vert, fragmentShader: `uniform sampler2D uMapT; varying vec2 vU; varying vec3 vC, vN; void main() { vec4 t = texture2D(uMapT, vU); if (t.a < .4) discard; ${body} }` }), mats = [mat('gl_FragColor = vec4(sqrt(t.rgb * vC), 1.);'), mat('vec3 n = normalize(vN); gl_FragColor = vec4(n * .5 + .5, 1.);')], size: THREE.Vector4[] = [], was = gl.getRenderTarget(), col = gl.getClearColor(new THREE.Color()), al = gl.getClearAlpha(), auto = gl.autoClear;
  gl.autoClear = false; [A, B].forEach((t, i) => { gl.setRenderTarget(t); gl.setClearColor(i ? new THREE.Color(0.5, 0.85, 0.65) : new THREE.Color(0.17, 0.24, 0.14), 0); gl.clear(); });
  models.forEach((m, j) => { scene.add(m.mesh); size.push(new THREE.Vector4(m.wide, m.tall, 0, 0)); for (let v = 0; v < VIEWS.length; v++) for (let k = 0; k < TURNS; k++) { const e = (VIEWS[v] * Math.PI) / 180, a = (k / TURNS) * Math.PI * 2 + 0.4, hw = m.wide / 2, hh = (m.tall * Math.cos(e) + m.wide * Math.sin(e)) / 2; Object.assign(cam, { left: -hw, right: hw, top: hh, bottom: -hh }); cam.updateProjectionMatrix(); cam.position.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(150).add(V(0, m.tall / 2, 0)); cam.lookAt(0, m.tall / 2, 0); cam.updateMatrixWorld();
    [A, B].forEach((t, i) => { scene.overrideMaterial = mats[i]; t.viewport.set((v * TURNS + k) * tw + 1, j * th + 1, tw - 2, th - 2); t.scissor.copy(t.viewport); t.scissorTest = true; gl.setRenderTarget(t); gl.render(scene, cam); }); } scene.remove(m.mesh); });
  for (const t of [A, B]) { t.scissorTest = false; t.viewport.set(0, 0, W, H); gl.setRenderTarget(t); } gl.setRenderTarget(null); [A, B].forEach((t) => { const c = gl.properties.get(t.texture) as { __webglTexture: WebGLTexture }, x = gl.getContext() as WebGL2RenderingContext; x.bindTexture(x.TEXTURE_2D, c.__webglTexture); x.generateMipmap(x.TEXTURE_2D); x.bindTexture(x.TEXTURE_2D, null); }); gl.resetState();
  gl.setRenderTarget(was); gl.setClearColor(col, al); gl.autoClear = auto; mats.forEach((m) => m.dispose()); return { colour: A.texture, normal: B.texture, size, dispose() { A.dispose(); B.dispose(); } };
}
/** Turns a flat card into a tree: picks the right picture for how high up you are, faces you, and lights it as if it were round. */
function cards(world: World, land: Land, album: Album, models: number, near: [number, number], far: [number, number], sway: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85 }), f = (n: number) => n.toFixed(4); m.userData.weather = { land: true, leaf: true, soak: 0.45, puddles: 0, snow: 0.95 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, land.U, { uShotC: { value: album.colour }, uShotN: { value: album.normal }, uShotS: { value: album.size } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 card; uniform vec4 uShotS[${models}]; varying vec2 vShot; varying float vFoot; flat varying vec3 vTint; flat varying vec3 vR, vU2, vF; flat varying float vGone;\nfloat hCard(float p) { return fract(sin(p * 91.7) * 4375.5); }`)
      .replace('#include <begin_vertex>', `vec3 root = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float k = length(instanceMatrix[0].xyz); vec4 z = uShotS[int(card.x)]; vec3 mid = root + vec3(0., z.y * k * .5, 0.), F = cameraPosition - mid; float D = length(F); F /= D;
        float e = degrees(asin(clamp(F.y, -1., 1.))), j = (hCard(card.y) - .5) * 9.; e += j; float v = e < 11. ? 0. : e < 32. ? 1. : e < 59. ? 2. : 3.; float ev = radians(v < .5 ? ${f(VIEWS[0])} : v < 1.5 ? ${f(VIEWS[1])} : v < 2.5 ? ${f(VIEWS[2])} : ${f(VIEWS[3])});
        vec3 R = normalize(vec3(F.z, 0., -F.x)), U = cross(F, R); if (dot(F.xz, F.xz) < 1e-5) R = vec3(1., 0., 0.); float hh = (z.y * cos(ev) + z.x * sin(ev)) * k; vec2 q = position.xy; float wind = q.y > 0. ? ${f(sway)} * sin(uTimeL * (1.1 + hCard(card.y + 3.) * .8) + card.y * 6.) * min(1., uWindL * .07) : 0.;
        vec3 at = mid + R * (q.x * z.x * k + wind) + U * q.y * hh; vR = R; vU2 = U; vF = F; float t = floor(hCard(card.y + 1.) * ${TURNS}.); vShot = vec2((v * ${TURNS}. + t + .5 + q.x * .984) / ${f(VIEWS.length * TURNS)}, (card.x + .5 + q.y * .992) / ${f(models)}); vFoot = q.y + .5; vTint = vec3(card.z);
        vGone = smoothstep(${f(near[0])}, ${f(near[1])}, D) * (1. - smoothstep(${f(far[0])}, ${f(far[1])}, D)); vec3 transformed = vGone <= 0. ? vec3(0.) : (at - root) / k;`)
      .replace('#include <common>', '#include <common>\nuniform float uTimeL, uWindL;');
    s.uniforms.uTimeL = land.U.uTimeL; s.uniforms.uWindL = land.U.uWindL;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvec3 wxCell; float wxHigh; varying float vFoot; varying vec2 vShot; flat varying vec3 vTint, vR, vU2, vF; flat varying float vGone; uniform sampler2D uShotC, uShotN; uniform float uLandLine; vec3 cardN;')
      .replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\nuniform sampler2D uLandTops, uLandA1; uniform vec3 uLandAt1;')
      .replace('#include <map_fragment>', `vec4 shot = texture2D(uShotC, vShot); float cut = shot.a; if (cut < .42 || vGone < 1. && vGone <= ign(gl_FragCoord.xy)) discard; vec3 nn = texture2D(uShotN, vShot).xyz * 2. - 1.; cardN = normalize(vR * nn.x + vU2 * nn.y + vF * max(nn.z, .05)); shot.rgb /= max(shot.a, .5);
        wxCell = floor(vWxP * 8.) / 8.; diffuseColor.rgb = shot.rgb * shot.rgb * vTint * mix(.42, 1.08, smoothstep(0., .75, vFoot)); wxHigh = smoothstep(uLandLine - 380., uLandLine + 60., vWxP.y) * smoothstep(.1, .5, cardN.y) * .85;`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize((viewMatrix * vec4(cardN, 0.)).xyz); vec3 nonPerturbedNormal = normal;').replace('#include <normal_fragment_maps>', '')
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
        { vec2 q = abs(vWxP.xz - uLandAt1.xy) / uLandAt1.z; if (max(q.x, q.y) < .9 && uKeyDir.y > .015) { float lit = 1., t = 4.5; for (int i = 0; i < 4; i++) { vec3 p = vWxP + uKeyDir * t; vec2 u = ((p.xz - uLandAt1.xy) / uLandAt1.z * .5 + .5); float top = textureLod(uLandTops, u, 0.).r; lit *= 1. - .5 * smoothstep(-2.5, 2.5, textureLod(uLandA1, u, 0.).b + top - p.y); t *= 1.8; } wxLit *= lit; } else wxLit *= mix(.35, 1., vFoot); }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(.38, 1., smoothstep(0., .8, vFoot));');
  };
  m.customProgramCacheKey = () => `cards|${models}|${near}|${far}|${sway}`; void world; return m;
}

interface Tree { x: number; y: number; z: number; k: number; kind: number; yaw: number; tint: number; id: number }
/** How far off a tree stops being made of its finest boughs, of any boughs at all, and of itself. */
const FINE = 26, REAL = 64, TILE = 200;
export class Forest {
  readonly group = new THREE.Group(); readonly trees: Tree[] = []; private bins = new Map<number, Tree[]>(); private real: { mesh: THREE.InstancedMesh; kind: number; fine: boolean }[] = []; private made: { dispose(): void }[] = []; private was = V(1e9, 0, 0); private wasQ = new THREE.Quaternion(); private max = 420; private albums: Album[] = [];
  constructor(readonly world: World, readonly land: Land, readonly o: ForestOptions) {
    this.group.name = 'forest'; land.U.uTimeL = { value: 0 }; land.U.uWindL = { value: 0 }; const map = paint(o.autumn); this.made.push(map); this.plant();
    const mat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, roughness: 0.82 }); mat.userData.weather = { sway: 0.3, leaf: true, soak: 0.45, puddles: 0, snow: 0.95 }; this.made.push(mat);
    // Fading in over a few metres, dot by dot, exactly where the picture of it fades out
    mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nflat varying float vNear;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvNear = 1. - smoothstep(${(REAL - 8).toFixed(1)}, ${REAL.toFixed(1)}, distance((modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz + vec3(0., length(instanceMatrix[0].xyz) * 9., 0.), cameraPosition));`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nflat varying float vNear;').replace('#include <map_fragment>', '#include <map_fragment>\nif (vNear < 1. && vNear <= 1. - ign(gl_FragCoord.xy)) discard;'); };
    const models: Model[] = []; KINDS.forEach((kind, i) => { for (const fine of [true, false]) { const g = tree(kind, fine, o.bare), m = new THREE.InstancedMesh(g, mat, this.max); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor!.setUsage(THREE.DynamicDrawUsage); m.name = `${kind}${fine ? '' : ' light'}`; this.group.add(m); this.real.push({ mesh: m, kind: i, fine }); if (fine) { const b = g.boundingBox!, w = 2 * Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z); models.push({ mesh: new THREE.Mesh(g), wide: w, tall: b.max.y }); } } });
    const album = photograph(world.gl, models, map, TW, TH), stands = this.stands(), far = photograph(world.gl, stands.models, map, 256, 192); stands.done(); this.albums.push(album, far); this.lay(this.trees, cards(world, land, album, MODELS, [REAL - 8, REAL], [o.reach * 0.92, o.reach], 0.16)); this.distance(cards(world, land, far, stands.models.length, [o.reach * 0.9, o.reach], [9e4, 1e5], 0));
  }
  private plant() {
    const { seed, middle: [cx, cz], reach } = this.o, r = seeded(`forest:${'lake'}`), step = 5.1, n = Math.ceil(reach / step), land = this.land, put = (x: number, z: number, k: number, kind: number) => { const t: Tree = { x, y: land.height(x, z) - 0.12, z, k, kind, yaw: r() * 6.283, tint: 0.8 + 0.42 * r(), id: this.trees.length }; this.trees.push(t); const b = Math.floor(x / 40) * 4096 + Math.floor(z / 40); let l = this.bins.get(b); if (!l) this.bins.set(b, (l = [])); l.push(t); }; void seed;
    for (const [x, z, tall, kind] of this.o.placed ?? []) put(x, z, tall / TALL[kind], KINDS.indexOf(kind));
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const a = r(), b = r(), c = r(), d = r(), e = r(), x = cx + (i + a * 0.95) * step, z = cz + (j + b * 0.95) * step; if ((x - cx) ** 2 + (z - cz) ** 2 > reach * reach) continue; const y = land.height(x, z); if (y < 0.7) continue; const w = land.woods(x, z, y); if (c > w * 1.02 || this.o.clear?.(x, z)) continue;
      const leafy = this.o.leafy?.(x, z) ?? 0, kind = d < leafy ? (e < 0.6 ? 4 : 5) : d > 0.93 ? 3 : e < 0.42 ? 0 : e < 0.68 ? 1 : 2, edge = 0.45 + 0.55 * w; put(x, z, (0.62 + 0.62 * r()) * edge * (y > 600 ? 0.75 : 1), kind);
    }
    // How high the woods are, for the land's shade
    const L = land.levels[1], tops = new Uint8Array(L.n * L.n); for (const t of this.trees) { const u = (t.x - L.x + L.half) / L.cell, v = (t.z - L.z + L.half) / L.cell, h = TALL[KINDS[t.kind]] * t.k, R = 1; for (let q = -R; q <= R; q++) for (let p = -R; p <= R; p++) { const i = Math.round(u) + p, j = Math.round(v) + q; if (i < 0 || j < 0 || i >= L.n || j >= L.n) continue; const e = Math.hypot(i - u, j - v), y = h * clamp(1.12 - e * 0.52); const o = j * L.n + i; if (y * 6 > tops[o]) tops[o] = Math.min(255, y * 6); } } land.shade(tops, 1 / 6);
  }
  /** Cards for single trees, in squares so what's behind you isn't drawn. */
  private lay(trees: Tree[], mat: THREE.MeshStandardMaterial) {
    this.made.push(mat); const tiles = new Map<string, Tree[]>(); for (const t of trees) { const k = `${Math.floor(t.x / TILE)},${Math.floor(t.z / TILE)}`; let l = tiles.get(k); if (!l) tiles.set(k, (l = [])); l.push(t); } for (const l of tiles.values()) this.card(l, mat, 24);
  }
  private card(l: Tree[], mat: THREE.MeshStandardMaterial, tall: number) {
    const g = new THREE.PlaneGeometry(1, 1), d = new Float32Array(l.length * 4), m = new THREE.InstancedMesh(g, mat, l.length), M = new THREE.Matrix4(), box = new THREE.Box3(); l.forEach((t, i) => { d.set([t.kind, t.id % 977, t.tint, 0], i * 4); m.setMatrixAt(i, M.makeScale(t.k, t.k, t.k).setPosition(t.x, t.y, t.z)); box.expandByPoint(V(t.x, t.y, t.z)); }); g.setAttribute('card', new THREE.InstancedBufferAttribute(d, 4)); box.max.y += tall; box.expandByScalar(tall * 0.5); m.boundingBox = box; m.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); m.userData.weather = { shelter: false }; m.receiveShadow = false; m.name = 'cards'; this.group.add(m); this.made.push(g, m);
  }
  /** Stands of trees for the far shores and the mountainsides. */
  private stands(): { models: Model[]; done(): void } {
    const r = seeded('stands'), models: Model[] = [], made: THREE.InstancedMesh[] = []; for (let s = 0; s < 4; s++) { const group = new THREE.Group(), spots = Array.from({ length: 24 }, () => { const a = r() * 6.28, d = Math.sqrt(r()) * 19; return [Math.cos(a) * d, Math.sin(a) * d, 0.62 + 0.55 * r(), r() < (s === 3 ? 0.5 : 0.04) ? 4 : Math.floor(r() * 3)] as const; }); this.real.filter((q) => !q.fine).forEach((q) => { const mine = spots.filter((p) => p[3] === q.kind); if (!mine.length) return; const m = new THREE.InstancedMesh(q.mesh.geometry, new THREE.MeshBasicMaterial(), mine.length), M = new THREE.Matrix4(); mine.forEach(([x, z, k], i) => m.setMatrixAt(i, M.makeRotationY(i * 2).scale(V(k, k, k)).setPosition(x, 0, z))); m.frustumCulled = false; group.add(m); made.push(m); }); models.push({ mesh: group, wide: 46, tall: 23 }); }
    return { models, done: () => made.forEach((m) => { (m.material as THREE.Material).dispose(); m.dispose(); }) };
  }
  private distance(mat: THREE.MeshStandardMaterial) {
    this.made.push(mat); const { middle: [cx, cz], reach, far } = this.o, land = this.land, r = seeded('distance'), tiles = new Map<string, Tree[]>(), step = 31, n = Math.ceil(far / step);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = cx + (i + r() * 0.9) * step, z = cz + (j + r() * 0.9) * step, d = Math.hypot(x - cx, z - cz), c = r(), e = r(), tint = 0.78 + 0.4 * r(); if (d < reach * 0.86 || d > far || Math.abs(x - land.far.x) > land.far.half - 40 || Math.abs(z - land.far.z) > land.far.half - 40) continue; const y = land.height(x, z); if (y < 1) continue; const up = land.up(x, z, 14).y, w = land.woods(x, z, y, up); if (c > w * 1.15) continue; const leafy = (this.o.leafy?.(x, z) ?? 0) > 0.4 && y < 350, t: Tree = { x, y: y - 1.5 - 9 * (1 / up - 1), z, k: (0.78 + 0.35 * e) * (y > 700 ? 0.72 : 1), kind: leafy ? 3 : Math.floor(e * 3), yaw: 0, tint, id: Math.floor(c * 9999) + i }, k = `${Math.floor(x / 1400)},${Math.floor(z / 1400)}`; let l = tiles.get(k); if (!l) tiles.set(k, (l = [])); l.push(t); }
    let all = 0; for (const l of tiles.values()) { this.card(l, mat, 26); all += l.length; } this.count = all;
  }
  count = 0;
  /** Every frame. The trees round you are chosen again only when you've moved. */
  tick() {
    const w = this.world, c = w.camera; this.land.U.uTimeL.value = performance.now() / 1000; this.land.U.uWindL.value = w.wind.speed; if (this.was.distanceToSquared(c.position) < 2.5 && Math.abs(this.wasQ.dot(c.quaternion)) > 0.9994) return; this.was.copy(c.position); this.wasQ.copy(c.quaternion); c.updateMatrixWorld();
    const P = c.position, seen = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)), ball = new THREE.Sphere(), counts = this.real.map(() => 0), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), s = V(), at = V(), col = new THREE.Color(), bx = Math.floor(P.x / 40), bz = Math.floor(P.z / 40);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const t of this.bins.get((bx + i) * 4096 + bz + j) ?? []) {
      const h = 9 * t.k, d = Math.hypot(t.x - P.x, t.y + h - P.y, t.z - P.z); if (d > REAL + 2) continue; ball.center.set(t.x, t.y + h, t.z); ball.radius = 11 * t.k + 1.5; if (d > 30 && !seen.intersectsSphere(ball)) continue; const k = t.kind * 2 + (d < FINE ? 0 : 1), n = counts[k]; if (n >= this.max) continue; counts[k]++; this.real[k].mesh.setMatrixAt(n, M.compose(at.set(t.x, t.y, t.z), q.setFromAxisAngle(up, t.yaw), s.setScalar(t.k))); this.real[k].mesh.setColorAt(n, col.setScalar(t.tint)); }
    this.real.forEach(({ mesh }, k) => { mesh.count = counts[k]; mesh.visible = counts[k] > 0; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true; });
  }
  dispose() { this.real.forEach(({ mesh }) => { mesh.geometry.dispose(); mesh.dispose(); }); this.made.forEach((m) => m.dispose()); this.albums.forEach((a) => a.dispose()); }
}
