// Shader building blocks shared by every pass and every material in the kit.
// Lengths are metres in the scene and kilometres in the sky. +y is up, −z is the way a new camera faces.

import { RIDGE } from './terrain';

export const NOISE = /* glsl */`
#ifndef WX_NOISE
#define WX_NOISE
const float WPI = 3.14159265;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec3 h31(float p) { vec3 q = fract(vec3(p) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
vec3 h33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + 1.), f.x), f.y); }
// Noise that changes with height too. Sliding a flat one sideways as it climbs draws slanting stripes on anything upright
float vn3(vec3 p) { float i = floor(p.y), f = p.y - i; return mix(vn(p.xz + i * 17.31), vn(p.xz + (i + 1.) * 17.31), f * f * (3. - 2. * f)); }
float fbm2(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s / .9375; }
float remap(float v, float a, float b, float c, float d) { return c + (v - a) * (d - c) / (b - a); }
float sat(float x) { return clamp(x, 0., 1.); }
float lum(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
float hg(float c, float g) { float k = 1. + g * g - 2. * g * c; return (1. - g * g) / (4. * WPI * k * sqrt(k)); }
#endif
`;

/** The clean atmosphere: Rayleigh, Mie and ozone, with light bounced many times (after Hillaire 2020). */
export const ATMOSPHERE = /* glsl */`
const float RG = 6360., RT = 6460.;
uniform sampler2D uTrans, uMulti;
uniform float uHaze, uDust;
void medium(float h, out vec3 sR, out vec3 sM, out vec3 ext) {
  float m = exp(-h / 1.2) * uHaze;
  sR = vec3(5.802, 13.558, 33.1) * 1e-3 * exp(-h / 8.);
  sM = 3.996e-3 * m * mix(vec3(1.), vec3(1., .8, .54), uDust);
  ext = sR + sM + m * mix(vec3(.6e-3), vec3(.5e-3, 1.7e-3, 4e-3), uDust) + vec3(.65, 1.881, .085) * 1e-3 * max(0., 1. - abs(h - 25.) / 15.);
}
vec2 transUv(float h, float mu) {
  float r = RG + h, H = sqrt(RT * RT - RG * RG), rho = sqrt(max(0., r * r - RG * RG));
  float d = max(0., -r * mu + sqrt(max(0., r * r * (mu * mu - 1.) + RT * RT)));
  return vec2((d - (RT - r)) / (rho + H - (RT - r)), rho / H);
}
/** Sunlight left after crossing the air to height h, including the Earth getting in the way. */
vec3 trans(float h, float mu) {
  float r = RG + h, hor = -sqrt(max(0., 1. - RG * RG / (r * r)));
  return textureLod(uTrans, transUv(h, max(mu, hor)), 0.).rgb * smoothstep(-.0047, .0047, mu - hor);
}
float toTop(float r, float mu) { return -r * mu + sqrt(max(0., r * r * (mu * mu - 1.) + RT * RT)); }
float toGround(float r, float mu) { float q = r * r * (mu * mu - 1.) + RG * RG; return mu < 0. && q > 0. ? -r * mu - sqrt(q) : -1.; }
float phaseR(float c) { return .0596831 * (1. + c * c); }
float phaseM(float c) { float g = mix(.78, .66, uDust), k = 1. + g * g - 2. * g * c; return .1193662 * (1. - g * g) * (1. + c * c) / ((2. + g * g) * k * sqrt(k)); }
`;

/** Reading the finished sky. */
export const SKY_READ = /* glsl */`
uniform sampler2D uSkyLut;
uniform float uLutScale;
vec3 skyLight(vec3 d) {
  float l = asin(clamp(d.y, -1., 1.)) / (WPI * .5);
  return textureLod(uSkyLut, vec2(atan(d.x, -d.z) / (2. * WPI) + .5, .5 + .5 * sign(l) * sqrt(abs(l))), 0.).rgb * uLutScale;
}
`;

