// How a block looks: its own flat colour, light from the baked picture, and a reflection of the room it stands in.
// An ordinary MeshStandardMaterial with our additions, so the Environment Engine can still teach it about the weather.
// Four kinds share this code: a room (its light is all in the picture), a room with sun (daylight still falls through the windows), an open place
// (the picture says how much sky each spot sees; the Environment Engine brings the sky), and a loose object (carries its own small picture into any of those).
import * as THREE from 'three';

export interface RoomUniforms {
  uPaint: { value: THREE.Texture | null }; uPaintSize: { value: THREE.Vector2 }; uLight: { value: THREE.Texture | null }; uLamps: { value: THREE.Texture | null }; uTops: { value: number[] }; uGroupC: { value: THREE.Vector3[] };
  uPalette: { value: THREE.Texture | null }; uRoomK: { value: number }; uProbe: { value: THREE.Texture | null }; uProbeAt: { value: THREE.Vector3 }; uBoxLo: { value: THREE.Vector3 }; uBoxHi: { value: THREE.Vector3 }; /** Walls that are all glass: −z, +z, −x, +x. */ uOpenSide: { value: THREE.Vector4 }; uProbeLod: { value: number };
  uMirror: { value: THREE.Texture | null }; uMirrorM: { value: THREE.Matrix4 }; uMirrorAt: { value: THREE.Vector4 }; uShow: { value: number }; /** How much of the reflections to keep: less when looking down through a hidden ceiling. */ uShine: { value: number }; /** A camera flash from where the camera is. */ uBurst: { value: number }; uMu: { value: number }; /** How bright glowing things look; 0 is switched off. */ uGlowK: { value: number }; /** Lamps one lux of whose light looks like this. Outdoors only. */ uLampK: { value: number }; /** For a loose object: light from six sides, and how much sky is over it. */ uCube: { value: THREE.Vector3[] }; uHere: { value: THREE.Vector3 };
}
export const roomUniforms = (): RoomUniforms => ({
  uPaint: { value: null }, uPaintSize: { value: new THREE.Vector2(1, 1) }, uLight: { value: null }, uLamps: { value: null }, uTops: { value: [1, 1, 1, 1, 1] }, uGroupC: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) },
  uPalette: { value: null }, uRoomK: { value: 1 }, uProbe: { value: null }, uProbeAt: { value: new THREE.Vector3() }, uBoxLo: { value: new THREE.Vector3(-1e3, -1e3, -1e3) }, uBoxHi: { value: new THREE.Vector3(1e3, 1e3, 1e3) }, uOpenSide: { value: new THREE.Vector4(0, 0, 0, 0) }, uProbeLod: { value: 0 },
  uMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorAt: { value: new THREE.Vector4(0, 0, 0, 0) }, uShow: { value: 0 }, uShine: { value: 1 }, uBurst: { value: 0 }, uMu: { value: 400 }, uGlowK: { value: 1 }, uLampK: { value: 1 }, uCube: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uHere: { value: new THREE.Vector3(1, 1, 1) },
});

/** Reading the room: its reflection, corrected for where the walls really are. */
export const ROOM_READ = /* glsl */`
uniform samplerCube uProbe; uniform vec3 uProbeAt, uBoxLo, uBoxHi; uniform vec4 uOpenSide; uniform float uRoomK, uProbeLod;
vec3 roomSeen(vec3 p, vec3 r, float rough) {
  vec3 a = (uBoxLo - p) / r, b = (uBoxHi - p) / r, f = max(a, b); float t = max(min(min(f.x, f.y), f.z), .3); vec3 d = p + r * t - uProbeAt;
  if ((t == f.z ? (r.z < 0. ? uOpenSide.x : uOpenSide.y) : t == f.x ? (r.x < 0. ? uOpenSide.z : uOpenSide.w) : 0.) > .5) d = mix(r, normalize(d), .15);   // out through the window: far away
  return textureLod(uProbe, d, uProbeLod * rough * (2. - rough)).rgb;
}`;

