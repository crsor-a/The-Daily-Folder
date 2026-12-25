// The sky: clean air, volumetric clouds, sun, moon, stars, aurora, and the light all of it throws on the ground.
//
// What runs when (this is why it stays fast on a laptop's built-in graphics):
//   once        cloud noise, weather map, air tables that don't depend on the time
//   when needed the sky table (the sun moves a quarter of a degree a minute, so rarely)
//   in turns    one face of a small sky cube per frame; after six, the scene's ambient light and reflections refresh
//   every frame one sixteenth of the cloud picture; the other fifteen are carried over from the frames before
// When a game runs time quickly (`flow`), the sky table is new every frame, the cube turns over twenty times a second, and each frame's coarse
// cloud picture is blended over the whole sky, with what's carried over moved along with the clouds. Softer, never behind, and little dearer.
import * as THREE from 'three';
import { Pass, picture, type Uniforms } from './pass';
import { AIR, AMBIENT, ATMOSPHERE, CLOUDS, NOISE, SKY_READ } from './glsl';
import { STARS } from './stars.data';

const HALF = { type: THREE.HalfFloatType };
const ORDER = [0, 10, 2, 8, 5, 15, 7, 13, 1, 11, 3, 9, 4, 14, 6, 12]; // spreads each frame's sixteenth evenly

const MARCH = /* glsl */`
uniform vec3 uCloudDir, uCloudE;   // the light the clouds see: sun, or moon at night
uniform vec3 uAmbTop, uAmbLow;
uniform vec3 uGroundUp;
uniform float uGrey;
uniform int uSteps;
vec4 marchClouds(vec3 d, float jitter, out float far) {
  far = 1e4;
  if (d.y < -.01 || uCloud.z <= .001) return vec4(0., 0., 0., 1.);
  float s = max(d.y, 0.) * RG, b = uCloud.x, t0 = sqrt(s * s + 2. * RG * b) - s, b1 = b + uCloud.y, t1 = sqrt(s * s + 2. * RG * b1) - s;
  if (t0 > 70.) return vec4(0., 0., 0., 1.);
  float stepLen = max(uCloud.y / float(uSteps) * 1.6, t0 * .024), t = t0 + stepLen * jitter;
  vec3 sun = uCloudE * trans(uCloud.x + uCloud.y * .6, uCloudDir.y);
  float c = dot(d, uCloudDir);
  float fwd = mix(hg(c, .82), hg(c, .3), .5), T = 1.;
  vec3 L = vec3(0.); float wsum = 0., tsum = 0.; int empty = 2;
  for (int i = 0; i < uSteps * 2; i++) {
    if (t > t1 || T < .015) break;
    vec3 p = d * t;
    if (empty > 1) {                       // striding through clear air
      if (cloudAt(p, false) <= 0.) { t += stepLen * 1.7; continue; }
      t -= stepLen * .85; empty = 0; p = d * t;
    }
    float den = cloudAt(p, FINE);
    if (den > .001) {
      empty = 0;
      float ext = den * 64., tau = 0., ds = uCloud.y * .05, dl = ds * .5;
      for (int j = 0; j < LIGHT; j++) { tau += cloudAt(p + uCloudDir * dl, j < 2 && FINE) * ds * 64.; dl += ds; ds *= 1.75; dl += ds * .5 - ds * .28; }
      float h = sat(layerH(p));
      // Straight-through light with its silver lining, plus light that has bounced about inside
      float direct = exp(-tau) * fwd * 1.6 + exp(-tau * .2) * hg(c, .35) * .6;
      float bounced = .2 / (1. + .17 * tau) * mix(1., 1. - exp(-den * 14.), .5);
      vec3 amb = mix(uAmbLow * .34 * (1. - .85 * uGrey) + uGroundUp * mix(.4, .3, uGrey), uAmbTop, .2 + .8 * h) * mix(.42, 1., h) * mix(1., .6, sat(tau * .05));
      vec3 src = sun * (direct + bounced) + amb;
      float a = exp(-ext * stepLen);
      L += T * src * (1. - a); T *= a;
      float w = T * (1. - a); wsum += w; tsum += w * t;
    } else empty++;
    t += stepLen;
  }
  if (wsum > 0.) far = tsum / wsum;
  T = T < .02 ? 0. : (T - .02) / .98;
  return vec4(L, T);
}
/** High ice cloud: brushed streaks from the weather map, thin enough to glow around the sun. */
vec4 wisps(vec3 d) {
  if (uCloudMore.y <= 0. || d.y < .015) return vec4(0., 0., 0., 1.);
  float s = d.y * RG, t = sqrt(s * s + 2. * RG * 8.5) - s;
  vec2 q = d.xz * t + uDrift.xy * 2.2;
  float comb = textureLod(uMap, q / 330., 0.).r - .5; vec2 r = mat2(.94, .34, -.34, .94) * q; r.y += comb * 17. + sin(r.x * .045 + comb * 5.) * 2.5;
  float patchy = smoothstep(.86 - uCloudMore.y * .75, 1.1 - uCloudMore.y * .35, textureLod(uMap, q / 142. + .17, 0.).a * .6 + textureLod(uMap, r / vec2(260., 74.), 0.).r * .5);
  float a = textureLod(uMap, r * vec2(.0031, .021), 0.).a, f = textureLod(uMap, r * vec2(.0089, .083) + .3, 0.).a, g = textureLod(uMap, r * vec2(.021, .23) + .6, 0.).a;
  float den = patchy * smoothstep(.3, .95, a * .5 + f * .34 + g * .2) * smoothstep(.015, .14, d.y);
  float tau = den * .8, T = exp(-tau), c = dot(d, uCloudDir);
  vec3 L = uCloudE * trans(8.5, uCloudDir.y) * (hg(c, .8) * .7 + .21) + uAmbTop * .7;
  return vec4(L * (1. - T), T);
}
vec4 cloudySky(vec3 d, float jitter) {
  float far; vec4 c = marchClouds(d, jitter, far), w = wisps(d);
  // Distance washes clouds into the air behind them
  vec3 hz = exp(-(vec3(5.8, 13.5, 33.) * 1e-3 * .55 + 4.4e-3 * uHaze * .7) * min(far, 90.));
  vec3 f = normalize(vec3(d.x, max(d.y, .02), d.z));
  c.rgb = c.rgb * hz + mix(skyLight(f), c.rgb, uGrey * .5) * (1. - hz) * (1. - c.a);
  return vec4(c.rgb + w.rgb * c.a, c.a * w.a);
}
`;

