// What a lake sees: the whole scene and its own piece of sky, drawn again from under the water looking up.
// Only the part of the picture that can ever show in the water is drawn, so a small picture goes a long way.
import * as THREE from 'three';
import type { SecondSky } from './sky';
import type { World } from './world';

const HIDE = ['weather'];   // rain and snow fall too thinly to be missed
export class Reflection {
  /** The picture, with softer and softer copies of itself, and how far away everything in it is. */
  readonly target: THREE.WebGLRenderTarget;
  /** From a place in the world to a place in the picture, and from the picture and its depth back to the world. */
  readonly sees = new THREE.Matrix4(); readonly back = new THREE.Matrix4();
  /** How much of the view one dot of the picture covers, in radians. 0 until there is one. */
  dot = 0;
  private cam = new THREE.PerspectiveCamera(); private clouds: SecondSky; private plane = new THREE.Plane(); private pre = 1; private rot = new THREE.Matrix4();
  constructor(private world: World, private level: number, samples: number) {
    this.cam.name = 'mirror'; this.clouds = world.parts.sky.second();
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.target.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.target.depthTexture.minFilter = this.target.depthTexture.magFilter = THREE.NearestFilter;
  }
  /** False when no water can be in view. */
  draw(share: number, afresh: boolean, hidden: THREE.Object3D[], aside?: (on: boolean) => void): boolean {
    const { world, cam: c } = this, { U, sky, size, key } = world.parts, from = world.camera, gl = world.gl, eye = new THREE.Vector3().setFromMatrixPosition(from.matrixWorld), up = eye.y - this.level; if (up < 0.02) return false;
    // The same view from the other side of the water
    const dir = new THREE.Vector3(0, 0, -1).transformDirection(from.matrixWorld), top = new THREE.Vector3(0, 1, 0).transformDirection(from.matrixWorld); dir.y *= -1; top.y *= -1;
    c.position.set(eye.x, this.level - up, eye.z); c.up.copy(top).negate(); c.lookAt(c.position.clone().add(dir)); c.near = from.near; c.far = from.far; c.updateMatrixWorld();
    // Waves tip some reflections past the edges of the picture, so it sees a little more than the camera does; and nothing below the horizon, so none of it is wasted there
    const P = c.projectionMatrix.copy(from.projectionMatrix), e = P.elements, tall = 1 / e[5], wide = 1 / e[0], pitch = Math.asin(Math.max(-1, Math.min(1, dir.y))), roll = Math.abs(top.y) < 0.999 * Math.cos(pitch), low = -Math.tan(pitch), hi = tall * 1.22, lo = roll ? -hi : Math.max(-hi, Math.min(hi * 0.8, low - tall * 0.06)), side = wide * 1.14;
    if (!roll && low > hi) return false;
    e[0] = 1 / side; e[5] = 2 / (hi - lo); e[8] = 0; e[9] = (hi + lo) / (hi - lo); c.projectionMatrixInverse.copy(P).invert();
    const w = Math.max(16, Math.round(size[0] * share)), h = Math.max(16, Math.round(size[1] * share * 0.8)); if (this.target.width !== w || this.target.height !== h) { this.target.setSize(w, h); afresh = true; } this.dot = (hi - lo) / h;
    // Its own sky. Everything that draws sky, stars or lightning finds its way by these, so they are lent to it and taken back
    const keep = { ray: U.uRay.value.clone(), sky: U.uSkyView.value.clone(), view: U.uViewM.value.clone(), proj: U.uProj.value.clone(), at: U.uCamPos.value.clone(), res: U.uRes.value.clone(), pic: U.uSkyPic.value, dpr: U.uDpr.value, ao: U.uAOon.value };
    const pre = U.uPre.value; this.rot.copy(c.matrixWorldInverse).setPosition(0, 0, 0).premultiply(P); U.uSkyView.value.copy(this.rot); sky.reflected(this.clouds, w, h, new THREE.Matrix4().copy(this.rot).invert(), this.rot, pre / this.pre, afresh); this.pre = pre;
    U.uViewM.value.copy(c.matrixWorldInverse); U.uProj.value.copy(P); U.uCamPos.value.copy(c.position); U.uRes.value.set(w, h); U.uDpr.value = Math.max(0.55, keep.dpr * share * 1.2); U.uAOon.value = 0; U.uMirrorAir.value.set(1, this.level, 0, 0);
    this.sees.multiplyMatrices(P, c.matrixWorldInverse);
    // The near edge of its view lies along the water, so nothing under the surface gets in the way
    this.plane.set(new THREE.Vector3(0, 1, 0), -this.level).applyMatrix4(c.matrixWorldInverse); const n = this.plane.normal, k = new THREE.Vector4(n.x, n.y, n.z, this.plane.constant), q = new THREE.Vector4((Math.sign(k.x) + e[8]) / e[0], (Math.sign(k.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w;
    this.back.multiplyMatrices(P, c.matrixWorldInverse).invert();
    const away = [...hidden, ...HIDE.map((name) => world.scene.getObjectByName(name))].filter((o): o is THREE.Object3D => !!o && o.visible); for (const o of away) o.visible = false; aside?.(true);
    // Shadows wait for the real picture: drawn now, whatever has been put aside would lose its own
    const s = key.shadow, due = s.needsUpdate; if (s.map) s.needsUpdate = false;
    const auto = gl.autoClear, was = gl.getRenderTarget(); gl.setRenderTarget(this.target); gl.autoClear = false; gl.clear(); gl.render(world.scene, c); gl.setRenderTarget(was); gl.autoClear = auto; s.needsUpdate = due;
    aside?.(false); for (const o of away) o.visible = true;
    U.uRay.value.copy(keep.ray); U.uSkyView.value.copy(keep.sky); U.uViewM.value.copy(keep.view); U.uProj.value.copy(keep.proj); U.uCamPos.value.copy(keep.at); U.uRes.value.copy(keep.res); U.uSkyPic.value = keep.pic; U.uDpr.value = keep.dpr; U.uAOon.value = keep.ao; U.uMirrorAir.value.x = 0;
    return true;
  }
  dispose() { this.target.depthTexture?.dispose(); this.target.dispose(); this.clouds.low.dispose(); for (const t of this.clouds.hist) t.dispose(); }
}
