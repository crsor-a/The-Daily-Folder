// One true mirror: a polished floor or a window at night. Draws the scene again from the other side, small, and only when asked.
import * as THREE from 'three';

export class Mirror {
  readonly target: THREE.WebGLRenderTarget; readonly matrix = new THREE.Matrix4(); private cam = new THREE.PerspectiveCamera(); private plane = new THREE.Plane(); private size = new THREE.Vector2();
  constructor(private gl: THREE.WebGLRenderer, private normal: THREE.Vector3, private at: THREE.Vector3, private scale = 0.5, private hide: string[] = ['sky', 'stars', 'star-trails', 'weather']) { this.cam.name = 'mirror'; this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); }
  /** into: where the finished picture goes. It is taken away while drawing, since nothing may look at a picture that is still being made. */
  draw(scene: THREE.Scene, from: THREE.PerspectiveCamera, into: { value: THREE.Texture | null }, clear = 0x000000) {
    const gl = this.gl, c = this.cam, n = this.normal; from.updateMatrixWorld(); gl.getDrawingBufferSize(this.size).multiplyScalar(this.scale); this.target.setSize(Math.max(8, this.size.x | 0), Math.max(8, this.size.y | 0));
    const eye = new THREE.Vector3().setFromMatrixPosition(from.matrixWorld), view = eye.clone().sub(this.at); if (view.dot(n) < 0) return; into.value = null; const flip = (v: THREE.Vector3) => v.reflect(n), dir = new THREE.Vector3(0, 0, -1).transformDirection(from.matrixWorld), up = new THREE.Vector3(0, 1, 0).transformDirection(from.matrixWorld);
    c.position.copy(eye).addScaledVector(n, -2 * view.dot(n)); c.up.copy(flip(up)); c.lookAt(c.position.clone().add(flip(dir))); c.projectionMatrix.copy(from.projectionMatrix); c.near = from.near; c.far = from.far; c.updateMatrixWorld();
    this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // Slide the near edge onto the mirror so nothing behind it gets in the way
    this.plane.setFromNormalAndCoplanarPoint(n, this.at).applyMatrix4(c.matrixWorldInverse); const p = new THREE.Vector4(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant), P = c.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(p.x) + P[8]) / P[0], (Math.sign(p.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); p.multiplyScalar(2 / p.dot(q)); P[2] = p.x; P[6] = p.y; P[10] = p.z + 1 - 0.003; P[14] = p.w;
    const hidden = this.hide.map((k) => scene.getObjectByName(k)).filter((o): o is THREE.Object3D => !!o && o.visible); hidden.forEach((o) => { o.visible = false; }); const auto = gl.autoClear, was = gl.getRenderTarget(), col = gl.getClearColor(new THREE.Color()), a = gl.getClearAlpha(); gl.autoClear = true; gl.setClearColor(clear, 1); gl.setRenderTarget(this.target); gl.clear(); gl.render(scene, c); gl.setRenderTarget(was); into.value = this.target.texture; gl.autoClear = auto; gl.setClearColor(col, a); hidden.forEach((o) => { o.visible = true; });
  }
  dispose() { this.target.dispose(); }
}
