// Teaches ordinary three.js materials about the weather. A game never calls this: anything added to the scene is
// patched before its first draw. Optional hints go on the material, e.g. material.userData.weather = { puddles: 0 }.
import * as THREE from 'three';
import { AIR, AMBIENT, NOISE, SKY_READ } from './glsl';
import type { Uniforms } from './pass';

export interface SurfaceHints {
  /** 0–1: how much rain darkens it. Left out, rough things soak and smooth things don't. */
  soak?: number;
  /** 0–1: how readily flat parts hold standing water. */
  puddles?: number;
  /** 0–1: how readily snow and frost stick. */
  snow?: number;
  /** Metres its top moves in a strong wind; the base stays put. For grass, leaves, cloth. */
  sway?: number;
  /** Lets sunlight glow through it (leaves, thin cloth). */
  leaf?: boolean;
  /** A lake or sea: waves from the real wind, rings from the real rain, ice in the real cold. */
  water?: boolean;
  /** Not touched by weather at all: things indoors, screens. Still gets the light and the air. */
  dry?: boolean;
  /** Indoors, with light worked out beforehand: takes no sky, sun, fog or contact shadow from the world. The material supplies its own light. */
  baked?: boolean;
  /** With `baked`: sunlight through the windows still falls on it, with real shadows. See `Room.sun`. */
  sunny?: boolean;
  /** It already knows how much sky it can see (worked out beforehand), so the world doesn't guess. */
  known?: boolean;
  /** The land itself, near and far, drawn in blocks (src/voxel/land.ts). Its shader says which block a pixel is in (`wxCell`) and how much snow always lies there (`wxHigh`); rain, frost and snow then change whole blocks at a time, and lie deeper the higher you go. */
  land?: boolean;
  /** On an object, not a material: false means rain and snow pass straight through it. */
  shelter?: boolean;
  /** On an InstancedMesh, not a material: slower computers may draw fewer of them (grass, pebbles). Never on anything that matters to play. */
  thin?: boolean;
}

const VERT_HEAD = /* glsl */`
varying vec3 vWxP;
#ifdef WX_SWAY
uniform sampler2D uMap; uniform vec4 uWindV; uniform float uTime, uSwayFree;
vec3 wxSway(vec3 root, vec3 p, float y) {
  vec2 dir = uWindV.xy; float speed = uWindV.z;
  float gust = textureLod(uMap, root.xz * .009 - dir * uTime * speed * .0011, 0.).r;
  float k = root.x * 1.7 + root.z * 2.3, lean = speed * (1. - uWindV.w * .7 + gust * uWindV.w * 1.5) / 14.;
  float b = min(y * y, 1.) * WX_SWAY * uSwayFree;
  float shake = sin(uTime * (3.1 + fract(k) * 2.) + k) * .32 + sin(uTime * 7.3 + k * 2.1 + p.y * 3.) * .12;
  vec2 o = dir * (lean + lean * shake * .7) + vec2(-dir.y, dir.x) * shake * lean * .45;
  float l = length(o); o *= l > 1.1 ? 1.1 / l : 1.;
  return vec3(o.x, -dot(o, o) * .34, o.y) * b;
}
#endif
`;
const PROJECT = /* glsl */`
vec4 wxPos = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  wxPos = batchingMatrix * wxPos;
#endif
#ifdef USE_INSTANCING
  wxPos = instanceMatrix * wxPos;
#endif
wxPos = modelMatrix * wxPos;
#ifdef WX_SWAY
  #ifdef USE_INSTANCING
    wxPos.xyz += wxSway((modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz, wxPos.xyz, position.y / WX_TALL);
  #else
    wxPos.xyz += wxSway(modelMatrix[3].xyz + position * .15, wxPos.xyz, position.y / WX_TALL);
  #endif
#endif
vec4 mvPosition = viewMatrix * wxPos;
gl_Position = projectionMatrix * mvPosition;
vWxP = wxPos.xyz;
`;
const WORLDPOS = /* glsl */`
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 worldPosition = wxPos;
#endif
`;

