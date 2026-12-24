// Shafts of sun through a room's windows: the lit air between the glass and wherever the light lands, with slow dust turning in it.
// They follow the real sun, clouds and weather by themselves, and stop at whatever the sun's own shadows say is in the way: arches, glazing bars, chairs, people.
//
//   const beams = buildBeams(world, court, { strength: 1 });      // once, after loadPlace
//   beams.tick(t);                                                // every frame, after place.tick
//   beams.dispose();
import * as THREE from 'three';
import type { World } from '../world';
import type { Glass } from './load';
import { outward, type Place } from './place';

export interface BeamOptions {
  /** Which windows. Left out, every window the room has. Each is the opening's rectangle: a pointed or barred one needs nothing said, because the sun's shadows shape the light. */
  windows?: Glass[];
  /** How thick the air is: 1 is a clean old room, 2 a smoky one. */
  strength?: number;
  /** Floating dust: 0 none, 1 as seen in a quiet room. */
  dust?: number;
  /** The player asked for less movement: the dust hangs still. */
  calm?: boolean;
}
export interface Beams { tick(t: number): void; dispose(): void; /** Changes how thick the air is. */ strength: number; /** How much sun is coming in, 0 to 1: nothing is drawn at 0. */ readonly level: number }

const MOTES = 900, DENSE = 0.07;   // specks of dust, and how much light a metre of clean air catches
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const SUN = /* glsl */`uniform highp sampler2DShadow uShadow; uniform mat4 uShadowM;
float reaches(vec3 p) { vec4 c = uShadowM * vec4(p, 1.); vec3 q = c.xyz / c.w; return max(abs(q.x - .5), abs(q.y - .5)) < .5 && q.z < 1. ? texture(uShadow, vec3(q.xy, q.z - .0004)) : 0.; }
`;

