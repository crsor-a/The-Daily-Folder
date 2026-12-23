// The rest of the evening, which has nothing to do with you. Other diners sit in the lounge, a waiter does the rounds, the second elevator
// comes and goes. It runs on its own reel, so skipping a scene never disturbs it.
import * as THREE from 'three';
import { ease, Reel } from '../../../voxel/film';
import type { Stage } from './stage';

const F = -0.45, IN: [number, number, number] = [-6.75, F, -11.5], OUT: [number, number, number] = [-6.4, F, -9.7];
/** Lounge seats: where, and which way they face (degrees, 0 is towards you). */
const SOFAS: [number, number, number, number][] = [[-3.9, F, -8.1, 40], [-2.2, F, -8.35, -20], [-2.35, F, -6.15, 196], [2.5, F, -8.25, 6], [3.6, F, -8.3, 2], [4.05, F, -6.45, 232]];
export class Life {
  readonly reel = new Reel(); private wait = 9; private busy = false; private n = 0; private open = true;
  constructor(private stage: Stage) {
    const c = stage.cast, h = stage.hall; [[0, 3], [1, 4], [2, 1]].forEach(([i, s]) => { const p = c.person({ id: `extra:${i}`, role: 'extra' }, h), [x, y, z, a] = SOFAS[s]; p.put(x, y, z, (a * Math.PI) / 180).sit(); });
    c.person({ id: 'extra:round', role: 'waiter' }, h).put(5.0, F, -9.3, -1.2);
  }
  tick(dt: number) { this.reel.tick(dt); if (!this.stage.hall.group.visible) return; this.wait -= dt; if (this.wait <= 0 && !this.busy) { this.busy = true; void this.next().then(() => { this.busy = false; this.wait = 16 + (this.n * 7) % 13; }); } }
  private async next() {
    const s = this.stage, h = s.hall, k = this.n++ % 3, walker = s.cast.person({ id: 'extra:lift', role: 'extra' }, h), round = s.cast.person({ id: 'extra:round', role: 'waiter' }, h), r = this.reel;
    if (k === 0) { walker.into(h); walker.put(...IN, 0); await s.callLift('B', 4.5, r, true); if (!this.open) return; await s.liftDoors('B', true, r, true); await walker.walk(r, [OUT, [-4.9, F, -9.75], [-4.2, F, -8.95]]); void s.liftDoors('B', false, r, true); await walker.walk(r, [[-3.9, F, -8.2]]); await walker.face(r, 0.7); walker.sit(); }
    else if (k === 1) { await round.walk(r, [[1.0, F, -9.6], [0.9, F, -7.2], [1.3, F, -6.0]]); h.stir = 0.5; await round.face(r, 1.5); round.look(new THREE.Vector3(3, 0.6, -8.2)); await r.wait(3); round.look(null); await round.walk(r, [[0.9, F, -8.4], [3.2, F, -9.6], [5.0, F, -9.3]]); }
    else { if (walker.pose.gait !== 'sit') return; walker.stand(); await walker.walk(r, [[-4.2, F, -8.95], [-4.9, F, -9.7], OUT]); await s.callLift('B', 3.5, r, true); await s.liftDoors('B', true, r, true); await walker.walk(r, [IN]); await s.liftDoors('B', false, r, true); walker.into(null); await r.move(0.1, () => {}, ease.line); }
  }
  close() { this.open = false; this.reel.close(); }
}