const FRAG_HEAD = NOISE + SKY_READ + AMBIENT + AIR + /* glsl */`
varying vec3 vWxP;
uniform sampler2D uShelter, uCloudShadow, uAO;
uniform vec3 uEnvTint;           // how the sky's colour has moved on since its reflection was drawn: only while time runs fast
uniform vec4 uShelterAt;      // centre x, centre z, half-width, top
uniform float uShelterDeep, uTime, uWet, uPuddles, uSettled, uFrost, uRain, uAOon, uCloudy, uIce, uGate, uSunIn;
uniform vec3 uCloudShadowAt;
uniform vec4 uWindV;
uniform vec2 uRes;
uniform mat4 uPrevVP;
#if defined( WX_SSR ) && defined( WX_PEAKS )
#undef WX_SSR   // a material can read 16 pictures, and the cloud needs one: puddles mirror the sky instead of the last frame
#endif
#ifdef WX_SSR
uniform sampler2D uPrevColor, uPrevDepth; uniform vec2 uNearFar;
#endif
float wxTop(vec2 xz) {
  vec2 q = (xz - uShelterAt.xy) / uShelterAt.z; if (max(abs(q.x), abs(q.y)) > .985) return -1e4;
  float z = textureLod(uShelter, vec2(q.x, -q.y) * .5 + .5, 0.).r; return z > .9999 ? -1e4 : uShelterAt.w - z * uShelterDeep;
}
float wxOpen(vec3 p, vec3 n) {  // 1 in the open, 0 under a roof, soft at the drip line
  vec2 c = p.xz + n.xz * .16 - uWindV.xy * uWindV.z * .045; float o = 0., y = p.y + .1;
  o += smoothstep(.16, 0., wxTop(c + vec2(.05, .02)) - y); o += smoothstep(.16, 0., wxTop(c + vec2(-.02, .05)) - y); o += smoothstep(.16, 0., wxTop(c + vec2(-.05, -.04)) - y);
  return o / 3.;
}
float wxSkySeen(vec3 p, vec3 n) { // how much sky the things standing around it leave
  float a = ign(gl_FragCoord.xy) * 6.28, s = 0.;
  for (int i = 0; i < WX_TAPS; i++) { float r = .35 + 2.6 * (float(i) + .5) / float(WX_TAPS); a += 2.4; s += sat((wxTop(p.xz + n.xz * .3 + vec2(cos(a), sin(a)) * r) - p.y - .12) / (r * 1.1)); }
  return 1. - .78 * s / float(WX_TAPS);
}
#ifdef WX_KNOWN
float wxBehind(vec3 p, vec3 r) {  // whether a wet street mirrors a building or the sky: walks the roofs along the way the light came
  float t = .7, s = 0.; for (int i = 0; i < 11; i++) { vec3 q = p + r * t; s = max(s, smoothstep(-.02 * t, .05 + .05 * t, wxTop(q.xz) - q.y)); t *= 1.55; } return s;
}
#endif
float wxSun(vec3 p) {
  vec2 q = (p.xz * .001 - uCloudShadowAt.xy) / uCloudShadowAt.z; float e = smoothstep(1., .8, max(abs(q.x), abs(q.y)));
  #ifdef WX_TERRAIN
  float gate = ridgeLit(p, 0.), over = uKeyOver;
  #else
  float over = uKeyVis;
  #if defined( WX_FAR ) || defined( WX_LAND )
  float gate = mix(uGate, 1., smoothstep(15., 260., p.y));   // peaks keep the sun after the valley has lost it
  #else
  float gate = uGate;
  #endif
  #endif
  return gate * mix(1., mix(over, textureLod(uCloudShadow, q * .5 + .5, 0.).r, e), uCloudy);
}
vec2 wxRing(vec2 p, float t) {  // one layer of raindrop rings, as a slope
  vec2 i = floor(p), f = fract(p) - .5, g = vec2(0.);
  for (int k = 0; k < 2; k++) {
    float s = float(k) * 7.1, life = t * (1.15 + .3 * h12(i + s)) + h12(i + 3.3 + s), n = floor(life); life -= n;
    if (h12(i + n * 1.37 + s) > .25 + uRain * .8) continue;
    vec2 c = f - (h22(i + n + s) - .5) * .5; float r = length(c), w = r - life * .48;
    g += c / max(r, .02) * sin(w * 62.) * exp(-abs(w) * 26.) * (1. - life) * smoothstep(.5, .4, r);
  }
  return g;
}
vec2 wxRings(vec2 p) { return (wxRing(p * 3.1, uTime) + wxRing(p * 4.7 + 9.2, uTime * 1.13)) * min(1., uRain * 3.) * exp(-distance(p, cameraPosition.xz) * .11); }
vec3 wxWave(vec2 p, float t) {  // slope of wind waves, and height
  vec2 g = vec2(0.); float h = 0., a = 1., f = .55, w = min(uWindV.z, 16.); vec2 d = uWindV.xy; float dist = distance(p, cameraPosition.xz);
  for (int i = 0; i < 6; i++) { float k = f * 6.28, ph = dot(p, d) * k - t * sqrt(9.8 * k) + vn(p * f * .7 + float(i) * 5.) * 4.; float fade = exp(-dist * f * .026); g += d * cos(ph) * a * fade; h += sin(ph) * a; d = mat2(.76, .65, -.65, .76) * d; if (i == 2) d = mat2(.2, -.98, .98, .2) * uWindV.xy; a *= .78; f *= 1.72; }
  return vec3(g * (.008 + .0075 * w), h);
}
#ifdef WX_SSR
vec4 wxMirror(vec3 p, vec3 r) {
  float t = .12, last = 0.; float j = ign(gl_FragCoord.xy);
  for (int i = 0; i < 18; i++) {
    vec3 q = p + r * t * (1. + j * .35); vec4 c = uPrevVP * vec4(q, 1.); vec2 uv = c.xy / c.w * .5 + .5; if (c.w <= 0. || uv.x < 0. || uv.x > 1. || uv.y > 1. || uv.y < 0.) return vec4(0.);
    float z = textureLod(uPrevDepth, uv, 0.).r, zl = uNearFar.x * uNearFar.y / (uNearFar.y - z * (uNearFar.y - uNearFar.x));
    if (z < .99999 && zl < c.w - .02 && c.w - zl < .35 + t * .5) { vec2 e = smoothstep(vec2(0.), vec2(.08), uv) * smoothstep(vec2(1.), vec2(.92), uv); return vec4(textureLod(uPrevColor, uv, 0.).rgb, e.x * e.y); }
    last = t; t *= 1.42;
  }
  return vec4(0.);
}
#endif
#ifdef WX_LAKE
uniform sampler2D uCaustic; uniform vec4 uWaterLine;   // the lake's height, how high it laps, how far it's frozen, how sharply its waves gather light
const vec3 WX_DRINK = vec3(.40, .092, .082);           // how much of each colour a metre of water takes
/** Where on the bottom you're really looking, once the water has bent your view. For patterns worked out from a position. */
vec3 wxBent(vec3 p) {
  float d = uWaterLine.x - p.y; if (d <= 0.) return p; vec3 v = cameraPosition - p; float l = length(v); v /= l; float mu = max(v.y, .06); vec2 at = p.xz + v.xz * min(d / mu, 12.), s = textureLod(uCaustic, at / 6.7, log2(max(l * .03, 1.))).yz * uWaterLine.w * (1. - uWaterLine.z);
  vec2 r = -v.xz / (1.33 * sqrt(1. - (1. - mu * mu) / 1.77)); return vec3(at + (r - s * .32) * d, p.y).xzy;
}
float wxCaustic(vec2 xz, float d, float l) {
  vec2 q = (xz + uKeyDir.xz / max(uKeyDir.y + .9, .9) * d) / 6.7; float o = log2(max(l * .07, 1.)) + d * .25; return sqrt(textureLod(uCaustic, q * 1.31, o).r * textureLod(uCaustic, mat2(.6, .8, -.8, .6) * q * .83 + .4, o).r);
}
#else
vec3 wxBent(vec3 p) { return p; }
#endif
float wxGlint(vec3 p, vec3 n, vec3 v, float scale) {
  float d = distance(p, cameraPosition), s = scale / exp2(floor(log2(max(d, 1.)))); vec3 i = floor(p * s), h = h33(i); vec3 m = normalize(h * 2. - 1. + n * 1.6);
  return smoothstep(.9965, 1., dot(m, normalize(v + uKeyDir))) * smoothstep(.45, .1, length(fract(p * s) - .3 - h.zxy * .4));
}
`;