const NIGHT = /* glsl */`
uniform float uAurora, uTime, uCurl;   // uCurl: where in its long dance tonight's aurora is
uniform vec3 uFlash;       // lightning: brightness, then direction as sine/cosine of its bearing
uniform float uNightAmt;
// The aurora is three thin curtains hung between 100 and 300 km up. Where each one crosses the line of sight is worked
// out exactly rather than sampled, so edges stay crisp, and a fold seen side-on brightens by itself, as a real one does.
// It always hangs ahead of the way the game faces, so nobody has to find north to see it. Distances are in 100 km.
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h11(i + 61.), h11(i + 62.), f); }
float along(vec2 p, float k) { return p.x + .42 * sin(p.y * 3.1 + k * 1.7 + uCurl + uTime * .031) + .22 * sin(p.x * 1.3 + k * 2.1 - uCurl * 1.7 - uTime * .043); }
float sheet(vec2 p, float k, float Z) {
  float u = along(p, k);
  return p.y - Z - .4 * sin(u * 1.15 + k * 5. + uCurl * .7 + uTime * .027) - .2 * sin(u * 3.6 - uCurl * 1.3 - uTime * .061 + k) - .05 * sin(u * 9.4 + uTime * .16 + k * 3.);
}
float erfish(float x) { return tanh(x * (1.128 + .1 * x * x)); }
vec3 aurora(vec3 d) {
  if (uAurora <= 0. || d.y < .02 || d.z > -.08) return vec3(0.);
  vec3 c = vec3(0.); const float W = .036;
  for (int a = 0; a < 3; a++) {
    float k = float(a), Z = 1.6 + k * 1.35, lean = .22 - k * .17; vec2 q = vec2(d.x, -d.z - lean * d.x); if (q.y < .1) continue;
    float s0 = (Z - .62) / q.y, ds = 1.24 / q.y / 11., g0 = sheet(q * s0, k, Z);
    for (int i = 0; i < 11; i++) {
      float g1 = sheet(q * (s0 + ds), k, Z), dg = g1 - g0;
      float through = abs(dg) < .003 ? exp(-g0 * g0 / (W * W)) * ds / W : .886 * ds * (erfish(g1 / W) - erfish(g0 / W)) / dg;
      if (through > .004) {
        float s = s0 + ds * clamp(-g0 / dg, 0., 1.), h = s * d.y + s * s * .0079, u = along(q * s, k);
        float act = smoothstep(.22, .85, n1(u * .62 + k * 7.3 + uCurl + uTime * .021)), wave = n1(u * 1.9 - uTime * .19 + k * 3.);   // busy stretches, and brightenings that run along them
        float ray = smoothstep(.1, .95, n1(u * 6. + uTime * .09) * .5 + n1(u * 17. - uTime * .17) * .32 + n1(u * 43. + uTime * .2) * .18);
        float y = h - .98 - .07 * n1(u * 2.3 + k) - .03 * ray, foot = smoothstep(-.03, .055, y), up = max(y, 0.);
        float power = (.05 + act * act * (.4 + 1.1 * wave * wave)) * min(through, 4.5);
        vec3 l = vec3(.17, 1., .3) * foot * exp(-up / (.085 + .2 * ray * (.3 + act))) * (.62 + .75 * ray);
        l += vec3(.1, .5, .3) * foot * exp(-up * 2.6) * .13;
        l += vec3(.85, .1, .2) * .11 * smoothstep(.12, .7, up) * exp(-up * 1.3) * (.5 + .5 * ray);
        l += vec3(.36, .16, .8) * .16 * smoothstep(.05, .4, up) * exp(-up * 2.3) * (.3 + .7 * ray);
        l += vec3(1., .25, .55) * .5 * exp(-pow((y + .004) / .03, 2.)) * smoothstep(.35, .9, act * wave) * (.3 + ray);
        c += l * power;
      }
      g0 = g1; s0 += ds;
    }
  }
  c += vec3(.1, .6, .28) * .05 * exp(-pow((d.y - .24) / .16, 2.)) * smoothstep(0., .6, -d.z);   // the soft glow they hang in
  return c * .23 * exp(-.05 / (d.y + .03)) * uAurora;
}
`;

export interface SecondSky { low: THREE.WebGLRenderTarget; hist: THREE.WebGLRenderTarget[]; frame: number; fresh: number; full: THREE.Vector2; was: THREE.Matrix4 }
/** What the sky was last measured to give: soft light in nine numbers, the sun's way through the clouds, and the clear sky above and low down. */
interface Measured { sh: THREE.Vector3[]; over: number; top: THREE.Vector3; low: THREE.Vector3 }