/** What the clouds are made of. p is in kilometres from the point under the camera. */
export const CLOUDS = /* glsl */`
uniform highp sampler3D uNoise;
uniform sampler2D uMap;
uniform vec4 uCloud;      // base km, depth km, cover, build
uniform vec3 uCloudMore;  // solidity, wisps, —
uniform vec3 uDrift;      // km the layer has blown, and how far it has churned
float layerH(vec3 p) { return (p.y + dot(p.xz, p.xz) / (2. * 6360.) - uCloud.x) / uCloud.y; }
float cloudAt(vec3 p, bool fine) {
  float h = layerH(p);
  if (h <= 0. || h >= 1.) return 0.;
  vec2 w = p.xz + uDrift.xy;
  vec4 m = textureLod(uMap, w / 46., 0.);
  float sag = smoothstep(.7, 1., uCloud.z) * (.1 + .16 * uCloud.w);   // full skies hang lower in places
  if (sag > 0.) { h -= sag * (textureLod(uMap, w / 9.5, 0.).r * .7 + textureLod(uMap, w / 3.7 + .3, 0.).a * .5); if (h <= 0.) return 0.; h /= 1. - sag * .6; }
  float cover = smoothstep(1. - uCloud.z - .16, 1. - uCloud.z + .2, m.r * .92 + .04);
  cover = mix(cover, 1., smoothstep(.88, 1., uCloud.z) * .82);
  if (cover < .01) return 0.;
  float build = sat(uCloud.w + (m.g - .5) * .5 * smoothstep(0., .4, uCloud.w));
  // Vertical shape: flat sheets fill the middle, cumulus has a flat floor and rounded top, towers go all the way up
  float sheet = smoothstep(0., .18, h) * smoothstep(1., .55, h);
  float heap = smoothstep(0., .07, h) * smoothstep(1., .22, h + (1. - cover) * .35);
  float tower = smoothstep(0., .05, h) * smoothstep(1.02, .72, h) * mix(1., .72, sin(h * WPI));
  float shape = build < .5 ? mix(sheet, heap, build * 2.) : mix(heap, tower, build * 2. - 1.);
  vec4 n = textureLod(uNoise, vec3(w.x, p.y * 1.15, w.y) / 4.6 + vec3(0., uDrift.z, 0.), 0.);
  float d = sat(remap(n.r * shape, 1. - cover * .86, 1., 0., 1.));
  if (d <= 0.) return 0.;
  if (fine) {
    vec4 e = textureLod(uNoise, vec3(w.x, p.y, w.y) / .83 + vec3(0., -uDrift.z * 3., 0.) + n.g * .12, 0.);
    float bite = mix(1. - e.b, e.b, sat(h * 5.));   // wispy underneath, billowing on top
    d = sat(remap(d, bite * mix(.2, .5, sat(uCloud.w * 2.)) * mix(1., .6, smoothstep(.7, 1., uCloud.z)), 1., 0., 1.));
  }
  return min(d * 1.7, 1.) * mix(.45, 1.1, h) * uCloudMore.x;
}
`;

/** Soft light from the whole sky, as nine numbers measured from it a few times a second. */
export const AMBIENT = /* glsl */`
#ifndef WX_AMBIENT
#define WX_AMBIENT
uniform vec3 uSH[9];
vec3 shIrradiance(vec3 n) {
  return max(vec3(0.), uSH[0] * .886227 + 1.023328 * (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x)
    + .858086 * (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) + .247708 * uSH[6] * (3. * n.z * n.z - 1.) + .429043 * uSH[8] * (n.x * n.x - n.y * n.y));
}
vec3 shRadiance(vec3 n) {
  return max(vec3(0.), uSH[0] * .282095 + .4 * (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x)
    + .6 * (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) + .17 * uSH[6] * (3. * n.z * n.z - 1.) + .3 * uSH[8] * (n.x * n.x - n.y * n.y));
}
#endif
`;

/** The air between the camera and anything: distance haze, fog that pools low, sun glow and lamp halos.
    Worked out inside each material, so edges stay clean and it costs no extra screen passes. */
