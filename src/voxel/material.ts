// How a block looks: its own flat colour, light from the baked picture, and a reflection of the room it stands in.
// An ordinary MeshStandardMaterial with our additions, so the Environment Engine can still teach it about the weather.
import * as THREE from 'three';

export interface RoomUniforms {
  uPaint: { value: THREE.Texture | null }; uPaintSize: { value: THREE.Vector2 }; uLight: { value: THREE.Texture | null }; uLamps: { value: THREE.Texture | null }; uTops: { value: number[] }; uGroupC: { value: THREE.Vector3[] };
  uPalette: { value: THREE.Texture | null }; uRoomK: { value: number }; uProbe: { value: THREE.Texture | null }; uProbeAt: { value: THREE.Vector3 }; uBoxLo: { value: THREE.Vector3 }; uBoxHi: { value: THREE.Vector3 }; uOpenSide: { value: number }; uProbeLod: { value: number };
  uMirror: { value: THREE.Texture | null }; uMirrorM: { value: THREE.Matrix4 }; uMirrorAt: { value: THREE.Vector4 }; uShow: { value: number }; /** How much of the reflections to keep: less when looking down through a hidden ceiling. */ uShine: { value: number }; /** A camera flash from where the camera is. */ uBurst: { value: number }; uMu: { value: number }; uGlowK: { value: number };
}
export const roomUniforms = (): RoomUniforms => ({
  uPaint: { value: null }, uPaintSize: { value: new THREE.Vector2(1, 1) }, uLight: { value: null }, uLamps: { value: null }, uTops: { value: [1, 1, 1, 1, 1] }, uGroupC: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) },
  uPalette: { value: null }, uRoomK: { value: 1 }, uProbe: { value: null }, uProbeAt: { value: new THREE.Vector3() }, uBoxLo: { value: new THREE.Vector3(-1e3, -1e3, -1e3) }, uBoxHi: { value: new THREE.Vector3(1e3, 1e3, 1e3) }, uOpenSide: { value: 0 }, uProbeLod: { value: 0 },
  uMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorAt: { value: new THREE.Vector4(0, 0, 0, 0) }, uShow: { value: 0 }, uShine: { value: 1 }, uBurst: { value: 0 }, uMu: { value: 400 }, uGlowK: { value: 1 },
});

/** Reading the room: its reflection, corrected for where the walls really are. */
export const ROOM_READ = /* glsl */`
uniform samplerCube uProbe; uniform vec3 uProbeAt, uBoxLo, uBoxHi; uniform float uOpenSide, uRoomK, uProbeLod;
vec3 roomSeen(vec3 p, vec3 r, float rough) {
  vec3 a = (uBoxLo - p) / r, b = (uBoxHi - p) / r, f = max(a, b); float t = max(min(min(f.x, f.y), f.z), .3); vec3 d = p + r * t - uProbeAt;
  if (uOpenSide > .5 && t == f.z && r.z < 0.) d = mix(r, normalize(d), .15);   // out through the window: far away
  return textureLod(uProbe, d, uProbeLod * rough * (2. - rough)).rgb;
}`;