const SURFACE = /* glsl */`
vec3 wxV = normalize(cameraPosition - vWxP), wxN = normalize((vec4(normal, 0.) * viewMatrix).xyz), wxG = normalize((vec4(nonPerturbedNormal, 0.) * viewMatrix).xyz);
float wxSee = 1., wxPool = 0., wxGlitter = 0., wxSnowed = 0.;
#if !defined( WX_FAR ) && !defined( WX_BAKED ) && !defined( WX_KNOWN ) && !defined( WX_LAND )
wxSee = wxSkySeen(vWxP, wxG);
#ifdef WX_LEAF
wxSee = mix(1., wxSee, .3);
#endif
#endif
#ifndef WX_DRY
{
  #ifdef WX_FAR
  float open = 1.;
  #else
  float open = wxOpen(vWxP, wxG);
  #if defined( WX_LAKE ) && defined( WX_LEAF )
  { float give = max(uShelterAt.z / 70., .3); open = max(open, .35 + .65 * smoothstep(give * 3., give * .5, wxTop(vWxP.xz) - vWxP.y)); }   // a tree's own top doesn't keep the snow off its branches
  #endif
  #endif
  #ifdef WX_LAND
  vec3 wxQ = wxCell;
  #else
  vec3 wxQ = vWxP;
  #endif
  #ifdef WX_LAKE
  float wxDryLand = smoothstep(-.02, .01, wxQ.y - uWaterLine.x - uWaterLine.y); open *= wxDryLand;
  #endif
  float up = wxG.y, grain = textureLod(uMap, wxQ.xz * .13, 0.).r * .5 + textureLod(uMap, wxQ.xz * .021, 0.).a * .5;
  #if defined( WX_LAKE ) && defined( WX_LEAF ) && !defined( WX_LAND ) && defined( DOUBLE_SIDED )
  if (!gl_FrontFacing) up = mix(up, -up, smoothstep(-.35, -.05, wxV.y));   // a bough is one leaf thick, and its snow shows from whichever side you see it, unless that's from underneath
  #endif
  #ifdef WX_WATER
    vec3 wave = wxWave(vWxP.xz, uTime); float ice = smoothstep(.5, 1., uIce + (grain - .5) * .4);
    vec2 sl = wave.xy + wxRings(vWxP.xz) * .3; sl *= 1. - ice;
    sl += ice * (vec2(vn(vWxP.xz * 1.7), vn(vWxP.zx * 1.7 + 9.)) - .5) * .035;
    wxN = normalize(vec3(-sl.x, 1., -sl.y)); if (dot(wxN, wxV) < .02) wxN = normalize(wxN + wxV * (.02 - dot(wxN, wxV)));
    // Black ice: dark and glassy where it froze clean, frosted in patches, with long pale cracks
    float rime = smoothstep(.46, .72, grain + (vn(vWxP.xz * 5.) - .5) * .12), a1 = vn(vWxP.xz * .23 + vn(vWxP.zx * .8) * .5), a2 = vn(vWxP.zx * .61 + vn(vWxP.xz * 1.9) * .35 + 7.), fine = 1. + distance(vWxP, cameraPosition) * .05;
    float crack = max(1. - abs(a1 - .5) / (.004 * fine), (1. - abs(a2 - .5) / (.0035 * fine)) * .6); crack = sat(crack) * smoothstep(60., 12., distance(vWxP, cameraPosition));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.016, .034, .042), vec3(.3, .36, .4), max(rime * .55, crack * .8)), ice); roughnessFactor = mix(.03 + min(uWindV.z, 14.) * .006 + min(.2, distance(vWxP, cameraPosition) * .0011), .07 + rime * .3 + crack * .2, ice);
    metalnessFactor = 0.; wxPool = 1. - ice; float cover = ice * smoothstep(.1, .5, uSettled - grain * .55);
  #else
    float por = WX_SOAK * (1. - metalnessFactor); if (WX_SOAK < 0.) por = sat((roughnessFactor - .3) * 1.8) * (1. - metalnessFactor);
    float wet = uWet * mix(.12, 1., open) * mix(.75, 1., sat(up + .5));
    float level = textureLod(uMap, wxQ.xz * .031, 0.).a * .74 + textureLod(uMap, wxQ.xz * .11 + .4, 0.).r * .26;
    float flatness = smoothstep(.965, .995, up) * open * WX_PUDDLES;
    #ifdef WX_KNOWN
    flatness *= smoothstep(.95, .925, roughnessFactor);   // grass and earth drink it
    #endif
    float edge = 1. - uPuddles * .92; float damp = smoothstep(edge - .22, edge, level) * flatness; wxPool = smoothstep(edge, edge + .045, level) * flatness * step(.01, uPuddles);
    float soak = max(wet, damp * step(.01, uPuddles)) * por;
    #ifdef WX_LAKE
    soak = max(soak, por * smoothstep(.05 + uWaterLine.y * 9., uWaterLine.y * 2., wxQ.y - uWaterLine.x + (grain - .5) * .05));   // where the last wave got to
    #endif
    diffuseColor.rgb *= mix(vec3(1.), vec3(.5) + .32 * diffuseColor.rgb, soak);
    #ifdef WX_LEAF
    roughnessFactor = mix(roughnessFactor, .5, wet * .6);
    #else
    roughnessFactor = mix(roughnessFactor, min(roughnessFactor, .34), wet * .8);
    #endif
    if (uRain > .02 && up < .55 && open > .3) { vec3 tn = normalize(cross(vec3(0., 1., 0.), wxG) + 1e-4); float x = dot(vWxP, tn); float r = vn(vec2(x * 34., vWxP.y * 2.4 + uTime * 1.7 + vn(vec2(x * 9., 1.)) * 6.)); wxN = normalize(wxN + tn * (r - .5) * .22 * min(1., uRain * 2.)); }
    if (wxPool > .001) {
      vec2 sl = wxRings(vWxP.xz) * .34 + (vec2(vn(vWxP.xz * 9. + uTime * uWindV.xy * 2.2), vn(vWxP.zx * 9. - uTime * uWindV.yx * 2.)) - .5) * .0028 * uWindV.z;
      wxN = normalize(mix(wxN, normalize(vec3(-sl.x, 1., -sl.y)), wxPool)); diffuseColor.rgb *= mix(1., .52, wxPool); roughnessFactor = mix(roughnessFactor, .035, wxPool); metalnessFactor *= 1. - wxPool;
    }
    #ifdef WX_LAND
    float k = mix(textureLod(uMap, wxQ.xz * .0016, 0.).a, textureLod(uMap, wxQ.xz * .043, 0.).r, .45) * .8 + .16 - min(wxQ.y, 1400.) * .0007;   // it comes down the mountain to meet you
    #elif defined( WX_FAR )
    float k = mix(textureLod(uMap, vWxP.xz * .0016, 0.).a, textureLod(uMap, vWxP.xz * .0071, 0.).r, .35) + .35 - min(vWxP.y, 260.) * .0022;   // thin snow lies high up first, in broad patches
    #else
    float k = textureLod(uMap, vWxP.xz * .043 + vWxP.y * .02, 0.).a * .55 + grain * .45;
    #ifdef WX_LAKE
    k = .3 + .5 * vn3(vWxP * vec3(1.9, 1.3, 1.9)) + (k - .5) * .5;
    #endif
    #endif
    #if defined( WX_LAKE ) && defined( WX_LEAF )
    k = .22 + .62 * (vn3(wxQ * vec3(.9, .8, .9)) * .55 + vn3(wxQ * vec3(2.9, 2.3, 2.9) + 31.) * .45) + (k - .5) * .3;   // in the wild every tree catches some, rather than all of one and none of the next
    #endif
    float cover = smoothstep(0., .2, uSettled * 1.3 - k) * smoothstep(.22, .62, up + (grain - .5) * .35) * open * WX_SNOW * (1. - wxPool);
    #ifdef WX_LAND
    cover = max(cover, wxHigh);
    #endif
    float fr = uFrost * WX_SNOW * mix(.35, 1., open) * smoothstep(.2, .75, grain * .7 + .3 * sat(up + .3) + .22 * pow(1. - abs(dot(wxN, wxV)), 2.));
    #ifdef WX_LAKE
    fr *= wxDryLand;
    #endif
    #ifdef WX_LAND
    float nip = h12(wxQ.xz * 7.31 + wxQ.y);
    #else
    float nip = vn(vWxP.xz * 140.) * .5 + vn(vWxP.xy * 170. + vWxP.z * 90.) * .5;
    #endif
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .85, .92), fr * (.3 + .5 * nip)); roughnessFactor = mix(roughnessFactor, .55, fr * .7); wxGlitter = fr * .5;
  #endif
  wxSnowed = cover;
  #ifdef WX_LAND
  if (cover > .001) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .885, .92) * (.93 + .1 * h12(wxQ.xz * 3.17 + wxQ.y)), cover); roughnessFactor = mix(roughnessFactor, .82, cover); wxGlitter = max(wxGlitter, cover * .8); }
  #else
  if (cover > .001) {
    vec2 s = vWxP.xz; float a = vn(s * 2.3) + .4 * vn(s * 7.1), ax = vn((s + vec2(.06, 0.)) * 2.3) + .4 * vn((s + vec2(.06, 0.)) * 7.1), ay = vn((s + vec2(0., .06)) * 2.3) + .4 * vn((s + vec2(0., .06)) * 7.1);
    float near = exp(-distance(vWxP, cameraPosition) * .03); vec3 sn = normalize(vec3((a - ax) * 1.3 + (vn(s * 90.) - .5) * .16 * near, 1., (a - ay) * 1.3 + (vn(s.yx * 90.) - .5) * .16 * near));
    wxN = normalize(mix(wxN, normalize(mix(wxG, sn, .72)), cover)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .885, .92), cover); roughnessFactor = mix(roughnessFactor, .82, cover); metalnessFactor *= 1. - cover; wxGlitter = max(wxGlitter, cover);
  }
  #endif
}
#endif
normal = normalize((viewMatrix * vec4(wxN, 0.)).xyz);
#if defined( WX_SUNNY )
float wxLit = wxSun(vWxP) * uSunIn;
#elif defined( WX_BAKED )
float wxLit = 0.;
#else
float wxLit = wxSun(vWxP);
#endif
#ifdef WX_LAKE
float wxSank = uWaterLine.x - vWxP.y; vec3 wxDance = vec3(0.);
if (wxSank > 0.) {
  // Under water: every metre down and back up takes its share of each colour, and the waves gather the sun into moving lines
  float l = distance(vWxP, cameraPosition), mu = max(wxV.y, .0); diffuseColor.rgb *= exp(-WX_DRINK * wxSank * (1. / sqrt(1. - (1. - mu * mu) / 1.77) + 1.15)); roughnessFactor = 1.; metalnessFactor = 0.; wxGlitter = 0.; wxPool = 0.;
  wxLit *= mix(1., wxCaustic(vWxP.xz, wxSank, l), smoothstep(0., .45, wxSank) * exp(-wxSank * .12) * sat(.2 + uWaterLine.w * 16.) * (1. - uWaterLine.z)) * (1. - .5 * uWaterLine.z);
}
#ifndef WX_LAND
else if (wxSank > -5. && uKeyDir.y > .0) {
  // Just above it: sunlight thrown back up off the water, dancing on posts, hulls and the undersides of things
  vec3 r = vec3(uKeyDir.x, -uKeyDir.y, uKeyDir.z); float face = dot(wxN, r); if (face > 0.) { vec2 at = vWxP.xz + uKeyDir.xz / max(uKeyDir.y, .12) * -wxSank; float lit = step(wxTop(at), uWaterLine.x + .25); wxDance = uKeyE * wxLit * face * lit * (.02 + .98 * pow(1. - uKeyDir.y, 5.)) * mix(1., pow(wxCaustic(at, .0, distance(vWxP, cameraPosition)), 1.6), sat(-wxSank * 1.6)) * (1. - uWaterLine.z); }
}
#endif
#endif
`;

