// The shaders a lake is drawn with, and the one sum they share with the processor: where the ice has got to.
import { LAPPING, RINGS } from './waves';

/** How thick the ice is here, 0 or less where there's none. It starts at the shore, where the water is shallow and cools first, and works outwards. `ice`: 0 none, 1 right across. */
export function frozen(x: number, z: number, depth: number, ice: number): number {
  const f = 1 - Math.exp(-Math.max(depth, 0) / 5.5), n = Math.sin(x * 0.083 + 0.6) * Math.sin(z * 0.071 + 2.1) + 0.5 * Math.sin(x * 0.19 - z * 0.16 + 1); return ice * 1.34 - f - 0.07 * (n + 1.5);
}
export const FROZEN = /* glsl */`
float frozen(vec2 p, float depth, float ice) { float f = 1. - exp(-max(depth, 0.) / 5.5), n = sin(p.x * .083 + .6) * sin(p.y * .071 + 2.1) + .5 * sin(p.x * .19 - p.y * .16 + 1.); return ice * 1.34 - f - .07 * (n + 1.5); }
`;
const MAP = /* glsl */`
uniform sampler2D uLakeMap, uLakeFine; uniform vec4 uLakeAt, uFineAt;
float deep(vec2 p) {
  vec2 q = (p - uFineAt.xy) / max(uFineAt.z, 1.); float k = uFineAt.z > 0. ? smoothstep(.98, .8, max(abs(q.x), abs(q.y))) : 0., d = 0.;
  if (k < 1.) d = textureLod(uLakeMap, clamp((p - uLakeAt.xy) / uLakeAt.z * .5 + .5, .001, .999), 0.).r; if (k > 0.) d = mix(d, textureLod(uLakeFine, q * .5 + .5, 0.).r, k); return d;
}
`;

export const LAKE_VERTEX = /* glsl */`
precision highp sampler2D;
uniform sampler2D uWaveA, uWaveB; uniform vec4 uGain; uniform float uLap, uTime, uIceOn;
${MAP}${LAPPING}${FROZEN}
out vec3 vP;
void main() {
  vec3 p = (modelMatrix * vec4(position, 1.)).xyz; float far = distance(p, cameraPosition), k = 1. - smoothstep(45., 120., far);
  if (k > 0.) {
    float d = deep(p.xz), step_ = max(length(position.xz) * .07, .05), s = smoothstep(0., .9, d), h = textureLod(uWaveA, p.xz / 37., log2(max(step_ * 128. / 37., 1.))).z * uGain.x * s + textureLod(uWaveB, p.xz / 6.7, log2(max(step_ * float(textureSize(uWaveB, 0).x) / 6.7, 1.))).z * uGain.y * sqrt(s) * (1. - smoothstep(12., 40., far));
    if (d < 2.5) h += lapping(p.xz, d, uTime, uLap); if (uIceOn > 0.) h *= 1. - smoothstep(0., .1, frozen(p.xz, d, uIceOn)); p.y += h * k;
  }
  vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

export const LAKE_FRAGMENT = /* glsl */`
precision highp sampler2DShadow; precision highp samplerCube;
in vec3 vP;
uniform sampler2D uWaveA, uWaveB, uWaveC, uMirror, uMirrorZ, uCloudShadow; uniform samplerCube uSkyCube; uniform sampler2DShadow uKeyShadow; uniform mat4 uKeyShadowM, uMirrorSees, uMirrorBack;
uniform vec4 uGain, uWindV; uniform vec3 uBlown, uCloudShadowAt, uHole, uTint, uEnvTint; uniform vec2 uPawWay; uniform float uMirrorDot, uCubeK, uTime, uRain, uIceOn, uSettled, uFrost, uCloudy, uGate, uLap, uBlock;
${MAP}${LAPPING}${FROZEN}${RINGS}
const vec3 DRINK = vec3(.40, .092, .082);  // how much of each colour a metre of this water takes

