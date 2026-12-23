// The table for ten: which chairs are taken, and what being taken does to them. A name on a card, wine in the glass, the chair drawn in.
import * as THREE from 'three';
import '@fontsource-variable/instrument-sans';
import { clearMaterial } from '../../../voxel/clear';
import type { World } from '../../../world';
import type { CrawfordGuest, CrawfordPuzzle } from '../data';
import type { CrawfordSound } from '../sound';
import type { Cast, Person } from './cast';
import type { Place } from '../../../voxel/place';
import { ease, type Reel } from '../../../voxel/film';

interface Setting { at: [number, number, number]; turn: number; wine: [number, number, number]; card: [number, number, number] }
export interface Chair { n: number; x: number; z: number; /** Which way someone sitting in it faces, in radians. */ yaw: number }
const FRONT = 0.06;   // how far out from the table an empty chair waits
export class Table {
  readonly group = new THREE.Group(); private chairs: Chair[]; private spots: Setting[]; private red: THREE.Mesh[] = []; private cards: THREE.Mesh[] = []; private rings: Record<'held' | 'over', THREE.Mesh>; private ray = new THREE.Raycaster(); private boxes: THREE.Box3[]; private who = new Map<number, string>(); private junk: { dispose(): void }[] = []; private t = 0;
  /** One label per chair, moved to float above it every frame. */
  readonly labels = new Map<number, HTMLElement>();
  /** What is at each side of the room, for the view from above. */
  readonly marks = new Map<string, HTMLElement>();
  constructor(private world: World, private place: Place, _p: CrawfordPuzzle, private reel: Reel, private sound: (n: CrawfordSound) => void) {
    const h = place.room.head; this.chairs = (h.seats as unknown as [number, number, number][]).map(([x, z, a], i) => ({ n: i + 1, x, z, yaw: (a * Math.PI) / 180 })); this.spots = h.places as unknown as Setting[]; this.group.name = 'table'; place.group.add(this.group);
    const g = new THREE.LatheGeometry([[0, 0], [0.0095, 0.0006], [0.0304, 0.019], [0.0392, 0.041], [0.0394, 0.045], [0, 0.045]].map(([r, y]) => new THREE.Vector2(r, y)), 28), m = clearMaterial(world, place.room.U, { tint: 0x7a0c18, body: 0.93, fill: new THREE.Color(0.035, 0.0022, 0.004) }); this.junk.push(g, m);
    for (const s of this.spots) { const w = new THREE.Mesh(g, m); w.position.set(s.wine[0], s.wine[1] + 0.0965, s.wine[2]); w.visible = false; w.renderOrder = 954; w.userData.weather = { shelter: false }; this.red.push(w); this.group.add(w); }
    const ring = (r0: number, r1: number, c: THREE.Color) => { const q = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false })); q.renderOrder = 904; q.visible = false; q.userData.weather = { shelter: false }; this.group.add(q); return q; };
    this.rings = { held: ring(0.44, 0.475, new THREE.Color(1.5, 1.02, 0.55)), over: ring(0.445, 0.465, new THREE.Color(0.75, 0.68, 0.58)) };
    this.boxes = this.chairs.map((c) => new THREE.Box3(new THREE.Vector3(c.x - 0.33, 0, c.z - 0.33), new THREE.Vector3(c.x + 0.33, 0.86, c.z + 0.33))); this.chairs.forEach((c) => this.slide(c.n, FRONT));
  }
  chair(n: number) { return this.chairs[n - 1]; }
  private slide(n: number, out: number) { const c = this.chair(n), p = this.place.room.parts[`chair${n}`]; if (p) p.position.set(c.x - Math.sin(c.yaw) * out, 0.02, c.z - Math.cos(c.yaw) * out); }
  private pour(n: number, k: number) { const w = this.red[n - 1]; w.visible = k > 0.01; const r = 0.45 + 0.55 * Math.min(1, k * 1.4); w.scale.set(r, Math.max(0.05, k), r); }
  private card(n: number, name: string) {
    this.cards[n - 1]?.removeFromParent(); const c = document.createElement('canvas'); c.width = 384; c.height = 176; const g = c.getContext('2d'); if (!g) return; g.fillStyle = '#e9e2d6'; g.fillRect(0, 0, 384, 176); g.fillStyle = '#2a2521'; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = 62; do { g.font = `500 ${size}px "Instrument Sans Variable", sans-serif`; size -= 3; } while (g.measureText(name).width > 330); g.fillText(name, 192, 92);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const s = this.spots[n - 1], at = new THREE.Vector3(...s.card), l = this.place.room.lightAt(at.clone().setY(at.y + 0.1)), mean = l.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / 6), m = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, color: new THREE.Color(mean.x, mean.y, mean.z).multiplyScalar(1.15) }); const geo = new THREE.BufferGeometry(), w = 0.043, h = 0.04, d = 0.014;
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, d, w, 0, d, w, h, 0, -w, h, 0, w, 0, -d, -w, 0, -d, -w, h, 0, w, h, 0], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    const q = new THREE.Mesh(geo, m); q.position.copy(at); q.rotation.y = (s.turn * Math.PI) / 180; this.cards[n - 1] = q; this.junk.push(t, m, geo); this.group.add(q);
  }
  /** Someone sits down, played out. */
  async seat(n: number, g: CrawfordGuest, person?: Person) {
    const c = this.chair(n), r = this.reel; person?.put(c.x - Math.sin(c.yaw) * 0.75, 0.02, c.z - Math.cos(c.yaw) * 0.75, c.yaw).stand(); this.who.set(n, g.id); this.sound('chair'); await r.move(0.7, (k) => this.slide(n, FRONT + 0.2 * k), ease.io); person?.put(c.x - Math.sin(c.yaw) * 0.2, 0.02, c.z - Math.cos(c.yaw) * 0.2, c.yaw).sit(); this.card(n, g.first); await r.wait(0.25);
    this.sound('chair'); await r.move(0.65, (k) => { this.slide(n, FRONT + 0.2 - (FRONT + 0.17) * k); person?.put(c.x - Math.sin(c.yaw) * 0.2 * (1 - k), 0.02, c.z - Math.cos(c.yaw) * 0.2 * (1 - k)); }, ease.io); this.sound('pour'); await r.move(1.3, (k) => this.pour(n, k), ease.line);
  }
  /** Someone was already sitting here. */
  seated(n: number, g: CrawfordGuest) { this.who.set(n, g.id); this.slide(n, 0.03); this.pour(n, 1); this.card(n, g.first); }
  empty() { this.who.clear(); this.chairs.forEach((c) => { this.slide(c.n, FRONT); this.pour(c.n, 0); this.cards[c.n - 1]?.removeFromParent(); }); }
  /** Sits everybody down. photo: where the camera is, and they all look at it; anyone with their back to it turns round in their chair. */
  gather(cast: Cast, photo: THREE.Vector3 | null = null) { for (const [n, id] of this.who) { const p = cast.everyone.get(id), c = this.chair(n); if (!p) continue; p.into(this.place); p.put(c.x, 0.02, c.z, c.yaw).sit(); if (photo) { const a = Math.atan2(photo.x - c.x, photo.z - c.z) - c.yaw, off = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(off) > 1.85) p.yaw = c.yaw + Math.sign(off) * (Math.abs(off) - 1.85); p.look(photo.clone()); p.pose.smile = 1; } p.pose.still = !!photo; } }
  showRoof(on: boolean) { for (const k of ['ceiling', 'pendant', 'vent']) if (this.place.room.parts[k]) this.place.room.parts[k].visible = on; this.place.room.U.uShine.value = on ? 1 : 0.25; }
  /** The chair under a point of the picture, in −1…1. */
  pick(x: number, y: number): number | null { this.ray.setFromCamera(new THREE.Vector2(x, y), this.world.camera); let best: number | null = null, near = Infinity; const v = new THREE.Vector3(); this.boxes.forEach((b, i) => { if (this.ray.ray.intersectBox(b, v)) { const d = v.distanceToSquared(this.ray.ray.origin); if (d < near) { near = d; best = i + 1; } } }); return best; }
  mark(kind: 'held' | 'over', n: number | null) { const r = this.rings[kind]; r.visible = n !== null; if (n !== null) { const c = this.chair(n); r.position.set(c.x - Math.sin(c.yaw) * FRONT * 0.5, 0.028, c.z - Math.cos(c.yaw) * FRONT * 0.5); } }
  tick(dt: number) {
    this.t += dt; const m = (k: 'held' | 'over') => this.rings[k].material as THREE.MeshBasicMaterial; m('held').opacity = 0.82 + 0.14 * Math.sin(this.t * 3); m('over').opacity = 0.75;
    for (const [k, el] of this.marks) {   // kept clear of the wish above and the buttons below
      const q = new THREE.Vector3(...Table.SIDES[k]).project(this.world.camera), H = this.world.canvas.clientHeight, y = Math.max(98, Math.min(H - 88, (0.5 - q.y * 0.5) * H));
      el.style.transform = `translate(${((q.x * 0.5 + 0.5) * this.world.canvas.clientWidth).toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    }
    if (!this.labels.size || !this.place.group.visible) return; const cam = this.world.camera, W = this.world.canvas.clientWidth, H = this.world.canvas.clientHeight, v = new THREE.Vector3(), above = cam.position.y > 5;
    for (const [n, el] of this.labels) { const c = this.chair(n); v.set(c.x - Math.sin(c.yaw) * (above ? 0.1 : 0.12), above ? 0.5 : 1.02, c.z - Math.cos(c.yaw) * (above ? 0.1 : 0.12)); const d = v.distanceTo(cam.position); v.project(cam); const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; el.style.visibility = on ? 'visible' : 'hidden'; if (on) { el.style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((0.5 - v.y * 0.5) * H).toFixed(1)}px) translate(-50%, ${above ? '-50%' : '-100%'})`; el.style.zIndex = String(Math.round(1000 - d * 100)); } }
  }
  private static SIDES: Record<string, [number, number, number]> = { Window: [0, 0, -2.95], Fire: [-4.05, 0.4, -0.2], Painting: [0, 0.8, 2.75], Doors: [4.05, 0.4, -0.2], 'Air vent': [1.2, 0.4, -2.28] };
  dispose() { this.junk.forEach((j) => j.dispose()); }
}
