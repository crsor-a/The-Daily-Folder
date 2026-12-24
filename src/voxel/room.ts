// The blocks of one packed place: fetches the files, paints them, hangs the light, and keeps its lamps and reflections.
// Games use a Place (place.ts), which adds everything else: windows, flames, the weather, the time of day.
import * as THREE from 'three';
import { blockGeometry, open, smoothGeometry, type Packed, type Raw } from './load';
import { blockMaterial, roomUniforms, type BlockLook, type RoomUniforms } from './material';
import { library, paletteTexture, type Block, type Blocks } from './palette';
import { paint } from './paint';
import { splitBlocks, splitSmooth } from './cells';

const bitmaps = () => { const l = new THREE.ImageBitmapLoader(); l.setOptions({ premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); return l; };
export async function picture(url: string, mips = false): Promise<THREE.Texture> { const t = new THREE.Texture(await bitmaps().loadAsync(url)); t.flipY = false; t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.needsUpdate = true; return t; }

/** The light arrives as grey pictures stacked in a column (red, green, blue; then one per lamp group). Puts them side by side in two ordinary textures. */
function unstack(gl: THREE.WebGLRenderer, base: THREE.Texture, more: THREE.Texture | null, [w, h]: [number, number], groups: number) {
  const pass = (pick: string) => {
    const t = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }), g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { a: { value: base }, b: { value: more ?? base } }, vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position, 1.); }', fragmentShader: `precision highp float; uniform sampler2D a, b; out vec4 o; float A(int i) { return texelFetch(a, ivec2(gl_FragCoord.xy) + ivec2(0, i * ${h}), 0).r; } float B(int i) { return i < ${groups} ? texelFetch(b, ivec2(gl_FragCoord.xy) + ivec2(0, i * ${h}), 0).r : 0.; } void main() { o = ${pick}; }` });
    const s = new THREE.Mesh(g, m); s.frustumCulled = false; const was = gl.getRenderTarget(); gl.setRenderTarget(t); gl.render(s, new THREE.Camera()); gl.setRenderTarget(was); g.dispose(); m.dispose(); return t;
  };
  return [pass('vec4(A(0), A(1), A(2), B(0))'), pass('vec4(B(1), B(2), B(3), 1.)')];
}
export interface RoomOptions { /** Where the files are, with a slash on the end. */ base: string; name: string; /** Materials only this game has. */ own?: Blocks; /** For materials of kind "picture": one image with them stacked in a column, and how many. */ pictures?: THREE.Texture; pics?: number; look?: BlockLook | ((h: Packed) => BlockLook); /** Draw it in pieces, leaving out what can't be seen (cells.ts). For big places. */ split?: boolean }