const AFTER_LIGHT = /* glsl */`
{
  float ao = 1.;
  #if !defined( WX_FAR ) && !defined( WX_BAKED )
  if (uAOon > 0.) { vec4 c = uPrevVP * vec4(vWxP, 1.); vec2 uv = c.xy / c.w * .5 + .5; if (c.w > 0. && all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.)))) ao = textureLod(uAO, uv, 0.).r; }
  #endif
  ao *= wxSee;
  float nv = saturate(dot(geometryNormal, geometryViewDir));
  reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion(ao, material.diffuseContribution);
  #ifndef WX_WATER
  float so = saturate(pow(nv + ao, exp2(-16. * material.roughness - 1.)) - 1. + ao);
  reflectedLight.indirectSpecular *= mix(so, 1., wxPool);
  #if defined( WX_KNOWN ) && !defined( WX_DRY )
  float wash = max(wxPool, uWet) * smoothstep(.8, .95, wxG.y); if (wash > .02) { vec3 r = reflect(-wxV, wxN); r.y = abs(r.y) + .001; reflectedLight.indirectSpecular *= 1. - .8 * wash * wxBehind(vWxP + wxG * .05, normalize(r)); }
  #endif
  #ifdef WX_LEAF
  reflectedLight.indirectSpecular *= .35;
  #endif
  #endif
  #ifdef WX_SSR
  if (wxPool > .02) { vec3 r = reflect(-wxV, wxN); r.y = abs(r.y) + .001; vec4 m = wxMirror(vWxP + wxG * .02, normalize(r)); vec3 F = vec3(.02 + .98 * pow(1. - saturate(dot(wxN, wxV)), 5.)); reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, m.rgb * F, m.a * wxPool); }
  #endif
  #ifdef WX_LAKE
  if (wxSank > 0.) { reflectedLight.directSpecular = vec3(0.); reflectedLight.indirectSpecular = vec3(0.); } reflectedLight.directDiffuse += wxDance * material.diffuseColor / WPI;
  #endif
  if (wxGlitter > .01 && uKeyDir.y > 0.) reflectedLight.directSpecular += uKeyE * wxLit * wxGlint(vWxP, wxN, wxV, 160.) * wxGlitter * 2.2 * saturate(dot(wxN, uKeyDir));
}
`;

