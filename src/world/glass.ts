// A window: drops that sit, gather and run when it rains, frost in the cold, snow on the ledge, and the room mirrored faintly in it at night.
// The game says what is out there with a little shader code; the glass bends it.
//
//   vec4 outside(vec3 eye, vec3 dir, float blur)   colour, and how solid it is (0 leaves the engine's own sky showing)
//   vec3 inside(vec3 at, vec3 dir)                 what the glass mirrors
import * as THREE from 'three';
import type { Uniforms } from './pass';
import type { World } from './world';

export interface PaneOptions {
  /** In metres, in the glass's own plane. The mesh faces +z until you turn it. */
  width: number; height: number;
  /** How far apart the posts are, and where the first one is, so frost creeps in from every edge. */
  bay?: number; first?: number;
  outside: string; inside?: string; uniforms?: Uniforms;
  /** How strongly the glass mirrors the room: 1 is ordinary double glazing. */
  mirror?: number;
}

const DROPS = /* glsl */`
// Water on glass. p in metres. Returns how far the view is bent (xy), how much of this spot is a drop (z), and how recently a run wiped it (w).
vec4 sitting(vec2 p, float cell, float amount, float t, float seed) {
  vec2 g = p / cell, i = floor(g); vec4 best = vec4(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = i + vec2(x, y), h = h22(c + seed); float life = h12(c + seed * 3.1), age = fract(life * 7.3 + t * (.012 + .03 * life) * step(.02, amount)); if (h12(c * 1.7 + seed) > amount) continue;
    float r = (.16 + .26 * h.x * h.x) * smoothstep(0., .25, age) * smoothstep(1., .94, age); vec2 d = g - c - .5 - (h - .5) * .7; d.y *= .86 + .1 * h.y; float l = length(d) / max(r, 1e-3); if (l < 1.) { float k = 1. - l * l; best = vec4(d / max(r, 1e-3) * (.35 + .65 * l), max(best.z, smoothstep(0., .35, k)), 0.); }
  }
  return best;
}
vec4 running(vec2 p, float wide, float amount, float t, float seed) {
  float col = floor(p.x / wide), h = h11(col * 3.7 + seed), h2 = h11(col * 9.1 + seed + 4.), tall = 1.1 + 1.3 * h2; if (h > amount) return vec4(0.);
  float s = t * (.10 + .16 * h2) + h * 9., n = floor(s), u = fract(s), go = u + .045 * sin(u * 31.4 + h * 20.) * (1. - u); float head = tall * (1.25 - 1.5 * go) + h2 * .4; float y = mod(p.y + h * 5., tall * 1.2) ;
  float x = (p.x / wide - col - .5), bend = .17 * sin(p.y * 13. + h * 40. + n) + .09 * sin(p.y * 37. + n * 3.); float dx = (x - bend) * wide; float rad = wide * (.1 + .07 * h2);
  float dy = (y - head) / 1.35; float l = length(vec2(dx, dy)) / rad; vec4 o = vec4(0.); if (l < 1.) o = vec4(vec2(dx, dy) / rad, smoothstep(1., .75, l), 0.);
  float above = y - head; if (above > 0.) { float w = rad * .62 * exp(-above * 1.4), trail = smoothstep(w, w * .35, abs(dx)) * exp(-above * 1.1); o.w = max(o.w, trail); if (o.z < .01) { vec2 c = vec2(dx / (rad * .8), fract(y / (rad * 2.6)) - .5); float k = length(c * vec2(1.7, 1.5)); if (k < .5 * h11(floor(y / (rad * 2.6)) + n) && above < .55) o = vec4(c * 2., smoothstep(.5, .3, k), o.w); } }
  return o;
}`;

