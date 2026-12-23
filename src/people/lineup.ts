import * as THREE from 'three';
import { roomUniforms } from '../voxel/material';
import { Figure } from './figure';
import { Puppet } from './puppet';
import { sculpt } from './sculpt';
import { people } from './samples';
const q = new URLSearchParams(location.search), W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setSize(W, H); gl.setPixelRatio(devicePixelRatio); document.getElementById('v')!.append(gl.domElement); gl.toneMapping = THREE.AgXToneMapping; gl.toneMappingExposure = 1.5;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0.012, 0.012, 0.014);
const R = roomUniforms(); { const s = new THREE.Scene(); s.background = new THREE.Color(0.05, 0.05, 0.055); const box = (x: number, y: number, z: number, w: number, h: number, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.93, k * 0.84), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; box(-4, 3, 4, 3, 3, 5); box(5, 1, 1, 1, 4, 3); box(0, 6, 0, 4, 4, 2.4); box(3, 2, -5, 1, 4, 5); const p = new THREE.PMREMGenerator(gl), t = p.fromScene(s, 0.02); R.uProbe.value = t.texture; R.uProbeLod.value = t.texture.mipmaps!.length - 1; }
const from = Number(q.get('from') ?? 0), n = Number(q.get('n') ?? people.length), group = new THREE.Group(); scene.add(group); const cam = new THREE.PerspectiveCamera(Number(q.get('fov') ?? 24), W / H, 0.05, 50), yaw = (Number(q.get('yaw') ?? 0) * Math.PI) / 180, face = q.has('face'), gap = face ? 0.3 : 0.75;
const y = Number(q.get('y') ?? (face ? 1.59 : 0.95)), z = Number(q.get('z') ?? (face ? 1.4 : 5)); cam.position.set(0, y + (face ? 0 : 0.15), z); cam.lookAt(0, y, 0);
const stats: unknown[] = []; for (let i = from; i < Math.min(people.length, from + n); i++) {
  await new Promise((r) => setTimeout(r));
  const t0 = performance.now(), s = sculpt(people[i], q.has('only') ? 'head' : undefined), t1 = performance.now();
  const L = [[-1, 2.3], [1, 0.2], [0, 0.1], [0, 1.9], [0, 0.35], [0, 0.6]]; const air = (U: Figure['U']) => U.uAir.value.forEach((v, k) => { const e = L[k % 6][1] * 0.5; v.set(e, e * 0.93, e * 0.85); });
  const f = new Figure(s, R, { far: q.has('far') }), m = f.object; m.position.x = (i - from - (Math.min(people.length - from, n) - 1) / 2) * gap; m.rotation.y = yaw; R.uShow.value = Number(q.get('show') ?? 0); if (face) m.position.y = 1.6 - s.live.eye[1]; air(f.U); if (!q.has('rest')) { const pup = new Puppet(s.bones, s.shape, s.manner, s.build, i * 7); m.updateMatrixWorld(); const ph = Number(q.get('ph') ?? 0) + (q.has('spread') ? i / 6 : 0); for (let k = 0; k < 20; k++) pup.update({ gait: (q.get('gait') ?? 'stand') as 'stand', stride: ph % 1, speed: 1, gaze: q.has('gaze') ? cam.position : null, talk: Number(q.get('talk') ?? 0), smile: Number(q.get('smile') ?? 0) }, m, 0.1, f.U); } group.add(m); stats.push({ ms: Math.round(t1 - t0), tris: Math.round(f.triangles), far: s.built.hulls[1].index.length / 3, blocks: s.built.count, bricks: s.built.bricks.length / 4, mb: ((s.built.blocks.byteLength + s.built.bricks.byteLength + s.built.index.byteLength) / 1e6).toFixed(2) });
}
gl.render(scene, cam); Object.assign(window, { __ready: true, __stats: stats });