export const AIR = /* glsl */`
#ifndef WX_AIR
#define WX_AIR
#ifdef WX_TERRAIN
${RIDGE}
#endif
#define WX_LAMPS 4
uniform vec3 uLampTone;   // lamplight times this looks the same at dusk as it does at night, whatever the camera's white balance is doing
uniform vec4 uFog;        // per metre at the ground, height scale m, ground level y, patchiness
uniform vec3 uHazeB;      // per metre, by colour
uniform float uGrey;      // how much the cloud layer replaces the clear sky's colour
uniform vec3 uKeyDir, uKeyE;
uniform float uKeyVis;
uniform vec4 uLampP[WX_LAMPS];
uniform vec3 uLampC[WX_LAMPS];
uniform sampler2D uMap;
uniform vec2 uFogDrift;
uniform vec3 uDustTint;
uniform vec4 uCity;       // a city's glow on low cloud (colour), and how much of it fog catches
vec3 airGlow(vec3 d) { vec3 f = normalize(vec3(d.x, max(d.y, .025), d.z)); return mix(skyLight(f), shRadiance(f), uGrey); }
float fogDepth(vec3 o, vec3 d, float t) {
  float k = d.y * t / uFog.y, b = uFog.x * exp(-max(o.y - uFog.z, -uFog.y) / uFog.y);
  if (k < -60.) return uFog.x * exp(min(-(o.y + d.y * t - uFog.z) / uFog.y, 1.)) * t / -k;   // looking down from far above a shallow bank: the sum below would run out of numbers
  return b * t * (abs(k) < 1e-3 ? 1. : (1. - exp(-k)) / k);
}
#ifdef WX_LAKE
uniform vec4 uMirrorAir;  // x: 1 while a lake's reflection is being drawn, y: how high the water is
vec3 airLeft;             // how much of what's behind the air gets through it, from the last call
#endif
#if defined( WX_PEAKS ) && !defined( WX_DOME )
uniform sampler2D uSkyPic; uniform vec2 uPeaks; uniform vec4 uCloud; uniform vec3 uDrift; uniform mat4 uSkyView;   // uPeaks: whether mountains go up into the cloud, and how much low cloud clings to them
/** How much of what's at p is behind cloud: four steps through the part of the way there that's high enough, so the edge is soft, hangs in front of the rock and drifts across it. */
float inCloud(vec3 o, vec3 d, float t, float gone) {
  float base = uCloud.x * 1000., low = base - 330., from = d.y > 1e-4 ? clamp((low - o.y) / d.y, 0., t) : 0.; from = max(from, t - 2600.); float len = (t - from) * .25, s = 0.;
  for (int i = 0; i < 4; i++) {
    vec3 q = o + d * (from + len * (float(i) + .6)); vec2 w = q.xz * .001 + uDrift.xy; float a = textureLod(uMap, w / 3.3 + q.y * .0002, 0.).a - .5, b = textureLod(uMap, w / .83 - vec2(q.y * .0011, q.y * .0004), 0.).r - .5, c = textureLod(uMap, w / .29 + vec2(q.y * .0012, q.y * .0031), 0.).a - .5;
    float up = q.y - base + (a * 460. + b * 240.) * (.4 + .6 * uCloud.w) + c * 130. + 60.; s += pow(smoothstep(-190., 330., up), 1.7);
  }
  return (1. - exp(-s * len / 260.)) * smoothstep(.06, .75, gone);
}
/** Scraps of cloud the rain has left on the slopes, in long drifting bands. */
float clinging(vec3 o, vec3 d, float t) {
  float s = 0.; for (int i = 0; i < 4; i++) {
    vec3 q = o + d * max(t - 40. - 130. * float(i), t * .3); vec2 w = q.xz * .001 + uDrift.xy * .6; float a = textureLod(uMap, w / 4.7 + .31, 0.).a, b = textureLod(uMap, w / 1.15 + vec2(q.y * .0007, 0.), 0.).r, c = textureLod(uMap, w / .37 - vec2(q.y * .0009, q.y * .0025), 0.).a;
    float mid = 130. + 560. * textureLod(uMap, w / 6.1 + .7, 0.).r, up = (q.y - mid) / (40. + 120. * b); up = up > 0. ? up * .7 : up * 1.5; s += exp(-up * up) * smoothstep(1.14 - .5 * uPeaks.y, 1.72 - .5 * uPeaks.y, a + b * .5 + (c - .5) * .34);
  } return (1. - exp(-s * .9)) * .93;
}
#endif
vec3 throughAir(vec3 col, vec3 o, vec3 p) {
  #ifdef WX_LAKE
  if (uMirrorAir.x > .5) o += (p - o) * sat((uMirrorAir.y - o.y) / max(p.y - o.y, 1e-3));   // a reflection sees through the air from the water on; the air before it belongs to the water
  #endif
  vec3 v = p - o; float t = max(length(v), 1e-3); vec3 d = v / t;
  #if defined( WX_PEAKS ) && !defined( WX_DOME )
  if (uPeaks.x > .5 && p.y > uCloud.x * 1000. - 330.) { vec3 e = normalize(vec3(d.x, max(d.y, .035), d.z)); vec4 q = uSkyView * vec4(e, 0.), cl = textureLod(uSkyPic, clamp(q.xy / q.w * .5 + .5, .002, .998), 0.); float hid = inCloud(o, d, t, 1. - cl.a); col = mix(col, skyLight(e) * cl.a + cl.rgb, hid); t = mix(t, max(t, 9000.), hid); }
  #endif
  vec3 hz = exp(-uHazeB * t);
  vec3 glow = airGlow(d);
  float fd = 0.;
  if (uFog.x > 0.) {
    fd = fogDepth(o, d, t);
    if (uFog.w > 0.) { vec2 q = (o + d * min(t, 160.) * .7).xz; fd *= mix(1., .35 + 1.5 * textureLod(uMap, q * .0011 + uFogDrift, 0.).a * textureLod(uMap, q * .00037 - uFogDrift * .4, 0.).r * 1.6, uFog.w); }
  }
  float ft = exp(-fd), c = dot(d, uKeyDir);
  #ifdef WX_TERRAIN
  float sunny = ridgeAir(o, v, t); vec3 lit = uKeyE * uKeyOver * sunny; glow *= mix(.62, 1., sunny);
  #else
  vec3 lit = uKeyE * uKeyVis;
  #endif
  vec3 fogCol = (shRadiance(d) * .55 + uSH[0] * .13 + lit * (.6 * hg(c, .72) + .4 * .0796) * 1.2) * uDustTint + uCity.rgb * uCity.w;
  #ifdef WX_LAKE
  airLeft = hz * ft;
  #endif
  #if defined( WX_PEAKS ) && !defined( WX_DOME )
  if (uPeaks.y > .02 && t > 350. && p.y > 20.) col = mix(col, shRadiance(vec3(0., 1., 0.)) * .5 + uSH[0] * .16 + lit * .1, clinging(o, d, t) * smoothstep(350., 900., t) * smoothstep(20., 90., p.y) * min(1., uPeaks.y * 2.));
  #endif
  col = col * hz * ft + glow * (1. - hz) * ft + fogCol * (1. - ft);
  for (int i = 0; i < WX_LAMPS; i++) {
    if (uLampP[i].w <= 0.) continue;
    vec3 q = o - uLampP[i].xyz; float b = dot(d, q), h = sqrt(max(dot(q, q) - b * b, .012));
    // Only the mist actually near the lamp glows: a sightline that climbs out of a low bank leaves it behind
    float near = max(-b, 0.), e = min(t, uFog.y * 1.6 / max(d.y, .001)), low = exp(-max(o.y + d.y * near - uFog.z, 0.) / uFog.y);
    col += uLampC[i] * (uFog.x * 1.6 * low + 1.2e-5) * max(atan((e + b) / h) - atan(b / h), 0.) / h * .0796 * exp(-fogDepth(o, d, min(t, length(q))));
  }
  return col;
}
#endif
`;