const VERT_PARS = /* glsl */`
#ifdef VX_SMOOTH
attribute vec4 la, lb; varying vec3 vLa; varying vec4 vLb;
#else
attribute vec3 grow, slope; attribute vec2 cu, lu; attribute vec4 rect; varying vec2 vCu, vLu; varying vec4 vRect; varying vec3 vSlope;
#endif
attribute vec4 info; flat varying int vMat; flat varying int vEdge; varying vec3 vWP; varying vec3 vWN;
#ifdef VX_MANY
attribute vec4 iPaint, iState, iLamp; flat varying vec4 vPaint, vState, vLamp;
#define VX_AT (modelMatrix * instanceMatrix)
#else
#define VX_AT modelMatrix
#endif
`;
const FRAG_PARS = /* glsl */`
#ifdef VX_SMOOTH
varying vec3 vLa; varying vec4 vLb;
#else
varying vec2 vCu, vLu; varying vec4 vRect; varying vec3 vSlope;
#endif
flat varying int vMat; flat varying int vEdge; varying vec3 vWP; varying vec3 vWN; float vxSeed;
uniform sampler2D uPaint, uLight, uLamps, uPalette, uMirror; uniform vec2 uPaintSize; uniform float uTops[5]; uniform vec3 uGroupC[4]; uniform mat4 uMirrorM; uniform vec4 uMirrorAt; uniform float uShow, uShine, uBurst, uGlowK;
${ROOM_READ}
vec4 sharp(sampler2D t, vec2 uv, vec2 size) {  // crisp blocks, soft only across the one pixel where two meet
  vec2 p = uv * size, dx = dFdx(p), dy = dFdy(p), w = max(sqrt(dx * dx + dy * dy), 1e-4), s = floor(p + .5); p = s + clamp((p - s) / w, -.5, .5); return textureGrad(t, p / size, dx / size, dy / size);
}
uniform float uMu; vec3 lit(vec3 e) { return (exp(e * log(1. + uMu)) - 1.) / uMu; } vec4 lit(vec4 e) { return (exp(e * log(1. + uMu)) - 1.) / uMu; }
vec3 vxBaked, vxSky; float vxHair, vxRelief; vec4 vxTint;
uniform float uLampK; uniform vec3 uCube[6], uHere;
#ifdef VX_MANY
flat varying vec4 vPaint, vState, vLamp; uniform int uPaintId;
#define VX_GLOW (vxTint.r > vxTint.b * 3. ? vState.y : vState.x)
#define VX_HERE vState.z
vec3 vxAround(vec3 n) { return vLamp.rgb * mix(vLamp.a, 1., n.y > 0. ? n.y * n.y : 0.) * (n.y < 0. ? 1. + n.y * .8 : 1.); }
#else
#define VX_GLOW uGlowK
#define VX_HERE uHere
vec3 vxAround(vec3 n) { vec3 k = n * n; return k.x * uCube[n.x > 0. ? 1 : 0] + k.y * uCube[n.y > 0. ? 3 : 2] + k.z * uCube[n.z > 0. ? 5 : 4]; }
#endif
`;
const COLOUR = /* glsl */`
  vec4 vxM = texelFetch(uPalette, ivec2(2, vMat), 0); vxTint = texelFetch(uPalette, ivec2(5, vMat), 0); vxHair = 0.;
  #ifdef VX_SMOOTH
    vec4 vxC = texelFetch(uPalette, ivec2(0, vMat), 0); vec3 vxB = lit(clamp(vLa, 0., 1.)) * uTops[0]; vec4 vxG = lit(clamp(vLb, 0., 1.));   // clamped: at the rim of a tiny triangle the blend overshoots, and this curve turns that into a spark
    vxRelief = 0.;
  #else
    vec4 vxC = sharp(uPaint, vCu, uPaintSize); vxC.rgb *= vxC.rgb; vec4 vxL = texture2D(uLight, vLu); vec3 vxB = lit(vxL.rgb) * uTops[0]; vec4 vxG = lit(vec4(vxL.a, texture2D(uLamps, vLu).rgb)); vxRelief = texelFetch(uPalette, ivec2(6, vMat), 0).z; vxSeed = texelFetch(uPalette, ivec2(7, vMat), 0).x;
    { vec2 a = vRect.xy, b = vRect.zw - vRect.xy, px = fwidth(vRect.xy); vec4 d = vec4(a.x, b.x, a.y, b.y); vec4 on = vec4(vEdge & 1, (vEdge >> 1) & 1, (vEdge >> 2) & 1, (vEdge >> 3) & 1); float w = .13, fade = smoothstep(.34, .16, max(px.x, px.y));   // the hairline of light on an outside edge
      vec4 h = on * (1. - smoothstep(vec4(w * .4), vec4(w), d)); vxHair = max(max(h.x, h.y), max(h.z, h.w)) * fade * smoothstep(2.5, 14., min(b.x + a.x, b.y + a.y)) * smoothstep(.88, .7, vxC.a); }   // not on the little steps of a curve, nor on cloth
  #endif
  vec3 vxOwn = vxG.x * uTops[1] * uGroupC[0] + vxG.y * uTops[2] * uGroupC[1] + vxG.z * uTops[3] * uGroupC[2] + vxG.w * uTops[4] * uGroupC[3];
  #ifdef VX_LOOSE
    vxBaked = vxOwn * uRoomK;
  #else
    vxBaked = (vxB + vxOwn) * uRoomK;
  #endif
  #ifdef VX_WEATHER
    vxSky = vxB; vxBaked = vxOwn * uLampK;
    #ifndef VX_MANY
    if (vxTint.a > 0.) { vxC.rgb *= mix(.07, 1., min(1., uGlowK)); vxC.a = mix(.1, vxC.a, min(1., uGlowK)); }   // a window with nobody home is dark glass
    #endif
  #endif
  #ifdef VX_LOOSE
    vxBaked += vxAround(normalize(vWN)) * vxB; vxSky *= VX_HERE;
  #endif
  #ifdef VX_MANY
    if (vPaint.a < 1. && vPaint.a <= fract(52.9829189 * fract(dot(gl_FragCoord.xy + vState.w, vec2(.06711056, .00583715))))) discard;   // coming or going: thinned out, dot by dot
    if (vMat == uPaintId) vxC.rgb *= vPaint.rgb;
  #endif
  diffuseColor.rgb = vxC.rgb;
`;
const LIGHT = /* glsl */`
  #ifndef VX_WEATHER
  { vec3 N = normalize(vWN), Vv = normalize(cameraPosition - vWP), wn = normalize((vec4(normal, 0.) * viewMatrix).xyz); float ro = material.roughness;
    #ifdef VX_SMOOTH
    #elif defined(VX_SUNNY)
    N = normalize(vSlope);
    #else
    wn = normalize(wn + vSlope - N); N = normalize(vSlope);   // a step on a curve shines the way the whole curve does
    #endif
    vec3 R = reflect(-Vv, wn);
    irradiance = vxBaked * PI * (1. + .55 * vxHair); if (uBurst > 0.) { vec3 dl = cameraPosition - vWP; irradiance += vec3(1., .97, .92) * uBurst * PI * max(dot(wn, Vv), 0.) / max(dot(dl, dl), .5); }
    vec3 e = roomSeen(vWP, R, ro), flat_ = roomSeen(vWP, N, .95); float lb = dot(vxBaked, vec3(.3, .6, .1)), lf = max(dot(flat_, vec3(.3, .6, .1)), 1e-4);
    e *= mix(1., clamp(lb / lf, .04, 2.2), smoothstep(.12, .75, ro)) * smoothstep(-.02, .12, lb * 6.);     // no shine where no light reaches
    if (uMirrorAt.w > 0. && N.y > .9 && abs(vWP.y - uMirrorAt.y) < .03 && ro < .34) { vec4 q = uMirrorM * vec4(vWP, 1.); vec2 uv = q.xy / q.w; float far = clamp(distance(vWP, cameraPosition) * .06, .4, 1.); vec3 m = textureLod(uMirror, uv + (wn.xz - N.xz) * .04, clamp(ro * 11. * far, 0., 5.)).rgb; e = mix(e, m, uMirrorAt.w * smoothstep(.34, .2, ro)); }
    radiance = e * (1. + .8 * vxHair) * uShine * (metalnessFactor < .5 ? mix(1., 1.9, smoothstep(.3, .1, ro)) : 1.);   // polished stone is waxed: a little livelier than bare rock
    if (uShow > 3.5) { totalEmissiveRadiance = e; irradiance = radiance = vec3(0.); }
  }
  #endif
`;
/** Outdoors: the sky's soft light reaches as far into a corner as the picture says, and lamps add theirs, shadows and all. Wet ground mirrors the nearest lamps. */
const OUTSIDE = /* glsl */`#include <lights_fragment_maps>
  { float see = dot(vxSky, vec3(.2126, .7152, .0722)); irradiance *= vxSky; radiance *= smoothstep(-.05, .55, see); reflectedLight.directDiffuse += BRDF_Lambert(material.diffuseColor) * vxBaked * PI * (1. + .4 * vxHair);
    if (uBurst > 0.) { vec3 dl = cameraPosition - vWP; reflectedLight.directDiffuse += BRDF_Lambert(material.diffuseColor) * vec3(1., .97, .92) * uBurst * PI * max(dot(normalize(vWN), normalize(dl)), 0.) / max(dot(dl, dl), .5); }
    float got = dot(vxBaked, vec3(.333)) * PI; if (got > 1e-5) for (int i = 0; i < 4; i++) { if (uLampP[i].w < .5) continue; vec3 L = uLampP[i].xyz - vWP; float d2 = max(dot(L, L), .04); L /= sqrt(d2); vec3 l = normalize((viewMatrix * vec4(L, 0.)).xyz), I = uLampC[i] / (4.02 * d2); float nl = saturate(dot(geometryNormal, l)); if (nl <= 0.) continue; float vis = saturate(got / (dot(I, vec3(.333)) * max(dot(normalize(vWN), L), .02) + 1e-6) * 1.4 - .25); reflectedLight.directSpecular += I * nl * vis * BRDF_GGX(l, geometryViewDir, geometryNormal, material); }
  }
`;
const RELIEF = /* glsl */`#include <normal_fragment_maps>
  #ifndef VX_SMOOTH
  if (vxRelief > 0.) { vec2 b = floor(vRect.xy), px = fwidth(vRect.xy); vec3 h = fract(sin(vec3(dot(b, vec2(12.9898, 78.233)), dot(b, vec2(39.346, 11.135)), dot(b, vec2(73.156, 52.235))) + vxSeed) * 43758.5453) - .5; float f = smoothstep(1.2, .3, max(px.x, px.y)); normal = normalize(normal + h * vxRelief * f); vxBaked *= 1. + h.x * vxRelief * .35 * f; }
  #endif
  #if (defined(VX_WEATHER) || defined(VX_SUNNY)) && !defined(VX_SMOOTH)
  normal = normalize(normal + (viewMatrix * vec4(normalize(vSlope) - normalize(vWN), 0.)).xyz * .85);   // sunlight falls on the curve, not on its steps
  #endif
`;
const GLOW = /* glsl */`
  totalEmissiveRadiance = vxTint.a > 0. ? vxTint.rgb * vxTint.a * VX_GLOW * (.82 + .36 * vxC.g) : vec3(0.);
  #ifdef VX_WEATHER
    totalEmissiveRadiance *= uLampTone;
  #endif
  #ifndef VX_WEATHER
  if (uShow > .5 && uShow < 3.5) { totalEmissiveRadiance = uShow < 1.5 ? vxC.rgb : uShow < 2.5 ? vxBaked * .5 : vec3(vxC.a); diffuseColor.rgb = vec3(0.); roughnessFactor = 1.; metalnessFactor = 0.; }
  #endif
`;
export interface BlockLook { /** A triangle mesh lit at its points, not blocks. */ smooth?: boolean; /** Stands outdoors: light from the sky, wet, snow, fog. */ weather?: boolean; /** In a room the sun can reach. */ sunny?: boolean; /** Carried about: lit from wherever it is. */ loose?: boolean; /** Drawn many at a time (traffic.ts), each with its own paint, lamps and light. The number of the material that takes the paint. */ many?: number }
export function blockMaterial(U: RoomUniforms, o: BlockLook = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ name: o.smooth ? 'smooth' : 'blocks' }); m.userData.weather = o.weather ? { known: true } : { dry: true, baked: true, sunny: o.sunny };
  const defs = (o.smooth ? '#define VX_SMOOTH\n' : '') + (o.weather ? '#define VX_WEATHER\n' : '') + (o.loose ? '#define VX_LOOSE\n' : '') + (o.sunny && !o.weather ? '#define VX_SUNNY\n' : '') + (o.many !== undefined ? '#define VX_MANY\n' : '');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, o.many !== undefined ? { uPaintId: { value: o.many } } : null);
    s.vertexShader = defs + s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vMat = int(info.x + .5); vEdge = int(info.y + .5); vWP = (VX_AT * vec4(position, 1.)).xyz; vWN = normalize(mat3(VX_AT) * normal);
      #ifdef VX_MANY
      vPaint = iPaint; vState = iState; vLamp = iLamp;
      #endif
      #ifdef VX_SMOOTH
      vLa = la.xyz; vLb = lb;
      #else
      vSlope = normalize(mat3(VX_AT) * slope); vCu = cu; vLu = lu; vRect = rect; transformed += grow * distance(vWP, cameraPosition) * .00045;   // a hair bigger than it is, so no light shows through where corners meet edges
      #endif`);
    s.fragmentShader = defs + s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_PARS}`).replace('#include <map_fragment>', COLOUR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vxC.a - .06 * vxHair;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vxM.a;')
      .replace('#include <normal_fragment_maps>', RELIEF).replace('#include <emissivemap_fragment>', GLOW).replace('#include <lights_fragment_maps>', o.weather ? OUTSIDE : LIGHT);
  };
  m.customProgramCacheKey = () => `voxel|${defs}`; return m;
}
/** The same light and weather for something that isn't built of rectangles: a person (src/people/skin.ts). `look` must set vxC, vxM, vWN, vxB, vxBaked and vxSky for the pixel. */
/** Moves a body's material to another room: its light, reflections and lamps. */
export function moveBody(m: THREE.Material, U: RoomUniforms) { (m.userData.move as (U: RoomUniforms) => void)(U); }
export function bodyMaterial(U: RoomUniforms, own: Record<string, { value: unknown }>, code: { vertex: string; move: string; fragment: string; look: string }, o: BlockLook = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ name: 'body' }); m.userData.weather = o.weather ? { known: true } : { dry: true, baked: true, sunny: o.sunny };
  const defs = `#define VX_SMOOTH\n#define VX_BODY\n${o.weather ? '#define VX_WEATHER\n' : ''}${o.sunny && !o.weather ? '#define VX_SUNNY\n' : ''}`, pars = FRAG_PARS.replace('varying vec3 vLa; varying vec4 vLb;', '').replace('flat varying int vMat; flat varying int vEdge; varying vec3 vWP; varying vec3 vWN;', 'varying vec3 vWP; varying float vFoot; vec3 vWN;');
  const made: { uniforms: Record<string, unknown> }[] = []; m.userData.move = (to: RoomUniforms) => { U = to; for (const s of made) Object.assign(s.uniforms, to, own); };
  m.onBeforeCompile = (s) => {
    made.push(s); Object.assign(s.uniforms, U, own);
    s.vertexShader = defs + s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying float vFoot;\n${code.vertex}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${code.move}\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz; vFoot = modelMatrix[3].y;`)
      // A body's corners have no normals of their own, and looking up the sun's shadow with none finds sunshine everywhere. Towards the sun will do
      .replace('#include <shadowmap_vertex>', '#if defined(VX_WEATHER) || defined(VX_SUNNY)\ntransformedNormal = (viewMatrix * vec4(uKeyDir, 0.)).xyz;\n#endif\n#include <shadowmap_vertex>').replace('#include <common>', '#include <common>\n#if defined(VX_WEATHER) || defined(VX_SUNNY)\nuniform vec3 uKeyDir;\n#endif');
    s.fragmentShader = defs + s.fragmentShader.replace('#include <common>', `#include <common>\n${pars}\n${code.fragment}`).replace('#include <map_fragment>', code.look)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vxC.a;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vxM.a;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(bodyN, 0.)).xyz);').replace('#include <emissivemap_fragment>', GLOW.replace('.82 + .36 * vxC.g', '1.')).replace('#include <lights_fragment_maps>', o.weather ? OUTSIDE : LIGHT);
  };
  m.customProgramCacheKey = () => `body|${defs}`; return m;
}
