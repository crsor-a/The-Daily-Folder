// The lineup (/people.html, development only): a whole party side by side, from descriptions or from thin air.
//   ?seed=friday      ten random people; the same seed is always the same ten
//   ?w=man, 60s, tall|woman, huge emerald fur      people from descriptions
//   ?crowd=45      a gallery full of people (rehearse.ts)
//   ?set=lake&cold=0.9&wet=1  dressed for the weather
//   ?set=court         strangers from a named set (sets.ts); works with w= too
//   ?day=default      today's Crawford party (any file in public/days)
// Scripts add `shot` for one still picture. See the bottom of the file for everything else they can ask for.
import * as THREE from 'three';
import { roomUniforms } from '../voxel/material';
import type { Pose } from '../voxel/walkers';
import { Figure } from './figure';
import { Puppet } from './puppet';
import type { Person } from './sculpt';
import { alike, ALIKE, mark, party, style } from './stylist';
import type { SetName } from './sets';
import { commission } from './studio';

const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d), shot = q.has('shot'), W = () => innerWidth, H = () => innerHeight - (shot ? 0 : 74), $ = (id: string) => document.getElementById(id)!;
const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true }); gl.setPixelRatio(devicePixelRatio); $('v').append(gl.domElement); gl.toneMapping = THREE.AgXToneMapping; gl.toneMappingExposure = 1.5; const scene = new THREE.Scene(), R = roomUniforms();
{ const s = new THREE.Scene(); s.background = new THREE.Color(0.05, 0.05, 0.055); const box = (x: number, y: number, z: number, w: number, h: number, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.93, k * 0.84), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; box(-4, 3, 4, 3, 3, 5); box(5, 1, 1, 1, 4, 3); box(0, 6, 0, 4, 4, 2.4); box(3, 2, -5, 1, 4, 5); const t = new THREE.PMREMGenerator(gl).fromScene(s, 0.02); R.uProbe.value = t.texture; R.uProbeLod.value = t.texture.mipmaps!.length - 1; }

