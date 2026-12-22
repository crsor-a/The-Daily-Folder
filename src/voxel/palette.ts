// What each block material is: colours, shine, pattern. One JSON per game, read here and by the baking tools.
import * as THREE from 'three';

export interface Block { c: string[]; j?: string; kind: keyof typeof KINDS; /** Pattern size in metres. */ u?: [number, number]; r: number; metal?: boolean; v: number; grime: number; /** How strong the pattern is. */ k?: number; /** How uneven the surface feels under a raking light. */ relief?: number; glow?: number; tint?: string; glass?: boolean }
export type Blocks = Record<string, Block>;
export const KINDS = { plain: 0, wood: 1, woodH: 2, stone: 3, strata: 4, plaster: 5, metal: 6, boucle: 7, leather: 8, rug: 9, units: 10, picture: 11 } as const;
const COLS = 7;

/** One row per material: four colours, joint, tint and glow, unit sizes. */
export function paletteTexture(b: Blocks): THREE.DataTexture {
  const names = Object.keys(b), d = new Float32Array(COLS * (names.length + 1) * 4), c = new THREE.Color();
  names.forEach((n, i) => {
    const m = b[n], put = (k: number, hex: string, a: number) => { c.set(hex); d.set([c.r, c.g, c.b, a], ((i + 1) * COLS + k) * 4); }, at = (k: number) => m.c[k % m.c.length];
    put(0, at(0), m.r); put(1, at(1), KINDS[m.kind]); put(2, at(2), m.metal ? 1 : 0); put(3, at(3), m.v); put(4, m.j ?? at(0), m.grime); put(5, m.tint ?? '#ffffff', m.glow ?? 0); d.set([m.u?.[0] ?? 1, m.u?.[1] ?? 1, m.relief ?? 0, m.k ?? 0.5], ((i + 1) * COLS + 6) * 4);
  });
  const t = new THREE.DataTexture(d, COLS, names.length + 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}
