// Places to stand on the weather range.
export type ViewName = 'Road' | 'Lake' | 'Shelter' | 'Puddle' | 'Trees' | 'Sky';
interface Stand { at: [number, number, number]; look: [number, number, number]; fov: number }
export const VIEWS: Record<ViewName, Stand> = {
  Road: { at: [1.6, 1.62, 8.6], look: [-0.5, 1.5, -6], fov: 50 },
  Lake: { at: [6.4, 0.75, -5.2], look: [2.2, 1.6, -40], fov: 52 },
  Shelter: { at: [-4.7, 1.32, -1.15], look: [1.2, 1.1, 4.2], fov: 62 },
  Puddle: { at: [0.9, 0.42, 6.3], look: [-1.9, 0.9, -1], fov: 46 },
  Trees: { at: [-3.5, 1.7, 3.2], look: [-10, 3.2, -4], fov: 50 },
  Sky: { at: [1.6, 1.62, 8.6], look: [-4, 9.5, -10], fov: 68 },
};
/** And in the valley with the big lake. */
export type ValleyView = 'Dock' | 'Water' | 'Shore' | 'Perch' | 'Bird' | 'High' | 'Peaks';
export const VALLEY: Record<ValleyView, Stand> = {
  Dock: { at: [0.62, 1.42, 0.1], look: [0.3, 4.5, -60], fov: 46 },
  Water: { at: [0.62, 1.42, 0.1], look: [0.9, 0, -5], fov: 46 },
  Shore: { at: [6.5, 1.7, 13], look: [14, -0.4, 6.5], fov: 50 },
  Perch: { at: [7.5, 2.6, -11], look: [-0.5, 0.7, 2.5], fov: 42 },
  Bird: { at: [36, 62, 92], look: [2, 0, -22], fov: 42 },
  High: { at: [-250, 300, 620], look: [150, 0, -900], fov: 46 },
  Peaks: { at: [0.62, 1.7, 0.1], look: [-30, 26, -60], fov: 46 },
};
