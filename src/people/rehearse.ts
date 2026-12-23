// The rehearsal room: the lineup's people doing things, so that movement can be looked at, one frame beside the next. Development only.
//   ?act=slam&strip=8          a gesture as a film strip, one person to a row        ?act=point&k=0.4   one moment of it
//   ?feel=angry&much=0.8       a feeling                 ?keep=applaud   something that goes on        ?hold=folder   something in their hands      ?bound   handcuffs
//   ?route=in&haste=1&strip=10 walking: in, turn, corner, short, back. Every frame follows them, and the floor's lines are half a metre apart
//   ?table=0.76  ?gait=sit  ?talk=1  ?gaze=1  ?from=0&to=3 (seconds shown)  ?view=face|bust|full  ?yaw=40  ?high=0.3 (camera)  ?pair (two people at a time)
import * as THREE from 'three';
import type { RoomUniforms } from '../voxel/material';
import type { Place } from '../voxel/place';
import type { World } from '../world';
import { Reel } from '../voxel/film';
import { Cast, type Person } from '../voxel/walkers';
import { Actor } from './actor';
import { GESTURES, naturally, type Doing, type Feeling, type Gesture, type Thing } from './acting';
import type { Figure } from './figure';
import { Laid } from './held';
import type { Person as Someone } from './sculpt';

