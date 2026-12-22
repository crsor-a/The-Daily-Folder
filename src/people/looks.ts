// What skin, hair, eyes, cloth, fur and jewellery look like up close. Each is a three.js material with a small addition to its shader.
import * as THREE from 'three';
import type { Fabric } from './spec';
const INDOORS = { indoors: true };
export const colour = (h: string) => new THREE.Color(h);
type Sh = THREE.WebGLProgramParametersWithUniforms;
/** `edit` changes the shader; `key` names the change, so every person can share one compiled program. */
function patch<M extends THREE.Material>(m: M, key: string, uniforms: Record<string, { value: unknown }>, edit: (s: Sh) => void): M {
  m.userData.weather = INDOORS; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms); edit(s); }; m.customProgramCacheKey = () => key; m.userData.u = uniforms; return m;
}
const frag = (s: Sh, at: string, code: string) => { if (!s.fragmentShader.includes(at)) console.warn('people: three.js moved', at); s.fragmentShader = s.fragmentShader.replace(at, code); };
const NOISE = `
float pHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float pNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(pHash(i), pHash(i + vec2(1, 0)), f.x), mix(pHash(i + vec2(0, 1)), pHash(i + vec2(1, 1)), f.x), f.y); }
`;
const LIT = THREE.ShaderChunk.lights_physical_pars_fragment;
/** Light goes into skin, spreads, and comes out redder a little way past the shadow's edge. */
const SKIN_LIGHT = LIT.replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', `{ float w = dot( geometryNormal, directLight.direction ); vec3 wrap = vec3(.42, .17, .1); vec3 soft = clamp( (w + wrap) / ((1. + wrap) * (1. + wrap)), 0., 1. ); reflectedLight.directDiffuse += mix( vec3(dotNL), soft, .85 ) * directLight.color * diffuseBRDF * ( 1.0 - F ); }`);
if (SKIN_LIGHT === LIT) console.warn('people: three.js changed its lighting; skin is harder than it should be');

