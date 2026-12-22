// Everything that moves through the air: rain and its splashes, snow, hail, blown leaves, sand, pollen, fireflies.
// Each is one draw call whose positions are worked out entirely on the graphics card from the clock, so ten thousand
// raindrops cost the processor nothing. A box of them travels with the camera and wraps round its edges.
import * as THREE from 'three';
import { AIR, AMBIENT, NOISE, SKY_READ } from './glsl';
import type { Uniforms } from './pass';

const HEAD = /* glsl */`precision highp float; precision highp sampler2D;
${NOISE}${AMBIENT}
in vec3 position; in float id;
uniform mat4 uSkyView, uViewM, uProj; uniform vec3 uCamPos, uKeyDir, uKeyE; uniform float uTime, uPre, uKeyVis; uniform vec2 uRes; uniform vec4 uWindV; uniform vec3 uBlown; uniform float uAmount, uFallTime;
uniform sampler2D uShelter; uniform vec4 uShelterAt; uniform float uShelterDeep;
uniform vec4 uLampP[4]; uniform vec3 uLampC[4];
float topAt(vec2 xz) { vec2 q = (xz - uShelterAt.xy) / uShelterAt.z; if (max(abs(q.x), abs(q.y)) > .985) return -1e4; float z = textureLod(uShelter, vec2(q.x, -q.y) * .5 + .5, 0.).r; return z > .9999 ? -1e4 : uShelterAt.w - z * uShelterDeep; }
// The box sits mostly ahead of the camera, where it can be seen
vec3 boxAt(vec3 box) { return uCamPos - vec3(uViewM[0][2], uViewM[1][2], uViewM[2][2]) * box.x * .36; }
vec3 wrapBox(vec3 p, vec3 box) { vec3 c = boxAt(box); return c + mod(p - c + box * .5, box) - box * .5; }
vec3 lampLight(vec3 p) { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) if (uLampP[i].w > 0.) { vec3 d = uLampP[i].xyz - p; c += uLampC[i] / (dot(d, d) + .15); } return c * .0796; }
const vec4 GONE = vec4(2., 2., 2., 1.);
`;
const AIRY = `precision highp float; precision highp sampler2D;\n${NOISE}${SKY_READ}${AMBIENT}${AIR}`;

