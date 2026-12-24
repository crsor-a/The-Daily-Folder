// The last stretch, from raw light to a picture: contact shadows, light shafts, bloom, rainbow, heat shimmer,
// how eyes see in the dark, and film-like colour.
import * as THREE from 'three';
import { Pass, picture, type Uniforms } from './pass';
import { AMBIENT, NOISE } from './glsl';

const HDR = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } as THREE.RenderTargetOptions;
const DEPTH = /* glsl */`uniform sampler2D uDepth; uniform vec2 uNearFar; uniform vec4 uLens;
float viewZ(vec2 uv) { float z = textureLod(uDepth, uv, 0.).r; return uNearFar.x * uNearFar.y / (uNearFar.y - z * (uNearFar.y - uNearFar.x)); }
vec3 viewAt(vec2 uv) { float z = viewZ(uv); return vec3((uv * 2. - 1.) * uLens.xy * z, -z); }
`;

/** Draws light that hangs in the air over the finished scene, at half size, into the picture already set as the target. False if there was nothing to draw. */
export type AirLight = (a: { gl: THREE.WebGLRenderer; depth: THREE.Texture; shadow: THREE.Texture | null; shadowM: THREE.Matrix4 }) => boolean;

export class Finish {
  scene: THREE.WebGLRenderTarget; prev: THREE.WebGLRenderTarget | null = null;
  readonly ao = [picture(1, 1, { type: THREE.UnsignedByteType, format: THREE.RedFormat }), picture(1, 1, { type: THREE.UnsignedByteType, format: THREE.RedFormat })];
  private shaft = picture(1, 1, HDR); private airs: THREE.WebGLRenderTarget[] = []; private mips: THREE.WebGLRenderTarget[] = []; private p: Record<string, Pass> = {}; private w = 1; private h = 1;
  readonly local: Uniforms = { uDepth: { value: null }, uFrom: { value: null }, uTexel: { value: new THREE.Vector2() }, uBloom: { value: null }, uShaft: { value: null }, uKeyShadow: { value: null }, uKeyShadowM: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() }, uShafts: { value: 0 }, uFade: { value: 0 }, uFrame: { value: 0 }, uHeld: { value: null }, uHold: { value: 0 }, uAir: { value: null }, uAirs: { value: 0 } };
  constructor(readonly gl: THREE.WebGLRenderer, readonly U: Uniforms, private samples: number, private double: boolean) {
    this.scene = this.target(1, 1); if (double) this.prev = this.target(1, 1);
    const u = { ...U, ...this.local }, P = this.p;
    P.ao = new Pass(gl, NOISE + DEPTH + /* glsl */`
      void main() { vec2 px = 1. / vec2(textureSize(uDepth, 0)); vec3 P = viewAt(vUv); if (-P.z > 160.) { outColor = vec4(1.); return; }
        vec3 l = P - viewAt(vUv - vec2(px.x, 0.)), r = viewAt(vUv + vec2(px.x, 0.)) - P, b = P - viewAt(vUv - vec2(0., px.y)), t = viewAt(vUv + vec2(0., px.y)) - P;
        vec3 N = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t)); float R = .7 + .012 * -P.z, rad = min(R / (-P.z * uLens.y * 2.), .22), a = ign(gl_FragCoord.xy) * 6.283, o = 0.;
        for (int i = 0; i < 9; i++) { float k = (float(i) + .5) / 9.; a += 2.39996; vec2 uv = vUv + vec2(cos(a) * uLens.y / uLens.x, sin(a)) * rad * k; vec3 v = viewAt(uv) - P; float d2 = dot(v, v); o += max(0., dot(v, N) - .012 - .0016 * -P.z) / (d2 + .02) * pow(max(0., 1. - d2 / (R * R)), 2.) * R; }
        outColor = vec4(pow(clamp(1. - o * .17, 0., 1.), 1.35)); }`, u);
    P.aoBlur = new Pass(gl, DEPTH + /* glsl */`uniform sampler2D uFrom; uniform vec2 uTexel;
      void main() { float z = viewZ(vUv), s = 0., w = 0.; for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) { vec2 uv = vUv + (vec2(x, y) - .5) * uTexel; float k = max(1e-3, 1. - abs(viewZ(uv) - z) * 3. / (.3 + z * .06)); s += texture(uFrom, uv).r * k; w += k; } outColor = vec4(s / w); }`, u);
    // Four by four, to match the pattern an AirLight should scatter its steps in: the grain averages out exactly. Never across the edge of something nearer
    P.airBlur = new Pass(gl, DEPTH + /* glsl */`uniform sampler2D uFrom; uniform vec2 uTexel;
      void main() { float z = viewZ(vUv), w = 0.; vec3 s = vec3(0.); for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) { vec2 uv = vUv + (vec2(x, y) - .5) * uTexel; float k = max(1e-3, 1. - abs(viewZ(uv) - z) * 2. / (.5 + z * .08)); s += texture(uFrom, uv).rgb * k; w += k; } s /= w; outColor = vec4(s / (1. + dot(s, vec3(.2126, .7152, .0722)) * 1.3), 1.); }`, u);   // many beams one behind another glow, but never fog the picture out
    P.shaft = new Pass(gl, `${NOISE}${AMBIENT}${DEPTH}` + /* glsl */`precision highp sampler2DShadow; uniform sampler2DShadow uKeyShadow; uniform mat4 uKeyShadowM, uViewInv; uniform vec4 uFog; uniform vec3 uKeyDir, uKeyE, uDustTint; uniform float uKeyVis, uFrame;
      void main() { vec3 P = viewAt(vUv); float far = min(length(P), 55.); vec3 d = normalize(mat3(uViewInv) * P), o = uViewInv[3].xyz; float j = fract(ign(gl_FragCoord.xy) + uFrame * .618), lost = 0., T = 1., last = 0.;
        for (int i = 0; i < 18; i++) { float k = (float(i) + j) / 18., t = far * k * k; vec3 p = o + d * t; float dt = t - last; last = t; float b = uFog.x * exp(-max(p.y - uFog.z, 0.) / uFog.y); T *= exp(-b * dt); vec4 c = uKeyShadowM * vec4(p, 1.); vec3 q = c.xyz / c.w; float v = max(abs(q.x - .5), abs(q.y - .5)) < .5 && q.z < 1. ? texture(uKeyShadow, q) : 1.; lost += (1. - v) * b * T * dt; }
        float c = dot(d, uKeyDir); outColor = vec4(uKeyE * uKeyVis * uDustTint * (.6 * hg(c, .72) + .4 * .0796) * 1.2 * lost, 1.); }`, u);
    P.down = new Pass(gl, /* glsl */`uniform sampler2D uFrom; uniform vec2 uTexel; vec3 g(float x, float y) { return texture(uFrom, vUv + vec2(x, y) * uTexel).rgb; }
      void main() { vec3 c = g(0., 0.) * .25 + (g(-1., -1.) + g(1., -1.) + g(-1., 1.) + g(1., 1.)) * .125 + (g(-2., 0.) + g(2., 0.) + g(0., -2.) + g(0., 2.)) * .0625; outColor = vec4(min(c, vec3(900.)), 1.); }`, u);
    P.up = new Pass(gl, /* glsl */`uniform sampler2D uFrom; uniform vec2 uTexel; uniform float uFade; vec3 g(float x, float y) { return texture(uFrom, vUv + vec2(x, y) * uTexel).rgb; }
      void main() { outColor = vec4((g(0., 0.) * 4. + (g(-1., 0.) + g(1., 0.) + g(0., -1.) + g(0., 1.)) * 2. + g(-1., -1.) + g(1., -1.) + g(-1., 1.) + g(1., 1.)) / 16., uFade); }`, u, { blending: THREE.NormalBlending });
    P.up.material.transparent = true;
    P.last = new Pass(gl, `${NOISE}${AMBIENT}${DEPTH}` + /* glsl */`
      uniform sampler2D uFrom, uBloom, uShaft; uniform mat4 uViewInv; uniform vec3 uKeyDir, uKeyE, uSunDir, uWB; uniform float uTime, uKeyVis, uRainbow, uHeat, uDusk, uShafts, uFrame, uDustV, uHold, uAirs; uniform sampler2D uHeld, uAir; uniform vec4 uFog;
      vec3 bow(float a) { vec3 c = vec3(0.); vec3 r1 = vec3(42.3, 41.5, 40.7), r2 = vec3(50.4, 51.7, 53.); c += exp(-pow((a - r1) / vec3(.52, .5, .55), vec3(2.))) + .3 * exp(-pow((a - r2) / vec3(.9, .85, .9), vec3(2.))); c += .13 * smoothstep(41.5, 34., a) * smoothstep(0., 30., a); return c - .1 * smoothstep(42.6, 44., a) * smoothstep(50.5, 48.5, a); }
      vec3 agx(vec3 c) {
        c = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104) * c;
        c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 x2 = c * c, x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232;
        c = pow(max(c, 0.), vec3(1.36)); float l = lum(c); c = max(l + (c - l) * 1.02, 0.) * 1.2;
        return clamp(mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * c, 0., 1.);
      }
      void main() {
        vec2 uv = vUv; float z = viewZ(uv);
        if (uHeat > .01) { float k = uHeat * smoothstep(14., 160., z) * exp(-abs((uViewInv * vec4(viewAt(uv), 1.)).y - uViewInv[3].y) * mix(.09, .004, smoothstep(400., 4000., z))); uv += (vec2(vn(vec2(uv.x * 60., uv.y * 190. - uTime * 3.1)), vn(vec2(uv.x * 80. + 9., uv.y * 210. - uTime * 2.7))) - .5) * vec2(.0052, .0075) * k; }
        vec3 c = texture(uFrom, uv).rgb;
        if (uShafts > .5) { vec2 t = 1.5 / vec2(textureSize(uShaft, 0)); c = max(c * .02, c - (texture(uShaft, uv + t * vec2(.5, .2)).rgb + texture(uShaft, uv + t * vec2(-.2, .5)).rgb + texture(uShaft, uv - t * vec2(.5, .2)).rgb + texture(uShaft, uv - t * vec2(-.2, .5)).rgb) * .25); }
        if (uAirs > .5) c += texture(uAir, uv).rgb;
        if (uRainbow > .01) { vec3 d = normalize(mat3(uViewInv) * viewAt(uv)); float a = degrees(acos(clamp(dot(d, -uSunDir), -1., 1.))); c += bow(a) * uKeyE * uRainbow * .042 * smoothstep(25., 260., z) * smoothstep(-.02, .06, d.y + .02 + smoothstep(900., 200., z)); c = max(c, 0.); }
        c = mix(c, texture(uBloom, vUv).rgb, .055 + .05 * min(1., uFog.x * 60.));
        c *= uWB; float l = lum(c); float rods = uDusk * exp(-l * 5.); c = mix(c, vec3(.62, .84, 1.28) * l * .96, rods * .62);
        vec2 q = vUv - .5; c *= 1. - dot(q, q) * .42;
        c = agx(c);
        float n = h12(gl_FragCoord.xy + fract(uFrame * .618) * 311.) + h12(gl_FragCoord.yx + fract(uFrame * .381) * 173.) - 1.; c += n * (.0035 + .012 * uDusk + .006 * (1. - lum(c)));
        outColor = vec4(uHold > 0. ? mix(c, texture(uHeld, vUv).rgb, uHold) : c, 1.);
      }`, u, { name: 'final' });
  }
  private target(w: number, h: number) {
    const t = picture(w, h, { ...HDR, samples: this.samples, depthBuffer: true, minFilter: THREE.LinearFilter }); t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; return t;
  }
  resize(w: number, h: number) {
    this.w = w; this.h = h; this.scene.setSize(w, h); this.prev?.setSize(w, h); const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2); for (const t of this.ao) t.setSize(hw, hh); this.shaft.setSize(hw, hh); for (const t of this.airs) t.setSize(hw, hh);
    for (const m of this.mips) m.dispose(); this.mips = []; let a = hw, b = hh; for (let i = 0; i < 6 && Math.min(a, b) > 5; i++) { this.mips.push(picture(a, b, HDR)); a = Math.ceil(a / 2); b = Math.ceil(b / 2); }
  }
  /** Keeps the picture that is on screen, so the next ones can fade up through it: `fade` 1 is all old, 0 all new. */
  hold() {
    if (!this.p.last || !this.local.uFrom.value) return; const [a, b] = this.held, t = a && this.local.uHeld.value === a.texture ? (this.held[1] = b ?? picture(this.w, this.h, { type: THREE.UnsignedByteType })) : (this.held[0] = a ?? picture(this.w, this.h, { type: THREE.UnsignedByteType }));
    if (t.width !== this.w || t.height !== this.h) t.setSize(this.w, this.h); this.p.last.run(t); this.local.uHeld.value = t.texture; this.fade = 1;
  }
  private held: (THREE.WebGLRenderTarget | undefined)[] = [];
  set fade(k: number) { this.local.uHold.value = k; }
  swap() { if (this.prev) [this.scene, this.prev] = [this.prev, this.scene]; }
  run(out: THREE.WebGLRenderTarget | null, o: { ao: boolean; shafts: boolean; shadow: THREE.DepthTexture | null; airs?: Iterable<AirLight> }) {
    const L = this.local, P = this.p; L.uDepth.value = this.scene.depthTexture; L.uFrame.value = (L.uFrame.value + 1) % 1024;
    if (o.ao) { P.ao.run(this.ao[1]); L.uFrom.value = this.ao[1].texture; L.uTexel.value.set(1 / this.ao[0].width, 1 / this.ao[0].height); P.aoBlur.run(this.ao[0]); }
    L.uShafts.value = o.shafts && o.shadow ? 1 : 0; if (L.uShafts.value) { L.uKeyShadow.value = o.shadow; P.shaft.run(this.shaft); L.uShaft.value = this.shaft.texture; }
    L.uAirs.value = 0; for (const f of o.airs ?? []) {
      if (!this.airs[0]) this.airs = [0, 1].map(() => picture(Math.ceil(this.w / 2), Math.ceil(this.h / 2))); this.gl.setRenderTarget(this.airs[1]); if (!L.uAirs.value) { this.gl.clear(); }
      if (f({ gl: this.gl, depth: this.scene.depthTexture!, shadow: o.shadow, shadowM: L.uKeyShadowM.value })) L.uAirs.value = 1;
    }
    if (L.uAirs.value) { L.uFrom.value = this.airs[1].texture; L.uTexel.value.set(1 / this.airs[0].width, 1 / this.airs[0].height); P.airBlur.run(this.airs[0]); L.uAir.value = this.airs[0].texture; }
    let from: THREE.WebGLRenderTarget = this.scene; for (const m of this.mips) { L.uFrom.value = from.texture; L.uTexel.value.set(1 / from.width, 1 / from.height); P.down.run(m); from = m; }
    for (let i = this.mips.length - 1; i > 0; i--) { L.uFrom.value = this.mips[i].texture; L.uTexel.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); L.uFade.value = 0.62; P.up.run(this.mips[i - 1]); }
    L.uBloom.value = this.mips[0].texture; L.uFrom.value = this.scene.texture; P.last.run(out);
  }
  dispose() { for (const p of Object.values(this.p)) p.dispose(); for (const t of [this.scene, this.prev, ...this.held, ...this.ao, this.shaft, ...this.airs, ...this.mips]) { t?.depthTexture?.dispose(); t?.dispose(); } }
}
