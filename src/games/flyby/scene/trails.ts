// Smoke and contrails, hanging in the air after the aeroplanes have gone. Airfield (planes.ts) lays and ages them; nothing here needs calling by a game.
//
//   const lot = trails.lay([{ from: 0, to: 20, at: (t, p) => p.set(…), size: 1, kind: SMOKE }, …]);  lot.now = seconds;     // `now` runs on by itself in tick() once you stop setting it
//
// A trail is one soft ribbon that always faces you. Every point of it remembers when it was let go, and the graphics card does the rest: it hasn't happened yet, so it isn't drawn; or it's this old, so it has blown this far,
// spread this wide and thinned this much. So forty trails are one draw and nothing is worked out per frame. Each is lit as the round, see-through thing it stands for, brightest where the low sun shines through its edge.
import * as THREE from 'three';
import type { World } from '../../../world';

export const SMOKE = 0, SOOT = 1, VAPOUR = 2;
export interface Trail { /** Seconds: when it starts and stops being let go. */ from: number; to: number; /** Where it leaves the aeroplane at each moment. */ at(t: number, to: THREE.Vector3): unknown; /** 1 is an ordinary amount. */ size: number; kind: number }
/** How long a trail hangs there, in seconds, before the last of it has thinned away. */
export const HANGS = [75, 60, 110];
const smooth = (k: number) => k * k * (3 - 2 * k);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Moments to put a corner of the ribbon at: close together near the start, where it's nearest you, then further apart. No graphics, so a test can count them. */
export function moments(q: Trail, near: THREE.Vector3): number[] {
  const out = [q.from], p = new THREE.Vector3(), b = new THREE.Vector3(); let t = q.from; while (t < q.to && out.length < 110) { q.at(t, p); q.at(t + 0.02, b); const v = Math.max(5, p.distanceTo(b) / 0.02), far = p.distanceTo(near); t = Math.min(q.to, t + clamp((6 + far * 0.04) / v, 0.03, 0.42)); out.push(t); } return out;
}

