// A lightning strike: a branching bolt, the cloud lit from inside, the whole landscape lit from its direction with real
// shadows, and thunder that arrives late because sound is slow. Never more than three gentle pulses a second.
import * as THREE from 'three';
import type { Uniforms } from './pass';

export interface Strike { at: number; bearing: number; km: number; pulses: number[]; heard: boolean; bolt: boolean }

export class Lightning {
  readonly bolt: THREE.Mesh;
  /** 0–1 right now, after pulses and fade. */
  level = 0; current: Strike | null = null;
  private next = -1; private geo = new THREE.BufferGeometry(); private u: Uniforms;
  constructor(U: Uniforms, private rand: () => number, private thunder: (km: number, bearing: number) => void) {
    this.u = { ...U, uGlow2: { value: 0 } };
    const mat = new THREE.RawShaderMaterial({
      name: 'bolt', glslVersion: THREE.GLSL3, uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'precision highp float; in vec3 position; in vec3 to; in vec2 side; uniform mat4 uViewM, uProj; uniform vec2 uRes; out float x; out float w; void main() { vec4 a = uProj * uViewM * vec4(position, 1.), b = uProj * uViewM * vec4(to, 1.); vec2 d = normalize((b.xy / b.w - a.xy / a.w) * uRes + 1e-5); x = side.x; w = side.y; float px = 2.2 + 5. * w; a.xy += vec2(-d.y, d.x) * x * px * 2. / uRes * a.w; gl_Position = a.w > 0. ? a : vec4(2., 2., 2., 1.); gl_Position.z = min(gl_Position.z, gl_Position.w * .99999); }',
      fragmentShader: 'precision highp float; in float x; in float w; out vec4 o; uniform float uGlow2; void main() { float c = smoothstep(.35, 0., abs(x)) + .16 * exp(-abs(x) * 3.5); o = vec4(vec3(.8, .87, 1.) * c * uGlow2 * w, 1.); }',
    });
    this.bolt = new THREE.Mesh(this.geo, mat); this.bolt.frustumCulled = false; this.bolt.renderOrder = 940; this.bolt.visible = false; this.bolt.userData.weather = { shelter: false };
  }
  /** Makes one happen now. bearing in degrees clockwise from the scene's −z. */
  strike(t: number, km = 1 + this.rand() * 5, bearing = this.rand() * 360) {
    const pulses = [0]; let p = 0; const n = this.rand() < 0.35 ? 1 : 2; for (let i = 0; i < n; i++) pulses.push(p += 0.34 + this.rand() * 0.14);
    this.current = { at: t, bearing, km, pulses, heard: false, bolt: this.rand() < 0.75 }; this.build(km, bearing);
  }
  private build(km: number, bearing: number) {
    const a = (bearing * Math.PI) / 180, base = this.u.uCloud.value.x * 1000 * 1.05, c = new THREE.Vector3(Math.sin(a) * km * 1000, 0, -Math.cos(a) * km * 1000).add(new THREE.Vector3(this.u.uCamPos.value.x, 0, this.u.uCamPos.value.z));
    const pos: number[] = [], to: number[] = [], side: number[] = [], idx: number[] = []; const r = this.rand;
    const run = (from: THREE.Vector3, end: THREE.Vector3, w: number, depth: number) => {
      let pts = [from, end]; let sway = from.distanceTo(end) * 0.16;
      for (let k = 0; k < (depth ? 4 : 6); k++) { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const m = pts[i - 1].clone().lerp(pts[i], 0.35 + r() * 0.3); m.x += (r() - 0.5) * sway; m.z += (r() - 0.5) * sway; m.y += (r() - 0.5) * sway * 0.4; out.push(m, pts[i]); } pts = out; sway *= 0.56; }
      for (let i = 0; i + 1 < pts.length; i++) { const b = pos.length / 3, k = w * (depth ? 1 - i / pts.length : 1); for (const [p, q] of [[pts[i], pts[i + 1]], [pts[i + 1], pts[i + 1].clone().multiplyScalar(2).sub(pts[i])]]) for (const s of [-1, 1]) { pos.push(p.x, p.y, p.z); to.push(q.x, q.y, q.z); side.push(s, k); } idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        if (depth < 2 && i > 3 && r() < (depth ? 0.05 : 0.085)) { const d = pts[i + 1].clone().sub(pts[i]).normalize(), len = base * (0.12 + r() * 0.24) / (depth + 1); run(pts[i], pts[i].clone().add(new THREE.Vector3(d.x + (r() - 0.5) * 1.7, -0.55 - r() * 0.4, d.z + (r() - 0.5) * 1.7).multiplyScalar(len)), w * 0.42, depth + 1); } }
    };
    run(new THREE.Vector3(c.x + (r() - 0.5) * base * 0.6, base, c.z + (r() - 0.5) * base * 0.6), c, 1, 0);
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.geo.setAttribute('to', new THREE.Float32BufferAttribute(to, 3)); this.geo.setAttribute('side', new THREE.Float32BufferAttribute(side, 2)); this.geo.setIndex(idx);
  }
  tick(t: number, perMinute: number, gentle: boolean) {
    if (perMinute > 0.05) { if (this.next < 0) this.next = t + 3 + this.rand() * 5; if (t > this.next) { this.strike(t); this.next = t + (60 / perMinute) * (0.35 + this.rand() * 1.3); } } else this.next = -1;
    const s = this.current; this.level = 0; let bolt = 0;
    if (s) {
      const x = t - s.at;
      if (gentle) this.level = x < 0.25 ? x * 1.6 : 0.4 * Math.exp(-(x - 0.25) * 2.4);      // one slow swell, no flicker
      else for (const [i, p] of s.pulses.entries()) if (x >= p) { const k = Math.exp(-(x - p) * (i === s.pulses.length - 1 ? 5.5 : 9)) * (i ? 0.65 : 1); this.level = Math.max(this.level, k); bolt = Math.max(bolt, Math.exp(-(x - p) * 7) * (i ? 0.8 : 1)); }
      if (!s.heard && x > s.km / 0.343) { s.heard = true; this.thunder(s.km, s.bearing); }
      if (x > 1.6 && s.heard) { this.current = null; this.level = 0; }
    }
    this.bolt.visible = !!s && s.bolt && bolt > 0.02 && !gentle; this.u.uGlow2.value = bolt * 9 * Math.min(1, 2.4 / Math.max(1, s?.km ?? 1) + 0.3);
  }
  dispose() { this.geo.dispose(); (this.bolt.material as THREE.Material).dispose(); }
}