float sunAt(vec3 p) {
  vec2 q = (p.xz * .001 - uCloudShadowAt.xy) / uCloudShadowAt.z; float e = smoothstep(1., .8, max(abs(q.x), abs(q.y)));
  #ifdef WX_TERRAIN
  return ridgeLit(p, 0.) * mix(1., mix(uKeyOver, textureLod(uCloudShadow, q * .5 + .5, 0.).r, e), uCloudy);
  #else
  return uGate * mix(1., mix(uKeyVis, textureLod(uCloudShadow, q * .5 + .5, 0.).r, e), uCloudy);
  #endif
}
/** Cat's paws: where the wind has hold of the water. They wander downwind; a light air touches only patches, a gale all of it. */
float paws(vec2 p, float far) {
  vec2 q = p - uBlown.xz * .55, r = vec2(dot(q, uPawWay), dot(q, vec2(-uPawWay.y, uPawWay.x))); float w = uWindV.z;
  float a = textureLod(uMap, r / vec2(690., 1540.), 0.).a, b = textureLod(uMap, r / vec2(210., 430.) + .37, 0.).a, c = textureLod(uMap, r / vec2(61., 96.) + .71, 0.).a, n = .5 + (a - .5) * .62 + (b - .5) * .42 * exp(-far / 5000.) + (c - .5) * .24 * exp(-far / 700.);
  float some = smoothstep(.78 - w * .085, .98 - w * .06, n) * 1.5, all = .55 + .9 * smoothstep(.2, .85, n); return mix(some, all, smoothstep(2.5, 8., w));
}
vec2 drops(vec2 p, float t) {  // one layer of rings where rain is landing, as a slope
  vec2 i = floor(p), f = fract(p) - .5, g = vec2(0.);
  for (int k = 0; k < 2; k++) {
    float s = float(k) * 7.1, life = t * (1.15 + .3 * h12(i + s)) + h12(i + 3.3 + s), n = floor(life); life -= n; if (h12(i + n * 1.37 + s) > .2 + uRain * .85) continue;
    vec2 c = f - (h22(i + n + s) - .5) * .5; float r = length(c), w = r - life * .46; g += c / max(r, .02) * sin(w * 58.) * exp(-abs(w) * 24.) * (1. - life) * smoothstep(.5, .4, r);
  }
  return g;
}
/** What's in this direction from this spot on the water: the drawn reflection where it reaches, the soft all-round sky where it doesn't. */
vec3 seen(vec3 p, vec3 r, float away, float lod) {
  vec4 q = uMirrorSees * vec4(p + r * away, 1.); vec2 uv = q.xy / q.w * .5 + .5; float in_ = q.w > 0. && uMirrorDot > 0. ? smoothstep(-.01, .04, min(uv.x, 1. - uv.x)) * smoothstep(1.01, .95, uv.y) : 0.; vec3 c = vec3(0.);
  if (in_ < 1.) c = textureLod(uSkyCube, r, 2.).rgb * uCubeK * uEnvTint; if (in_ > 0.) c = mix(c, textureLod(uMirror, clamp(uv, .002, .998), lod).rgb, in_); return c;
}
/** Everything the surface mirrors, for water sloping this way with this much roughness too small to see. */
vec3 mirrored(vec3 p, vec3 V, vec2 S, vec2 to, float rough, float mu) {
  vec4 q = uMirrorSees * vec4(p, 1.); vec2 uv = q.xy / q.w * .5 + .5; float z = q.w > 0. ? textureLod(uMirrorZ, clamp(uv, 0., 1.), 0.).r : 1., away = 2e4; if (z < .999999) { vec4 b = uMirrorBack * vec4(vec3(uv, z) * 2. - 1., 1.); away = clamp(distance(b.xyz / b.w, p), .02, 2e4); }
  float gap = 2.4 / float(LOOKS), lod = clamp(log2(max(2. * rough * max(mu, .08), rough * gap * .9) / max(uMirrorDot, 1e-5)), 0., 6.); vec3 sum = vec3(0.); float all = 0.;
  for (int i = 0; i < LOOKS; i++) {
    float o = (float(i) + .5) * gap - 1.2, w = exp(-o * o * .5); vec2 s = S + to * o * rough; vec3 n = normalize(vec3(-s.x, 1., -s.y)); float c = dot(n, V); if (c < .015) { n = normalize(n + V * (.015 - c)); c = .015; }
    vec3 r = 2. * c * n - V; r.y = abs(r.y) + 1e-4; sum += seen(p, r, away, lod) * w; all += w;
  }
  return sum / all;
}
// A dock keeps the light of a lamp standing on it off the water underneath
uniform vec4 uLid[2]; uniform vec2 uLidY;
float lidded(vec3 p, vec3 q) { float s = 1.; for (int i = 0; i < 2; i++) { float up = uLidY[i] - p.y; if (uLid[i].z <= 0. || q.y <= up || up <= 0.) continue; vec2 e = uLid[i].zw - abs(p.xz + q.xz * (up / q.y) - uLid[i].xy); s *= 1. - smoothstep(-.03, .03, min(e.x, e.y)); } return s; }
vec3 lampsOn(vec3 p, vec3 n) { vec3 c = vec3(0.); for (int i = 0; i < WX_LAMPS; i++) if (uLampP[i].w > 0.) { vec3 q = uLampP[i].xyz - p; float d2 = dot(q, q) + .05; c += uLampC[i] * .2487 * lidded(p, q) * max(dot(n, q), 0.) / (d2 * sqrt(d2)); } return c; }
/** A flat thing's own colour in this light. */
vec3 flatLit(vec3 albedo, vec3 n, vec3 p, float sun) { return albedo / WPI * (shIrradiance(n) + uKeyE * max(dot(n, uKeyDir), 0.) * sun + lampsOn(p, n)); }