const KINDS: Record<string, { n: number; v: string; f: string; add?: boolean }> = {
  rain: { n: 15000, v: /* glsl */`
    out vec2 q; out vec3 col; out float al;
    void main() {
      vec3 h = h31(id), g = h31(id + .37); q = position.xy * 2.; if (g.x > uAmount) { gl_Position = GONE; return; }
      float ring = floor(g.y * 3.); vec3 box = ring < 1. ? vec3(9., 9., 9.) : ring < 2. ? vec3(26., 16., 26.) : vec3(64., 26., 64.);
      float fall = mix(7.2, 9.6, h.y); vec3 vel = vec3(uWindV.x * uWindV.z * .62, -fall, uWindV.y * uWindV.z * .62);
      vec3 p = wrapBox(h * box * 3.1 + vec3(uBlown.x * .62, -fall * uFallTime, uBlown.z * .62), box);
      vec3 a = p, b = p - vel * mix(.018, .034, h.z); if (a.y < topAt(a.xz) || p.y < -400.) { gl_Position = GONE; return; }
      vec4 ca = uProj * uViewM * vec4(a, 1.), cb = uProj * uViewM * vec4(b, 1.); if (ca.w < .25 || cb.w < .25) { gl_Position = GONE; return; }
      vec2 sa = ca.xy / ca.w * uRes, sb = cb.xy / cb.w * uRes, along = normalize(sb - sa + 1e-4), side = vec2(-along.y, along.x);
      float w = .0015 * uProj[1][1] * uRes.y / ca.w, wide = max(w, 1.05); al = min(1., w / wide) * smoothstep(.25, 1.1, ca.w) * smoothstep(box.x * .5, box.x * .36, distance(p.xz, boxAt(box).xz));
      vec4 c = mix(ca, cb, position.y + .5); c.xy += side * position.x * wide * 2. / uRes * c.w; gl_Position = c;
      vec3 v = normalize(p - uCamPos); col = shRadiance(normalize(vec3(v.x, .55, v.z))) * .95 + shRadiance(v) * .25 + uKeyE * uKeyVis * hg(dot(v, uKeyDir), .8) * .8 + lampLight(p) * 3.2; al *= .5;
    }`, f: /* glsl */`in vec2 q; in vec3 col; in float al; out vec4 o; void main() { float a = al * (1. - q.x * q.x) * smoothstep(-1., -.5, q.y) * smoothstep(1., .2, q.y); o = vec4(col, a); }` },
  splash: { n: 1500, v: /* glsl */`
    out vec2 q; out vec3 col; out float life; flat out float seed;
    void main() {
      vec3 h = h31(id); if (h.x > uAmount * 1.2) { gl_Position = GONE; return; } float rate = 2.6 + h.y * 1.6, t = uTime * rate + h.z * 9., n = floor(t); life = t - n; seed = fract(id * .137 + n * .618);
      vec2 r = h22(vec2(id, n)) - .5; float reach = h.y < .5 ? 9. : 26.; vec3 p = vec3(uCamPos.x + r.x * reach, 0., uCamPos.z + r.y * reach); vec3 fw = -vec3(uViewM[0][2], uViewM[1][2], uViewM[2][2]); p.xz += normalize(fw.xz + 1e-4) * reach * .42;
      p.y = topAt(p.xz); if (p.y < -900.) { gl_Position = GONE; return; }
      float s = mix(.05, .1, h.x) * (.45 + .75 * life); vec4 c = uViewM * vec4(p, 1.); if (c.z > -.4) { gl_Position = GONE; return; } q = position.xy * 2.; c.xy += vec2(position.x, position.y + .42) * s * vec2(1.5, 1.); c.z += .03; gl_Position = uProj * c;
      col = shRadiance(vec3(0., 1., 0.)) * .9 + uKeyE * uKeyVis * .12 + lampLight(p) * 5.; col *= smoothstep(reach * .95, reach * .4, distance(p.xz, uCamPos.xz));
    }`, f: /* glsl */`in vec2 q; in vec3 col; in float life; flat in float seed; out vec4 o; void main() { float a = 0.; vec2 p = q * vec2(1., 1.); p.y = p.y * .5 + .5;
      for (int i = 0; i < 5; i++) { float f = float(i), s = fract(seed * 7.3 + f * .381), v = (s - .5) * 1.7, x = v * life, y = (1.5 + s) * life - 3.1 * life * life * (.7 + s * .5) + .06; a += smoothstep(.13, .02, length((p - vec2(x, y)) * vec2(1., .8))) * step(0., y); }
      float ring = abs(length(q * vec2(1., 3.4) + vec2(0., 2.9)) - life * .85); a += smoothstep(.14, .0, ring) * .35 * step(q.y, -.4); o = vec4(col, min(1., a) * .62 * (1. - life * life)); }` },
  snow: { n: 11000, v: /* glsl */`
    out vec2 q; out vec3 col; out float al; flat out float seed;
    void main() {
      vec3 h = h31(id), g = h31(id + .71); q = position.xy * 2.; if (g.x > uAmount * .92 + .04 * step(.01, uAmount)) { gl_Position = GONE; return; } seed = g.z;
      float ring = floor(g.y * 3.); vec3 box = ring < 1. ? vec3(7., 7., 7.) : ring < 2. ? vec3(20., 13., 20.) : vec3(52., 26., 52.); float fall = mix(.75, 1.7, h.y), k = id * 1.7;
      vec3 p = h * box * 3.3 + vec3(uBlown.x * (.75 + .3 * h.z), -fall * uFallTime, uBlown.z * (.75 + .3 * h.z)); p += vec3(sin(uTime * (.7 + h.x) + k), .35 * sin(uTime * 1.3 + k * 2.), cos(uTime * (.6 + h.z) + k * 1.4)) * (.16 + .02 * uWindV.z);
      p = wrapBox(p, box); if (p.y < topAt(p.xz) + .01) { gl_Position = GONE; return; }
      vec4 c = uProj * uViewM * vec4(p, 1.); if (c.w < .3) { gl_Position = GONE; return; }
      vec3 vel = vec3(uWindV.x, 0., uWindV.y) * uWindV.z * .85 + vec3(0., -fall, 0.); vec4 c2 = uProj * uViewM * vec4(p - vel * .012, 1.); vec2 mv = (c2.xy / c2.w - c.xy / c.w) * uRes; float ml = length(mv); vec2 along = ml > .01 ? mv / ml : vec2(0., 1.), side = vec2(-along.y, along.x);
      float size = mix(.0055, .0125, g.z * g.z) * uProj[1][1] * uRes.y / c.w, blur = max(0., 1.2 - c.w) * 9., wide = max(size + blur, 1.3); al = min(1., (size * size + 1.) / (wide * wide)) * smoothstep(.3, .8, c.w) * smoothstep(box.x * .5, box.x * .38, distance(p.xz, boxAt(box).xz));
      al *= wide / (wide + ml * .5); c.xy += (side * position.x * wide * 2. + along * position.y * (wide * 2. + ml)) / uRes * c.w; gl_Position = c;
      vec3 v = normalize(p - uCamPos); col = shIrradiance(vec3(0., .7, 0.) - v * .5) * .3 + uKeyE * uKeyVis * (.12 + hg(dot(v, uKeyDir), .6) * .5) + lampLight(p) * 5.;
    }`, f: /* glsl */`in vec2 q; in vec3 col; in float al; flat in float seed; out vec4 o; void main() { float r = length(q), a = atan(q.y, q.x); float s = smoothstep(1., .35, r * (1. + .16 * sin(a * 3. + seed * 6.) + .1 * sin(a * 7. + seed * 20.))); o = vec4(col, s * al); }` },
  hail: { n: 2600, v: /* glsl */`
    out vec2 q; out vec3 col; out float al;
    void main() {
      vec3 h = h31(id); q = position.xy * 2.; if (h.x > uAmount) { gl_Position = GONE; return; } float len = .95 + h.y * .5, t = uTime / len + h.z * 7., n = floor(t), s = (t - n) * len; vec3 r = h31(id * 1.3 + n * .71); float reach = h.y < .55 ? 9. : 28.;
      vec2 xz = uCamPos.xz + (r.xy - .5) * reach; vec3 fw = -vec3(uViewM[0][2], uViewM[1][2], uViewM[2][2]); xz += normalize(fw.xz + 1e-4) * reach * .4; float g = topAt(xz); if (g < -900.) { gl_Position = GONE; return; }
      float land = .45, y, sm = 0.; vec2 dir = normalize(r.yz - .5); if (s < land) { y = (land - s) * 15.; xz -= uWindV.xy * uWindV.z * .4 * (land - s); sm = 1.; } else { float b = s - land, v = 1.3 + r.z * 1.5, T = 2. * v / 9.8; if (b > T) { b -= T; xz += dir * T * .8; v *= .38; } y = max(0., v * b - 4.9 * b * b); xz += dir * b * .8; }
      vec3 p = vec3(xz.x, g + y + .006, xz.y); vec4 c = uProj * uViewM * vec4(p, 1.); if (c.w < .3) { gl_Position = GONE; return; } float size = mix(.004, .0085, r.x) * uProj[1][1] * uRes.y / c.w, wide = max(size, 1.2); al = min(1., size / wide + .15) * smoothstep(len, len - .2, s);
      c.xy += position.xy * vec2(1., 1. + sm * 7.) * wide * 2. / uRes * c.w; al *= mix(1., .45, sm); gl_Position = c; vec3 v = normalize(p - uCamPos); col = shIrradiance(vec3(0., .8, 0.) - v * .4) * .3 + uKeyE * uKeyVis * .2 + lampLight(p) * 5.;
    }`, f: /* glsl */`in vec2 q; in vec3 col; in float al; out vec4 o; void main() { float r = dot(q, q); o = vec4(col * (.72 + .5 * sat(q.y * .5 + .5)), smoothstep(1., .55, r) * al); }` },
  leaves: { n: 260, v: /* glsl */`
    out vec2 q; out vec3 col; flat out float seed; uniform vec3 uLeafA, uLeafB;
    void main() {
      vec3 h = h31(id), g = h31(id + .29); q = position.xy * 2.; seed = g.x; if (g.y > uAmount) { gl_Position = GONE; return; } vec3 box = vec3(34., 9., 34.); float k = id * 2.3, low = h.y * h.y;
      vec3 p = vec3(h.x * box.x * 3. + uBlown.x * (.55 + .4 * g.z), 0., h.z * box.z * 3. + uBlown.z * (.55 + .4 * g.z)); p.xz += vec2(sin(uTime * 1.1 + k), cos(uTime * .9 + k)) * .8; p.y = 0.; vec3 w = wrapBox(vec3(p.x, uCamPos.y, p.z), box); float t = topAt(w.xz); if (t < -900.) { gl_Position = GONE; return; }
      w.y = t + .04 + low * 5.5 * (.6 + .4 * sin(uTime * (.8 + g.z) + k)); float a = uTime * (4. + 6. * g.x) + k, b = uTime * (3. + 4. * g.z) + k * 1.7; vec3 X = vec3(cos(a), sin(a) * sin(b), sin(a) * cos(b)), Y = vec3(0., cos(b), -sin(b)); float s = mix(.022, .045, g.z);
      vec3 n = cross(X, Y); vec4 c = uProj * uViewM * vec4(w + (X * position.x * 1.1 + Y * position.y * 1.7) * s * 2., 1.); gl_Position = c.w < .4 ? GONE : c; vec3 al = mix(uLeafA, uLeafB, g.x); float nl = abs(dot(n, uKeyDir)); col = al * (shIrradiance(vec3(0., 1., 0.)) * .32 + uKeyE * uKeyVis * nl * .32 + lampLight(w) * 6.);
    }`, f: /* glsl */`in vec2 q; in vec3 col; flat in float seed; out vec4 o; void main() { float w = (1. - q.y * q.y) * mix(.55, .9, seed); if (abs(q.x) > w) discard; o = vec4(col * (1. - .3 * smoothstep(.1, 0., abs(q.x))), 1.); }` },
  grit: { n: 3000, v: /* glsl */`
    out vec2 q; out vec3 col; out float al;
    void main() {
      vec3 h = h31(id), g = h31(id + .53); q = position.xy * 2.; if (g.x > uAmount) { gl_Position = GONE; return; } vec3 box = g.y < .5 ? vec3(8., 5., 8.) : vec3(26., 9., 26.); vec3 p = wrapBox(h * box * 3. + vec3(uBlown.x * (.8 + .4 * g.z), sin(uTime * 2. + id) * .4, uBlown.z * (.8 + .4 * g.z)), box); if (p.y < topAt(p.xz)) { gl_Position = GONE; return; }
      vec4 c = uProj * uViewM * vec4(p, 1.), c2 = uProj * uViewM * vec4(p - vec3(uWindV.x, .05, uWindV.y) * uWindV.z * .014, 1.); if (c.w < .3 || c2.w < .3) { gl_Position = GONE; return; } vec2 mv = (c2.xy / c2.w - c.xy / c.w) * uRes; float ml = max(length(mv), .01); vec2 along = mv / ml, side = vec2(-along.y, along.x);
      float size = .0022 * uProj[1][1] * uRes.y / c.w, wide = max(size, 1.1); al = min(1., size / wide) * .5 * smoothstep(.3, 1., c.w); c.xy += (side * position.x * wide * 2. + along * position.y * (wide * 2. + ml)) / uRes * c.w; gl_Position = c; vec3 v = normalize(p - uCamPos); col = vec3(.78, .55, .33) * (shIrradiance(vec3(0., 1., 0.)) * .3 + uKeyE * uKeyVis * (.1 + hg(dot(v, uKeyDir), .6) * .5) + lampLight(p) * 5.);
    }`, f: /* glsl */`in vec2 q; in vec3 col; in float al; out vec4 o; void main() { o = vec4(col, al * (1. - q.x * q.x) * (1. - q.y * q.y)); }` },
  motes: { n: 420, add: true, v: /* glsl */`
    out vec2 q; out vec3 col; uniform vec2 uMotes; // pollen in sunlight, fireflies after dark
    void main() {
      vec3 h = h31(id), g = h31(id + .19); q = position.xy * 2.; bool fly = g.x < .22; if ((fly && uMotes.y < .01) || (!fly && uMotes.x < .01)) { gl_Position = GONE; return; } vec3 box = fly ? vec3(26., 3., 26.) : vec3(12., 5., 12.); float k = id * 3.1, t = uTime * (fly ? .5 : .22);
      vec3 p = h * box * 3. + vec3(uBlown.x * .2, 0., uBlown.z * .2) + vec3(sin(t + k) + .5 * sin(t * 2.3 + k), .4 * sin(t * 1.7 + k * 2.), cos(t * .8 + k)) * (fly ? 1.3 : .5); p = wrapBox(p, box); float gr = topAt(p.xz); if (fly) p.y = gr + .3 + 1.5 * h.y + .3 * sin(t + k); if (p.y < gr || gr < -900.) { gl_Position = GONE; return; }
      vec4 c = uProj * uViewM * vec4(p, 1.); if (c.w < .5) { gl_Position = GONE; return; } float size = (fly ? .02 : .0022) * uProj[1][1] * uRes.y / c.w, wide = max(size, 1.4); c.xy += position.xy * wide * 2. / uRes * c.w; gl_Position = c; vec3 v = normalize(p - uCamPos);
      float blink = smoothstep(.55, 1., sin(uTime * (1.1 + g.y) + k)) ; col = fly ? vec3(.75, 1., .25) * blink * uMotes.y * 1.6 : uKeyE * uKeyVis * vec3(1., .95, .8) * hg(dot(v, uKeyDir), .75) * uMotes.x * min(1., size / wide) * .9;
    }`, f: /* glsl */`in vec2 q; in vec3 col; out vec4 o; void main() { o = vec4(col * exp(-dot(q, q) * 4.) , 1.); }` },
};