const lightsBegin = THREE.ShaderChunk.lights_fragment_begin
  .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n directLight.color *= wxLit;')
  .replace(/(#pragma unroll_loop_end\s+#endif\s+#if \( NUM_RECT_AREA_LIGHTS)/, `$1`)
  .replace(/(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^\n]*\n\s*#endif)/, `$1
		#ifdef WX_LEAF
		{ vec3 lk = directLight.direction; float th = saturate(dot(-geometryNormal, lk) * .6 + .4) * (.35 + .65 * pow(saturate(dot(-geometryViewDir, lk)), 3.)); reflectedLight.directDiffuse += BRDF_Lambert(material.diffuseColor * vec3(1.25, 1.3, .55)) * directLight.color * th * 1.7 * (1. - wxSnowed); }
		#endif`);
if (!lightsBegin.includes('wxLit') || !lightsBegin.includes('WX_LEAF')) console.warn('weather: three.js changed its light loop; cloud shadows are off');

const done = new WeakSet<THREE.Material>();
export type PatchState = { ssr: boolean; taps: number; /** Pieces switched on since (`World.wear`), as lines of `#define`. Empty for a game that asked for nothing. */ extra: string };

function vertex(src: string, defs: string) {
  return defs + VERT_HEAD + src.replace('#include <project_vertex>', PROJECT).replace('#include <worldpos_vertex>', WORLDPOS);
}
function swayDefs(h: SurfaceHints, tall: number) { return h.sway ? `#define WX_SWAY ${h.sway.toFixed(4)}\n#define WX_TALL ${tall.toFixed(4)}\n` : ''; }

/** Patches one material. Safe to call every frame; it only acts once per material. */
export function weatherize(mat: THREE.Material, mesh: THREE.Mesh, U: Uniforms, state: PatchState) {
  if (done.has(mat)) return; done.add(mat);
  if (!(mat instanceof THREE.MeshStandardMaterial)) return;
  const h: SurfaceHints = { ...(mat.userData.weather ?? {}) };
  let tall = 1;
  if (h.sway) { mesh.geometry.computeBoundingBox(); tall = Math.max(0.01, mesh.geometry.boundingBox!.max.y); }
  const f = (n: number) => n.toFixed(3);
  const defs = () => state.extra + swayDefs(h, tall) + `#define WX_TAPS ${state.taps}\n#define WX_SOAK ${f(h.soak ?? -1)}\n#define WX_PUDDLES ${f(h.puddles ?? 1)}\n#define WX_SNOW ${f(h.snow ?? 1)}\n`
    + (h.leaf ? '#define WX_LEAF\n' : '') + (h.water ? '#define WX_WATER\n' : '') + (h.dry || h.baked ? '#define WX_DRY\n' : '') + (h.baked ? '#define WX_BAKED\n' : '') + (h.sunny ? '#define WX_SUNNY\n' : '') + (h.known ? '#define WX_KNOWN\n' : '') + (h.land ? '#define WX_LAND\n' : '') + (mat.userData.far ? '#define WX_FAR\n' : '') + (state.ssr && !mat.userData.far && !h.baked && !h.land ? '#define WX_SSR\n' : '');
  const own = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    own.call(mat, s, r); const d = defs();
    Object.assign(s.uniforms, U);
    s.vertexShader = vertex(s.vertexShader, d);
    s.fragmentShader = d + s.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/vec4 envMapColor = textureLod\( envMap, envMapRotation \* worldNormal, ENVMAP_MAX_LOD \);\s*return PI \* envMapColor\.rgb \* envMapIntensity;/, 'return shIrradiance(worldNormal);').replaceAll('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * uEnvTint;'))
      .replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n')
      .replace('#include <envmap_common_pars_fragment>', `${FRAG_HEAD}\n#include <envmap_common_pars_fragment>`)
      .replace('#include <clearcoat_normal_fragment_begin>', `${SURFACE}\n#include <clearcoat_normal_fragment_begin>`)
      .replace('#include <lights_fragment_begin>', lightsBegin)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${AFTER_LIGHT}`)
      .replace('#include <opaque_fragment>', h.baked ? '#include <opaque_fragment>\ngl_FragColor.rgb = min(gl_FragColor.rgb, vec3(30000.));' : '#include <opaque_fragment>\ngl_FragColor.rgb = min(throughAir(gl_FragColor.rgb, cameraPosition, vWxP), vec3(30000.));');
  };
  const key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => `${key}|wx|${defs()}`;
  mat.needsUpdate = true;
  if (h.sway && !mesh.customDepthMaterial) {
    const dm = new THREE.MeshDepthMaterial({ side: mat.side, alphaTest: mat.alphaTest, map: mat.map, alphaMap: mat.alphaMap });
    dm.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = vertex(s.vertexShader, swayDefs(h, tall)); };
    dm.customProgramCacheKey = () => `wxd|${swayDefs(h, tall)}`;
    mesh.customDepthMaterial = dm; mat.addEventListener('dispose', () => dm.dispose());
  }
}
/** Rebuilds a patched material after the quality level changes. */
export const repatch = (m: THREE.Material) => { if (done.has(m)) m.needsUpdate = true; };