float rim(vec2 p, out float id) {  // how close to the crack between two plates of ice
  vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), h = h22(i + g), q = g + .15 + h * .7 - f; float d = dot(q, q); if (d < a) { b = a; a = d; id = h.x; } else b = min(b, d); } return sqrt(b) - sqrt(a);
}
/** Single crystals in the snow, each facing its own way. */
float sparkle(vec2 p, vec3 V, float far) {
  if (uKeyDir.y < .01) return 0.; float s = 150. / exp2(floor(log2(max(far, 1.)))); vec2 i = floor(p * s); vec3 m = normalize(h33(vec3(i, 7.)) * 2. - 1. + vec3(0., 1.4, 0.)); return smoothstep(.9972, 1., dot(m, normalize(V + uKeyDir))) * smoothstep(.45, .1, length(fract(p * s) - .5)) * 3. * exp(-far * .02);
}
/** The long cracks in a sheet of ice, seen from above at one depth. */
float cracks(vec2 p, float px) {
  float bend = vn(p * .21) * 1.6 + vn(p * .67) * .5, id; vec2 q = p + vec2(bend, -bend * .7);
  float w = .006 + px * 1.2, far = 1. / (1. + px * 38.), c = smoothstep(w * 2.2, w * .6, rim(q / 9.3, id) * 9.3) * far; c = max(c, smoothstep(w * 1.6, w * .4, rim(q.yx / 3.1 + 7.7, id) * 3.1) * .65 * far * smoothstep(.45, .7, vn(p * .13 + 3.)));
  return c;
}
float bubbles(vec2 p, vec2 slant, float amount) {  // gas on its way up, caught at different depths as the ice came down to meet it
  float b = 0.; for (int s = 0; s < 2; s++) { float size = s == 0 ? .31 : .125; for (int k = 0; k < 3; k++) {
    vec2 q = (p + slant * (.012 + .021 * float(k)) + float(s) * 5.3) / size, i = floor(q), f = fract(q) - .5, h = h22(i + 4.7); if (h12(i * 1.3 + 2. + float(s)) > amount * (s == 0 ? .7 : 1.6)) continue;
    vec2 c = f - (h - .5) * .55; float r = (.06 + .15 * h12(i + float(k) * 3.7)) * (1. + .22 * sin(atan(c.y, c.x) * 3. + h.x * 40.)), d = length(c); b = max(b, smoothstep(r, r * .8, d) * (.3 + .32 * smoothstep(r * .45, r * .95, d)) * (1. - .27 * float(k)));
  } } return b;
}

