// A plain view for a room that needs one, or the far distance for an open street: neighbouring streets and rooftops, in the real weather and light, with windows that come on in the evening.
// A game with somewhere particular outside should draw its own instead (Crawford's city.ts is one). Use it as `outside: rooftops(world, { up: 9 })`.
import type { World } from '../world';

const CODE = /* glsl */`
uniform float uEyeUp, uTownLit, uTownSeed, uTownNear;
vec3 roofs(vec3 eye, vec3 d, float dist, float seed, float blur, out float hit) {
  float b = atan(d.x, -d.z), flat_ = length(d.xz), s = b * dist + seed * 31., y = uEyeUp + eye.y + d.y / max(flat_, .02) * dist, px = max(max(fwidth(y), dist * fwidth(b)), .02) * (1. + blur); if (px > dist) px = .1;
  float wide = 11. + 5. * h11(seed), i = floor(s / wide), h = h11(i * 1.37 + seed), h2 = h11(i * 7.7 + seed * 3.), h3 = h11(i * 3.1 + seed * 9.), x = s - i * wide, top = (6.4 + floor(h * 4.) * 3.1) * (1. + dist * .0011) + h2;
  float cx = x - wide * (.2 + .6 * h3), stack = step(abs(cx), .55 + .3 * h2) * 1.6, tall = top + stack; hit = smoothstep(px, -px, y - tall); if (hit < .003) return vec3(0.);
  vec3 wall = h2 < .34 ? vec3(.20, .088, .058) : h2 < .62 ? vec3(.30, .245, .18) : h2 < .82 ? vec3(.36, .34, .31) : vec3(.15, .135, .125); wall = mix(vec3(dot(wall, vec3(.333))), wall, .8) * (.82 + .3 * h); wall *= .93 + .14 * vn(vec2(s, y) * 1.3);
  vec2 g = vec2(x / 2.3, y / 3.1), c = floor(g), f = (fract(g) - .5) * vec2(2.3, 3.1); vec2 e = smoothstep(vec2(px * .7 + .02), vec2(-px * .7 - .02), abs(f) - vec2(.52, .82)); float inside = e.x * e.y * step(y, top - .9) * step(.8, x) * step(x, wide - .8), trim = smoothstep(px, -px, abs(f.y + .95) - .07) * step(abs(f.x), .68) * step(y, top - .9);
  wall = mix(wall, vec3(.42, .40, .36), max(trim, smoothstep(px, -px, abs(y - top + .25) - .22)) * .8); wall = mix(wall, vec3(.8, .84, .9), uSettled * smoothstep(.45 + px, .1, tall - y));
  vec3 n = normalize(vec3(-d.x, .04, -d.z)); float turn = (h3 - .5) * 1.2; n.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * n.xz; vec3 light = shIrradiance(n) * .62 * smoothstep(-9., 9., y) + uKeyE * uKeyVis * max(dot(n, uKeyDir), 0.) * smoothstep(-2., 7., y - (1. - clamp(uKeyDir.y * 1.6, 0., 1.)) * 9.); vec3 k = wall * light * .3183;
  vec3 r = reflect(d, n), glass = skyLight(vec3(r.x, abs(r.y) + .12, r.z)) * .16 + k * .06; float w = h12(c + i * 17.3 + seed), on = step(w, .42) * uTownLit; vec3 warm = mix(vec3(1.0, .62, .28), vec3(.95, .85, .66), h11(w * 91.)) * (.35 + .9 * h11(w * 57.)) * (.75 + .25 * smoothstep(.5, -.6, f.y));
  k = mix(k, glass + warm * on * uLampTone * .5, inside); k += vec3(1., .62, .3) * uLampTone * uTownLit * .05 * exp(-max(y, 0.) * .3) * wall * 6.; return throughAir(k, eye, eye + d / max(flat_, .02) * dist);
}
vec4 outside(vec3 eye, vec3 d, float blur) {
  vec4 c = vec4(0.); float hit; vec3 k; float D[4] = float[4](520., 210., 54. + uTownNear, uTownNear);
  if (d.y < -.01 && uEyeUp > .5) { float t = (uEyeUp + eye.y) / -d.y; vec3 p = eye + d * t, up = vec3(0., 1., 0.); vec3 g = mix(vec3(.075), vec3(.7, .74, .8), uSettled * .7) * (1. - .4 * uWet) * (shIrradiance(up) * .5 + uKeyE * uKeyVis * max(uKeyDir.y, 0.) * .35) * .3183 + vec3(1., .6, .28) * uLampTone * .02 * uTownLit; c = vec4(throughAir(g, eye, p), 1.); }
  for (int i = 0; i < 4; i++) { k = roofs(eye, d, D[i], uTownSeed + float(i) * 5.3, blur, hit); c = vec4(mix(c.rgb, k, hit), max(c.a, hit)); }
  return c;
}`;
/** up: how many metres the room's floor is above the street (0 for a scene at street level: only what stands on the horizon is drawn). seed: another street. near: how far away the closest buildings are. */
export const rooftops = (world: World, o: { up?: number; seed?: number; near?: number } = {}) => ({ code: CODE, uniforms: { uEyeUp: { value: o.up ?? 9 }, uTownSeed: { value: o.seed ?? 3 }, uTownNear: { value: o.near ?? 34 }, uTownLit: { get value() { return world.evening; } } } });