export function pane(world: World, o: PaneOptions): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const alone = { value: 0 }, m = world.shader({
    name: 'window', transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...o.uniforms, uBay: { value: new THREE.Vector4(o.bay ?? o.width, o.first ?? -o.width / 2, o.width, o.height) }, uMirrorK: { value: o.mirror ?? 1 }, uAlone: alone },
    vertex: 'out vec3 vP; out vec2 vQ; out vec3 vN, vX, vY; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vQ = position.xy; vN = normalize(mat3(modelMatrix) * vec3(0., 0., 1.)); vX = normalize(mat3(modelMatrix) * vec3(1., 0., 0.)); vY = normalize(mat3(modelMatrix) * vec3(0., 1., 0.)); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragment: /* glsl */`
      in vec3 vP; in vec2 vQ; in vec3 vN, vX, vY; uniform vec4 uBay; uniform float uMirrorK, uAlone, uTime, uRain, uFrost, uSettled, uWet; uniform vec4 uWindV;
      ${DROPS}
      ${o.outside}
      ${o.inside ?? 'vec3 inside(vec3 at, vec3 dir) { return vec3(0.); }'}
      void main() {
        vec3 d = normalize(vP - cameraPosition), n = dot(d, vN) < 0. ? vN : -vN; vec2 p = vQ; float px = length(fwidth(vQ)) * .7, wet = max(uRain, max(uWet - .2, 0.) * .44);
        // Drops far away are smaller than a dot of the screen: let them melt into a soft blur instead of sparkling
        vec4 dr = vec4(0.); float near = smoothstep(.006, .0016, px), mid = smoothstep(.02, .005, px);
        if (wet > .01) {
          p.x += p.y * uWindV.x * uWindV.z * .006; float t = uTime;
          vec4 r1 = running(p, .062, uRain * .85, t, 3.), r2 = running(p + 7.3, .031, uRain * .6, t * 1.2, 11.); vec4 s1 = sitting(p, .021, wet * .8, t, 1.), s2 = sitting(p + 3.1, .0095, wet, t * 1.4, 5.); float wiped = max(r1.w, r2.w); s1.z *= 1. - smoothstep(.1, .4, wiped); s2.z *= 1. - smoothstep(.05, .3, wiped);
          dr = s2 * near; if (s1.z > .02) dr = s1 * mid; if (r2.z > .02) dr = r2 * vec4(1., 1., mid, 1.); if (r1.z > .02) dr = r1 * vec4(1., 1., max(mid, .5), 1.); dr.w = wiped;
        }
        // Frost: feathers growing in from every edge of every bay
        float e = min(mod(vQ.x - uBay.y, uBay.x), uBay.x - mod(vQ.x - uBay.y, uBay.x)); e = min(e, min(vQ.y + uBay.w * .5, uBay.w * .5 - vQ.y) + .02); float f = 0.;
        if (uFrost > .02) { float a = fbm2(vQ * 9.) * .6 + fbm2(vQ * vec2(34., 26.) + fbm2(vQ * 12.) * 5.) * .4; f = smoothstep(.05, .75, uFrost * .75 * exp(-e * 3.2) * 1.5 + a * .55 - .33) * (.55 + .45 * smoothstep(.3, .75, fbm2(vQ * vec2(90., 70.)))); }
        vec3 bent = normalize(d - (vX * dr.x + vY * dr.y) * dr.z * .55 + (vX * (vn(vQ * 60.) - .5) + vY * (vn(vQ * 60. + 9.) - .5)) * f * .05); float blur = dr.z * 2. + f * 5. + wet * (1. - mid * .6) * 1.6 * (1. - dr.w);
        vec4 c = outside(cameraPosition, bent, blur); bool sky = uAlone > .5 || dr.z > .02 || f > .02; vec3 sk = skyLight(vec3(bent.x, max(bent.y, .02), bent.z)); sk = mix(sk, shRadiance(bent), uCloudy_()) + uCity.rgb * (.3 + .9 * exp(-max(bent.y, 0.) * 5.)); if (sky) { float cover = max(uAlone, max(smoothstep(.02, .3, dr.z), min(1., f * 1.4))); c = vec4(mix(sk, c.rgb, c.a), mix(c.a, 1., cover)); }
        c.rgb *= 1. - dr.z * .35 * smoothstep(.55, 1., length(dr.xy)); vec3 glow = outside(cameraPosition, normalize(vec3(d.x, .035, d.z)), 7.).rgb; c.rgb = mix(c.rgb, glow * .55 + sk * .5 + .004, f * .72);
        float cosT = abs(dot(d, n)), fr = uMirrorK * (.075 + .925 * pow(1. - cosT, 5.)) * (1. - f * .7); vec3 rf = inside(vP, reflect(d, n)) * fr; if (uAlone > .5) rf = vec3(0.);
        outColor = vec4(c.rgb * c.a * (1. - fr) + rf, c.a);      // the room's reflection adds to the sky as well as the city
      }`.replace('uCloudy_()', 'smoothstep(.5, .95, uGrey)'),
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(o.width, o.height), m); mesh.name = 'window'; mesh.renderOrder = 945; mesh.userData.weather = { shelter: false };
  // In a mirror or a reflection probe there is no sky behind the glass, so it paints its own
  mesh.onBeforeRender = (_g, _s, cam) => { const v = cam === world.camera ? 0 : 1; if (alone.value !== v) { alone.value = v; m.uniformsNeedUpdate = true; } };
  return mesh;
}
