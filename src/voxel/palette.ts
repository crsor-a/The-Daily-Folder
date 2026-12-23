// What each block material is: colours, shine, pattern. materials.json is the library every Graphical game shares, sorted into families; a game may
// add a few of its own beside it. Both are read here and by the baking tools (tools/voxel/scene.py).
import * as THREE from 'three';
import shared from './materials.json';

export interface Block { c: string[]; j?: string; kind: keyof typeof KINDS; /** Pattern size in metres. */ u?: [number, number]; r: number; metal?: boolean; v: number; grime: number; /** How strong the pattern is. */ k?: number; /** How uneven the surface feels under a raking light. */ relief?: number; glow?: number; tint?: string; glass?: boolean; /** Glass only: how solid it looks, and whether candlelight fills it. */ body?: number; warm?: boolean }
export type Blocks = Record<string, Block>;
export const FAMILIES = shared as unknown as Record<string, Blocks>;
/** The shared library, plus whatever this game adds. A game can't redefine a shared material: that's how every game keeps the same oak. */
export function library(own: Blocks = {}): Blocks {
  const all: Blocks = Object.assign({}, ...Object.values(FAMILIES)); for (const [n, b] of Object.entries(own)) { if (all[n]) throw new Error(`"${n}" is already in the shared materials. Give yours another name.`); all[n] = b; }
  for (const [n, b] of Object.entries(all)) if (b.kind === 'wood' && !all[`${n}Across`]) all[`${n}Across`] = { ...b, kind: 'woodH' };   // every wood also comes with its grain level, for tops, rails and shelves (across() in tools/voxel/kit)
  return all;
}
export const KINDS = { plain: 0, wood: 1, woodH: 2, stone: 3, strata: 4, plaster: 5, metal: 6, boucle: 7, leather: 8, rug: 9, units: 10, picture: 11, brick: 12, cobble: 13, asphalt: 14, grass: 15, earth: 16, concrete: 17, terrazzo: 18, weave: 19, bark: 20, rust: 21 } as const;
const COLS = 8;
/** A material's own number for its grain, from its name: adding a material to the library never changes how another one looks. */
const seedOf = (n: string) => { let h = 7; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 251; return h + 1; };

/** One row per material: four colours, joint, tint and glow, unit sizes. names: the packed room's own list, so the order of the JSON never matters. */
export function paletteTexture(b: Blocks, names: string[]): THREE.DataTexture {
  const gone = names.filter((n) => !b[n]); if (gone.length) throw new Error(`This room is made of materials nobody has described: ${gone.join(', ')}`); const d = new Float32Array(COLS * (names.length + 1) * 4), c = new THREE.Color();
  names.forEach((n, i) => {
    const m = b[n], put = (k: number, hex: string, a: number) => { c.set(hex); d.set([c.r, c.g, c.b, a], ((i + 1) * COLS + k) * 4); }, at = (k: number) => m.c[k % m.c.length];
    put(0, at(0), m.r); put(1, at(1), KINDS[m.kind]); put(2, at(2), m.metal ? 1 : 0); put(3, at(3), m.v); put(4, m.j ?? at(0), m.grime); put(5, m.tint ?? '#ffffff', m.glow ?? 0); d.set([m.u?.[0] ?? 1, m.u?.[1] ?? 1, m.relief ?? 0, m.k ?? 0.5], ((i + 1) * COLS + 6) * 4); d[((i + 1) * COLS + 7) * 4] = seedOf(n);
  });
  const t = new THREE.DataTexture(d, COLS, names.length + 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}