export class Room {
  readonly group = new THREE.Group(); readonly U: RoomUniforms = roomUniforms(); readonly parts: Record<string, THREE.Group> = {}; readonly flames: Record<string, THREE.Mesh> = {}; head: Packed;
  /** Lamp groups by name: strength (1 is as baked) and colour. */
  readonly lamps: Record<string, { level: number; colour: THREE.Color }> = {};
  private junk: { dispose(): void }[] = []; private probes: Uint8Array | null; private pm: THREE.WebGLCubeRenderTarget | null = null; private blocks: Blocks;
  constructor(private gl: THREE.WebGLRenderer, raw: Raw, base: THREE.Texture, more: THREE.Texture | null, o: RoomOptions) {
    const h = this.head = raw.head, U = this.U, all_ = this.blocks = library(o.own), names = h.mats, pal = paletteTexture(all_, names), painted = paint(gl, raw, pal, o.pictures ?? null, o.pics ?? 1); this.group.name = o.name;
    U.uPaint.value = painted.texture; U.uPaintSize.value.set(...h.atlas); const [light, lamps] = unstack(gl, base, more, raw.head.light, raw.head.groups.length); base.dispose(); more?.dispose(); U.uLight.value = light.texture; U.uLamps.value = lamps.texture; U.uMu.value = h.mu; U.uTops.value = [0, 1, 2, 3, 4].map((i) => h.top[i] ?? 0); U.uPalette.value = pal; h.groups.forEach((g) => { this.lamps[g] = { level: h.how?.[g]?.level ?? 1, colour: new THREE.Color(...(h.how?.[g]?.colour ?? [1, 1, 1])) }; });
    const dark = new THREE.WebGLCubeRenderTarget(4, { type: THREE.HalfFloatType }); this.junk.push(painted, light, lamps, pal, dark); U.uProbe.value = dark.texture;
    const look = (typeof o.look === 'function' ? o.look(h) : o.look) ?? {}, blocks = blockMaterial(U, look), smooth = blockMaterial(U, { ...look, smooth: true }), is = (m: number) => all_[names[m - 1]], casts = !!(look.weather || look.sunny || look.loose), dress = (x: THREE.Mesh) => { x.castShadow = x.receiveShadow = casts; return x; }, mesh = (g: THREE.BufferGeometry, m: THREE.Material) => dress(new THREE.Mesh(g, m));
    const rooted = (x: THREE.Mesh) => { x.userData.still = true; return dress(x); }, all = new Set([...h.vols.map((v) => v.part), ...h.meshes.map((m) => m[1]).filter((p) => !p.startsWith('flame:'))]);
    for (const part of all) {
      const g = part ? (this.parts[part] = new THREE.Group()) : this.group, b = blockGeometry(raw, part), s = smoothGeometry(raw, (m, p) => p === part && !is(m).glass), at = part ? h.vols.find((v) => v.part === part)?.at : undefined;
      if (o.split && !part) { if (b) splitBlocks(b, blocks).forEach((x) => g.add(rooted(x))); if (s) splitSmooth(s, smooth).forEach((x) => g.add(rooted(x))); continue; }
      if (b) g.add(mesh(b, blocks));
      if (s) { if (at) s.translate(-at[0], -at[1], -at[2]); g.add(mesh(s, smooth)); }
      if (part) { g.name = part; if (at) g.position.fromArray(at); this.group.add(g); }
    }
    for (const p of new Set(h.meshes.map((m) => m[1]).filter((x) => x.startsWith('flame:')))) { const g = smoothGeometry(raw, (_, q) => q === p); if (g) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff })); m.name = p; this.flames[p.slice(6)] = m; this.group.add(m); } }
    this.probes = raw.get<Uint8Array>('probes');
  }
  /** The clear things: each kind of glass in the place, with its triangles. */
  static clear(raw: Raw, own?: Blocks): { name: string; block: Block; geometry: THREE.BufferGeometry }[] {
    const all = library(own), names = raw.head.mats, kinds = [...new Set(raw.head.meshes.map((m) => names[m[0] - 1]))].filter((n) => all[n].glass);
    return kinds.map((name) => ({ name, block: all[name], geometry: smoothGeometry(raw, (m, p) => names[m - 1] === name && !p.startsWith('flame:')) })).filter((x): x is { name: string; block: Block; geometry: THREE.BufferGeometry } => !!x.geometry);
  }
  /** What a material is made of, by name. */
  material(name: string) { return this.blocks[name]; }
  /** Call once a frame after changing lamps. */
  tick() { this.head.groups.forEach((g, i) => { const l = this.lamps[g]; this.U.uGroupC.value[i].set(l.colour.r, l.colour.g, l.colour.b).multiplyScalar(l.level); }); }
  /** Photographs the room from one point so shiny things can reflect it. box: where its walls are. open: which walls are all glass (−z, +z, −x, +x). Do it after the first frame. */
  capture(scene: THREE.Scene, at: THREE.Vector3, box: THREE.Box3, open: THREE.Vector4, size = 256, times = 2) {
    const gl = this.gl, U = this.U, hidden = ['sky', 'stars', 'star-trails', 'weather'].map((n) => scene.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o && o.visible); hidden.forEach((o) => { o.visible = false; });
    const was = gl.getRenderTarget(), show = U.uShow.value; U.uShow.value = 0;
    for (let i = 0; i < times; i++) {   // twice: the second picture has reflections in it. Once will do when there is one already
      const p = new THREE.PMREMGenerator(gl), next = p.fromScene(scene, 0, 0.05, 6000, { size, position: at }); p.dispose(); this.pm?.dispose(); this.pm = next;
      U.uProbe.value = next.texture; U.uProbeLod.value = next.texture.mipmaps!.length - 1; U.uProbeAt.value.copy(at); U.uBoxLo.value.copy(box.min); U.uBoxHi.value.copy(box.max); U.uOpenSide.value.copy(open);
    }
    U.uShow.value = show; gl.setRenderTarget(was); hidden.forEach((o) => { o.visible = true; });
  }
  /** Light arriving from six directions (−x +x −y +y −z +z) at a point in the air: for lighting anything that moves. part: only the lamps, or only the picture's own light (outdoors, how open the sky is). k: what one unit looks like. */
  lightAt(p: THREE.Vector3, out: THREE.Vector3[] = Array.from({ length: 6 }, () => new THREE.Vector3()), part: 'all' | 'lamps' | 'base' = 'all', k = this.U.uRoomK.value): THREE.Vector3[] {
    const g = this.head.probes, d = this.probes; out.forEach((v) => v.set(0, 0, 0)); if (!g || !d) return out; const G = this.head.groups, K = 3 + G.length, q = [p.x, p.y, p.z].map((v, i) => Math.min(g.n[i] - 1.001, Math.max(0, (v - g.lo[i]) / g.step[i]))), i0 = q.map(Math.floor), f = q.map((v, i) => v - i0[i]), b0 = part === 'lamps' ? 0 : 1, top = this.head.top, mu = this.head.mu;
    for (let c = 0; c < 8; c++) {
      const o = [c & 1, (c >> 1) & 1, c >> 2], w = o.reduce((a, b, i) => a * (b ? f[i] : 1 - f[i]), 1); if (w < 1e-4) continue; const at = ((i0[2] + o[2]) * g.n[1] + i0[1] + o[1]) * g.n[0] + i0[0] + o[0];
      for (let s = 0; s < 6; s++) { const b = (at * 6 + s) * K, e = (j: number) => Math.expm1((d[b + j] / 255) * Math.log1p(mu)) / mu; let x = e(0) * top[0] * b0, y = e(1) * top[0] * b0, z = e(2) * top[0] * b0; if (part !== 'base') G.forEach((n, j) => { const l = this.lamps[n], v = e(3 + j) * top[1 + j] * l.level; x += v * l.colour.r; y += v * l.colour.g; z += v * l.colour.b; }); out[s].x += x * w * k; out[s].y += y * w * k; out[s].z += z * w * k; }
    }
    return out;
  }
  dispose() { for (const j of this.junk) j.dispose(); this.pm?.dispose(); }
}
export async function loadRoom(gl: THREE.WebGLRenderer, o: RoomOptions): Promise<{ room: Room; raw: Raw }> {
  const u = `${o.base}${o.name}`, raw = await open(`${u}.bin`), [light, lamps] = await Promise.all([picture(`${u}-light.webp`), raw.head.groups.length ? picture(`${u}-lamps.webp`) : null]);
  return { room: new Room(gl, raw, light, lamps, o), raw };
}
