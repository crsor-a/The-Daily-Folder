// Vantage, seen from Hearsay: what stands beyond the street and outside every window. Skyscrapers in the real weather and light, with windows that come on in the evening.
// Painted in code, like rooftops() in src/voxel/outlook.ts, but for a city of eight million.
import type { World } from '../../../world';

const CODE = /* glsl */`
uniform float uEyeUp, uCityLit, uCitySeed, uCityDip, uCityNear;
vec3 towers(vec3 eye, vec3 d, float dist, float seed, float grow, float blur, out float hit) {
  float b = atan(d.x, -d.z), fl = max(length(d.xz), .02), s = b * dist + seed * 57., y = uEyeUp + eye.y + d.y / fl * dist, px = max(max(fwidth(y), dist * fwidth(b)), .03) * (1. + blur * 2.); if (px > dist * .5) px = .2;
  float dip = 1. - .62 * uCityDip * exp(-b * b * 18.); hit = 0.; vec3 best = vec3(0.);
  float wide = 30. + 9. * h11(seed * 3.1), i0 = floor(s / wide);
  for (float o = -1.; o <= 1.; o += 1.) {
    float i = i0 + o, h = h11(i * 1.37 + seed), h2 = h11(i * 7.7 + seed * 3.), h3 = h11(i * 3.1 + seed * 9.), h4 = h11(i * 5.3 + seed * 2.); if (h4 < .1) continue;
    float cx = (i + .5 + (h2 - .5) * .5) * wide, hw = 7. + 9. * h3, H = (26. + 150. * h * h * h + 40. * h2) * grow * dip, step1 = H * (.62 + .2 * h2), x = s - cx;
    float half_ = y < step1 ? hw : hw * (.62 + .2 * h3), top = h4 > .55 ? H : step1 + (H - step1) * .35, m = smoothstep(px, -px, abs(x) - half_) * smoothstep(px, -px, y - top);
    float mast = step(.72, h4) * smoothstep(px, -px, abs(x) - max(.35, px * .6)) * smoothstep(px, -px, y - top - H * .16) * .8; m = max(m, mast); if (m < .004 || m <= hit) continue;
    float edge = half_ * (h2 * 1.2 - .6), side = step(edge, x), tw = (h3 - .5) * .9; vec3 n = side > .5 ? vec3(cos(b + tw), 0., sin(b + tw)) : vec3(-sin(b + tw), 0., cos(b + tw)); if (side > .5) n = normalize(vec3(cos(b), 0., sin(b)) * .8 + vec3(-sin(b), 0., cos(b)) * .6); else n = normalize(vec3(-cos(b), 0., -sin(b)) * .45 + vec3(-sin(b), 0., cos(b)) * .9);
    float kind = h11(i * 11.3 + seed); vec3 wall = kind < .3 ? vec3(.21, .19, .175) : kind < .55 ? vec3(.115, .12, .135) : kind < .8 ? vec3(.26, .235, .2) : vec3(.15, .105, .085); wall *= .85 + .3 * h; float glassy = kind > .3 && kind < .55 ? 1. : 0.;
    float fh = 3.9, bw = glassy > .5 ? 1.7 : 2.7; vec2 g = vec2((x - edge) / bw, y / fh), c = floor(g), f = fract(g) - .5, soft_ = vec2(px / bw, px / fh); vec2 e = smoothstep(soft_ * .6 + .02, -soft_ * .6 - .02, abs(f) - vec2(glassy > .5 ? .46 : .3, .31)); float win = mix(e.x * e.y, (glassy > .5 ? .57 : .37), smoothstep(.35, .9, max(soft_.x, soft_.y))) * step(y, top - 1.5) * (1. - mast);
    vec3 light = shIrradiance(n) * .8 * smoothstep(-10., 25., y) + uKeyE * uKeyVis * max(dot(n, uKeyDir), 0.) * smoothstep(-5., 20., y - (1. - clamp(uKeyDir.y * 1.6, 0., 1.)) * 25.), k = wall * light * .3183;
    vec3 r = reflect(d, n), glass = skyLight(vec3(r.x, abs(r.y) + .1, r.z)) * mix(.12, .3, glassy) + k * .1;
    float busy = h12(vec2(c.y * 3.7 + i, seed)), on = step(h12(c + i * 17.3 + seed), busy > .86 ? .85 : .3 + .1 * h2); float mean = busy > .86 ? .85 : .35; on = mix(on, mean, smoothstep(.5, 1.6, max(soft_.x, soft_.y)));
    vec3 warm = mix(vec3(1., .66, .34), vec3(.82, .9, 1.), step(.72, h11(c.y * 1.7 + i * 5.))) * (.3 + .7 * h12(c * 1.7 + seed)); k = mix(k, glass + warm * on * uLampTone * uCityLit * .7, win);
    k += vec3(1., .62, .32) * uLampTone * uCityLit * .10 * exp(-max(y, 0.) * .035) * wall * 5.; k += vec3(1., .72, .42) * uLampTone * uCityLit * .25 * step(.6, h2) * smoothstep(9., 0., top - y) * smoothstep(px, -px, y - top) * wall * 4.;
    k += vec3(1.1, .05, .03) * uLampTone * uCityLit * step(.72, h4) * smoothstep(1.6 + px, .2, length(vec2(x, y - top - H * .16))) * (.45 + .55 * smoothstep(-.2, .6, sin(uTime * 1.5 + i)));
    best = k; hit = m;
  }
  return hit > 0. ? throughAir(best, eye, eye + d / fl * dist) : vec3(0.);
}
vec4 outside(vec3 eye, vec3 d, float blur) {
  vec4 c = vec4(0.); float hit; vec3 k;
  if (d.y < -.004 && uEyeUp > .5) { float t = min((uEyeUp + eye.y) / -d.y, 4000.); vec3 p = eye + d * t, up = vec3(0., 1., 0.); vec3 g = mix(vec3(.07), vec3(.7, .74, .8), uSettled * .7) * (1. - .4 * uWet) * (shIrradiance(up) * .5 + uKeyE * uKeyVis * max(uKeyDir.y, 0.) * .35) * .3183 + vec3(1., .6, .28) * uLampTone * .02 * uCityLit; c = vec4(throughAir(g, eye, p), 1.); }
  k = towers(eye, d, 1500., uCitySeed + 1., 1.7, blur, hit); c = vec4(mix(c.rgb, k, hit), max(c.a, hit));
  k = towers(eye, d, 820., uCitySeed + 6.3, 1.2, blur, hit); c = vec4(mix(c.rgb, k, hit), max(c.a, hit));
  k = towers(eye, d, 420., uCitySeed + 12.9, .62, blur, hit); c = vec4(mix(c.rgb, k, hit), max(c.a, hit));
  k = towers(eye, d, uCityNear, uCitySeed + 19.1, .3, blur, hit); c = vec4(mix(c.rgb, k, hit), max(c.a, hit));
  return vec4(c.rgb / max(c.a, 1e-3), c.a);
}`;
/** up: metres from the street to the floor of the place looking out. dip: how much lower the city is straight ahead (−z), so the courthouse keeps its sky. near: how far the closest row of buildings is. */
export const vantage = (world: World, o: { up?: number; seed?: number; dip?: number; near?: number } = {}) => ({ code: CODE, uniforms: { uEyeUp: { value: o.up ?? 18 }, uCitySeed: { value: o.seed ?? 4 }, uCityDip: { value: o.dip ?? 0 }, uCityNear: { value: o.near ?? 170 }, uCityLit: { get value() { return world.evening; } } } });
