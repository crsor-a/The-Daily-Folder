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
