// Screens: tablets, laptops, televisions, papers. The screen is ordinary HTML laid exactly over its place in the picture, whatever the camera does, so it stays sharp, clickable and readable aloud.
import * as THREE from 'three';
import type { Screen } from './load';
import type { Shot } from './film';

const R = Math.PI / 180;
/** The way a screen's right, top and face point. */
function axes(s: Screen) { const a = s.tilt * R, y = new THREE.Vector3(0, 1, 0), t = s.turn * R; return { right: new THREE.Vector3(1, 0, 0).applyAxisAngle(y, t), up: new THREE.Vector3(0, Math.sin(a), -Math.cos(a)).applyAxisAngle(y, t), out: new THREE.Vector3(0, Math.cos(a), Math.sin(a)).applyAxisAngle(y, t) }; }

/** Lays an element over a screen. Call every frame. inset: the bezel, in metres. lift: how far the glass stands off. Give the element a fixed size in CSS, `position: absolute; left: 0; top: 0; transform-origin: 0 0`. */
export function layOver(el: HTMLElement, s: Screen, cam: THREE.PerspectiveCamera, canvas: HTMLElement, show = true, inset = 0, lift = 0.001) {
  el.style.visibility = show ? 'visible' : 'hidden'; if (!show) return; const { right, up, out } = axes(s), W = el.offsetWidth, H = el.offsetHeight, cw = canvas.clientWidth, ch = canvas.clientHeight, x = s.size[0] / 2 - inset, y = s.size[1] / 2 - inset; if (!W || !cw) return; const pts: [number, number][] = [];
  if (out.dot(cam.position.clone().sub(new THREE.Vector3(...(s.at as [number, number, number])))) <= 0) { el.style.visibility = 'hidden'; return; }   // seen from behind
  for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const p = new THREE.Vector3(...(s.at as [number, number, number])).addScaledVector(right, u * x).addScaledVector(up, v * y).addScaledVector(out, lift).project(cam); if (p.z > 1) { el.style.visibility = 'hidden'; return; } pts.push([(p.x * 0.5 + 0.5) * cw, (0.5 - p.y * 0.5) * ch]); }
  // The flat-to-perspective transform that takes the page's corners to those four points
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = pts, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, det = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / det, h = (dx1 * dy3 - dx3 * dy1) / det;
  const m = [(x1 - x0 + g * x1) / W, (y1 - y0 + g * y1) / W, 0, g / W, (x3 - x0 + h * x3) / H, (y3 - y0 + h * y3) / H, 0, h / H, 0, 0, 1, 0, x0, y0, 0, 1]; el.style.transform = `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`;
}
/** A camera square on to a screen, close enough to read it in a window of this shape, and perfectly still. fill: how much of the window it takes up, across and down. */
export function readShot(s: Screen, aspect: number, fov = 40, fill: [number, number] = [0.94, 0.9]): Shot {
  const { up, out } = axes(s), c = new THREE.Vector3(...(s.at as [number, number, number])), need = Math.max(s.size[1] / fill[1], s.size[0] / fill[0] / aspect), p = c.clone().addScaledVector(out, need / 2 / Math.tan((fov / 2) * R)); return { p, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, c, up)), fov, wide: 0, sway: 0 };
}
/** Floats a label over a point in the scene. Call every frame. Returns whether it can be seen. */
export function floatOver(el: HTMLElement, at: THREE.Vector3, cam: THREE.PerspectiveCamera, canvas: HTMLElement, anchor = '-50%, -100%'): boolean {
  const v = at.clone().project(cam), on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; el.style.visibility = on ? 'visible' : 'hidden'; if (on) { el.style.transform = `translate(${((v.x * 0.5 + 0.5) * canvas.clientWidth).toFixed(1)}px, ${((0.5 - v.y * 0.5) * canvas.clientHeight).toFixed(1)}px) translate(${anchor})`; el.style.zIndex = String(Math.round(1000 - at.distanceTo(cam.position) * 100)); } return on;
}
