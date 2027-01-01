// Words laid over the 3D picture. Firefox chops them to pieces when they are drawn in perspective, so whatever is there to be read is read square on.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Screen } from '../src/voxel/load';
import { layOver, readShot } from '../src/voxel/screens';

function matrix(s: Screen, w: number, h: number, leanBack = 0) {
  const el = document.createElement('div'), canvas = document.createElement('canvas'), size = (e: HTMLElement, o: Record<string, number>) => Object.entries(o).forEach(([k, value]) => Object.defineProperty(e, k, { value }));
  size(el, { offsetWidth: 1180, offsetHeight: 730 }); size(canvas, { clientWidth: w, clientHeight: h });
  const shot = readShot(s, w / h, 40, [0.96, 0.93]), cam = new THREE.PerspectiveCamera(shot.fov, w / h, 0.01, 50); cam.position.copy(shot.p); cam.quaternion.copy(shot.q);
  if (leanBack) { const c = new THREE.Vector3(...(s.at as [number, number, number])), side = new THREE.Vector3(1, 0, 0).applyQuaternion(shot.q); cam.position.sub(c).applyAxisAngle(side, leanBack).add(c); cam.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(side, leanBack)); }
  cam.updateMatrixWorld();
  layOver(el, s, cam, canvas); expect(el.style.visibility).toBe('visible'); return el.style.transform.replace(/^matrix3d\(|\)$/g, '').split(',').map(Number);
}
const folder = { at: [0.1, 0.81, -1.2], turn: 0, tilt: 0, size: [0.78, 0.4826] } as unknown as Screen, tablet = { at: [-2.3, 1.02, 4.7], turn: 24, tilt: 31, size: [0.3, 0.205] } as unknown as Screen;

describe('reading something in the picture', () => {
  for (const [name, s] of [['a folder on a desk', folder], ['a tablet on a stand', tablet]] as const) for (const [w, h] of [[1060, 640], [1920, 1000], [2560, 1300], [1024, 620]]) it(`${name} is flat on the screen at ${w} by ${h}`, () => {
    const m = matrix(s, w, h); expect([m[3], m[7]].map(Math.abs)).toEqual([0, 0]); expect([m[1], m[4]].map((v) => Math.abs(v) < 1e-6)).toEqual([true, true]); expect(m[0]).toBeGreaterThan(0);
  });
  it('notices a camera that leans back nine degrees', () => { const m = matrix(folder, 1920, 1000, (9 * Math.PI) / 180); expect(Math.abs(m[7])).toBeGreaterThan(1e-5); });
});