export class Falling {
  readonly group = new THREE.Group();
  private items: Record<string, { mesh: THREE.Mesh; amount: { value: number }; geo: THREE.InstancedBufferGeometry; n: number }> = {};
  constructor(U: Uniforms) {
    this.group.name = 'weather';
    for (const [k, d] of Object.entries(KINDS)) {
      const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
      const ids = new Float32Array(d.n); for (let i = 0; i < d.n; i++) ids[i] = i + 1; geo.setAttribute('id', new THREE.InstancedBufferAttribute(ids, 1)); geo.instanceCount = d.n;
      const amount = { value: 0 }, solid = k === 'leaves';
      const mat = new THREE.RawShaderMaterial({ name: k, glslVersion: THREE.GLSL3, uniforms: { ...U, uAmount: amount }, vertexShader: HEAD + d.v, fragmentShader: AIRY + d.f, transparent: !solid, depthWrite: solid, side: THREE.DoubleSide, blending: d.add ? THREE.AdditiveBlending : THREE.NormalBlending });
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = solid ? 0 : 950; mesh.visible = false; mesh.userData.weather = { shelter: false }; mesh.name = k;
      this.group.add(mesh); this.items[k] = { mesh, amount, geo, n: d.n };
    }
  }
  /** Amounts 0–1. `share` trims how many are drawn on slower computers. */
  set(amounts: Record<string, number>, share: number) {
    for (const [k, it] of Object.entries(this.items)) { const a = amounts[k] ?? 0; it.amount.value = a; it.mesh.visible = a > 0.004; it.geo.instanceCount = Math.ceil(it.n * (k === 'leaves' || k === 'motes' ? 1 : share)); }
  }
  dispose() { for (const it of Object.values(this.items)) { it.geo.dispose(); (it.mesh.material as THREE.Material).dispose(); } }
}