const n = num('n', 10), from = num('from', 0), face = q.has('face'), view = { yaw: num('yaw', 0), black: q.has('black'), gait: (q.get('gait') ?? 'stand') as Pose['gait'], face, smile: num('smile', 0) };
const set = (q.get('set') ?? undefined) as SetName | undefined, cold = q.has('cold') ? Number(q.get('cold')) : undefined, wet = q.has('wet') ? Number(q.get('wet')) : undefined;
async function guests(): Promise<{ p: Person; name: string }[]> {
  const w = q.get('w'), day = q.get('day'); if (day) { const f = await (await fetch(`./days/${day}.json`)).json(), g = f.games.crawford.guests as { id: string; first: string; last: string; look?: string }[]; return party(g.map((x) => ({ id: `crawford-${x.id}-${x.last}`, words: x.look }))).map((p, i) => ({ p, name: g[i].first })); }
  if (w) { const v = w.split('|'); return (v.length > 1 ? party(v.map((words, i) => ({ id: `${q.get('seed') ?? ''}${i}`, words })), { set, cold, wet }) : v.map((x) => style(q.get('seed') ?? '0', x, { set, cold, wet }))).map((p, i) => ({ p, name: v[i] })); }
  const seed = q.get('seed') ?? new Date().toDateString(); return party(Array.from({ length: from + n }, (_, i) => ({ id: `${seed}-${i}` })), { set, cold, wet }).map((p, i) => ({ p, name: `${i}` }));
}
if (q.has('crowd')) { const { gallery } = await import('./rehearse'); await gallery(gl, scene, R); await new Promise(() => {}); }
interface One { f: Figure; pup: Puppet; p: Person; name: string; at: THREE.Vector3; tag: HTMLElement; still: number }
const all: One[] = [], light = [[-1, 2.3], [1, 0.2], [0, 0.1], [0, 1.9], [0, 0.35], [0, 0.6]], cam = new THREE.PerspectiveCamera(num('fov', 14), 1, 0.05, 80), group = new THREE.Group(); scene.add(group);
const say = (p: Person) => { const o = p.outfit, up = o.coat ?? o.cape ?? o.dress ?? o.jacket ?? o.jumper ?? o.shirt; return `${Math.round(p.shape.age)}, ${p.shape.height.toFixed(2)} m, ${up?.fabric ?? ''} ${o.coat ? 'coat' : o.cape ? 'cape' : o.dress ? 'dress' : o.jacket ? 'jacket' : 'top'}, ${p.hair.cut}`; };
function place() {
  const rows = num('rows', view.face ? Math.ceil(all.length / 5) : all.length > 6 ? 2 : 1), cols = Math.ceil(all.length / rows), gx = num('gap', view.face ? 0.36 : 0.92), gy = view.face ? 0.42 : 2.24; all.forEach((o, i) => { const r = Math.floor(i / cols), c = i % cols, w = Math.min(cols, all.length - r * cols); o.at.set((c - (w - 1) / 2) * gx, view.face ? 0 : (rows - 1 - r) * gy, 0); });
  const mid = q.has('y') ? num('y', 1) : view.face ? 1.6 + ((rows - 1) * gy) / 2 : ((rows - 1) * gy) / 2 + 0.98, high = view.face ? rows * gy : rows * gy + 0.1, wide = cols * gx + 0.1; cam.aspect = W() / H(); const t = Math.tan((cam.fov * Math.PI) / 360), z = q.has('z') ? num('z', 5) : Math.max(high / 2 / t, wide / 2 / t / cam.aspect); cam.position.set(num('x', 0), mid + 0.05, z); cam.lookAt(num('x', 0), mid, 0); cam.updateProjectionMatrix(); gl.setSize(W(), H()); gl.domElement.style.filter = view.black ? 'brightness(0)' : ''; document.body.style.background = view.black ? '#e9e6df' : '';
}
function pose(o: One, dt: number, ph: number) { const m = o.f.object; m.position.copy(o.at); m.rotation.y = (view.yaw * Math.PI) / 180; m.updateMatrixWorld(); o.pup.update({ gait: view.gait, stride: ph % 1, speed: 1, gaze: q.has('gaze') || view.face ? (view.face ? new THREE.Vector3(o.at.x, o.f.s.live.eye[1], 1.75) : cam.position) : null, talk: num('talk', 0), smile: view.smile }, m, dt, o.f.U); }
/** Faces get a picture each, so nobody's shoulders are in the way. */
function draw() {
  if (!view.face) { gl.setScissorTest(false); gl.setViewport(0, 0, W(), H()); gl.render(scene, cam); return; } const cols = Math.min(num('cols', 5), all.length), rows = Math.ceil(all.length / cols), w = W() / cols, h = H() / rows; gl.setScissorTest(true); all.forEach((o) => (o.f.object.visible = false));
  all.forEach((o, i) => { const x = (i % cols) * w, y = H() - (Math.floor(i / cols) + 1) * h, e = o.f.s.live.eye[1] + num('dy', -0.045); gl.setViewport(x, y, w, h); gl.setScissor(x, y, w, h); cam.fov = num('fov', 14); cam.aspect = w / h; cam.position.set(o.at.x, e + 0.03, num('z', 1.75)); cam.lookAt(o.at.x, e, 0); cam.updateProjectionMatrix(); o.f.object.visible = true; gl.render(scene, cam); o.f.object.visible = false; o.tag.style.transform = `translate(${(x + w / 2).toFixed(0)}px, ${(H() - y - 34).toFixed(0)}px) translate(-50%, 0)`; }); all.forEach((o) => (o.f.object.visible = true));
}
const stats: unknown[] = [], list = (await guests()).slice(from, from + n), marks = list.map((x) => mark(x.p)); let left = list.length; const t0 = performance.now();
{ let worst = 0, who = ''; marks.forEach((a, i) => marks.slice(0, i).forEach((b, j) => { const k = alike(a, b); if (k > worst) { worst = k; who = `${list[i].name} and ${list[j].name}`; } })); $('likeness').textContent = `Most alike: ${who} (${Math.round(worst * 100)}%, ${worst > ALIKE ? 'too close' : 'fine'})`; }
await Promise.all(list.map(async ({ p, name }, i) => {
  const s = await commission(p, { only: q.has('only') ? 'head' : undefined }), f = new Figure(s, R, { far: q.has('far') }), tag = document.createElement('div'); tag.className = 'tag'; tag.innerHTML = `<b></b><span></span>`; tag.children[0].textContent = name; tag.children[1].textContent = say(p); $('tags').append(tag); f.U.uAir.value.forEach((v, k) => { const e = light[k % 6][1] * 0.5; v.set(e, e * 0.93, e * 0.85); });
  all[i] = { f, pup: new Puppet(s.bones, s.shape, s.manner, s.build, p.seed), p, name, at: new THREE.Vector3(), tag, still: i }; group.add(f.object); left--; stats[i] = { tris: Math.round(f.triangles), far: s.built.hulls[1].index.length / 3, blocks: s.built.count, mb: +((s.built.blocks.byteLength + s.built.bricks.byteLength + s.built.index.byteLength) / 1e6).toFixed(2), paints: s.paints.length }; if (!shot) { $('note').textContent = left ? `Sculpting: ${left} to go` : `${list.length} people in ${((performance.now() - t0) / 1000).toFixed(1)} s`; }
}));
const tags = () => { if (view.face) return; const v = new THREE.Vector3(); for (const o of all) { v.copy(o.at).setY(o.at.y - 0.03).project(cam); o.tag.style.transform = `translate(${((v.x * 0.5 + 0.5) * W()).toFixed(0)}px, ${((0.5 - v.y * 0.5) * H()).toFixed(0)}px) translate(-50%, 0)`; } };
if (['feel', 'act', 'hold', 'also', 'rod', 'keep', 'bound', 'haste', 'route', 'strip', 'lively'].some((k) => q.has(k))) { const { rehearse } = await import('./rehearse'); await rehearse(gl, scene, R, all, light); await new Promise(() => {}); }
R.uShow.value = num('show', 0); place(); if (q.has('names') || !shot) tags(); else $('tags').hidden = true;
if (shot) { $('bar').hidden = true; const ph = num('ph', 0); all.forEach((o, i) => { if (!q.has('rest')) for (let k = 0; k < 20; k++) pose(o, 0.1, ph + (q.has('spread') ? i / all.length : 0)); else o.f.object.position.copy(o.at); o.f.U.uFace.value[6].z = o.f.U.uFace.value[6].w = q.has('blink') ? num('blink', 0) : Math.max(o.f.U.uFace.value[6].z, 0.9); }); draw(); Object.assign(window, { __ready: true, __stats: stats, __ms: performance.now() - t0 }); }
else {
  const on = (id: string, f: () => void) => $(id).addEventListener('click', () => { f(); place(); }); on('black', () => { view.black = !view.black; }); on('faces', () => { view.face = !view.face; }); on('walk', () => { view.gait = view.gait === 'walk' ? 'stand' : 'walk'; }); on('sit', () => { view.gait = view.gait === 'sit' ? 'stand' : 'sit'; }); on('smile', () => { view.smile = 1 - view.smile; }); $('turn').addEventListener('input', (e) => { view.yaw = Number((e.target as HTMLInputElement).value); });
  $('new').addEventListener('click', () => { location.search = `?seed=${Math.random().toString(36).slice(2, 8)}`; }); ($('words') as HTMLInputElement).value = q.get('w') ?? ''; $('form').addEventListener('submit', (e) => { e.preventDefault(); const w = ($('words') as HTMLInputElement).value.trim(); try { w.split('|').forEach((x) => style('0', x)); location.search = `?w=${encodeURIComponent(w)}`; } catch (x) { $('note').textContent = (x as Error).message; } });
  let t = performance.now(), walked = 0; addEventListener('resize', place); const loop = (now: number) => { const dt = Math.min(0.1, (now - t) / 1000); t = now; walked += dt * 1.25; for (const o of all) pose(o, dt, (walked * o.p.manner.pace) / o.pup.step); tags(); draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); Object.assign(window, { __ready: true });
}
