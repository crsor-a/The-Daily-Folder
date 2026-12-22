// Places to stand on the weather range.
export type ViewName = 'Road' | 'Lake' | 'Shelter' | 'Puddle' | 'Trees' | 'Sky';
export const VIEWS: Record<ViewName, { at: [number, number, number]; look: [number, number, number]; fov: number }> = {
  Road: { at: [1.6, 1.62, 8.6], look: [-0.5, 1.5, -6], fov: 50 },
  Lake: { at: [6.4, 0.75, -5.2], look: [2.2, 1.6, -40], fov: 52 },
  Shelter: { at: [-4.7, 1.32, -1.15], look: [1.2, 1.1, 4.2], fov: 62 },
  Puddle: { at: [0.9, 0.42, 6.3], look: [-1.9, 0.9, -1], fov: 46 },
  Trees: { at: [-3.5, 1.7, 3.2], look: [-10, 3.2, -4], fov: 50 },
  Sky: { at: [1.6, 1.62, 8.6], look: [-4, 9.5, -10], fov: 68 },
};