const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) || d), has = (k: string) => q.has(k);
export async function rehearse(gl: THREE.WebGLRenderer, scene: THREE.Scene, R: RoomUniforms, all: { f: Figure; p: Someone }[], light: number[][]) {
  all.forEach((o) => o.f.object.removeFromParent()); const hall = new THREE.Group(); scene.add(hall); const shot = has('shot'); if (shot) for (const n of ['bar', 'tags']) document.getElementById(n)!.style.display = 'none';
  const lines = document.createElement('canvas'); lines.width = lines.height = 128; { const g = lines.getContext('2d')!; g.fillStyle = '#33343a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#4a4c55'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); } const map = new THREE.CanvasTexture(lines); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(40, 40); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map })); hall.add(floor);
  const place = { kind: 'room', stale: false, group: hall, room: { U: R, head: { groups: [] }, lightAt: (_: THREE.Vector3, out: THREE.Vector3[]) => out.forEach((v, i) => { const e = light[i][1] * 0.5; v.set(e, e * 0.93, e * 0.85); }) } } as unknown as Place;
  const cast = new Cast<{ id: string; n: number }>(null as unknown as World, async (w) => new Actor(all[w.n].f.s, place, all[w.n].p.seed)); cast.lively = true; const pair = has('pair'), gap = num('gap', 4), who = all.map((_, i) => cast.person({ id: `${i}`, n: i }, place)); await Promise.all(who.map((p) => p.dressed)); (cast.shades as unknown as { make(): void }).make();
  const table = q.has('table') ? num('table', 0.76) : 0, route = q.get('route'), acts = q.get('act')?.split(',') as Gesture[] | undefined, act = acts?.[0], pick = (k: string, i: number) => { const v = q.get(k)!.split(','); return v[i % v.length]; }, home = (i: number): [number, number] => (pair ? [(Math.floor(i / 2) - (all.length / 2 - 1) / 2) * gap + (i % 2 ? 0.25 : -0.25) * num('apart', 1), 0] : [(i - (all.length - 1) / 2) * gap, 0]);
  if (table) who.forEach((_, i) => { if (pair && i % 2) return; const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.7), new THREE.MeshBasicMaterial({ color: 0x3d2c22 })); m.position.set(home(i)[0] + (pair ? 0.4 : 0), table - 0.025, 0.31 + 0.35); hall.add(m); });
  const reel = new Reel(), eye = (i: number) => new THREE.Vector3(home(i)[0] + num('gx', 0), num('gy', 1.45), num('gz', 3)); type P = Person<{ id: string; n: number }>;
  const set = (p: P, i: number) => { const [x, z] = home(i); p.put(x, 0, z, pair ? (i % 2 ? -1 : 1) * num('facing', 90) * (Math.PI / 180) : 0); p.pose.gait = q.get('gait') === 'sit' ? 'sit' : 'stand'; if (table) p.table(table); if (q.get('gaze') !== '0') p.look(eye(i)); if (has('bound')) p.bind(); if (has('hold')) p.hold((pick('hold', i) || null) as Thing); p.pose.talk = num('talk', 0); p.pose.smile = num('smile', 0); p.pose.still = shot && (has('k') || !has('strip')); };
  const feel = (p: P, i: number) => { if (has('feel')) p.feel(pick('feel', i) as Feeling, num('much', 1)); }, other = (i: number) => (pair ? who[i % 2 ? i - 1 : i + 1] : null);
  const ROUTES: Record<string, (p: P, x: number) => Promise<void>> = {
    in: (p, x) => (p.put(x, 0, -2.6, 0), p.walk(reel, [[x, 0, 0]], { haste: num('haste', 0) })), turn: (p, x) => (p.put(x, 0, 0, Math.PI), p.face(reel, 0, 0.7)), corner: (p, x) => (p.put(x, 0, -1.8, 0), p.walk(reel, [[x, 0, -0.6], [x + 1, 0, 0]], { haste: num('haste', 0), to: 0 })), short: (p, x) => p.walk(reel, [[x + 0.45, 0, 0.1]], { to: 0 }), back: (p, x) => (p.put(x, 0, 0, 0), p.walk(reel, [[x, 0, -2.6]], { haste: num('haste', 0) })),
  };
  let now = 0; const DT = 1 / 40, run = async (t: number) => { while (now < t - 1e-6) { reel.tick(DT); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); cast.tick(DT); now += DT; } };
  who.forEach(set); if (!has('sudden')) who.forEach(feel); if (!has('late') && has('keep') && q.get('keep') !== 'embrace') who.forEach((p, i) => p.keep((pick('keep', i) || null) as Doing, other(i))); await run(3); if (has('sudden')) who.forEach(feel); if (has('late')) who.forEach((p, i) => p.keep(pick('keep', i) as Doing, other(i)));
  if (q.get('keep') === 'embrace') who.forEach((p, i) => { if (i % 2 === 0) void p.embrace(reel, who[i + 1]); });
  const long = act ? Math.max(...acts!.slice(0, who.length).map(naturally)) : num('to', 3), start = now, begin = () => { if (act) who.forEach((p, i) => void p.do(reel, acts![i % acts!.length], { moment: (m) => { if (acts![i % acts!.length] === 'hand-over' && m && table && pick('hold', i)) { const l = new Laid(pick('hold', i) as Thing, place, m); void l.fall(reel, [p.at.x - 0.12, table, p.at.z + 0.62], 0.2); } }, seconds: has('own') ? undefined : long, hand: (q.get('hand') as 'left') ?? undefined })); if (route) who.forEach((p, i) => void ROUTES[route](p, home(i)[0])); };
  if (!shot) { document.getElementById('bar')!.hidden = true; const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60); let last = performance.now(), again = 0, n = 0; const loop = (t: number) => { const dt = Math.min(0.1, (t - last) / 1000); last = t; reel.tick(dt); cast.tick(dt); again -= dt; if (again <= 0) { if (act === ('all' as Gesture)) who.forEach((p) => void p.do(reel, GESTURES[n % GESTURES.length])); else begin(); n++; again = long + 1.4; } cam.aspect = innerWidth / innerHeight; cam.position.set(Math.sin(num('yaw', 20) * Math.PI / 180) * 7, 1.6, Math.cos(num('yaw', 20) * Math.PI / 180) * 7); cam.lookAt(0, 0.95, 0); cam.updateProjectionMatrix(); gl.setSize(innerWidth, innerHeight); gl.render(scene, cam); requestAnimationFrame(loop); }; requestAnimationFrame(loop); Object.assign(window, { __ready: true, __cast: cast }); return; }

  // A picture: every row is one person (or one pair), every column a moment
  const strip = num('strip', 1), rows = pair ? who.length / 2 : who.length, one = has('k') || strip <= 1, W = innerWidth, H = innerHeight, cols = one ? rows : strip, lin = one ? 1 : rows, w = W / cols, h = H / lin, from = num('from', 0), to = num('to', long), view = q.get('view') ?? 'full', mid = { face: 0, bust: 1.32, full: 0.92 }[view]!, tall = num('tall', { face: 0.4, bust: 1.05, full: 2.05 }[view]!), turn = num('yaw', 25) * (Math.PI / 180); begin(); gl.setSize(W, H); gl.setScissorTest(true);
  for (let c = 0; c < (one ? 1 : strip); c++) {
    const t = one ? (has('k') ? num('k', 0.5) * long : num('to', 0)) : from + ((to - from) * c) / (strip - 1); await run(start + t + 2 * DT);
    for (let r = 0; r < rows; r++) {
      const mine = pair ? [who[r * 2], who[r * 2 + 1]] : [who[r]], p = mine[0], x = (one ? r : c) * w, y = H - ((one ? 0 : r) + 1) * h, head = p.body!.where!('head'), low = has('low') ? 0.52 : 0, at = pair ? mine[0].at.clone().add(mine[1].at).multiplyScalar(0.5) : p.at.clone(), look = view === 'face' ? new THREE.Vector3(at.x, head.y + 0.035, at.z) : new THREE.Vector3(at.x, num('mid', mid) - low, at.z); if (has('still')) look.set(home(r)[0], look.y, -1);
      who.forEach((o) => { o.body!.object.visible = mine.includes(o); }); const cam = new THREE.PerspectiveCamera(20, w / h, 0.05, 60), far = tall / 2 / Math.tan((10 * Math.PI) / 180); cam.position.set(look.x + Math.sin(turn) * far, look.y + num('high', view === 'full' ? 0.5 : 0.08), look.z + Math.cos(turn) * far); cam.lookAt(look); gl.setViewport(x, y, w, h); gl.setScissor(x, y, w, h); gl.render(scene, cam);
    }
  }
  Object.assign(window, { __ready: true, __cast: cast, __stats: [], __ms: 0 });
}