export class Sky {
  readonly dome: THREE.Mesh;
  readonly stars: THREE.Points;
  /** The same stars drawn out along their paths, as a long exposure sees them, for when the night runs fast. */
  readonly trails: THREE.Mesh;
  readonly environment: THREE.WebGLRenderTarget | null = null;
  /** Ambient light as measured (nine colours, spherical harmonics), and the sun's way through the clouds overhead. */
  readonly sh = Array.from({ length: 9 }, () => new THREE.Vector3());
  overhead = 1;
  stop = false;
  /** The clear sky's average colour overhead and near the horizon: what lights the clouds from outside. */
  readonly clearTop = new THREE.Vector3(); readonly clearLow = new THREE.Vector3();
  readonly shadow = picture(128, 128, { type: THREE.UnsignedByteType, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  private trans = picture(256, 64); private multi = picture(32, 32); private lut = picture(192, 112, { wrapS: THREE.RepeatWrapping });
  private map = picture(512, 512, { type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  private noise: THREE.WebGL3DRenderTarget;
  private cube: THREE.WebGLCubeRenderTarget;
  private pmrem: THREE.PMREMGenerator;
  private low = picture(1, 1, { minFilter: THREE.LinearFilter }); private hist = [picture(1, 1), picture(1, 1)];
  private measure = picture(12, 1, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  private p: Record<string, Pass> = {};
  private face = 0; private frame = 0; private fresh = 0; private reading = false; private envDirty = true; private lastEnv = -1e9;
  private airKey = ''; private lutKey = '';
  private cubeScale = 1;
  readonly local: Uniforms;

  constructor(readonly gl: THREE.WebGLRenderer, readonly U: Uniforms, readonly opts: { noise: number; cube: number }) {
    const n = opts.noise;
    this.noise = new THREE.WebGL3DRenderTarget(n, n, n, { depthBuffer: false, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    this.noise.texture.wrapR = THREE.RepeatWrapping; this.noise.texture.type = THREE.UnsignedByteType; this.noise.texture.format = THREE.RGBAFormat;
    this.noise.texture.minFilter = this.noise.texture.magFilter = THREE.LinearFilter;
    this.cube = new THREE.WebGLCubeRenderTarget(opts.cube, { ...HALF, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
    this.pmrem = new THREE.PMREMGenerator(gl);
    Object.assign(U, {
      uTrans: { value: this.trans.texture }, uMulti: { value: this.multi.texture }, uSkyLut: { value: this.lut.texture }, uLutScale: { value: 1 },
      uNoise: { value: this.noise.texture }, uMap: { value: this.map.texture }, uCloudShadow: { value: this.shadow.texture }, uCloudShadowAt: { value: new THREE.Vector3(0, 0, 7) },
      uAmbTop: { value: new THREE.Vector3() }, uAmbLow: { value: new THREE.Vector3() }, uGroundUp: { value: new THREE.Vector3() },
      uStars: { value: new THREE.Matrix3() }, uStarsWas: { value: new THREE.Matrix3() }, uRay: { value: new THREE.Matrix4() }, uSkyPic: { value: this.hist[0].texture }, uRes: { value: new THREE.Vector2(1, 1) },
    });
    this.local = { uLayer: { value: 0 }, uFace: { value: 0 }, uSub: { value: new THREE.Vector2() }, uLow: { value: this.low.texture }, uHist: { value: null }, uPrevRay: { value: new THREE.Matrix4() }, uHistScale: { value: 1 }, uFresh: { value: 1 }, uJit: { value: 0 }, uCube: { value: this.cube.texture }, uFull: { value: new THREE.Vector2() }, uMoved: { value: new THREE.Vector2() }, uFlow: { value: 0 }, uEase: { value: 1 }, uLutMake: { value: 1 } };
    U.uSteps ??= { value: 30 };
    this.passes();
    this.dome = this.makeDome(); this.stars = this.makeStars(); this.trails = this.makeTrails();
  }

  private passes() {
    const u = { ...this.U, ...this.local }, gl = this.gl, P = this.p;
    P.noise = new Pass(gl, NOISE + /* glsl */`
      uniform float uLayer;
      float worley(vec3 p, float f) { p *= f; vec3 i = floor(p), q = fract(p); float m = 1.;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(x, y, z), r = o + h33(mod(i + o, f) + f) - q; m = min(m, dot(r, r)); }
        return 1. - sqrt(m); }
      vec3 gr(vec3 i, float f) { return h33(mod(i, f) + f * 3.) * 2. - 1.; }
      float perlin(vec3 p, float f) { p *= f; vec3 i = floor(p), q = fract(p), w = q * q * q * (q * (q * 6. - 15.) + 10.);
        #define G(a,b,c) dot(gr(i + vec3(a,b,c), f), q - vec3(a,b,c))
        return mix(mix(mix(G(0,0,0), G(1,0,0), w.x), mix(G(0,1,0), G(1,1,0), w.x), w.y), mix(mix(G(0,0,1), G(1,0,1), w.x), mix(G(0,1,1), G(1,1,1), w.x), w.y), w.z); }
      void main() {
        vec3 p = vec3(vUv, uLayer);
        float pf = 0., a = .55, f = 4.; for (int i = 0; i < 4; i++) { pf += a * perlin(p, f); f *= 2.; a *= .5; }
        pf = sat(pf * .95 + .5);
        float w4 = worley(p, 4.), w8 = worley(p, 8.), w16 = worley(p, 16.), w28 = worley(p, 28.);
        float big = w4 * .625 + w8 * .25 + w16 * .125;
        outColor = vec4(sat(remap(pf, big * -.55 + .22, 1., 0., 1.) * .55 + big * .5), big, w8 * .55 + w16 * .3 + w28 * .15, pf);
      }`, u);
    P.map = new Pass(gl, NOISE + /* glsl */`
      float tn(vec2 p, float f, float s) { p *= f; vec2 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q);
        #define H(a,b) h12(mod(i + vec2(a,b), f) + s)
        return mix(mix(H(0,0), H(1,0), q.x), mix(H(0,1), H(1,1), q.x), q.y); }
      float tf(vec2 p, float f, float s, int n) { float r = 0., a = .5, t = 0.; for (int i = 0; i < n; i++) { r += a * tn(p, f, s + float(i) * 17.); t += a; a *= .52; f *= 2.; } return r / t; }
      float tw(vec2 p, float f, float s) { p *= f; vec2 i = floor(p), q = fract(p); float m = 1.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 o = vec2(x, y), r = o + h22(mod(i + o, f) + s) - q; m = min(m, dot(r, r)); } return 1. - sqrt(m); }
      void main() {
        float a = tf(vUv, 5., 3., 5), b = tw(vUv, 9., 40.) * .6 + tw(vUv, 19., 71.) * .4;
        float r = sat((a * .6 + b * .48 - .3) * 1.95);                       // spread so "cover" is close to a real fraction
        float st = tf(vUv + .03 * vec2(tf(vUv, 6., 9., 3), tf(vUv, 6., 5., 3)), 8., 23., 6);
        outColor = vec4(r, sat((tf(vUv, 7., 90., 3) - .5) * 2. + .5), sat((st - .5) * 2.1 + .5), sat((tf(vUv, 12., 150., 5) - .5) * 1.9 + .5));
      }`, u);
    P.trans = new Pass(gl, NOISE + ATMOSPHERE + /* glsl */`
      void main() {
        float H = sqrt(RT * RT - RG * RG), rho = vUv.y * H, r = sqrt(rho * rho + RG * RG), dm = RT - r, d = dm + vUv.x * (rho + H - dm);
        float mu = d == 0. ? 1. : clamp((H * H - rho * rho - d * d) / (2. * r * d), -1., 1.); vec3 od = vec3(0.), a, b, e; float dt = d / 40.;
        for (int i = 0; i < 40; i++) { float t = (float(i) + .5) * dt; medium(sqrt(r * r + t * t + 2. * r * mu * t) - RG, a, b, e); od += e * dt; }
        outColor = vec4(exp(-od), 1.);
      }`, u);
    P.multi = new Pass(gl, NOISE + ATMOSPHERE + /* glsl */`
      void main() {
        float mu = vUv.x * 2. - 1., h = vUv.y * 60. + .01; vec3 S = vec3(0.), F = vec3(0.), sd = vec3(sqrt(1. - mu * mu), mu, 0.);
        for (int i = 0; i < 64; i++) {
          float k = (float(i) + .5) / 64., y = 1. - 2. * k, ph = 2.399963 * float(i); vec3 d = vec3(cos(ph) * sqrt(1. - y * y), y, sin(ph) * sqrt(1. - y * y));
          float r = RG + h, g = toGround(r, d.y), tm = g > 0. ? g : toTop(r, d.y), dt = tm / 20.; vec3 T = vec3(1.), a, b, e;
          for (int j = 0; j < 20; j++) { float t = (float(j) + .3) * dt; vec3 p = vec3(0., r, 0.) + d * t; float rr = length(p); medium(rr - RG, a, b, e);
            vec3 st = exp(-e * dt), s = a + b, w = (1. - st) / max(e, 1e-7); S += T * s * trans(rr - RG, dot(p / rr, sd)) * w * .0795775; F += T * s * w; T *= st; }
          if (g > 0.) S += T * .3 / WPI * max(mu, 0.) * trans(0., mu);
        }
        outColor = vec4(S / 64. / (1. - F / 64.), 1.);
      }`, u);
    P.lut = new Pass(gl, NOISE + ATMOSPHERE + /* glsl */`
      uniform vec3 uSunDir, uSunE, uMoonDir, uMoonE, uGlow; uniform float uLutMake;
      void main() {
        float az = (vUv.x - .5) * 2. * WPI, v = vUv.y * 2. - 1., l = sign(v) * v * v * WPI * .5; vec3 d = vec3(sin(az) * cos(l), sin(l), -cos(az) * cos(l));
        float r = RG + .12, g = toGround(r, d.y), tm = g > 0. ? g : toTop(r, d.y); vec3 T = vec3(1.), L = vec3(0.), a, b, e; float cs = dot(d, uSunDir), cm = dot(d, uMoonDir), t0 = 0.;
        for (int i = 0; i < 30; i++) {
          float k = (float(i) + 1.) / 30., t1 = tm * k * k, dt = t1 - t0, t = t0 + dt * .4; t0 = t1; vec3 p = vec3(0., r, 0.) + d * t; float rr = length(p), h = rr - RG; vec3 up = p / rr; medium(h, a, b, e);
          float ms = dot(up, uSunDir), mm = dot(up, uMoonDir);
          vec3 s = uSunE * ((a * phaseR(cs) + b * phaseM(cs)) * trans(h, ms) + (a + b) * textureLod(uMulti, vec2(ms * .5 + .5, h / 60.), 0.).rgb)
                 + uMoonE * ((a * phaseR(cm) + b * phaseM(cm)) * trans(h, mm) + (a + b) * textureLod(uMulti, vec2(mm * .5 + .5, h / 60.), 0.).rgb);
          vec3 st = exp(-e * dt); L += T * s * (1. - st) / max(e, 1e-7); T *= st;
        }
        L += uGlow * (.55 + .45 * exp(-max(d.y, 0.) * 5.));
        outColor = vec4(L * uLutMake, 1.);
      }`, u);
    const sky = `#define LIGHT 5\n#define FINE true\n${NOISE}${ATMOSPHERE}${SKY_READ}${CLOUDS}${MARCH}${NIGHT}`;
    P.low = new Pass(gl, sky + /* glsl */`
      uniform mat4 uRay; uniform vec2 uSub, uFull; uniform float uJit;
      void main() { vec2 px = floor(gl_FragCoord.xy) * 4. + uSub + .5; vec4 q = uRay * vec4(px / uFull * 2. - 1., 1., 1.); vec3 d = normalize(q.xyz / q.w); float j = fract(ign(gl_FragCoord.xy) + uJit);
        vec4 c = cloudySky(d, j); c.rgb += aurora(d) * c.a * uNightAmt; outColor = c; }`, u, { name: 'clouds' });
    P.blend = new Pass(gl, /* glsl */`
      uniform sampler2D uLow, uHist; uniform mat4 uRay, uPrevRay; uniform vec2 uSub, uFull, uMoved; uniform float uFresh, uHistScale, uFlow; uniform vec4 uCloud;
      vec4 smoothLow(vec2 at) {   // a soft curve through the coarse picture's sixteen nearest points
        vec2 n = vec2(textureSize(uLow, 0)), p = at * n - .5, i = floor(p), f = p - i, g = 1. - f; vec2 a = g * g * g / 6., b = (4. - 3. * f * f * (2. - f)) / 6., c = (4. - 3. * g * g * (2. - g)) / 6., d = f * f * f / 6., s0 = a + b, s1 = c + d, p0 = (i - .5 + b / s0) / n, p1 = (i + 1.5 + d / s1) / n;
        return (texture(uLow, p0) * s0.x + texture(uLow, vec2(p1.x, p0.y)) * s1.x) * s0.y + (texture(uLow, vec2(p0.x, p1.y)) * s0.x + texture(uLow, p1) * s1.x) * s1.y;
      }
      void main() {
        vec2 px = floor(gl_FragCoord.xy), sub = mod(px, 4.); vec4 now = texture(uLow, (px + .5 - uSub + 1.5) / 4. / vec2(textureSize(uLow, 0)));
        vec4 q = uRay * vec4(vUv * 2. - 1., 1., 1.); vec3 way = q.xyz / q.w;
        if (dot(uMoved, uMoved) > 0.) { vec3 d = normalize(way); float s = max(d.y, .02) * 6360., b = uCloud.x + uCloud.y * .35; d *= sqrt(s * s + 12720. * b) - s; d.xz += uMoved; way = d; }   // where this bit of cloud was a frame ago
        vec4 c = uPrevRay * vec4(way, 1.); vec2 was = c.xy / c.w * .5 + .5;
        bool lost = uFresh > .5 || c.w <= 0. || any(lessThan(was, vec2(0.))) || any(greaterThan(was, vec2(1.)));
        if (lost) { outColor = now; return; }
        vec4 h = texture(uHist, was); h.rgb *= uHistScale;
        outColor = sub == uSub ? mix(h, texelFetch(uLow, ivec2(px / 4.), 0), .5) : h;
        if (uFlow > 0.) outColor = mix(outColor, smoothLow((px + .5 - uSub + 1.5) / 4. / vec2(textureSize(uLow, 0))), uFlow);
      }`, u, { name: 'cloud-history' });
    P.cube = new Pass(gl, `#define LIGHT 3\n#define FINE false\n${NOISE}${ATMOSPHERE}${SKY_READ}${CLOUDS}${MARCH}${NIGHT}` + /* glsl */`
      uniform float uFace, uJit; uniform sampler2D uSkyline; uniform vec3 uOpen;
      void main() {
        vec2 q = vUv * 2. - 1.; int f = int(uFace);
        vec3 d = f == 0 ? vec3(1., -q.y, -q.x) : f == 1 ? vec3(-1., -q.y, q.x) : f == 2 ? vec3(q.x, 1., q.y) : f == 3 ? vec3(q.x, -1., -q.y) : f == 4 ? vec3(q.x, -q.y, 1.) : vec3(-q.x, -q.y, -1.);
        d = normalize(d); vec4 c = d.y > -.02 ? cloudySky(d, ign(gl_FragCoord.xy)) : vec4(0., 0., 0., 1.);
        float ridge = textureLod(uSkyline, vec2(atan(d.x, -d.z) / (2. * WPI) + .5, .5), 0.).r;
        vec3 land = mix(uGroundUp * .4, mix(skyLight(normalize(vec3(d.x, .3, d.z))), uOpen, uGrey), .3);
        outColor = vec4(min(mix(d.y < -.01 ? uGroundUp : land, skyLight(d) * c.a + c.rgb + aurora(d) * uNightAmt * c.a, smoothstep(-.03, .02, d.y - ridge)), vec3(400.)), 1.);
      }`, u, { name: 'sky-cube' });
    P.measure = new Pass(gl, `${NOISE}${ATMOSPHERE}${SKY_READ}${CLOUDS}` + /* glsl */`
      uniform samplerCube uCube; uniform vec3 uCloudDir;
      void main() {
        int k = int(gl_FragCoord.x); vec3 s = vec3(0.);
        if (k == 9) { float tau = 0.; vec3 d = normalize(vec3(uCloudDir.x, max(uCloudDir.y, .06), uCloudDir.z)); float t0 = uCloud.x / d.y, dt = uCloud.y / d.y / 24.; for (int i = 0; i < 24; i++) tau += cloudAt(d * (t0 + (float(i) + .5) * dt), false) * dt * 64.; outColor = vec4(exp(-tau * .55), 0., 0., 1.); return; }
        if (k > 9) { for (int i = 0; i < 32; i++) { float a = float(i) * .19635, y = k == 10 ? .3 + .6 * float(i % 4) / 3. : .04 + .05 * float(i % 4); s += skyLight(normalize(vec3(sin(a), y * 1.4, cos(a)))); } outColor = vec4(s / 32., 1.); return; }
        for (int i = 0; i < 256; i++) {
          float y = 1. - 2. * (float(i) + .5) / 256., p = 2.399963 * float(i), r = sqrt(1. - y * y); vec3 d = vec3(cos(p) * r, y, sin(p) * r), c = textureLod(uCube, d, 2.).rgb;
          s += c * (k == 0 ? .282095 : k == 1 ? .488603 * d.y : k == 2 ? .488603 * d.z : k == 3 ? .488603 * d.x : k == 4 ? 1.092548 * d.x * d.y : k == 5 ? 1.092548 * d.y * d.z : k == 6 ? .315392 * (3. * d.z * d.z - 1.) : k == 7 ? 1.092548 * d.x * d.z : .546274 * (d.x * d.x - d.y * d.y));
        }
        outColor = vec4(s * 4. * WPI / 256., 1.);
      }`, u, { name: 'ambient-measure' });
    P.shadow = new Pass(gl, NOISE + ATMOSPHERE + CLOUDS + /* glsl */`
      uniform vec3 uCloudDir, uCloudShadowAt; uniform float uEase;
      void main() {
        vec3 d = normalize(vec3(uCloudDir.x, max(uCloudDir.y, .12), uCloudDir.z)), o = vec3((vUv.x * 2. - 1.) * uCloudShadowAt.z, 0., (vUv.y * 2. - 1.) * uCloudShadowAt.z);
        float tau = 0., t0 = uCloud.x / d.y, dt = min(uCloud.y / d.y, 12.) / 10.;
        for (int i = 0; i < 10; i++) tau += cloudAt(o + d * (t0 + (float(i) + .5) * dt), false) * dt * 64.;
        outColor = vec4(exp(-tau * .55), 0., 0., uEase);
      }`, u, { name: 'cloud-shadow', blending: THREE.NormalBlending }); P.shadow.material.transparent = true;
  }

  private makeDome() {
    const m = new THREE.RawShaderMaterial({
      name: 'sky', glslVersion: THREE.GLSL3, uniforms: this.U, depthWrite: false, depthFunc: THREE.LessEqualDepth, side: THREE.DoubleSide,
      vertexShader: 'in vec3 position; out vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: `precision highp float; precision highp sampler2D; precision highp sampler3D;\n#define WX_DOME\n${NOISE}${ATMOSPHERE}${SKY_READ}${AMBIENT}` + /* glsl */`
        in vec2 vUv; out vec4 outColor;
        uniform sampler2D uSkyPic; uniform mat4 uRay; uniform vec3 uSunDir, uSunE, uMoonDir, uFlash, uCamPos; uniform float uPre, uNightAmt, uRainbow; uniform mat3 uStars;
${AIR}
        vec3 moonFace(vec3 d) {
          const float R = .0082; float c = dot(d, uMoonDir); if (c < cos(R * 1.15)) return vec3(-1.);
          vec3 u = normalize(cross(vec3(0., 1., 0.), uMoonDir)), v = cross(uMoonDir, u); vec2 q = vec2(dot(d, u), dot(d, v)) / R; float r2 = dot(q, q); if (r2 > 1.) return vec3(-1.);
          vec3 n = u * q.x + v * q.y - uMoonDir * sqrt(1. - r2); float lit = smoothstep(-.02, .12, dot(n, uSunDir));
          vec2 s = q / (1. + sqrt(1. - r2)) * 2.1; float sea = smoothstep(.42, .62, fbm2(s * 1.5 + 3.7)) * smoothstep(1.4, .3, length(s - vec2(-.25, .3)));
          float rough = fbm2(s * 9.); vec2 ray = s - vec2(.12, -.95); float tycho = exp(-dot(ray, ray) * 26.) + .2 * smoothstep(.1, .9, vn(vec2(atan(ray.y, ray.x) * 6., 2.))) * exp(-length(ray) * 1.6);
          return vec3(1., .96, .9) * (mix(.95, .5, sea) * (.8 + .3 * rough) + tycho * .22) * (lit + .006) * smoothstep(1., .9, r2);
        }
        void main() {
          vec4 q = uRay * vec4(vUv * 2. - 1., 1., 1.); vec3 d = normalize(q.xyz / q.w); vec4 cl = texture(uSkyPic, vUv); vec3 c = skyLight(d);
          float mu = dot(d, uSunDir), ang = acos(clamp(mu, -1., 1.)), solid = 1.;
          // Milky Way
          vec3 g = transpose(uStars) * d; float up = smoothstep(-.02, .25, d.y);
          if (uNightAmt > .01) {
            vec3 pole = vec3(-.8677, -.1981, .4560), core = vec3(-.0549, -.8734, -.4838); float b = asin(clamp(dot(g, pole), -1., 1.)), k = dot(g, core) * .5 + .5; vec2 w = vec2(atan(dot(g, cross(pole, core)), dot(g, core)) * 2.4, b * 5.);
            float n = fbm2(w * 2.2 + 7.), dark = smoothstep(.36, .72, fbm2(w * 1.6 + vec2(2., 9.))) * exp(-b * b * 60.);
            c += vec3(.86, .92, 1.) * exp(-b * b * mix(38., 17., k * k)) * (.3 + .9 * n) * (1. - dark * .8) * (.35 + 1.5 * k * k) * uNightAmt * uNightAmt * .05 * up;
          }
          vec3 moon = moonFace(d); float mt = 1.;
          if (moon.x >= 0.) { vec3 t = trans(.1, max(d.y, 0.)); c += moon * t * min(.045 * uPre, 1.9); solid = 0.; }
          const float SR = .0072;
          #ifdef WX_LAKE
          if (uMirrorAir.x < .5)   // the lake works out the sun's reflection by itself: as a disc it would break into blocks
          #endif
          if (ang < SR && d.y > -.02) { float e = sqrt(max(0., 1. - ang * ang / (SR * SR))); vec3 limb = pow(vec3(e), vec3(.4, .53, .67)); c += uSunE * trans(.1, d.y) * limb * min(2600., 9000. / max(uPre, 1.)) * smoothstep(-.02, .0, d.y); }
          c = c * cl.a + cl.rgb;
          if (uFlash.x > 0.) { vec2 h = normalize(d.xz + 1e-5); float near = sat(dot(h, uFlash.yz)); float puff = lum(cl.rgb) / (lum(cl.rgb) + lum(uSH[0]) * .3 + 1e-4);
            c += vec3(.74, .82, 1.) * uFlash.x * (1. - cl.a) * (.12 + 1.5 * pow(near, 24.) * exp(-abs(d.y - .16) * 3.2) + .35 * pow(near, 4.)) * (.35 + 1.1 * puff); }
          if (uCity.x + uCity.y > 0.) { float up = max(d.y, 0.), near = .35 + .65 * smoothstep(-.3, .9, dot(normalize(d.xz + 1e-5), vec2(0., -1.))); c += uCity.rgb * near * ((1. - cl.a) * (.25 + 1.1 * exp(-up * 3.2)) * (.55 + .9 * lum(cl.rgb) / (lum(cl.rgb) + lum(uSH[0]) * .4 + 1e-5)) + .5 * exp(-up * 9.)); }
          if (d.y < 0.) c = mix(c, airGlow(d), smoothstep(0., -.06, d.y));
          c = throughAir(c, uCamPos, uCamPos + d * 9000.) + 0.;
          outColor = vec4(min(max(c, 0.), vec3(30000.)), 1.);
        }`,
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 900; mesh.name = 'sky'; mesh.userData.weather = { shelter: false };
    return mesh;
  }

  private makeStars() {
    const raw = atob(STARS), n = raw.length / 6, pos = new Float32Array(n * 3), info = new Float32Array(n * 2); const at = (i: number) => raw.charCodeAt(i);
    for (let i = 0; i < n; i++) {
      const o = i * 6, ra = (at(o) | (at(o + 1) << 8)) / 65535 * Math.PI * 2; let de = at(o + 2) | (at(o + 3) << 8); if (de > 32767) de -= 65536; const d = de / 32767 * Math.PI / 2;
      pos.set([Math.cos(d) * Math.cos(ra), Math.cos(d) * Math.sin(ra), Math.sin(d)], i * 3); info.set([at(o + 4) / 30 - 2, at(o + 5) * 120], i * 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('info', new THREE.BufferAttribute(info, 2));
    const m = new THREE.RawShaderMaterial({
      name: 'stars', glslVersion: THREE.GLSL3, uniforms: this.U, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: NOISE.replace(/^/, 'precision highp float;\n') + /* glsl */`
        in vec3 position; in vec2 info; out vec3 vC; out float vS; uniform mat3 uStars; uniform mat4 uSkyView; uniform float uTime, uNightAmt, uDpr, uStarFog;
        void main() {
          vec3 d = uStars * position; gl_Position = uSkyView * vec4(d, 1.); gl_Position.z = gl_Position.w;
          float t = info.y, flux = pow(2.512, 1.6 - info.x); vec3 k = t < 6600. ? vec3(1., pow(t / 6600., .55), pow(t / 6600., 1.5)) : vec3(pow(6600. / t, .5), pow(6600. / t, .25), 1.);
          float s = position.x * 917. + position.y * 311., tw = 1. + .4 * exp(-d.y * 3.5) * sin(uTime * (5. + 5. * fract(s)) + s * 40.);
          float ext = exp(-.28 / max(d.y + .03, .03)) * smoothstep(0., .06, d.y); vS = (1.35 + .75 * min(1.8, sqrt(flux) * .42)) * uDpr * 1.6;
          vC = mix(vec3(1.), k, .8) * min(pow(flux, .78), 9.) * .95 * tw * ext * uNightAmt * uStarFog; gl_PointSize = vS; if (uNightAmt < .01 || lum(vC) < .002) gl_Position = vec4(2., 2., 2., 1.);
        }`,
      fragmentShader: `precision highp float; in vec3 vC; in float vS; out vec4 outColor; uniform sampler2D uSkyPic; uniform vec2 uRes;
        void main() { vec2 q = gl_PointCoord * 2. - 1.; float a = exp(-dot(q, q) * 4.2); outColor = vec4(vC * a * texture(uSkyPic, gl_FragCoord.xy / uRes).a, 1.); }`,
    });
    const s = new THREE.Points(g, m); s.frustumCulled = false; s.renderOrder = 901; s.name = 'stars'; s.userData.weather = { shelter: false };
    return s;
  }

  private makeTrails() {
    const from = this.stars.geometry, g = new THREE.InstancedBufferGeometry(); g.setAttribute('corner', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 0, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = from.attributes.position.count;
    g.setAttribute('star', new THREE.InstancedBufferAttribute(from.attributes.position.array as Float32Array, 3)); g.setAttribute('info', new THREE.InstancedBufferAttribute(from.attributes.info.array as Float32Array, 2));
    const m = new THREE.RawShaderMaterial({
      name: 'star-trails', glslVersion: THREE.GLSL3, uniforms: this.U, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: NOISE.replace(/^/, 'precision highp float;\n') + /* glsl */`
        in vec2 corner; in vec3 star; in vec2 info; out vec3 vC; out vec2 vP; flat out float vLen; uniform mat3 uStars, uStarsWas; uniform mat4 uSkyView; uniform vec2 uRes; uniform float uNightAmt, uDpr, uStarFog;
        void main() {
          vec3 d = uStars * star, w = uStarsWas * star; vec4 a = uSkyView * vec4(d, 1.), b = uSkyView * vec4(w, 1.); gl_Position = vec4(2., 2., 2., 1.); if (a.w < .02 || b.w < .02 || uNightAmt < .01) return;
          float t = info.y, flux = pow(2.512, 1.6 - info.x); vec3 k = t < 6600. ? vec3(1., pow(t / 6600., .55), pow(t / 6600., 1.5)) : vec3(pow(6600. / t, .5), pow(6600. / t, .25), 1.);
          float ext = exp(-.28 / max(d.y + .03, .03)) * smoothstep(0., .06, d.y), size = (1.35 + .75 * min(1.8, sqrt(flux) * .42)) * uDpr * .8;
          vec2 p = a.xy / a.w * uRes * .5, q = b.xy / b.w * uRes * .5, v = p - q; float l = length(v); v = l > .01 ? v / l : vec2(1., 0.); l = min(l, 400.); q = p - v * l;
          vC = mix(vec3(1.), k, .8) * min(pow(flux, .78), 9.) * .95 * ext * uNightAmt * uStarFog / (1. + l / (size * 9.)); if (lum(vC) < .002) return;
          vP = vec2(corner.x, mix(-1., l / size + 1., corner.y)); vLen = l / size; gl_Position = vec4((q + v * vP.y * size + vec2(-v.y, v.x) * vP.x * size) / uRes * 2., 1., 1.);
        }`,
      fragmentShader: `precision highp float; in vec3 vC; in vec2 vP; flat in float vLen; out vec4 outColor; uniform sampler2D uSkyPic; uniform vec2 uRes;
        void main() { vec2 q = vec2(vP.x, vP.y - clamp(vP.y, 0., vLen)); float a = exp(-dot(q, q) * 4.2) * mix(1., .25 + .75 * vP.y / max(vLen, .01), min(vLen * .2, 1.)); outColor = vec4(vC * a * texture(uSkyPic, gl_FragCoord.xy / uRes).a, 1.); }`,
    });
    const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.renderOrder = 901; s.name = 'star-trails'; s.visible = false; s.userData.weather = { shelter: false }; return s;
  }

  /** The one-off work. Yields between batches so the page stays responsive while it loads. */
  async build(progress?: (n: number) => void) {
    const u = this.local; const n = this.opts.noise;
    this.p.map.run(this.map);
    for (let i = 0; i < n; i++) {
      u.uLayer.value = (i + 0.5) / n; this.p.noise.run(this.noise as any, i);
      if (i % 12 === 11) { progress?.(i / n); await new Promise((r) => setTimeout(r)); if (this.stop) return; }
    }
  }
  resize(w: number, h: number) {
    const lw = Math.ceil(w / 4), lh = Math.ceil(h / 4);
    this.low.setSize(lw, lh); for (const t of this.hist) t.setSize(lw * 4, lh * 4);
    this.local.uFull.value.set(lw * 4, lh * 4); this.fresh = 1;
  }
  /** Forget the carried-over picture: after a camera cut or a jump in time. */
  cut() { this.fresh = 1; this.envDirty = true; }

  /** Tables, sky cube and measurements. `now` in seconds; `rush` finishes everything this frame. */
  prepare(now: number, rush = false) {
    const run = this.flow, digits = run ? 5 : 3;
    const U = this.U, P = this.p, L = this.local, f = (x: number, n = 4) => x.toPrecision(n);
    const air = `${f(U.uHaze.value, run ? 3 : 2)}|${f(U.uDust.value, run ? 3 : 2)}`;
    if (air !== this.airKey) { this.airKey = air; P.trans.run(this.trans); P.multi.run(this.multi); this.lutKey = ''; }
    const sun = U.uSunDir.value, moon = U.uMoonDir.value, key = `${f(sun.x, digits)}${f(sun.y, digits)}${f(sun.z, digits)}${f(moon.y, digits - 1)}${f(U.uMoonE.value.x, digits - 1)}`;
    const pre = U.uPre.value;
    if (key !== this.lutKey || Math.abs(Math.log(pre / this.cubeScale)) > 0.3) { this.lutKey = key; this.cubeScale = pre; L.uLutMake.value = 1; P.lut.run(this.lut); }
    U.uLutScale.value = pre / this.cubeScale;
    const every = rush ? 6 : run ? run.faces : 1;
    if (this.face > 0 || this.envDirty || now - this.lastEnv > (run ? run.gap : 2.5)) for (let i = 0; i < every; i++) {
      L.uFace.value = this.face; this.cube.texture.generateMipmaps = this.face === 5; P.cube.run(this.cube, this.face);
      if (++this.face === 6) { this.face = 0; this.envDirty = false; this.lastEnv = now; this.finishEnv(pre, rush); if (run && !rush) break; }
    }
    L.uEase.value = run && !rush ? run.ease : 1; if (rush || this.frame % (run ? 2 : 24) === 0) P.shadow.run(this.shadow);
  }
  /** Exposure the reflections were made at, so they can be corrected if it drifts. */
  envPre = 1; measuredPre = 1; onMeasure?: () => void;
  private finishEnv(pre: number, sync: boolean) {
    (this as any).environment = this.pmrem.fromCubemap(this.cube.texture, this.environment as any); this.envPre = pre; this.envGlow = this.glow.all;
    this.p.measure.run(this.measure); const g = { ...this.glow };
    const buf = new Float32Array(48);
    const take = () => { const F = this.flow; if (F && !sync) { const T = F.true; for (let i = 0; i < 9; i++) T.sh[i].fromArray(buf, i * 4).divideScalar(pre * g.all); T.over = buf[36]; T.top.fromArray(buf, 40).divideScalar(pre * g.clear); T.low.fromArray(buf, 44).divideScalar(pre * g.clear); return; }
      for (let i = 0; i < 9; i++) this.sh[i].fromArray(buf, i * 4).divideScalar(pre); this.overhead = buf[36]; this.clearTop.fromArray(buf, 40).divideScalar(pre); this.clearLow.fromArray(buf, 44).divideScalar(pre); this.measuredPre = pre; this.onMeasure?.(); };
    if (sync) { this.gl.readRenderTargetPixels(this.measure, 0, 0, 12, 1, buf); take(); return; }
    if (this.reading) return; this.reading = true;
    this.gl.readRenderTargetPixelsAsync(this.measure, 0, 0, 12, 1, buf).then(take, () => {}).finally(() => { this.reading = false; });
  }

  /** Time is running fast. faces: how many of the cube's six to draw a frame; gap: seconds between fresh ones. true: the last measurements, as a share of how bright the sky ought to be. */
  flow: { faces: number; gap: number; ease: number; true: Measured; now: Measured } | null = null;
  /** How bright the sky ought to be this moment, with these clouds and with none: see `skyGlow`. The world sets it every frame while time runs. */
  glow = { all: 1, clear: 1 }; private envGlow = 1;
  /** How much brighter the sky has become since its reflections were drawn. */
  get sinceEnv() { return this.flow ? Math.min(8, Math.max(0.125, this.glow.all / this.envGlow)) : 1; }
  /** And how its colour has changed since. */
  tint(out: THREE.Vector3) { const F = this.flow; if (!F) return out.set(1, 1, 1); const a = F.now.sh[0], b = F.true.sh[0], l = (v: THREE.Vector3) => Math.max(1e-9, v.x * 0.2126 + v.y * 0.7152 + v.z * 0.0722), k = l(b) / l(a), c = (x: number, y: number) => Math.min(2, Math.max(0.5, (x / Math.max(y, 1e-9)) * k)); return out.set(c(a.x, b.x), c(a.y, b.y), c(a.z, b.z)); }
  /** Starts, or stops, keeping up with a fast clock. What's on screen carries straight on. */
  run(on: boolean) {
    if (!on) { this.flow = null; return; } if (this.flow) return; const g = this.glow, of = (): Measured => ({ sh: this.sh.map((v) => v.clone().divideScalar(g.all)), over: this.overhead, top: this.clearTop.clone().divideScalar(g.clear), low: this.clearLow.clone().divideScalar(g.clear) });
    this.envGlow = g.all; this.flow = { faces: 1, gap: 2.5, ease: 1, true: of(), now: of() };
  }
  /** Moves the light towards the latest measurement, at this moment's brightness. k: how far. */
  follow(k: number, over: number) {
    const F = this.flow; if (!F) return; const { true: T, now: N } = F, g = this.glow; N.sh.forEach((v, i) => this.sh[i].copy(v.lerp(T.sh[i], k)).multiplyScalar(g.all)); N.over += (T.over - N.over) * over; this.overhead = N.over;
    this.clearTop.copy(N.top.lerp(T.top, k)).multiplyScalar(g.clear); this.clearLow.copy(N.low.lerp(T.low, k)).multiplyScalar(g.clear);
  }

  /** This frame's share of the cloud picture. */
  clouds(prevRay: THREE.Matrix4, preRatio: number) {
    const L = this.local, k = ORDER[this.frame % 16]; L.uSub.value.set(k % 4, k >> 2); L.uJit.value = (this.frame * 0.618034) % 1;
    this.p.low.run(this.low);
    const [to, from] = this.frame % 2 ? this.hist : [this.hist[1], this.hist[0]];
    L.uHist.value = from.texture; L.uPrevRay.value.copy(prevRay); L.uHistScale.value = preRatio; L.uFresh.value = this.fresh; this.fresh = 0;
    this.p.blend.run(to); this.U.uSkyPic.value = to.texture; this.frame++;
  }
  /** The raw cube of the sky that its light is measured from: small and soft, but it covers every direction. */
  get around() { return this.cube.texture; }
  /** A second pair of eyes for the clouds: a lake's reflection needs its own picture of them, because it sees sky the camera doesn't. */
  second(): SecondSky { return { low: picture(1, 1), hist: [picture(1, 1), picture(1, 1)], frame: 0, fresh: 1, full: new THREE.Vector2(), was: new THREE.Matrix4() }; }
  /** Draws them for this view, whose way of seeing is already in `uRay`, and leaves the picture in `uSkyPic`. */
  reflected(v: SecondSky, w: number, h: number, ray: THREE.Matrix4, sees: THREE.Matrix4, preRatio: number, afresh = false) {
    const L = this.local, lw = Math.ceil(w / 4), lh = Math.ceil(h / 4), full = (L.uFull.value as THREE.Vector2).clone(), low = L.uLow.value, sub = (L.uSub.value as THREE.Vector2).clone(), fresh = L.uFresh.value;
    if (v.low.width !== lw || v.low.height !== lh) { v.low.setSize(lw, lh); for (const t of v.hist) t.setSize(lw * 4, lh * 4); v.fresh = 1; } if (afresh) v.fresh = 1; v.full.set(lw * 4, lh * 4);
    const k = ORDER[v.frame % 16]; L.uFull.value.copy(v.full); L.uSub.value.set(k % 4, k >> 2); L.uJit.value = (v.frame * 0.618034 + 0.31) % 1; this.U.uRay.value.copy(ray); this.p.low.run(v.low);
    const [to, from] = v.frame % 2 ? v.hist : [v.hist[1], v.hist[0]]; L.uLow.value = v.low.texture; L.uHist.value = from.texture; L.uPrevRay.value.copy(v.was); L.uHistScale.value = preRatio; L.uFresh.value = v.fresh; v.fresh = 0;
    this.p.blend.run(to); this.U.uSkyPic.value = to.texture; v.frame++; v.was.copy(sees); L.uFull.value.copy(full); L.uLow.value = low; L.uSub.value.copy(sub); L.uFresh.value = fresh;
  }
  dispose() {
    for (const p of Object.values(this.p)) p.dispose();
    for (const t of [this.trans, this.multi, this.lut, this.map, this.noise, this.cube, this.low, ...this.hist, this.measure, this.shadow]) t.dispose();
    this.environment?.dispose(); this.pmrem.dispose();
    for (const o of [this.dome, this.stars, this.trails]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); }
  }
}