export interface SkinLook { tone?: string; lips?: string; lids?: string; blush?: number; scalp?: string; glove?: string; legs?: string; age: number; stubble?: string }
export function skin(map: THREE.Texture, face: THREE.Texture | null, k: SkinLook) {
  const m = new THREE.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: face ? 1.1 + Math.max(0, k.age - 45) * 0.03 : 0.8, roughness: 0.5, specularIntensity: 0.75, color: colour(k.tone ?? '#ffffff') });
  const u = { uFace: { value: face }, uLips: { value: new THREE.Vector4(1, 1, 1, 0) }, uLids: { value: new THREE.Vector4(1, 1, 1, 0) }, uBlush: { value: k.blush ?? 0 }, uGlove: { value: new THREE.Vector4(0, 0, 0, 0) }, uLegs: { value: new THREE.Vector4(0, 0, 0, 0) }, uStubble: { value: new THREE.Vector4(0, 0, 0, 0) }, uScalp: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const put = (v: { value: THREE.Vector4 }, c: string | undefined, a: number) => { if (c) { const q = colour(c); v.value.set(q.r, q.g, q.b, a); } }; put(u.uLips, k.lips, 0.8); put(u.uLids, k.lids, 0.6); put(u.uGlove, k.glove, 1); put(u.uLegs, k.legs, 0.86); put(u.uStubble, k.stubble, 0.5); put(u.uScalp, k.scalp, 1);
  return patch(m, face ? 'skin-face' : 'skin-body', u, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float zone; varying float vZone;' + (face ? ' attribute vec2 root; varying vec2 vRoot;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvZone = zone;' + (face ? ' vRoot = root;' : ''));
    frag(s, '#include <common>', `#include <common>\nvarying float vZone; uniform sampler2D uFace; uniform vec4 uLips, uLids, uGlove, uLegs, uStubble, uScalp;${face ? ' varying vec2 vRoot;' : ''} uniform float uBlush;\n${NOISE}float pGloss;`);
    frag(s, '#include <map_fragment>', `#include <map_fragment>
      float lum = dot(diffuseColor.rgb, vec3(.3, .6, .1)); pGloss = 0.;
      diffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, 1.08);
      ${face ? `vec3 zoneF = texture2D(uFace, vMapUv).rgb; float lipIn = smoothstep(.25, .7, zoneF.r), lidIn = smoothstep(.15, .8, zoneF.g);
      diffuseColor.rgb = mix(diffuseColor.rgb, uLips.rgb * (.55 + lum * 1.1), lipIn * uLips.a); pGloss = lipIn * (.25 + uLips.a * .5);
      diffuseColor.rgb = mix(diffuseColor.rgb, uLids.rgb * (.5 + lum), lidIn * uLids.a);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, .72, .72), uBlush * smoothstep(.2, 1., vZone) * step(vZone, 1.5) * (1. - lipIn));
      float hairs = smoothstep(1.5, 2.4, vZone) * (1. - lipIn) * uStubble.a; diffuseColor.rgb = mix(diffuseColor.rgb, uStubble.rgb * (.4 + lum), hairs * (.55 + .6 * pNoise(vMapUv * 900.)));
      float grain = pNoise(vMapUv * vec2(1100., 420.)), scalp = smoothstep(.12, .95, vRoot.x + (grain - .5) * .55) * uScalp.a; diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .3 * vRoot.y * uScalp.a), uScalp.rgb * (.35 + .5 * grain), scalp); pGloss *= 1. - scalp;` : `diffuseColor.rgb = mix(diffuseColor.rgb, uGlove.rgb, smoothstep(.4, .6, vZone) * uGlove.a); diffuseColor.rgb = mix(diffuseColor.rgb, uLegs.rgb, smoothstep(-.4, -.6, vZone) * uLegs.a);`}`);
    frag(s, '#include <roughnessmap_fragment>', `float roughnessFactor = roughness * (${face ? '.92 + .3 * pNoise(vMapUv * 240.) - .12 * smoothstep(.35, .7, lum)' : 'mix(.98 + .2 * pNoise(vMapUv * 200.), 1.4, uGlove.a * smoothstep(.4, .6, vZone))'}); roughnessFactor = mix(roughnessFactor, .28, pGloss);`);
    frag(s, '#include <lights_physical_pars_fragment>', SKIN_LIGHT);
  });
}
export function eye(map: THREE.Texture) {
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.32, clearcoat: 0.4, clearcoatRoughness: 0.08 });
  return patch(m, 'eye', {}, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = normal;');
    frag(s, '#include <common>', '#include <common>\nvarying vec3 vRest;');
    // Lids shade the ball: darker above and at both corners
    frag(s, '#include <map_fragment>', '#include <map_fragment>\nfloat lid = smoothstep(.62, .05, vRest.y) * smoothstep(-.95, -.3, vRest.y) * smoothstep(.95, .45, abs(vRest.x)); diffuseColor.rgb *= vec3(.9, .86, .84) * mix(.3, 1., lid);');
  });
}
/** The clear dome over the eye: nothing but shine. */
export const cornea = () => { const m = plain('#000000', 0.02, 0, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.55 }); m.specularIntensity = 0.75; return m; };
/** Thin hairs on the face: brows and lashes. */
export function wisps(map: THREE.Texture, c: string, cut: number) {
  const m = new THREE.MeshStandardMaterial({ map, color: colour(c), roughness: 0.7, side: THREE.DoubleSide, transparent: true, depthWrite: false, alphaTest: cut }); m.userData.weather = INDOORS;
  return patch(m, 'wisps', {}, (s) => frag(s, '#include <map_fragment>', 'vec4 wisp = texture2D(map, vMapUv); diffuseColor.rgb *= .7 + dot(wisp.rgb, vec3(.5)); diffuseColor.a *= wisp.a;'));
}
/** Two layers: solid locks that block what's behind, then soft ends drawn over them. */
export function hair(dye: THREE.Texture, normal: THREE.Texture | null, c: string): [THREE.Material, THREE.Material] {
  const u = { uHair: { value: colour(c) } }, make = (soft: boolean) => {
    const m = new THREE.MeshPhysicalMaterial({ map: dye, normalMap: normal, roughness: 0.42, specularIntensity: 0.7, side: THREE.DoubleSide, alphaTest: soft ? 0.03 : 0.55, transparent: soft, depthWrite: !soft });
    m.alphaToCoverage = !soft; if (soft) { m.depthFunc = THREE.LessDepth; m.forceSinglePass = true; }
    return patch(m, `hair${soft}`, u, (s) => {
      frag(s, '#include <common>', `#include <common>\nuniform vec3 uHair;\n${NOISE}`);
      frag(s, '#include <map_fragment>', `vec4 lock = texture2D(map, vMapUv); float strand = lock.g * lock.g, pale = dot(uHair, vec3(.33)); diffuseColor.rgb = uHair * mix(.2 + 1.35 * strand * strand, .42 + .85 * strand, smoothstep(.12, .4, pale)); diffuseColor.a *= lock.a;`);
      frag(s, '#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * (1.25 - .45 * strand);');
      // Hair shines in a band across its strands
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= (.3 + .9 * strand) * mix(vec3(1.), uHair / max(.12, max(uHair.r, max(uHair.g, uHair.b))), .45);');
    });
  }; return [make(false), make(true)];
}
const CLOTH: Record<Fabric, { rough: number; sheen: number; sheenRough: number; metal?: number; coat?: number; kind: number }> = {
  wool: { rough: 0.92, sheen: 0.35, sheenRough: 0.6, kind: 1 }, linen: { rough: 0.95, sheen: 0.1, sheenRough: 0.8, kind: 2 }, silk: { rough: 0.56, sheen: 0.5, sheenRough: 0.35, kind: 3 }, satin: { rough: 0.3, sheen: 0.35, sheenRough: 0.3, kind: 3 },
  velvet: { rough: 0.98, sheen: 1, sheenRough: 0.28, kind: 4 }, sequin: { rough: 0.24, sheen: 0, sheenRough: 1, metal: 0.75, kind: 5 }, lace: { rough: 0.8, sheen: 0.15, sheenRough: 0.6, kind: 6 }, leather: { rough: 0.42, sheen: 0, sheenRough: 1, coat: 0.25, kind: 7 },
};
export function cloth(map: THREE.Texture | null, dye: THREE.Texture | null, normal: THREE.Texture | null, fabric: Fabric, dyes: Partial<Record<'main' | 'second' | 'accent' | 'metal' | 'lower', string>>, mask: boolean) {
  const f = CLOTH[fabric], main = colour(dyes.main ?? '#888888'), m = new THREE.MeshPhysicalMaterial({ map, normalMap: normal, roughness: 1, metalness: 1, alphaTest: mask ? 0.5 : 0, side: THREE.DoubleSide, sheen: f.sheen, sheenRoughness: f.sheenRough, sheenColor: main.clone().lerp(new THREE.Color(1, 1, 1), fabric === 'velvet' ? 0.25 : 0.5).multiplyScalar(fabric === 'velvet' ? 0.9 : 0.35), clearcoat: f.coat ?? 0, clearcoatRoughness: 0.35 });
  const slot = (k: 'main' | 'second' | 'accent' | 'metal' | 'lower', other?: string) => { const c = dyes[k] ?? other; if (!c || !dye) return new THREE.Vector4(0, 0, 0, 0); const q = colour(c); return new THREE.Vector4(q.r, q.g, q.b, 1); };
  const u = { uDye: { value: [new THREE.Vector4(), slot('main'), slot('second'), slot('accent'), slot('metal'), slot('lower', dyes.main)] }, uDyeMap: { value: dye }, uRough: { value: f.rough }, uMetal: { value: f.metal ?? 0 } };
  return patch(m, `cloth${f.kind}${map ? 1 : 0}`, u, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float slot; uniform vec4 uDye[6]; varying vec4 vDye; varying float vSlot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSlot = slot; vDye = uDye[int(slot + .5)];');
    frag(s, '#include <common>', `#include <common>\nuniform sampler2D uDyeMap; uniform float uRough, uMetal; varying vec4 vDye; varying float vSlot;\n${NOISE}float pFine, pRough, pMetal; vec3 pTilt;`);
    frag(s, '#include <map_fragment>', `${map ? 'vec4 own = texture2D(map, vMapUv); diffuseColor *= own; if (vDye.a > .5) { vec4 dy = texture2D(uDyeMap, vMapUv); diffuseColor.rgb = vDye.rgb * dy.rgb / .66; }' : 'diffuseColor.rgb = vDye.rgb;'}
      { vec2 q = ${map ? 'vMapUv' : 'vUv'} * 1024.; float px = length(fwidth(q)); pFine = 1.; pRough = uRough; pMetal = uMetal; pTilt = vec3(0.); bool shirt = vSlot > 1.5 && vSlot < 2.5, metal = vSlot > 3.5 && vSlot < 4.5;
      if (metal) { pRough = .28; pMetal = .9; }
      else if (shirt) { pRough = .85; pMetal = 0.; }
      else {
      ${f.kind === 1 ? 'float w = sin((q.x + q.y) * 1.6) * .5 + .5; pFine = mix(.82 + .3 * w * pNoise(q * .7), 1., smoothstep(.6, 2.2, px)); pFine *= .94 + .12 * pNoise(q * .06);' : ''}
      ${f.kind === 2 ? 'float w = sin(q.x * 2.) * sin(q.y * 2.); pFine = mix(.85 + .3 * w * pNoise(q * vec2(.05, .9)), 1., smoothstep(.6, 2.2, px));' : ''}
      ${f.kind === 3 ? 'pTilt = vec3(pNoise(q * .035) - .5, pNoise(q * .035 + 40.) - .5, 0.) * .12;' : ''}
      ${f.kind === 4 ? 'pFine = .8 + .35 * pNoise(q * .03) * pNoise(q * .11);' : ''}
      ${f.kind === 5 ? 'vec2 cell = q / 5.; cell.x += .5 * mod(floor(cell.y), 2.); vec2 id = floor(cell), c = fract(cell) - .5; float near = 1. - smoothstep(1.2, 4.5, px); pTilt = vec3(pHash(id) - .5, pHash(id + 71.) - .5, 0.) * .85 * near; float disc = smoothstep(.52, .42, length(c)); pFine = mix(1., .35 + .75 * disc, near); pRough = mix(.42, .2, near); pMetal *= mix(.8, disc, near);' : ''}
      ${f.kind === 6 ? 'vec2 r = fract(q / 14.) - .5, id = floor(q / 14.); float petal = length(r) - .22 - .13 * cos(atan(r.y, r.x) * 6.); float open = smoothstep(0., .06, abs(petal) - .05); pFine = mix(1. - .55 * open, .75, smoothstep(2., 7., px));' : ''}
      ${f.kind === 7 ? 'pFine = .9 + .2 * pNoise(q * .5); pTilt = vec3(pNoise(q * .6) - .5, pNoise(q * .6 + 9.) - .5, 0.) * .1;' : ''}
      } diffuseColor.rgb *= pFine; }`);
    frag(s, '#include <roughnessmap_fragment>', 'float roughnessFactor = pRough;'); frag(s, '#include <metalnessmap_fragment>', 'float metalnessFactor = pMetal;');
    frag(s, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + pTilt);');
  });
}
export const plain = (c: string, rough: number, metal = 0, more: THREE.MeshPhysicalMaterialParameters = {}) => { const m = new THREE.MeshPhysicalMaterial({ color: colour(c), roughness: rough, metalness: metal, ...more }); m.userData.weather = INDOORS; return m; };
export const gold = (c = '#e0b25a') => plain(c, 0.2, 1);
export const pearl = (c = '#f2e8dc') => plain(c, 0.22, 0, { sheen: 1, sheenColor: colour('#ffd9e4'), sheenRoughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.1 });
/** Cut stones: they flash as you or they move. */
export function gem(c = '#ffffff') {
  const m = new THREE.MeshPhysicalMaterial({ color: colour(c), roughness: 0.03, metalness: 1, envMapIntensity: 1.5, flatShading: true });
  return patch(m, 'gem', {}, (s) => frag(s, '#include <opaque_fragment>', `{ vec3 v = normalize(vViewPosition), r = reflect(-v, normal); vec3 f = sin(r.xyz * vec3(37., 53., 41.) + r.yzx * vec3(61., 29., 47.) + vViewPosition * 90.); float fire = pow(max(0., f.x * f.y * .5 + .5), 14.); outgoingLight = outgoingLight * 1.6 + diffuse * .16 + (vec3(.85) + .25 * f) * diffuse * fire * 2.2; }\n#include <opaque_fragment>`));
}
export const glass = (c: string, a: number) => { const m = plain(c, 0.03, 0, { transparent: true, opacity: a, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02 }); m.side = THREE.DoubleSide; return m; };
/** Fur, beards and feathers' down: many thin copies of a surface, each with fewer and fewer hairs. `shell` is 0 at the skin and 1 at the tips. */
export function fur(c: string, length: number, dense: number, tip = 0.5) {
  const m = new THREE.MeshStandardMaterial({ color: colour(c), roughness: 0.85, side: THREE.FrontSide }); m.alphaToCoverage = true;
  return patch(m, 'fur', { uLong: { value: length }, uDense: { value: dense }, uTip: { value: tip } }, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float shell, thin; attribute vec2 furUv; uniform float uLong; varying float vShell, vThin; varying vec2 vFur;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShell = shell; vThin = thin; vFur = furUv; transformed += (objectNormal + vec3(0., -.55 * shell, 0.)) * shell * uLong * thin;');
    frag(s, '#include <common>', `#include <common>\nvarying float vShell, vThin; varying vec2 vFur; uniform float uDense, uTip;\n${NOISE}`);
    frag(s, '#include <map_fragment>', `{ vec2 lean = vec2(pNoise(vFur * 30.) - .5, pNoise(vFur * 30. + 9.) - .5) * .02 * vShell; vec2 q = (vFur + lean) * uDense, id = floor(q); float tall = pHash(id), r = length(fract(q) - .5);
      float cov = vShell < .01 ? 1. : clamp((.64 * (1. - vShell * .65) - r) / max(fwidth(r), .001) + .5, 0., 1.) * step(vShell, tall * (.45 + .55 * vThin)); if (vThin < .02 || cov < .08) discard; diffuseColor.a = cov; diffuseColor.rgb *= mix(.28, 1.15, pow(vShell, .7)) * (.75 + .5 * pNoise(vFur * uDense * .13)); diffuseColor.rgb = mix(diffuseColor.rgb, min(vec3(1.), diffuseColor.rgb * 1.8), uTip * smoothstep(.6, 1., vShell)); }`);
  });
}