export function buildBeams(world: World, place: Place, o: BeamOptions = {}): Beams {
  const windows = (o.windows ?? place.room.head.windows ?? []).filter((w) => w.w * w.h > 0.1), n = windows.length, box = place.box.clone().expandByScalar(0.3), attr = (g: THREE.BufferGeometry, name: string, size: number, count: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(size * count), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  const own = { uShadow: { value: null as THREE.Texture | null }, uShadowM: { value: new THREE.Matrix4() }, uDepth: { value: null as THREE.Texture | null }, uThick: { value: 0 }, uAway: { value: new THREE.Vector3() }, uT: { value: 0 }, uDust: { value: 0 } };

  // Each window's light is a slanted box, window-shaped at one end, as long as the room lets it be. One draw for all of them
  const cube = new THREE.BoxGeometry().translate(0.5, 0.5, 0.5), air = new THREE.InstancedBufferGeometry(); air.index = cube.index; air.setAttribute('position', cube.attributes.position); air.instanceCount = 0;
  const A = attr(air, 'aAt', 4, n), R = attr(air, 'aRight', 4, n), T = attr(air, 'aTop', 3, n);
  const shafts = world.shader({
    name: 'sunbeams', transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: own,
    vertex: /* glsl */`in vec4 aAt, aRight; in vec3 aTop; uniform vec3 uAway; uniform sampler2D uCloudShadow; uniform vec3 uCloudShadowAt; uniform float uKeyVis, uCloudy, uGate; out vec3 vP; flat out vec3 vC, vSize; flat out mat3 vIn; flat out float vLit;
      void main() { vec3 far = uAway * aAt.w; vP = aAt.xyz + aRight.xyz * position.x + aTop * position.y + far * position.z; vC = aAt.xyz; vIn = inverse(mat3(aRight.xyz, aTop, far)); vSize = vec3(length(aRight.xyz), length(aTop), aAt.w);
        vec2 q = (aAt.xz * .001 - uCloudShadowAt.xy) / uCloudShadowAt.z; vLit = aRight.w * uGate * mix(1., mix(uKeyVis, textureLod(uCloudShadow, q * .5 + .5, 0.).r, smoothstep(1., .8, max(abs(q.x), abs(q.y)))), uCloudy);
        gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragment: /* glsl */`${SUN} in vec3 vP; flat in vec3 vC, vSize; flat in mat3 vIn; flat in float vLit; uniform sampler2D uDepth; uniform vec2 uNearFar; uniform mat4 uViewM; uniform float uSunIn, uThick, uT;
      float bayer(vec2 p) { ivec2 i = ivec2(p) & 3; int x = i.x ^ i.y, y = i.y; return (float(((x & 1) << 3) | ((y & 1) << 2) | (x & 2) | ((y & 2) >> 1)) + .5) / 16.; }
      void main() {
        vec3 d = vP - cameraPosition; float t1 = length(d); d /= t1; float z = texelFetch(uDepth, ivec2(gl_FragCoord.xy) * 2, 0).r; z = uNearFar.x * uNearFar.y / (uNearFar.y - z * (uNearFar.y - uNearFar.x));
        float along = max(-(mat3(uViewM) * d).z, 1e-3); t1 = min(t1, z / along);
        vec3 a = vIn * (cameraPosition - vC), b = vIn * d, s = 1. / (b + vec3(lessThan(abs(b), vec3(1e-6))) * 1e-6), lo = min(-a * s, (1. - a) * s), hi = max(-a * s, (1. - a) * s);
        float t0 = max(max(lo.x, max(lo.y, lo.z)), 0.); t1 = min(t1, min(hi.x, min(hi.y, hi.z))); if (t1 <= t0) discard;
        float step_ = (t1 - t0) / 14., j = bayer(gl_FragCoord.xy), sum = 0.;
        for (int i = 0; i < 14; i++) { float t = t0 + (float(i) + j) * step_; vec3 p = cameraPosition + d * t, q = a + b * t; vec2 e = min(q.xy, 1. - q.xy) * vSize.xy;
          float edge = smoothstep(0., .1, e.x) * smoothstep(0., .1, e.y) * smoothstep(0., .35, q.z * vSize.z); if (edge <= 0.) continue;
          float wisp = textureLod(uMap, p.xz * .16 + vec2(uT * .0021, p.y * .05), 0.).a * .55 + textureLod(uMap, vec2(p.x + p.z, p.y * 1.3 - uT * .017) * .21, 0.).r * .9;
          sum += edge * reaches(p) * mix(.55, 1.5, wisp) * exp(-q.z * vSize.z * .035); }
        float c = dot(d, uKeyDir), ph = .42 * hg(c, .7) + .58 * .0796 * (1. + .5 * c * c);
        outColor = vec4(uKeyE * uSunIn * vLit * uThick * ph * sum * step_, 1.);
      }`,
  });
  const solid = new THREE.Mesh(air, shafts); solid.frustumCulled = false; const scene = new THREE.Scene(); scene.add(solid);

  // Dust: specks near the camera, each standing still in the room as you move past, that only show where the sun reaches them. Brightest looking towards it
  const specks = new THREE.BufferGeometry(), seeds = new Float32Array(MOTES * 4); let x = 7; const rand = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < seeds.length; i++) seeds[i] = rand(); specks.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3)); specks.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const motes = new THREE.Points(specks, world.shader({
    name: 'sunlit dust', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...own, uLo: { value: place.box.min }, uHi: { value: place.box.max } },
    vertex: /* glsl */`precision highp sampler2DShadow; ${SUN} in vec4 seed; uniform vec3 uLo, uHi, uKeyDir, uKeyE; uniform mat4 uViewM; uniform float uKeyVis, uSunIn, uDust, uT, uDpr; uniform vec2 uRes; out vec3 vK;
      void main() { const float S = 6.; float f = seed.w * 40.; vec3 mid = cameraPosition - vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) * 2.6, p = seed.xyz * S + vec3(.009, -.007, .005) * uT * (.4 + seed.w) + .07 * vec3(sin(uT * .31 + f), sin(uT * .23 + f * 1.7) * .7, cos(uT * .27 + f * 2.3));
        vec3 q = fract((p - mid) / S + .5); p = mid + (q - .5) * S; vec3 e = smoothstep(vec3(0.), vec3(.1), min(q, 1. - q)), in_ = step(uLo, p) * step(p, uHi);
        vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float far = max(-v.z, .2), px = (.0014 + .002 * seed.w * seed.w) * projectionMatrix[1][1] * uRes.y / far, size = clamp(px, 1.5 * uDpr, 6. * uDpr); gl_PointSize = size;
        float c = max(dot(normalize(p - cameraPosition), uKeyDir), 0.), k = e.x * e.y * e.z * in_.x * in_.y * in_.z * uKeyVis * uSunIn * uDust * min(1., px * px / (size * size)) * smoothstep(.3, .8, far) * (.7 + .3 * sin(uT * (.5 + seed.x) + f));
        if (k > 1e-5) k *= reaches(p); vK = uKeyE * k * (.26 + .7 * pow(c, 3.) + 1.4 * pow(c, 24.)); if (k <= 1e-5) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragment: 'in vec3 vK; void main() { float r = length(gl_PointCoord - .5) * 2.; outColor = vec4(vK * smoothstep(1., .2, r), 1.); }',
  })); motes.frustumCulled = false; motes.renderOrder = 960; motes.visible = false; motes.userData.weather = false; motes.name = 'dust'; place.group.add(motes);

  const outs = windows.map(outward), up = new THREE.Vector3(), right = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(); let level = 0, live = false;
  const size = box.getSize(new THREE.Vector3()), clean = Math.min(1.2, Math.sqrt(5.5 / Math.min(size.x, size.z)));   // a great hall looks through far more air than a study does, so it needs less in it
  /** How far a point goes along the light before it leaves the room. */
  const reach = (q: THREE.Vector3, d: THREE.Vector3) => { let t = 1e3; for (const k of ['x', 'y', 'z'] as const) if (Math.abs(d[k]) > 1e-4) t = Math.min(t, Math.max(0, ((d[k] > 0 ? box.max[k] : box.min[k]) - q[k]) / d[k])); return t; };
  const off = world.air((a) => {
    own.uShadow.value = a.shadow; own.uShadowM.value.copy(a.shadowM); if (!live || beams.strength <= 0 || !a.shadow || !place.group.visible) return false;
    own.uDepth.value = a.depth; const auto = a.gl.autoClear; a.gl.autoClear = false; a.gl.render(scene, world.camera); a.gl.autoClear = auto; return true;
  });
  const beams: Beams = {
    strength: o.strength ?? 1, get level() { return level; },
    tick(t) {
      const sun = world.sunward, away = own.uAway.value.copy(sun).negate(), lit = world.daylight(sun).sun, e = (lit.x * 0.2126 + lit.y * 0.7152 + lit.z * 0.0722), bright = place.group.visible && world.flash.level < 0.01 ? smooth(150, 6000, e) : 0; level = 0; let m = 0;   // a lightning flash borrows the sun's place for a moment: it makes no beams
      if (bright > 0) windows.forEach((w, i) => {
        const facing = sun.dot(outs[i]), k = smooth(0.02, 0.2, facing) * (1 - Math.pow(1 - Math.max(0, facing), 5)); if (k <= 0) return;   // glass lets less through at a slant, and none from behind
        const a = (w.turn * Math.PI) / 180; right.set(Math.cos(a), 0, -Math.sin(a)); up.crossVectors(right, outs[i]).negate(); if (up.y < 0) up.negate(); c.fromArray(w.at); let far = 0;
        for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) far = Math.max(far, reach(p.copy(c).addScaledVector(right, (x * w.w) / 2).addScaledVector(up, (y * w.h) / 2), away));
        p.copy(c).addScaledVector(right, -w.w / 2).addScaledVector(up, -w.h / 2); A.setXYZW(m, p.x, p.y, p.z, far); R.setXYZW(m, right.x * w.w, right.y * w.w, right.z * w.w, k); T.setXYZ(m, up.x * w.h, up.y * w.h, up.z * w.h); m++; level = Math.max(level, k * bright);
      });
      air.instanceCount = m; live = m > 0; if (m) { A.needsUpdate = R.needsUpdate = T.needsUpdate = true; }
      own.uThick.value = DENSE * beams.strength * clean * bright * Math.min(1.9, Math.max(1, (3e4 / Math.max(e, 1)) ** 0.35));   // low sun is weak, but it is when shafts are looked for
      own.uT.value = o.calm ? 40 : t % 7200; own.uDust.value = (o.dust ?? 1) * Math.min(1, beams.strength) * (1 - world.rush); motes.visible = live && !!own.uShadow.value && own.uDust.value > 0.01;
    },
    dispose() { off(); motes.removeFromParent(); specks.dispose(); (motes.material as THREE.Material).dispose(); cube.dispose(); air.dispose(); shafts.dispose(); },
  };
  return beams;
}