void main() {
  vec3 E = cameraPosition - vP; float far = length(E); vec3 V = E / far; float mu = max(V.y, .0015); vec2 p = vP.xz, to = V.xz / max(length(V.xz), 1e-4);
  vec4 A = texture(uWaveA, p / 37.), B = texture(uWaveB, p / 6.7), C = texture(uWaveC, (p + A.xy * .21) / 1.31), C2 = texture(uWaveC, mat2(.62, .7846, -.7846, .62) * p / 2.07 + B.xy * .02);
  float d = deep(p); if (d < -2.5) discard;
  float paw = paws(p, far), shoal = smoothstep(0., .9, d), gA = uGain.x * shoal * (.8 + .3 * paw), gB = uGain.y * sqrt(shoal) * (.5 + .6 * paw), gC = uGain.z * paw * .78, tiny = uGain.w * paw;
  vec2 S = A.xy * gA + B.xy * gB + (C.xy + C2.xy * .8) * gC; float var = .5 * ((A.w - dot(A.xy, A.xy)) * gA * gA + (B.w - dot(B.xy, B.xy)) * gB * gB + ((C.w - dot(C.xy, C.xy)) + .64 * (C2.w - dot(C2.xy, C2.xy))) * gC * gC); var = max(var, 0.) + .5 * tiny * tiny;
  float px = far * uMirrorDot * .4;
  if (d < 1.4 && far < 110.) { vec2 g = vec2(deep(p + vec2(.3, 0.)) - d, deep(p + vec2(0., .3)) - d) / .3; S += g * (lapping(p, d + .015, uTime, uLap) - lapping(p, d - .015, uTime, uLap)) / .03 * smoothstep(110., 60., far); }
  if (uRain > .01) { float near = exp(-far * .055); S += (drops(p * 3.1, uTime) + drops(p * 4.7 + 9.2, uTime * 1.13)) * min(1., uRain * 3.) * near * .3; var += uRain * .0022 * (1. - near); }

  // Ice, and a hole through it
  float thick = -1., ice = 0., inHole = 0., wall = 0.; vec3 at = vP;
  if (uIceOn > .001) {
    thick = frozen(p, d, uIceOn); if (abs(thick) < .16) { float id, e = rim(p / 1.7 + vn(p * .5) * .8, id); thick += ((id - .5) * .1 - .02 * smoothstep(.1, 0., e)) * min(1., uIceOn * 5.) * smoothstep(.16, .05, abs(thick)); }
    ice = smoothstep(0., .02 + px * .02, thick);
    if (uHole.z > 0.) { vec2 h = p - uHole.xy; float r = length(h); if (r < uHole.z) { ice = 0.; inHole = 1.; vec2 down = h - V.xz / mu * .07; wall = smoothstep(uHole.z - .004, uHole.z + .004, length(down)); S *= .15; p = uHole.xy + down; at = vec3(p.x, vP.y - .07, p.y); } }
  }
  if (uRingN > 0) S += ringSlope(p) * (1. - ice);

  float rough = sqrt(var), sun = sunAt(vP); { vec4 s = uKeyShadowM * vec4(vP, 1.); vec3 q = s.xyz / s.w; if (max(abs(q.x - .5), abs(q.y - .5)) < .495 && q.z < 1.) sun *= texture(uKeyShadow, vec3(q.xy, q.z - .0004)); }
  vec3 up = vec3(0., 1., 0.), sky = shIrradiance(up) + lampsOn(vP, up), day = sky + uKeyE * max(uKeyDir.y, 0.) * sun;

  // Rough water seen low hides the sides of its waves that lean away, so on average it leans towards you
  vec2 lean = S - to * var / (mu + .8 * rough + 1e-4); vec3 N = normalize(vec3(-lean.x, 1., -lean.y)); float c = dot(N, V); if (c < .015) { N = normalize(N + V * (.015 - c)); c = dot(N, V); }
  float F = .02 + .98 * pow(1. - sat(c), 5.); vec3 mir = mirrored(vP, V, lean, to, rough, mu);
  // The water's own colour: daylight that went down, was scattered, and came back up
  float slant = 1. / sqrt(1. - (1. - mu * mu) / 1.77), path = max(d, 0.) * (slant + 1.15); vec3 body = day / WPI * uTint * (1. - exp(-(DRINK + .05) * path));
  // Further out, the land may not have a bottom made for it where it's deep: the lake brings its own
  float lost = smoothstep(2.5, 3.7, d) * smoothstep(24., 42., far); body += day / WPI * vec3(.13, .12, .085) * exp(-DRINK * path) * lost;
  vec3 col = mir * F + body * (1. - F); float through = (1. - F) * (1. - lost);
  // The sun or the moon in it. Where waves are big enough to see, each one makes its own glint
  vec3 H = normalize(V + uKeyDir); float glint = 0.;
  if (uKeyDir.y > -.02) {
    vec2 need = -H.xz / H.y - S; float v2 = 2. * (var + 1.1e-5), hy = H.y * H.y, near = exp(-dot(need, need) / v2), most = 1. / (WPI * v2) / (4. * max(mu, .5 * rough + .02) * hy * hy); glint = near * most;
    float apart = smoothstep(14., 70., far) * smoothstep(.0004, .003, var); if (apart > 0.) {   // further off, thousands of separate sparkles, each lasting a moment
      float turn = atan(E.x, E.z), size = max(uMirrorDot * 1.5, .0012); vec2 cell = vec2(turn / size, log(max(length(E.xz), .1)) / size * max(mu, .035)); float when = uTime * 5.5, k = 0.;
      for (int i = 0; i < 2; i++) { vec2 q = cell * (i == 0 ? 1. : .57) + float(i) * 31.7, g = floor(q), f = fract(q) - .5; float h = h12(g), t = when * (.7 + .6 * h) + h * 60., n = floor(t), u = t - n; k += step(h12(g + n * 1.71) + .004, near * .42) * sin(u * WPI) * smoothstep(.5, .15, length(f)); }
      glint = mix(glint, most * k * 2.1 + glint * .3, apart);
    }
    float cs = sat(dot(V, H)); col += uKeyE * sun * min(glint, 9e3) * (.02 + .98 * pow(1. - cs, 5.)) * (1. - ice) * (1. - wall);
  }
  // White tops when it blows: only the very tips of the highest waves, torn into lace and left behind in streaks
  float blow = smoothstep(6.5, 15., uWindV.z) * (1. - ice); if (blow > 0.) {
    float crest = A.z * .62 + B.z * 1.7 + C.z * 3.; vec2 q = vec2(dot(p, uPawWay), dot(p, vec2(-uPawWay.y, uPawWay.x))); float torn = vn(q * vec2(3.1, 1.9) + A.xy * 2.) * .5 + vn(q * vec2(8.3, 5.7)) * .3 + vn(q * 21.) * .2;
    float foam = smoothstep(0., .55, crest * (.6 + .5 * paw) - 3.1 + blow * 1.1 + (torn - .5) * 2.4) * smoothstep(.32, .6, torn), streak = smoothstep(.62, .85, vn(q * vec2(.16, 1.7)) * .55 + torn * .45) * smoothstep(.55, 1., blow) * .3;
    foam = max(foam, streak) * shoal * mix(1., .55, smoothstep(60., 500., far)); foam = mix(foam, blow * .035 * paw, smoothstep(250., 900., far)); col = mix(col, flatLit(vec3(.7), up, vP, sun), foam); through *= 1. - foam;
  }
  // A thin line of bubbles where it meets the land
  if (d < .16 && far < 90.) { float l = lapping(p, d, uTime, uLap) / uLap, edge = smoothstep(.055, .0, d - l * .012) * smoothstep(.45, .75, vn(p * 9. + l * .2)) * (.12 + min(.5, uWindV.z * .045)) * (1. - ice); col = mix(col, flatLit(vec3(.7), up, vP, sun), edge); through *= 1. - edge; }

  if (inHole > 0. && wall < 1.) { float r = distance(p, uHole.xy) / uHole.z, slush = smoothstep(.62, 1., r + (vn(p * 55.) - .5) * .5) * smoothstep(.35, .6, vn(p * 90.)); col = mix(col * .62, flatLit(vec3(.55, .63, .67), up, vP, sun) * .55, slush); through *= .55 * (1. - slush); }
  if (wall > 0.) { float drill = .95 + .05 * sin((length(vP.xz - uHole.xy) / uHole.z) * 26. + atan(vP.z - uHole.y, vP.x - uHole.x) * 2.); vec3 side = flatLit(vec3(.30, .47, .55) * drill, up, vP, sun) * .6; col = mix(col, side, wall); through *= 1. - wall; }
  if (ice > 0.) {
    vec2 slantIn = -V.xz * (1. / sqrt(1.72 - 1. + mu * mu)); float close = exp(-far * .06), grain = textureLod(uMap, p * .021, 0.).a * .55 + textureLod(uMap, p * .13, 0.).r * .45;
    float cr = cracks(p, px), veil = 0.; if (far < 30.) { veil = (cracks(p + slantIn * .06, px + .012) * .5 + cracks(p + slantIn * .13, px + .025) * .32) * close; }
    float air = far < 22. ? bubbles(p, slantIn, .16 + .3 * smoothstep(.4, .75, vn(p * .4))) * smoothstep(22., 9., far) * smoothstep(.02, .12, thick) : 0.;
    float rime = smoothstep(.5, .78, grain + (vn(p * 4.) - .5) * .13) * (.35 + .5 * min(1., uFrost + .3)), aged = smoothstep(.05, .75, thick), edge = smoothstep(.05, .0, thick);
    // Snow, blown into long low drifts, with bare ice between
    vec2 b = uBlock > 0. ? (floor(p / uBlock) + .5) * uBlock : p, dr = vec2(dot(b, uPawWay), dot(b, vec2(-uPawWay.y, uPawWay.x))); float drift = textureLod(uMap, dr / vec2(88., 31.), 0.).a * .5 + mix(textureLod(uMap, dr / vec2(410., 170.) + .6, 0.).a, textureLod(uMap, dr / vec2(19., 6.5) + .3, 0.).a, exp(-far / 160.)) * .32 + textureLod(uMap, b / 270., 0.).a * .3; float heap = 0., snow = smoothstep(0., .1, uSettled * 1.35 - drift - .12) * smoothstep(.03, .14, thick);
    // A drilled hole has its shavings heaped round it
    if (uHole.z > 0.) { float r = distance(p, uHole.xy) / uHole.z; heap = smoothstep(3.1, 1.05, r + (vn(p * 9.) - .5) * 1.6) * smoothstep(.3, .5, vn(p * 17.) * .7 + vn(p * 41.) * .3 + smoothstep(2.6, 1., r) * .5) * (1. - inHole); snow = max(snow, heap); }
    float white = sat(max(max(cr * .8, veil), max(air, rime * .5)) + edge * .22); vec3 own = mix(vec3(.012, .036, .043), vec3(.1, .17, .2), aged * .45); own = mix(own, vec3(.62, .72, .77), white);
    vec2 wob = (vec2(vn(p * 1.3), vn(p.yx * 1.3 + 9.)) - .5) * .02 + (vec2(vn(p * 7.), vn(p.yx * 7. + 5.)) - .5) * .02 * close; float rI = .004 + .11 * rime + .1 * cr + .03 * grain; vec3 nI = normalize(vec3(-wob.x, 1., -wob.y)); float cI = max(dot(nI, V), .015), fI = (.018 + .982 * pow(1. - cI, 5.)) / (1. + rI * 9.);
    vec3 sheet = mirrored(vP, V, wob, to, rI, mu) * fI + flatLit(own, up, vP, sun) * (1. - fI); vec2 need = -H.xz / H.y - wob; float v2 = 2. * (rI * rI + 2e-5); sheet += uKeyE * sun * min(exp(-dot(need, need) / v2) / (WPI * v2) / (4. * max(mu, rI + .02)), 4e3) * (.018 + .982 * pow(1. - sat(dot(V, H)), 5.)) * step(0., uKeyDir.y);
    float clear = (1. - fI) * (1. - max(white, aged * .55)) * .8;
    if (snow > 0.) { float e = .07; vec2 s = b * vec2(1.7, 1.7); float h0 = vn(s) + .4 * vn(s * 3.1), hx = vn(s + vec2(e * 1.7, 0.)) + .4 * vn((s + vec2(e * 1.7, 0.)) * 3.1), hz = vn(s + vec2(0., e * 1.7)) + .4 * vn((s + vec2(0., e * 1.7)) * 3.1); vec3 nS = normalize(vec3((h0 - hx) * 1.1, 1., (h0 - hz) * 1.1)); nS = normalize(mix(up, nS, exp(-far * .02))); if (heap > 0.) { vec2 u = p * 21.; float a = vn(u); nS = normalize(nS + vec3(a - vn(u + vec2(.4, 0.)), 0., a - vn(u + vec2(0., .4))) * heap * 1.6); }
      sheet = mix(sheet, flatLit(mix(vec3(.84, .87, .91), vec3(.62, .73, .79), heap * (.35 + .5 * vn(p * 27. + 3.))) * (.94 + .07 * h12(b * 3.17)), nS, vP, sun) + uKeyE * sun * sparkle(p, V, far), snow); clear *= 1. - snow; }
    col = mix(col, sheet, ice); through = mix(through, clear, ice);
  }
  vec3 air = throughAir(vec3(0.), cameraPosition, vP); outColor = vec4(min(col * airLeft + air * (1. - through), vec3(30000.)), through);
}`;
