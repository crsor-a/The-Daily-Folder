// While developing: Lake Willow on its own, from any of its cameras. /flyby.html?look=dock&at=8.5&weather=fair&day=2026-07-04
import * as THREE from 'three';
import { createWorld } from '../../../world/world';
import { heading, shot, type Shot } from '../../../voxel/film';
import { LakeWillow } from './lake';
import { EYE, FACING, SIT } from './layout';

export const LOOKS: Record<string, Shot> = {
  above: shot([128, 112, 232], [6, -14, -60], 46), road: shot([46, 58, 338], [48, 12, 236], 50), start: shot([58, 190, 470], [18, 0, 40], 50), lot: shot([62, 34, 132], [27, 4, 78], 42), trail: shot([44, 40, 74], [8, 0, 22], 42), dock: heading([SIT.right[0], SIT.right[1] + EYE, SIT.right[2]], 6, 6, 46), sky: heading([SIT.right[0], SIT.right[1] + EYE, SIT.right[2]], 4, 14, 46),
  walk: shot([9, 5.2, 52], [2, 5, 26], 50), under: shot([26, 8.3, 88], [20, 9, 62], 55),
  far: heading([0.62, 1.42, 0.1], 6, 1, 9),
  perch: shot([-9.5, 3.2, -5.5], [1.2, 0.9, 1.5], 40), shore: shot([-14, 2.2, 21], [6, 1.6, 2], 46), high: shot([60, 420, 420], [-100, 100, -1200], 50), left: heading([SIT.left[0], 1.42, 0.1], 62, 8, 46), right: heading([SIT.left[0], 1.42, 0.1], -62, 8, 46), back: shot([-1, 3, -14], [6, 5, 40], 50),
};
export async function look(host: HTMLElement) {
  const q = new URLSearchParams(location.search), day = q.get('day') ?? '2026-07-04', hour = Number(q.get('at') ?? 8.5), world = await createWorld(host, { seed: day, weather: q.get('weather') ?? 'fair', facing: FACING, quality: (q.get('quality') as 'high' | null) ?? undefined, clock: () => { const d = new Date(`${day}T00:00:00`); d.setMinutes(hour * 60); return d; } }), t0 = performance.now(), lake = await LakeWillow.load(world, { base: `${import.meta.env.BASE_URL}flyby/`, day, calm: false }); console.log(`lake in ${Math.round(performance.now() - t0)} ms, land ${lake.land.triangles} triangles, ${lake.forest.trees.length} trees, ${lake.forest.count} stands`);
  const go = (name: string | Shot) => { const s = typeof name === 'string' ? LOOKS[name] : name; const c = world.camera; c.position.copy(s.p); c.quaternion.copy(s.q); c.fov = s.fov; c.updateProjectionMatrix(); const eye = s.p, dir = new THREE.Vector3(0, 0, -1).applyQuaternion(s.q), high = Math.max(1, eye.y), r = high > 25 ? 110 : 34, t = Math.min(high > 25 ? 220 : 16, dir.y < -0.02 ? eye.y / -dir.y : 16), x = eye.x + dir.x * t, z = eye.z + dir.z * t; world.focus(x, z, r, Math.max(0, lake.height(x, z))); world.cut(); };
  world.onFrame((t, dt) => lake.tick(t, dt)); go(q.get('look') || 'dock'); if (!q.has('still')) world.start(); Object.assign(window, { __lake: { world, lake, go, shot, THREE, LOOKS, hour: (h: number) => world.setClock(() => { const d = new Date(`${day}T00:00:00`); d.setMinutes(h * 60); return d; }) } });
}