const VERT_PARS = /* glsl */`
#ifdef VX_SMOOTH
attribute vec4 la, lb; varying vec3 vLa; varying vec4 vLb;
#else
attribute vec3 grow, slope; attribute vec2 cu, lu; attribute vec4 rect; varying vec2 vCu, vLu; varying vec4 vRect; varying vec3 vSlope;
#endif
attribute vec4 info; flat varying int vMat; flat varying int vEdge; varying vec3 vWP; varying vec3 vWN;
`;
const FRAG_PARS = /* glsl */`
#ifdef VX_SMOOTH
varying vec3 vLa; varying vec4 vLb;
#else
varying vec2 vCu, vLu; varying vec4 vRect; varying vec3 vSlope;
#endif
flat varying int vMat; flat varying int vEdge; varying vec3 vWP; varying vec3 vWN;
uniform sampler2D uPaint, uLight, uLamps, uPalette, uMirror; uniform vec2 uPaintSize; uniform float uTops[5]; uniform vec3 uGroupC[4]; uniform mat4 uMirrorM; uniform vec4 uMirrorAt; uniform float uShow, uShine, uBurst, uGlowK;
${ROOM_READ}
vec4 sharp(sampler2D t, vec2 uv, vec2 size) {  // crisp blocks, soft only across the one pixel where two meet
  vec2 p = uv * size, dx = dFdx(p), dy = dFdy(p), w = max(sqrt(dx * dx + dy * dy), 1e-4), s = floor(p + .5); p = s + clamp((p - s) / w, -.5, .5); return textureGrad(t, p / size, dx / size, dy / size);
}
uniform float uMu; vec3 lit(vec3 e) { return (exp(e * log(1. + uMu)) - 1.) / uMu; } vec4 lit(vec4 e) { return (exp(e * log(1. + uMu)) - 1.) / uMu; }
vec3 vxBaked; float vxHair, vxRelief; vec4 vxTint;
`;
const COLOUR = /* glsl */`
  vec4 vxM = texelFetch(uPalette, ivec2(2, vMat), 0); vxTint = texelFetch(uPalette, ivec2(5, vMat), 0); vxHair = 0.;
  #ifdef VX_SMOOTH
    vec4 vxC = texelFetch(uPalette, ivec2(0, vMat), 0); vec3 vxB = lit(clamp(vLa, 0., 1.)) * uTops[0]; vec4 vxG = lit(clamp(vLb, 0., 1.));   // clamped: at the rim of a tiny triangle the blend overshoots, and this curve turns that into a spark
    vxRelief = 0.;
  #else
    vec4 vxC = sharp(uPaint, vCu, uPaintSize); vxC.rgb *= vxC.rgb; vec4 vxL = texture2D(uLight, vLu); vec3 vxB = lit(vxL.rgb) * uTops[0]; vec4 vxG = lit(vec4(vxL.a, texture2D(uLamps, vLu).rgb)); vxRelief = texelFetch(uPalette, ivec2(6, vMat), 0).z;
    { vec2 a = vRect.xy, b = vRect.zw - vRect.xy, px = fwidth(vRect.xy); vec4 d = vec4(a.x, b.x, a.y, b.y); vec4 on = vec4(vEdge & 1, (vEdge >> 1) & 1, (vEdge >> 2) & 1, (vEdge >> 3) & 1); float w = .13, fade = smoothstep(.34, .16, max(px.x, px.y));   // the hairline of light on an outside edge
      vec4 h = on * (1. - smoothstep(vec4(w * .4), vec4(w), d)); vxHair = max(max(h.x, h.y), max(h.z, h.w)) * fade * smoothstep(2.5, 14., min(b.x + a.x, b.y + a.y)) * smoothstep(.88, .7, vxC.a); }   // not on the little steps of a curve, nor on cloth
  #endif
  vxBaked = (vxB + vxG.x * uTops[1] * uGroupC[0] + vxG.y * uTops[2] * uGroupC[1] + vxG.z * uTops[3] * uGroupC[2] + vxG.w * uTops[4] * uGroupC[3]) * uRoomK;
  diffuseColor.rgb = vxC.rgb;
`;
const LIGHT = /* glsl */`
  #ifndef VX_WEATHER
  { vec3 N = normalize(vWN), Vv = normalize(cameraPosition - vWP), wn = normalize((vec4(normal, 0.) * viewMatrix).xyz); float ro = material.roughness;
    #ifndef VX_SMOOTH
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
const RELIEF = /* glsl */`#include <normal_fragment_maps>
  #ifndef VX_SMOOTH
  if (vxRelief > 0.) { vec2 b = floor(vRect.xy), px = fwidth(vRect.xy); vec3 h = fract(sin(vec3(dot(b, vec2(12.9898, 78.233)), dot(b, vec2(39.346, 11.135)), dot(b, vec2(73.156, 52.235))) + float(vMat)) * 43758.5453) - .5; float f = smoothstep(1.2, .3, max(px.x, px.y)); normal = normalize(normal + h * vxRelief * f); vxBaked *= 1. + h.x * vxRelief * .35 * f; }
  #endif
`;
const GLOW = /* glsl */`
  totalEmissiveRadiance = vxTint.a > 0. ? vxTint.rgb * vxTint.a * uGlowK * (.82 + .36 * vxC.g) : vec3(0.);
  #ifndef VX_WEATHER
  if (uShow > .5 && uShow < 3.5) { totalEmissiveRadiance = uShow < 1.5 ? vxC.rgb : uShow < 2.5 ? vxBaked * .5 : vec3(vxC.a); diffuseColor.rgb = vec3(0.); roughnessFactor = 1.; metalnessFactor = 0.; }
  #endif
`;
/** smooth: a triangle mesh lit at its points, not blocks. weather: stands outdoors and takes its light from the sky. */
export function blockMaterial(U: RoomUniforms, o: { smooth?: boolean; weather?: boolean } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ name: o.smooth ? 'smooth' : 'blocks' }); if (!o.weather) m.userData.weather = { dry: true, baked: true };
  const defs = (o.smooth ? '#define VX_SMOOTH\n' : '') + (o.weather ? '#define VX_WEATHER\n' : '');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = defs + s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vMat = int(info.x + .5); vEdge = int(info.y + .5); vWP = (modelMatrix * vec4(position, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * normal);
      #ifdef VX_SMOOTH
      vLa = la.xyz; vLb = lb;
      #else
      vSlope = normalize(mat3(modelMatrix) * slope); vCu = cu; vLu = lu; vRect = rect; transformed += grow * distance(vWP, cameraPosition) * .00045;   // a hair bigger than it is, so no light shows through where corners meet edges
      #endif`);
    s.fragmentShader = defs + s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_PARS}`).replace('#include <map_fragment>', COLOUR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vxC.a - .06 * vxHair;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vxM.a;')
      .replace('#include <normal_fragment_maps>', RELIEF).replace('#include <emissivemap_fragment>', GLOW).replace('#include <lights_fragment_maps>', o.weather ? '#include <lights_fragment_maps>' : LIGHT);
  };
  m.customProgramCacheKey = () => `voxel|${defs}`; return m;
}
