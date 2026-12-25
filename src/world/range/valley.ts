// The second test place: a mountain lake with peaks over two thousand metres, a dock and a forest, for everything that needs room.
// Water, ice, cloud on the mountains, shadows crossing the valley and snow coming down a gully are all looked at here.
import * as THREE from 'three';
import type { World } from '../world';
import { Lake } from '../lake';
import { Slide, downhill } from '../slide';
import { seeded } from '../../games/tickets';

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), s = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number, k: number) => { let h = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const noise = (x: number, z: number, k = 0) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10); return (hash(i, j, k) * (1 - u) + hash(i + 1, j, k) * u) * (1 - v) + (hash(i, j + 1, k) * (1 - u) + hash(i + 1, j + 1, k) * u) * v; };
/** Ridges with gullies between them, each size of ridge riding on the last. */
const ridged = (x: number, z: number, n = 6) => { let r = 0, a = 0.5, w = 1, t = 0; for (let i = 0; i < n; i++) { const v = (1 - Math.abs(2 * noise(x, z, i + 3) - 1)) ** 2; r += v * a * w; t += a; w = clamp(v * 1.7); a *= 0.5; [x, z] = [x * 1.62 + z * 1.18 + 7.3, -x * 1.18 + z * 1.62 + 2.9]; } return r / t; };
const LX = 150, LZ = -1285, RX = 1700, RZ = 1300;
const round = (x: number, z: number) => Math.hypot((x - LX) / RX, (z - LZ) / RZ) + 0.16 * (noise(x / 830, z / 830, 1) - 0.5) + 0.035 * (noise(x / 160, z / 160, 2) - 0.5) * s(20, 260, Math.hypot(x, z - 15)), EDGE = round(0, 15);
/** Height of the ground, in metres. The lake is at 0, and its shore is at z 15 in front of the dock. */
export function ground(x: number, z: number): number {
  const D = (round(x, z) - EDGE) * 1300; if (D < 0) { const t = -D; return -46 * (1 - Math.exp(-(t * 0.115) / 46 - (t / 260) ** 2)) + 0.12 * (noise(x / 3.1, z / 3.1, 9) - 0.5) * s(0, 8, t); }
  const up = s(90, 2700, D), bank = 7.5 * (1 - Math.exp(-(D * 0.085) / 7.5)), roll = (noise(x / 210, z / 210, 5) - 0.5) * 26 * s(60, 420, D), high = up > 0 ? up * (260 + 2350 * ridged(x / 2900 + 4.2, z / 2900 + 1.7) ** 1.15) : 0;
  return bank + roll + s(30, 500, D) * 34 + high + (noise(x / 2.7, z / 2.7, 8) - 0.5) * 0.16;
}
/** The ground or the water's depth as a picture: R, in metres. */
export function chart(at: [number, number, number], n: number, f: (x: number, z: number) => number): THREE.DataTexture {
  const d = new Uint16Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = THREE.DataUtils.toHalfFloat(f(at[0] - at[2] + ((i + 0.5) / n) * 2 * at[2], at[1] - at[2] + ((j + 0.5) / n) * 2 * at[2]));
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export interface Valley { lake: Lake; slide: Slide; root: THREE.Group; dispose(): void }
export function buildValley(world: World): Valley {
  const root = new THREE.Group(), rnd = seeded('valley'), M = (o: THREE.MeshStandardMaterialParameters, w?: object) => { const m = new THREE.MeshStandardMaterial(o); if (w) m.userData.weather = w; return m; };
  world.focus(0, 4, 30, 0);
  // ——— the land: rings round the dock, close together where they're near, wearing the weather a block at a time ———
  const rings = 170, seg = 420, pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let r = 0; r <= rings; r++) for (let a = 0; a <= seg; a++) {
    const R = r === 0 ? 0 : 1.2 * Math.pow(5900 / 1.2, (r - 1) / (rings - 1)), A = (a / seg) * Math.PI * 2, x = Math.cos(A) * R, z = 8 + Math.sin(A) * R, y = ground(x, z); pos.push(x, y, z); void col;
  }
  for (let r = 0; r < rings; r++) for (let a = 0; a < seg; a++) { const i = r * (seg + 1) + a; idx.push(i, i + 1, i + seg + 1, i + 1, i + seg + 2, i + seg + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const land = M({ color: 0xffffff, roughness: 0.95 }, { land: true }); land.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
      float vlFar = distance(vWxP, cameraPosition), vlSize = .05 * exp2(floor(log2(max(vlFar * .05, 1.)))); vec3 vlP = wxBent(vWxP), wxCell = (floor(vlP / vlSize + .001) + .5) * vlSize; vec3 vlN = normalize(cross(dFdx(vWxP), dFdy(vWxP))); float vlUp = abs(vlN.y), vlH = wxCell.y, vlB = textureLod(uMap, wxCell.xz / 900., 0.).a, vlF = textureLod(uMap, wxCell.xz / 71., 0.).a, vlG = h12(wxCell.xz * 3.7 + wxCell.y * 1.3);
      vec3 vlWood = mix(vec3(.021, .036, .017), vec3(.045, .06, .024), vlF), vlRock = mix(vec3(.11, .105, .1), vec3(.2, .19, .175), vlF), vlGrass = mix(vec3(.05, .062, .024), vec3(.095, .088, .04), vlF), vlSand = mix(vec3(.19, .17, .135), vec3(.27, .245, .2), vlF), vlC = mix(vlGrass, vlWood, smoothstep(12., 60., vlH));
      vlC = mix(vlC, vlRock, max(smoothstep(.72, .55, vlUp + (vlF - .5) * .15), smoothstep(900., 1250., vlH + vlB * 260.))); vlC = mix(vlC, vlSand, smoothstep(.5, .1, vlH)); diffuseColor.rgb = vlC * (.82 + .36 * vlG);
      float wxHigh = smoothstep(1250., 1500., vlH + (vlB - .5) * 380.) * smoothstep(.42, .66, vlUp + (vlF - .5) * .2);`);
  };
  const landMesh = new THREE.Mesh(g, land); landMesh.receiveShadow = true; landMesh.frustumCulled = false; landMesh.userData.weather = { shelter: false }; root.add(landMesh);
  // ——— the dock ———
  const wood = M({ color: 0x6d5a45, roughness: 0.85 }), box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = wood) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; root.add(q); return q; };
  for (let i = 0; i < 80; i++) { const z = 14.9 - i * 0.187, wide = z < 3 ? 4.4 : 2.2; box(wide, 0.045, 0.172, (rnd() - 0.5) * 0.03, 0.598, z).rotation.y = (rnd() - 0.5) * 0.01; }
  for (const [x, z] of [[-2, 0.3], [2, 0.3], [-2, 2.8], [2, 2.8], [-0.95, 6], [0.95, 6], [-0.95, 9], [0.95, 9], [-0.95, 12], [0.95, 12]] as const) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 5, 12), wood); q.position.set(x, 0.7 - 2.5 + (z < 1 ? 0.45 : 0), z); q.castShadow = q.receiveShadow = true; root.add(q); }
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), world.glow(M({ color: 0xfff1da, emissive: 0xffb45c }, { dry: true }), 26000)); bulb.position.set(-1.7, 1.02, 0.5); root.add(bulb); world.lamp({ x: -1.7, y: 1.05, z: 0.5 }, 110, 0xffb45c); box(0.16, 0.05, 0.16, -1.7, 1.15, 0.5); box(0.16, 0.05, 0.16, -1.7, 0.9, 0.5); box(0.03, 0.3, 0.03, -1.63, 1.02, 0.5); box(0.03, 0.3, 0.03, -1.77, 1.02, 0.5);
  // ——— the forest ———
  const fir = (() => { const p: number[] = [], n: number[] = [], c: number[] = []; for (let t = 0; t < 5; t++) { const y0 = 0.12 + t * 0.17, y1 = y0 + 0.3 - t * 0.012, r = 0.2 * (1 - t * 0.17); for (let a = 0; a < 7; a++) { const A = (a / 7) * 6.283 + t, B = ((a + 1) / 7) * 6.283 + t; const P = [Math.cos(A) * r, y0, Math.sin(A) * r, 0, y1, 0, Math.cos(B) * r, y0, Math.sin(B) * r]; p.push(...P); for (let k = 0; k < 3; k++) { const m = (A + B) / 2; n.push(Math.cos(m) * 0.75, 0.66, Math.sin(m) * 0.75); const v = k === 1 ? 0.55 : 1; c.push(v, v, v); } } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return q; })();
  const leaf = M({ color: 0x33472b, roughness: 0.9, vertexColors: true, side: THREE.DoubleSide }, { snow: 0.8, puddles: 0 }), spots: THREE.Matrix4[] = [], qt = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 60000 && spots.length < 9000; i++) { const a = rnd() * Math.PI * 2, R = 14 + 2300 * rnd() ** 1.35, x = Math.cos(a) * R + (rnd() < 0.5 ? 0 : LX), z = Math.sin(a) * R + (rnd() < 0.4 ? 10 : LZ), y = ground(x, z); if (y < 1.2 || y > 700 || (Math.abs(x) < 9 && z > 0 && z < 40) || noise(x / 120, z / 120, 12) < 0.3) continue; const k = (Math.hypot(x, z) < 150 ? 9 : 15) + rnd() * 10; spots.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.4, z), qt.setFromAxisAngle(Y, rnd() * 6), new THREE.Vector3(k, k, k))); }
  const near = spots.filter((m) => Math.hypot(m.elements[12], m.elements[14]) < 90), rest = spots.filter((m) => !near.includes(m)); for (const [list, cast] of [[near, true], [rest, false]] as const) { const im = new THREE.InstancedMesh(fir, leaf, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; if (!cast) im.userData.weather = { shelter: false }; root.add(im); }
  world.add(root);

  const wide: [number, number, number] = [0, -600, 5600]; world.terrain({ height: chart(wide, 512, ground), at: wide, top: 2700 });
  const at: [number, number, number] = [LX, LZ, 2000], lake = new Lake(world, { at, depth: chart(at, 1024, (x, z) => -ground(x, z)) });
  // ——— the longest way down for snow, of the slopes you can see from the dock ———
  let way: THREE.Vector3[] = [], best = 0; for (let x = -1500; x <= 1500; x += 150) for (let z = -4600; z <= -2600; z += 150) { if (ground(x, z) < 1300) continue; const p = downhill(ground, x, z), drop = p[0].y - p[p.length - 1].y - Math.abs(x) * 0.3; if (drop > best) { best = drop; way = p; } }
  const slide = new Slide(world, way);
  // ——— a fishing float, bobbing on whatever the lake says ———
  const float = new THREE.Group(); for (const [y, c, r] of [[0.02, 0xb3170f, 0.036], [-0.012, 0xe8e2d2, 0.034]] as const) { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), M({ color: c, roughness: 0.25 })); q.position.y = y; q.castShadow = true; float.add(q); } root.add(float);
  const off = world.onFrame(() => { float.position.set(0.9, lake.height(0.9, -9.5) + 0.004, -9.5); float.rotation.z = (lake.height(1.1, -9.5) - lake.height(0.7, -9.5)) * 2.5; });
  return { lake, slide, root, dispose() { off(); slide.dispose(); lake.dispose(); } };
}