export class Lot {
  /** Seconds since these trails began. */ now = 0; readonly mesh: THREE.Mesh; readonly end: number; private u: Record<string, { value: any }>;
  constructor(world: World, list: Trail[], near: THREE.Vector3, wind: { x: number; z: number }) {
    const P: number[] = [], D: number[] = [], A: number[] = [], B: number[] = [], I: number[] = [], p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); let end = 0;
    list.forEach((q, n) => { let far = 0; const T = moments(q, near); end = Math.max(end, q.to + HANGS[q.kind]); T.forEach((t, i) => { q.at(t, p); if (i) far += p.distanceTo(a); a.copy(p); q.at(t + 0.05, b); b.sub(p).normalize(); const edge = Math.min(1, i / 3) * smooth(clamp((q.to - t) / Math.max(1.5, (q.to - q.from - 9) * 0.5))); for (const e of [-1, 1]) { P.push(p.x, p.y, p.z); D.push(b.x, b.y, b.z, far); A.push(e, t, q.kind, q.size); B.push(n * 7.31 + 0.5, edge); } if (i) { const j = P.length / 3; I.push(j - 4, j - 3, j - 2, j - 3, j - 1, j - 2); } }); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('tWay', new THREE.Float32BufferAttribute(D, 4)); g.setAttribute('tIs', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('tOwn', new THREE.Float32BufferAttribute(B, 2)); g.setIndex(I); this.end = end;
    this.u = { uNow: { value: 0 }, uBlow: { value: new THREE.Vector2(wind.x, wind.z) }, uTall: { value: 700 }, uLeave: { value: 1 } };
    this.mesh = new THREE.Mesh(g, world.shader({
      name: 'smoke and contrails', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true, uniforms: this.u,
      vertex: /* glsl */`in vec4 tWay, tIs; in vec2 tOwn; uniform float uNow, uTall; uniform vec2 uBlow; out vec3 vP, vSide, vTo; out vec4 vT; out vec4 vR; flat out float vKind;
        // Blown along, stirred about by the air, and rising a little while it's warm
        vec3 stray(float far, float n, float age, bool ice) { float s = min(age, 30.); vec3 k = vec3(sin(far * .021 + n) + .6 * sin(far * .041 + n * 2.3 + age * .05), sin(far * .027 + n * 1.7) + .5 * sin(far * .045 + n + age * .04), cos(far * .024 + n * 2.9)) * (ice ? .035 : .13) * s * smoothstep(0., 6., age); k.xz += uBlow * age; k.y += (ice ? -.03 : .10) * s; return k; }
        void main() { float age = max(uNow - tIs.y, 0.), far = tWay.w, n = tOwn.x; vKind = tIs.z; bool ice = tIs.z > 1.5; vec3 off = stray(far, n, age, ice), p = position + off, along = normalize(tWay.xyz * 24. + stray(far + 24., n, age, ice) - off);
          float r = (ice ? .22 + .26 * sqrt(age) : .34 + 1.15 * sqrt(age) + .03 * age) * tIs.w; vec3 to = cameraPosition - p; float t = length(to), px = 2. * t / (projectionMatrix[1][1] * uTall), wide = max(min(r, t * .11), px * .9); to /= max(t, 1e-3);
          vec3 S = cross(along, to); float l = length(S); S = l > 1e-3 ? S / l : vec3(1., 0., 0.); vP = p + S * tIs.x * wide; vSide = S; vTo = to; vT = vec4(tIs.x, far, uNow - tIs.y, r); vR = vec4(tOwn.y * mix(1., smoothstep(.04, .22, l), smoothstep(3., 14., age)), r / wide * min(1. / max(l, .3), 3.), t, l); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragment: /* glsl */`in vec3 vP, vSide, vTo; in vec4 vT; in vec4 vR; flat in float vKind; uniform float uLeave;
        void main() { float age = vT.z, v = vT.x, r = vT.w, s = vT.y + v * v * r * .7; if (age <= 0.) discard; bool ice = vKind > 1.5, soot = vKind > .5 && !ice;
          // Puffs: big ones that shape its edges, small ones that fray them. Their size is fixed in the air, so they don't swim
          float old = smoothstep(0., 9., age), y = v * r, small = smoothstep(9., 2.5, r) * smoothstep(.25, .8, vR.w), mid = smoothstep(22., 8., r) * smoothstep(.2, .75, vR.w), a1 = mix(.5, vn(vec2(s * .06, y * .075 + age * .02 + 7.)), smoothstep(.1, .65, vR.w)), a2 = mix(.5, vn(vec2(s * .17 - y * .06, y * .19 - age * .03)), mid), a3 = mix(.5, vn(vec2(s * .52, y * .55 + age * .06)), small), n = a1 * .5 + a2 * .32 + a3 * .18, w = v + (mix(a1, a2, mid) - .5) * .8 * old * (1. - v * v);
          float edge = max(1. - w * w, 0.), body = sqrt(edge) * smoothstep(1., .82, abs(v)), puff = mix(1., smoothstep(.27, .68, n) * 1.8, ice ? .45 * old : .5 + .5 * old), life = ice ? smoothstep(110., 40., age) : soot ? smoothstep(60., 14., age) : smoothstep(75., 20., age);
          float thick = (ice ? .62 : soot ? 1.35 : 1.0) / r * body * puff * vR.y * smoothstep(0., ice ? .5 : .12, age), a = (1. - exp(-thick)) * life * vR.x * uLeave * smoothstep(1.5, 9., vR.z); if (a < .003) discard;
          // Lit as a round thing the light goes some way into: a bright side, a soft dark one, and a glow when the sun is behind it
          vec3 N = normalize(vSide * w + vTo * sqrt(edge) + (vec3(a2, a3, a1) - .5) * .9), view = -vTo; float sun = clamp(dot(N, uKeyDir) * .55 + .45, 0., 1.), deep = 1. - exp(-thick * 1.6), through = hg(dot(view, uKeyDir), .62) * 3.2 * (1. - .6 * deep);
          vec3 own = ice ? vec3(.80) : soot ? vec3(.12, .107, .095) : vec3(.56, .55, .535), light = shIrradiance(normalize(N + vec3(0., .4, 0.))) * .3183 * 1.05 + uKeyE * uKeyVis * (sun * mix(.30, .23, deep) + through * .12);
          outColor = vec4(throughAir(own * light, cameraPosition, vP) * a, a); }`,
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.name = 'smoke and contrails'; this.mesh.userData.weather = { shelter: false }; this.tall(world);
  }
  /** 1, down to 0 to clear the sky. */ set left(k: number) { this.u.uLeave.value = k; } get left() { return this.u.uLeave.value; }
  tall(w: World) { this.u.uTall.value = w.canvas.height || 700; this.u.uNow.value = this.now; this.mesh.visible = this.left > 0.003 && this.now < this.end; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

export class Trails {
  readonly group = new THREE.Group(); readonly lots: Lot[] = [];
  constructor(private world: World) { this.group.name = 'trails'; }
  /** near: where they're watched from. */
  lay(list: Trail[], near: THREE.Vector3): Lot { const w = this.world.wind, l = new Lot(this.world, list, near, { x: w.x * 0.55, z: w.z * 0.55 }); this.lots.push(l); this.group.add(l.mesh); return l; }
  /** Ages them, except one whose `now` somebody else is setting. A game that winds its clock on clears the sky by itself. */
  tick(dt: number, held?: Lot) { for (const l of [...this.lots]) { if (l !== held) l.now += dt; if (this.world.rush > 0.02) l.left = Math.max(0, l.left - dt * 1.6 * (0.3 + this.world.rush)); l.tall(this.world); if (l.left <= 0 || l.now > l.end) { l.dispose(); this.lots.splice(this.lots.indexOf(l), 1); } } }
  clear() { this.lots.splice(0).forEach((l) => l.dispose()); }
  dispose() { this.clear(); this.group.removeFromParent(); }
}
