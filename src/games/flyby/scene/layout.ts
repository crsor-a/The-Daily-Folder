// Where everything at Lake Willow is. Metres, y up; the lake's surface is y = 0, and −z is ahead of you, out over the water. The numbers are explained in docs/flyby-agreement.md.
export type P2 = [x: number, z: number]; export type P3 = [x: number, y: number, z: number];
/** Which way −z points, for the Environment Engine: just west of north, so the sun is behind or beside you all day. */
export const FACING = 345;
export const DOCK = { deck: 0.62, half: 1.1, shore: 15, end: 0, wide: 2.2, platform: 3 };
/** Where the two of them sit, on the very edge, facing −z. */
export const SIT: Record<'left' | 'right', P3> = { left: [-0.62, DOCK.deck, 0.1], right: [0.62, DOCK.deck, 0.1] };
/** Your eye above the deck when you're sitting on it. */
export const EYE = 0.8;
export const FLOAT: Record<'left' | 'right', P3> = { left: [-0.9, 0, -9.5], right: [0.9, 0, -9.5] };
/** The trail, from the dock up to the car park. */
export const TRAIL: P3[] = [[0, 0.62, 15], [0.5, 1.0, 18.5], [4.5, 1.9, 27], [12.5, 3.1, 38], [16, 4.1, 52], [13.5, 5.0, 64], [18.5, 5.9, 76], [27, 6.42, 85]];
export const LOT = { y: 6.5, x: [17, 51] as P2, z: [86, 110] as P2 };
/** Where the car stops: x, z, and which way it faces in radians (0 is +z). */
export const PARK = { x: 28, z: 92, yaw: Math.PI };
/** The road, from the car park away through the forest. Ends out of sight. */
export const ROAD: P3[] = [[51, 6.5, 102], [70, 6.9, 106], [92, 7.8, 118], [104, 9.0, 140], [98, 10.6, 168], [76, 12.2, 192], [52, 13.8, 214], [40, 15.6, 244], [48, 18.0, 282], [80, 20.8, 318], [110, 23.8, 360], [116, 27.0, 410], [92, 30.6, 460], [50, 34.4, 500], [10, 38.4, 548], [-10, 43.0, 610], [4, 48.6, 690], [40, 54.4, 770], [60, 60.6, 860], [40, 66.0, 950]];
export const ROAD_WIDE = 6, TRAIL_WIDE = 1.5;
/** Banners go by about this far out, with their middle this high. */
export const FLYBY = { z: -92, y: 24 };

/** The line three.js draws through these points, as plain numbers every metre or so. */
export function line(points: P3[], step = 1): P3[] {
  const p = [points[0].map((v, i) => 2 * v - points[1][i]) as P3, ...points, points[points.length - 1].map((v, i) => 2 * v - points[points.length - 2][i]) as P3], out: P3[] = [], far = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let i = 1; i < p.length - 2; i++) {
    const [a, b, c, e] = [p[i - 1], p[i], p[i + 1], p[i + 2]], t1 = far(a, b) ** 0.5, t2 = t1 + far(b, c) ** 0.5, t3 = t2 + far(c, e) ** 0.5, n = Math.max(2, Math.floor(far(b, c) / step)), mix = (u: P3, v: P3, ta: number, tb: number, t: number) => u.map((x, k) => ((tb - t) * x + (t - ta) * v[k]) / (tb - ta)) as P3;
    for (let k = 0; k < n; k++) { const t = t1 + ((t2 - t1) * k) / n, A1 = mix(a, b, 0, t1, t), A2 = mix(b, c, t1, t2, t), A3 = mix(c, e, t2, t3, t); out.push(mix(mix(A1, A2, 0, t2, t), mix(A2, A3, t1, t3, t), t1, t2, t)); }
  }
  out.push(points[points.length - 1]); return out;
}
/** Metres from a line, quickly: exact up to `reach`, and simply "further than that" beyond. */
export function beside(points: P3[], reach = 48): (x: number, z: number) => number {
  const cell = reach, bins = new Map<number, [P3, P3][]>(); for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], seen = new Set<number>(); for (const q of [a, b]) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) seen.add((Math.floor(q[0] / cell) + u) * 4096 + Math.floor(q[2] / cell) + v); for (const k of seen) { let l = bins.get(k); if (!l) bins.set(k, (l = [])); l.push([a, b]); } }
  return (x, z) => { const l = bins.get(Math.floor(x / cell) * 4096 + Math.floor(z / cell)); if (!l) return reach; let d2 = reach * reach; for (const [a, b] of l) { const dx = b[0] - a[0], dz = b[2] - a[2], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))), u = x - a[0] - dx * t, v = z - a[2] - dz * t, q = u * u + v * v; if (q < d2) d2 = q; } return Math.sqrt(d2); };
}
export const onLot = (x: number, z: number) => { const u = Math.max(LOT.x[0] - x, x - LOT.x[1]), v = Math.max(LOT.z[0] - z, z - LOT.z[1]); return u > 0 || v > 0 ? Math.hypot(Math.max(u, 0), Math.max(v, 0)) : Math.max(u, v); };
