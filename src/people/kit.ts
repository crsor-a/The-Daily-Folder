// Loads the people kit's files from public/people/. Each file is fetched once and shared by everyone who wears it.
import * as THREE from 'three';
const BASE = `${import.meta.env.BASE_URL}people/`;
type Arr = Uint8Array | Uint16Array | Int16Array | Uint32Array | Float32Array; const TYPES = { u8: Uint8Array, u16: Uint16Array, i16: Int16Array, u32: Uint32Array, f32: Float32Array } as const;
export interface Bin { meta: any; [array: string]: any }
const bins = new Map<string, Promise<Bin>>();
export function bin(name: string, base = BASE): Promise<Bin> {
  const key = base + name; let p = bins.get(key); if (p) return p;
  p = (async () => {
    const r = await fetch(key); if (!r.ok || !r.body) throw new Error(`Couldn’t load ${name}`); let buf = await r.arrayBuffer(); const b = new Uint8Array(buf);
    if (b[0] === 31 && b[1] === 139) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), out: Bin = { meta: h.meta };
    for (const [k, [t, at, len]] of Object.entries(h.toc as Record<string, [keyof typeof TYPES, number, number]>)) out[k] = new TYPES[t](buf, 4 + n + at, len) as Arr;
    return out;
  })(); p.catch(() => bins.delete(key)); bins.set(key, p); return p;
}
/** What each garment, hairstyle and pair of brows needs drawn with it. */
let list: Promise<Record<string, { kind: string; mask: boolean; two: boolean; files: Record<string, string> }>> | null = null;
export const wearList = () => (list ??= fetch(`${BASE}wear.json`).then((r) => { if (!r.ok) throw new Error('Couldn’t load the wardrobe'); return r.json(); }).catch((e) => { list = null; throw e; }));

/** Pictures belong to one 3D world, because a closed game throws away everything it drew. */
export class Pictures {
  private all = new Map<string, Promise<THREE.Texture>>(); private loader = new THREE.TextureLoader();
  constructor(private base = `${BASE}tex/`, private sharp = 8) {}
  get(name: string, colour = true): Promise<THREE.Texture> {
    const k = `${name}|${colour}`; let p = this.all.get(k); if (p) return p;
    p = this.loader.loadAsync(`${this.base}${name}.webp`).then((t) => { t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.sharp; return t; }); this.all.set(k, p); return p;
  }
}
